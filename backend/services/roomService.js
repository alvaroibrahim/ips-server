const pool = require("../config/db");

/**
 * Mengambil semua ruangan beserta nama gateway, koordinat peta, 
 * dan [BARU] parameter kalibrasi sinyal.
 */
async function getAllRooms() {
  const result = await pool.query(`
    SELECT 
      r.id, 
      r.name, 
      r.name as room_name, 
      r.floor,
      r.gateway_id, 
      r.x_pos, 
      r.y_pos, 
      r.rssi_base_a,    -- [BARU] Membawa nilai Kalibrasi A ke frontend
      r.path_loss_n,    -- [BARU] Membawa nilai Kalibrasi n ke frontend
      g.name as gateway_name 
    FROM rooms r
    LEFT JOIN gateways g ON r.gateway_id = g.id
    ORDER BY r.id ASC
  `);
  return result.rows;
}

/**
 * Mengambil semua gateway dengan info ruangan tempat ia berada
 */
async function getAllGateways() {
  const result = await pool.query(`
    SELECT 
      g.id, 
      g.name, 
      g.status,
      r.name as assigned_to
    FROM gateways g
    LEFT JOIN rooms r ON g.id = r.gateway_id
    ORDER BY g.name ASC
  `);
  return result.rows;
}

/**
 * Tambah ruangan baru dengan menyimpan koordinat X dan Y dari peta
 */
async function addRoom(name, x_pos, y_pos) {
  const result = await pool.query(
    "INSERT INTO rooms (name, x_pos, y_pos) VALUES ($1, $2, $3) RETURNING *", 
    [name, x_pos, y_pos]
  );
  return result.rows[0];
}

/**
 * Logika Perpindahan Gateway Otomatis antara ruangan
 */
async function updateRoomGateway(roomId, gatewayId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const targetId = gatewayId === "" || gatewayId === null ? null : gatewayId;

    if (targetId) {
      await client.query(
        "UPDATE rooms SET gateway_id = NULL WHERE gateway_id = $1",
        [targetId]
      );
    }

    await client.query(
      "UPDATE rooms SET gateway_id = $1 WHERE id = $2",
      [targetId, roomId]
    );

    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Menghapus ruangan berdasarkan ID (HARD DELETE)
 * PERBAIKAN: Menghapus permanen beserta log riwayatnya agar tidak error Foreign Key
 */
async function deleteRoom(id) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // 1. Cek apakah ruangan masih memiliki Gateway yang terpasang
    const checkRoom = await client.query("SELECT name, gateway_id FROM rooms WHERE id = $1", [id]);
    if (checkRoom.rows.length > 0 && checkRoom.rows[0].gateway_id !== null) {
      throw new Error(`Ruangan "${checkRoom.rows[0].name}" masih terhubung dengan sebuah Gateway. Harap ubah Gateway menjadi "Not assigned" terlebih dahulu.`);
    }

    // 2. Putuskan hubungan (jika ada) dari sisi tabel gateways
    await client.query("UPDATE gateways SET room_id = NULL WHERE room_id = $1", [id]);
    
    // 3. Hapus permanen riwayat log tag yang pernah masuk ruangan ini
    await client.query("DELETE FROM tag_room_history WHERE room_id = $1", [id]);

    // 4. Hapus permanen ruangannya
    await client.query("DELETE FROM rooms WHERE id = $1", [id]);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { 
  getAllRooms, 
  getAllGateways, 
  addRoom, 
  updateRoomGateway, 
  deleteRoom 
};