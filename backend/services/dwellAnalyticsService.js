const pool = require("../config/db");

/**
 * Menghitung total durasi per ruangan untuk Grafik Batang.
 * Menggunakan LEFT JOIN agar ruangan yang kosong tetap muncul sebagai angka 0.
 */
async function totalDwell(start, end) { 
  const result = await pool.query(
    `SELECT 
        r.name, 
        COALESCE(SUM(EXTRACT(EPOCH FROM (h.exited_at - h.entered_at))), 0) as total_seconds 
     FROM rooms r
     LEFT JOIN tag_room_history h ON h.room_id = r.id 
        AND h.exited_at IS NOT NULL 
        AND h.entered_at BETWEEN $1 AND $2 
     GROUP BY r.name 
     ORDER BY r.name ASC`,
    [start, end]
  );
  return result.rows;
}

/**
 * Menghitung rata-rata durasi per ruangan untuk Grafik Pie.
 */
async function averageDwell(start, end) {
  const result = await pool.query(
    `SELECT 
        r.name, 
        COALESCE(AVG(EXTRACT(EPOCH FROM (h.exited_at - h.entered_at))), 0) as avg_seconds 
     FROM rooms r
     LEFT JOIN tag_room_history h ON h.room_id = r.id 
        AND h.exited_at IS NOT NULL 
        AND h.entered_at BETWEEN $1 AND $2 
     GROUP BY r.name 
     ORDER BY r.name ASC`,
    [start, end]
  );
  return result.rows;
}

/**
 * Mengambil seluruh riwayat pergerakan untuk tabel detail.
 * Menghitung durasi secara real-time dari selisih waktu masuk dan keluar.
 */
async function getAllHistory() {
  const result = await pool.query(
    `SELECT 
        t.mac_address as tag_id, 
        r.name as room_name, 
        h.entered_at, 
        h.exited_at, 
        CASE 
          WHEN h.exited_at IS NOT NULL THEN EXTRACT(EPOCH FROM (h.exited_at - h.entered_at))
          ELSE NULL 
        END as duration_seconds 
     FROM tag_room_history h 
     JOIN rooms r ON h.room_id = r.id 
     JOIN tags t ON h.tag_id = t.id
     ORDER BY h.entered_at DESC`
  );
  return result.rows;
}

/**
 * Mengambil riwayat spesifik untuk satu tag tertentu.
 */
async function historyPerTag(tagId) {
  const result = await pool.query(
    `SELECT 
        r.name, 
        h.entered_at, 
        h.exited_at, 
        EXTRACT(EPOCH FROM (h.exited_at - h.entered_at)) as duration_seconds 
     FROM tag_room_history h 
     JOIN rooms r ON h.room_id = r.id 
     WHERE h.tag_id = $1 
     ORDER BY h.entered_at DESC`,
    [tagId]
  );
  return result.rows;
}

/**
 * [DIPERBARUI] Fungsi Auto-Checkout Tag yang Lebih Real-time
 * Mengubah status tag menjadi "keluar" jika tidak terdeteksi
 * selama lebih dari 30 DETIK (bukan lagi 1 menit).
 */
async function autoCheckoutTags() {
  try {
    const query = `
      UPDATE tag_room_history h
      SET exited_at = COALESCE(t.last_seen, h.entered_at)
      FROM tags t
      WHERE h.tag_id = t.id
        AND h.exited_at IS NULL
        AND COALESCE(t.last_seen, h.entered_at) < NOW() - INTERVAL '30 seconds'
    `;
    
    const result = await pool.query(query);
    
    if (result.rowCount > 0) {
      console.log(`[SYSTEM] Auto-Checkout: Memaksa keluar ${result.rowCount} riwayat pergerakan tag yang kehilangan sinyal (30dtk).`);
    }
    return result.rowCount;
  } catch (err) {
    console.error("Gagal menjalankan Auto-Checkout:", err.message);
    return 0;
  }
}

module.exports = { 
  totalDwell, 
  averageDwell, 
  historyPerTag, 
  getAllHistory,
  autoCheckoutTags
};