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

const { autoCheckoutTags } = require("./services/dwellAnalyticsService");

const app = express();
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use("/api/analytics", analyticsRoutes);
app.use("/api/gateways", gatewayRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/auth', authRoutes); 

const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

const mqttClient = mqtt.connect(process.env.MQTT_BROKER || 'mqtt://localhost');

mqttClient.on("connect", () => {
  mqttClient.subscribe("ble/rssi");
  console.log("✅ Terhubung ke MQTT Broker");
});

const memoryCache = {
  tags: new Map(),
  gateways: new Map(),
  roomConfigs: new Map(),
  tagLocations: new Map() 
};

mqttClient.on("message", async (topic, message) => {
  try {
    const processingStartTime = Date.now();
    const data = JSON.parse(message.toString());
    const macAddr = String(data.tag).toUpperCase();
    const gwMac = String(data.gw).toUpperCase();

    let tagId = memoryCache.tags.get(macAddr);
    if (!tagId) {
      const tagCheck = await pool.query("SELECT id FROM tags WHERE mac_address = $1", [macAddr]);
      if (tagCheck.rows.length === 0) return;
      tagId = tagCheck.rows[0].id;
      memoryCache.tags.set(macAddr, tagId);
    }
    pool.query("UPDATE tags SET last_seen = NOW() WHERE id = $1", [tagId]).catch(() => {});

    let gwData = memoryCache.gateways.get(gwMac);
    if (!gwData) {
      const gwRes = await pool.query("SELECT id, room_id FROM gateways WHERE mac_address = $1", [gwMac]);
      if (gwRes.rows.length === 0) return;
      gwData = { id: gwRes.rows[0].id, roomId: gwRes.rows[0].room_id };
      memoryCache.gateways.set(gwMac, gwData);
    }
    pool.query("UPDATE gateways SET status = 'online', last_seen = NOW() WHERE id = $1", [gwData.id]).catch(() => {});

    const gatewayId = gwData.id;
    const rawRoomId = gwData.roomId;

    let rssiBaseA = -60; 
    let pathLossN = 2.5; 
    if (rawRoomId) {
      let config = memoryCache.roomConfigs.get(rawRoomId);
      if (!config) {
        const roomConfig = await pool.query("SELECT rssi_base_a, path_loss_n FROM rooms WHERE id = $1", [rawRoomId]);
        config = { A: -60, n: 2.5 };
        if (roomConfig.rows.length > 0) {
          config.A = roomConfig.rows[0].rssi_base_a !== null ? roomConfig.rows[0].rssi_base_a : -60;
          config.n = roomConfig.rows[0].path_loss_n !== null ? parseFloat(roomConfig.rows[0].path_loss_n) : 2.5;
        }
        memoryCache.roomConfigs.set(rawRoomId, config);
      }
      rssiBaseA = config.A;
      pathLossN = config.n;
    }

    const rawRssi = data.filt; 
    const { smoothedRssi, estimatedDistance, bestRoomId } = positioning.getSmoothedRssiAndBestRoom(tagId, gatewayId, rawRssi, rawRoomId, rssiBaseA, pathLossN);

    console.log(`[KALMAN] Tag ${macAddr.substring(macAddr.length-5)} | Mentah: ${rawRssi} dBm ➡️ Halus: ${smoothedRssi} dBm | Room: ${bestRoomId}`);

    io.emit("gateway_detect", {
        gatewayId: gatewayId,
        tagMac: macAddr,
        distance: estimatedDistance
    });

    pool.query("INSERT INTO rssi_logs (tag_id, gateway_id, rssi, raw_rssi, tag_mac, gateway_mac, created_at) VALUES ($1,$2,$3,$4,$5,$6, NOW())", 
     [tagId, gatewayId, smoothedRssi, rawRssi, macAddr, gwMac]).catch((err) => {
      console.error("Gagal insert ke rssi_logs:", err);
    });

    const previousRoom = memoryCache.tagLocations.get(tagId);
    
    if (previousRoom !== bestRoomId) {

    const transitionTimestamp = Date.now();

    memoryCache.tagLocations.set(tagId, bestRoomId);

    positioning.updateTagState(tagId, bestRoomId)
    .catch(err => console.error(err));

    console.log(
    `🚀 [TRANSISI RUANGAN] Tag ${macAddr} pindah ke Room ${bestRoomId}`
    );

    io.emit("room_transition", {
    tagId,
    roomId: bestRoomId,
    transitionTimestamp
    });

    io.emit("summary_update");
    }

  } catch (err) {
    console.error("❌ Error MQTT:", err);
  }
});

// =====================================================================
// [PERBAIKAN 100% REAL-TIME]: BROADCASTER ANIMASI MAP2D
// Mengambil data dari RAM Node.js, bukan dari PostgreSQL
// =====================================================================
setInterval(async () => {
  try {
    // Menghitung kapasitas setiap ruangan langsung dari Memori (0 milidetik!)
    const activeCounts = {};
    for (const roomId of memoryCache.tagLocations.values()) {
      if (!activeCounts[roomId]) activeCounts[roomId] = 0;
      activeCounts[roomId]++;
    }

    const roomsRes = await pool.query("SELECT id FROM rooms");
    for (const room of roomsRes.rows) {
      const rid = String(room.id);
      const count = activeCounts[rid] || 0;
      io.emit("tag_update", { roomId: rid, count: count });
    }
  } catch (err) {
    // abaikan error minor
  }
}, 1500); 

// =========================================
// HEARTBEAT: DETEKSI OFFLINE
// =========================================
setInterval(async () => {
  try {
    const gwResult = await pool.query(`UPDATE gateways SET status = 'offline' WHERE last_seen < NOW() - INTERVAL '1 minute' AND status = 'online'`);
    if (gwResult.rowCount > 0) io.emit("summary_update");

    const checkedOutCount = await autoCheckoutTags();
    if (checkedOutCount > 0) {
      memoryCache.tagLocations.clear(); 
      io.emit("summary_update");
    }
  } catch (err) { console.error("❌ Heartbeat Error:", err); }
}, 10000); 

const PORT = process.env.PORT || 5000;
authService.initializeDefaultUsers().then(() => {
  server.listen(PORT, '0.0.0.0', () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => console.error("Gagal menjalankan server:", err));