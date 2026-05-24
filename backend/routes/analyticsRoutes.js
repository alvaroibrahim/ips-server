const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const logService = require("../services/logService"); 
const dwellService = require("../services/dwellAnalyticsService");
const tagService = require("../services/tagService");
const roomService = require("../services/roomService");

// --- DASHBOARD & TAGS ---
router.get("/summary", async (req, res) => {
  try {
    const stats = await tagService.getDashboardStats();
    res.json(stats);
  } catch (err) { res.status(500).json({ error: "Gagal ambil ringkasan" }); }
});

router.get("/current-positions", async (req, res) => {
  try {
    const positions = await tagService.getCurrentPositions();
    res.json(positions);
  } catch (err) { res.status(500).json({ error: "Gagal ambil posisi" }); }
});

// --- ROOM MANAGEMENT ---

// Ambil Daftar Ruangan Lengkap dengan Koordinat
router.get("/rooms", async (req, res) => {
  try {
    const rooms = await roomService.getAllRooms();
    res.json(rooms);
  } catch (err) { res.status(500).json({ error: "Gagal ambil ruangan" }); }
});

// Tambah Ruangan Baru (Menerima Name, X_Pos, dan Y_Pos)
router.post("/rooms", async (req, res) => {
  try {
    const { name, x_pos, y_pos } = req.body;
    if (!name) return res.status(400).json({ error: "Nama wajib diisi" });
    
    const newRoom = await roomService.addRoom(name, x_pos, y_pos);
    res.json(newRoom);
  } catch (err) { 
    console.error("Error pada POST /rooms:", err);
    res.status(500).json({ error: "Gagal tambah ruangan ke database" }); 
  }
});

// Ambil Daftar Gateway untuk Dropdown
router.get("/gateways-list", async (req, res) => {
  try {
    const gws = await roomService.getAllGateways();
    res.json(gws);
  } catch (err) { res.status(500).json({ error: "Gagal ambil gateway" }); }
});

// Update Assignment Gateway ke Ruangan
router.put("/rooms/:id/gateway", async (req, res) => {
  try {
    const { gatewayId } = req.body;
    await roomService.updateRoomGateway(req.params.id, gatewayId);
    res.json({ message: "Gateway updated" });
  } catch (err) { res.status(500).json({ error: "Gagal update gateway" }); }
});

// ==========================================
// [BARU] UPDATE KALIBRASI RUANGAN (A dan n)
// ==========================================
router.put("/rooms/:id/calibration", async (req, res) => {
  try {
    const { id } = req.params;
    const { rssi_base_a, path_loss_n } = req.body;
    
    await pool.query(
      "UPDATE rooms SET rssi_base_a = $1, path_loss_n = $2 WHERE id = $3",
      [rssi_base_a, path_loss_n, id]
    );
    res.json({ success: true, message: "Kalibrasi berhasil diperbarui" });
  } catch (err) {
    console.error("Error pada PUT /rooms/:id/calibration:", err);
    res.status(500).json({ error: err.message || "Gagal update kalibrasi ruangan" });
  }
});

// Hapus Ruangan
router.delete("/rooms/:id", async (req, res) => {
  try {
    await roomService.deleteRoom(req.params.id);
    res.json({ message: "Ruangan berhasil dihapus" });
  } catch (err) { 
    console.error(`Gagal menghapus ruangan ID ${req.params.id}:`, err.message);
    res.status(400).json({ error: err.message || "Terjadi kesalahan saat menghapus ruangan" }); 
  }
});

// --- ACTIVITY LOGS ---

/**
 * Route untuk mengambil data dari tabel rssi_logs
 * Diakses melalui: GET /api/analytics/activity-logs
 */
router.get("/activity-logs", async (req, res) => {
  try {
    const logs = await logService.getLogs(req.query);
    res.json(logs);
  } catch (err) {
    console.error("Error pada GET /activity-logs:", err);
    res.status(500).json({ error: "Gagal ambil log aktivitas" });
  }
});

// --- ANALYTICS ---

router.get("/active-tags/:roomId", async (req, res) => {
  try {
    const query = `
      SELECT 
        t.mac_address, 
        COALESCE(e.name, 'No Equipment') as assigned_equipment
      FROM tag_room_history h 
      JOIN tags t ON h.tag_id = t.id 
      LEFT JOIN equipment e ON t.id = e.tag_id
      WHERE h.room_id = $1 AND h.exited_at IS NULL
    `;
    const result = await pool.query(query, [req.params.roomId]);
    res.json(result.rows);
  } catch (err) { 
    console.error("Error fetching active tags:", err);
    res.status(500).json({ error: "Gagal ambil tag" }); 
  }
});

router.get("/dwell-time", async (req, res) => {
  try {
    const data = await dwellService.totalDwell(req.query.start, req.query.end);
    res.json(data);
  } catch (err) { res.status(500).json({ error: "Gagal ambil dwell" }); }
});

// ==========================================
// PERBAIKAN: GET /history
// Melakukan JOIN SQL dan menghitung durasi secara otomatis (dinamis)
// ==========================================
router.get("/history", async (req, res) => {
  try {
    const query = `
      SELECT 
        h.*,
        t.name AS tag_name,
        t.mac_address,
        e.name AS equipment_name,
        r.name AS room_name,
        
        -- Menghitung selisih waktu masuk dan keluar dalam detik
        EXTRACT(EPOCH FROM (COALESCE(h.exited_at, CURRENT_TIMESTAMP) - h.entered_at)) AS duration_seconds

      FROM tag_room_history h
      LEFT JOIN tags t ON h.tag_id = t.id
      LEFT JOIN equipment e ON h.tag_id = e.tag_id
      LEFT JOIN rooms r ON h.room_id = r.id
      ORDER BY h.entered_at DESC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) { 
    console.error("Error pada GET /history:", err);
    res.status(500).json({ error: "Gagal ambil riwayat" }); 
  }
});

module.exports = router;