const pool = require("../config/db");

const alertService = {
  checkGeofenceViolation: async (tagId, roomId) => {
    try {
      console.log(`\n[GEOFENCE RADAR] 🔍 Memeriksa pergerakan Tag ID: ${tagId} ke Room ID: ${roomId}...`);
      if (!tagId || !roomId) return;

      // 1. CARI EQUIPMENT (Diperbarui agar lebih kuat!)
      // Mencari relasi baik dari tabel equipment maupun dari tabel tags (jika di-link dari menu Tag)
      const eqRes = await pool.query(`
        SELECT e.id, e.name 
        FROM tags t
        JOIN equipment e ON e.tag_id = t.id OR t.equipment_name LIKE '%' || e.name || '%'
        WHERE t.id = $1
        LIMIT 1
      `, [tagId]);

      if (eqRes.rows.length === 0) {
        console.log(`[GEOFENCE RADAR] ⚪ Aman: Tag ini tidak terikat pada Equipment apapun.`);
        return; 
      }

      const equipmentId = eqRes.rows[0].id;
      const eqName = eqRes.rows[0].name;
      console.log(`[GEOFENCE RADAR] 📦 Terdeteksi Equipment: ${eqName} (ID: ${equipmentId})`);

      // 2. CEK ATURAN GEOFENCE
      const ruleRes = await pool.query(
        "SELECT * FROM geofence_rules WHERE equipment_id = $1 AND room_id = $2",
        [equipmentId, roomId]
      );

      if (ruleRes.rows.length > 0) {
        // Ambil nama ruangan
        const roomRes = await pool.query("SELECT name FROM rooms WHERE id = $1", [roomId]);
        const roomName = roomRes.rows.length > 0 ? roomRes.rows[0].name : `Room ${roomId}`;
        
        const message = `🚨 PELANGGARAN: ${eqName} terdeteksi memasuki area terlarang (${roomName})!`;
        console.log(`[GEOFENCE RADAR] ❌ PELANGGARAN TERDETEKSI! Menyiapkan peringatan...`);

        // 3. ANTI-SPAM (5 Menit)
        const recentAlerts = await pool.query(
          "SELECT id FROM alerts WHERE equipment_id = $1 AND room_id = $2 AND created_at >= NOW() - INTERVAL '5 minutes'",
          [equipmentId, roomId]
        );

        if (recentAlerts.rows.length === 0) {
          // 4. SIMPAN KE DATABASE ALERTS
          await pool.query(
            "INSERT INTO alerts (equipment_id, room_id, message) VALUES ($1, $2, $3)",
            [equipmentId, roomId, message]
          );
          console.log(`[GEOFENCE RADAR] 🔔 BERHASIL! Alert telah dikirim ke Dashboard Smart Alerts.`);
        } else {
          console.log(`[GEOFENCE RADAR] 🛡️ Anti-Spam aktif. Alert serupa sudah dikirim dalam 5 menit terakhir.`);
        }
      } else {
         console.log(`[GEOFENCE RADAR] ✅ Aman: Tidak ada aturan area terlarang untuk ruangan ini.`);
      }
    } catch (error) {
      console.error("[GEOFENCE ERROR] Terjadi kesalahan:", error);
    }
  },

  getAlerts: async () => {
    const result = await pool.query("SELECT * FROM alerts ORDER BY created_at DESC LIMIT 50");
    return result.rows;
  },

  markAsRead: async (alertId) => {
    await pool.query("UPDATE alerts SET is_read = TRUE WHERE id = $1", [alertId]);
    return true;
  },

  getRules: async () => {
    const result = await pool.query(`
      SELECT g.*, e.name as equipment_name, r.name as room_name 
      FROM geofence_rules g
      JOIN equipment e ON g.equipment_id = e.id
      JOIN rooms r ON g.room_id = r.id
    `);
    return result.rows;
  },

  addRule: async (equipmentId, roomId) => {
    const result = await pool.query(
      "INSERT INTO geofence_rules (equipment_id, room_id) VALUES ($1, $2) RETURNING id",
      [equipmentId, roomId]
    );
    return result.rows[0];
  },

  deleteRule: async (id) => {
    await pool.query("DELETE FROM geofence_rules WHERE id = $1", [id]);
    return true;
  }
};

module.exports = alertService;