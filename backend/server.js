require("dotenv").config();
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mqtt = require("mqtt");
const pool = require("./config/db");
const positioning = require("./services/positioningService");
const tagService = require("./services/tagService");
const analyticsRoutes = require("./routes/analyticsRoutes");
const gatewayRoutes = require("./routes/gatewayRoutes");
const tagRoutes = require('./routes/tagRoutes');
const equipmentRoutes = require('./routes/equipmentRoutes');
const mapRoutes = require('./routes/mapRoutes');
const alertRoutes = require('./routes/alertRoutes');
const authRoutes = require('./routes/authRoutes'); 
const authService = require('./services/authService'); 
const cors = require("cors");
const path = require("path");

// Import fungsi autoCheckoutTags dari dwellAnalyticsService
const { autoCheckoutTags } = require("./services/dwellAnalyticsService");

const app = express();
app.use(cors());
app.use(express.json());

// =========================================
// PENGATURAN FOLDER STATIS (Untuk Peta 2D)
// =========================================
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// =========================================
// RUTE API
// =========================================
app.use("/api/analytics", analyticsRoutes);
app.use("/api/gateways", gatewayRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/auth', authRoutes); 

const server = http.createServer(app);
const io = socketIo(server, {
  cors: { origin: "*" }
});

// =========================================
// 1. KONEKSI MQTT (DATA DARI ESP32)
// =========================================
const mqttClient = mqtt.connect(process.env.MQTT_BROKER || 'mqtt://localhost');

mqttClient.on("connect", () => {
  mqttClient.subscribe("ble/rssi");
  console.log("✅ Terhubung ke MQTT Broker");
});

// =========================================
// 2. PEMROSESAN DATA REAL-TIME
// =========================================
mqttClient.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    
    // Paksa format teks menjadi HURUF KAPITAL (Uppercase)
    const macAddr = String(data.tag).toUpperCase();
    const gwMac = String(data.gw).toUpperCase();

    // =========================================================
    // A. VALIDASI TAG (Strict Mode / Zero Trust)
    // =========================================================
    const tagCheck = await pool.query(
      "SELECT id FROM tags WHERE mac_address = $1",
      [macAddr]
    );

    if (tagCheck.rows.length === 0) {
      return;
    }

    const tagId = tagCheck.rows[0].id;
    await pool.query("UPDATE tags SET last_seen = NOW() WHERE id = $1", [tagId]);

    // B. Update status Gateway & Ambil Room ID Mentah
    const gwRes = await pool.query(
      `UPDATE gateways
       SET status = 'online', last_seen = NOW()
       WHERE mac_address = $1
       RETURNING id, room_id`,
      [gwMac]
    );

    if (gwRes.rows.length === 0) return;
    const gatewayId = gwRes.rows[0].id;
    const rawRoomId = gwRes.rows[0].room_id;

    // =========================================================
    // C1. AMBIL KALIBRASI RUANGAN DARI DATABASE
    // =========================================================
    let rssiBaseA = -60; 
    let pathLossN = 2.5; 

    if (rawRoomId) {
      const roomConfig = await pool.query("SELECT rssi_base_a, path_loss_n FROM rooms WHERE id = $1", [rawRoomId]);
      if (roomConfig.rows.length > 0) {
        rssiBaseA = roomConfig.rows[0].rssi_base_a !== null ? roomConfig.rows[0].rssi_base_a : -60;
        pathLossN = roomConfig.rows[0].path_loss_n !== null ? parseFloat(roomConfig.rows[0].path_loss_n) : 2.5;
      }
    }

    // =========================================================
    // C2. INTERSEPSI KALMAN FILTER, LOG-NORMAL SHADOWING & HYSTERESIS
    // =========================================================
    const rawRssi = data.filt; 
    
    // [PERBAIKAN] Pastikan memanggil lengkap dengan rssiBaseA dan pathLossN
    const { smoothedRssi, estimatedDistance, bestRoomId } = positioning.getSmoothedRssiAndBestRoom(tagId, gatewayId, rawRssi, rawRoomId, rssiBaseA, pathLossN);

    // Log terminal
    console.log(`[KALMAN] Tag ${macAddr.substring(macAddr.length-5)} | Mentah: ${rawRssi} dBm ➡️ Halus: ${smoothedRssi} dBm | Jarak: ${estimatedDistance} m | Room: ${bestRoomId}`);

    // C3. Log RSSI ke Database 
    await pool.query(
      "INSERT INTO rssi_logs (tag_id, gateway_id, rssi, tag_mac, gateway_mac) VALUES ($1,$2,$3,$4,$5)",
      [tagId, gatewayId, smoothedRssi, macAddr, gwMac]
    );
    
    // D. Update Posisi Ruangan 
    const finalRoomId = await positioning.updateTagState(tagId, bestRoomId);

    // =========================================================
    // [PERBAIKAN UTAMA] E. EMIT EVENT KE FRONTEND
    // =========================================================
    io.emit("gateway_detect", {
        gatewayId: gatewayId,
        tagMac: macAddr,
        distance: estimatedDistance // <-- PROPERTI INI SEKARANG AKAN TERKIRIM
    });

    // Update Kapasitas Ruangan
    const roomList = await pool.query("SELECT id FROM rooms");
    for (const row of roomList.rows) {
      const rid = row.id;
      const capRes = await pool.query(
        "SELECT COUNT(DISTINCT tag_id) FROM tag_room_history WHERE room_id = $1 AND exited_at IS NULL",
        [rid]
      );
      io.emit("tag_update", { roomId: String(rid), count: parseInt(capRes.rows[0].count) });
    }

    io.emit("summary_update");

  } catch (err) {
    console.error("❌ Error MQTT:", err);
  }
});

// =========================================
// 3. HEARTBEAT: DETEKSI OFFLINE
// =========================================
setInterval(async () => {
  try {
    const gwResult = await pool.query(`
      UPDATE gateways
      SET status = 'offline'
      WHERE last_seen < NOW() - INTERVAL '1 minute'
      AND status = 'online'
    `);
    
    if (gwResult.rowCount > 0) {
      console.log(`[SYSTEM] ${gwResult.rowCount} gateway(s) set to offline.`);
      io.emit("summary_update");
    }

    const checkedOutCount = await autoCheckoutTags();
    
    if (checkedOutCount > 0) {
      io.emit("summary_update");
    }

  } catch (err) {
    console.error("❌ Heartbeat Error:", err);
  }
}, 10000); 

// =========================================
// RUN SERVER
// =========================================
const PORT = process.env.PORT || 5000;

authService.initializeDefaultUsers().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error("Gagal menjalankan server:", err);
});