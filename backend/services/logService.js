const pool = require("../config/db");

const getLogs = async (filters) => {
  // PERBAIKAN: Menambahkan parameter 'limit' dengan nilai default 1000 
  // agar React bisa memproses lebih banyak halaman (1000 data = 100 halaman).
  const { equipment, room, dateFrom, dateTo, limit = 1000 } = filters;
  
  // Query utama: Mengambil nama ruangan (r.name) dari relasi log -> gateway -> room
  let query = `
    SELECT 
      l.created_at as timestamp,
      COALESCE(e.name, '-') as equipment,
      r.name as room,
      COALESCE(t.name, 'Unknown Tag') as tag_name,
      l.tag_mac as tag_mac,
      l.rssi as signal
    FROM rssi_logs l
    LEFT JOIN tags t ON l.tag_id = t.id
    LEFT JOIN equipment e ON t.id = e.tag_id
    JOIN gateways g ON l.gateway_id = g.id
    JOIN rooms r ON g.room_id = r.id
    WHERE 1=1
  `;
  
  const params = [];

  // Filter pencarian nama alat atau MAC Address
  if (equipment) {
    params.push(`%${equipment}%`);
    query += ` AND (e.name ILIKE $${params.length} OR l.tag_mac ILIKE $${params.length})`;
  }

  // Filter berdasarkan ID Ruangan (Sinkron dengan value={r.id} di frontend)
  if (room && room !== "") {
    params.push(room);
    query += ` AND r.id = $${params.length}`;
  }

  // Filter berdasarkan rentang tanggal dengan penanganan string yang lebih aman
  if (dateFrom && dateTo) {
    const start = `${dateFrom} 00:00:00`;
    const end = `${dateTo} 23:59:59`;
    params.push(start, end);
    query += ` AND l.created_at BETWEEN $${params.length - 1} AND $${params.length}`;
  } else if (dateFrom) {
    params.push(`${dateFrom} 00:00:00`);
    query += ` AND l.created_at >= $${params.length}`;
  } else if (dateTo) {
    params.push(`${dateTo} 23:59:59`);
    query += ` AND l.created_at <= $${params.length}`;
  }

  // PERBAIKAN: Menggunakan $ untuk limit agar aman dari SQL Injection 
  // dan nilainya dinamis berdasarkan variabel 'limit'
  params.push(limit);
  query += ` ORDER BY l.created_at DESC LIMIT $${params.length}`;
  
  try {
    const res = await pool.query(query, params);
    return res.rows;
  } catch (err) {
    console.error("Database Error in logService:", err);
    throw err;
  }
};

module.exports = { getLogs };