const pool = require("../config/db");

async function getAllTags() {
  const result = await pool.query("SELECT * FROM tags ORDER BY id DESC");
  return result.rows;
}

async function createTag(tagData) {
  const { name, mac_address, model, equipment_name } = tagData;
  const result = await pool.query(
    "INSERT INTO tags (name, mac_address, model, equipment_name, last_seen) VALUES ($1, $2, $3, $4, NOW()) RETURNING *",
    [name, mac_address, model, equipment_name]
  );
  return result.rows[0];
}

async function updateTag(id, tagData) {
  const { name, model, equipment_name } = tagData;
  const result = await pool.query(
    "UPDATE tags SET name = $1, model = $2, equipment_name = $3 WHERE id = $4 RETURNING *",
    [name, model, equipment_name, id]
  );
  return result.rows[0];
}

async function deleteTag(id) {
  await pool.query("DELETE FROM rssi_logs WHERE tag_id = $1", [id]);
  await pool.query("DELETE FROM tag_room_history WHERE tag_id = $1", [id]);
  const result = await pool.query("DELETE FROM tags WHERE id = $1 RETURNING *", [id]);
  return result.rows[0];
}

async function getDashboardStats() {
  // PERBAIKAN: Menambahkan filter NOT LIKE '%(Archived)%' pada perhitungan gateways
  // agar gateway yang sudah dihapus secara soft-delete tidak ikut terhitung di halaman utama.
  const stats = await pool.query(`
    SELECT 
      (SELECT COUNT(*) FROM tags) as total_tags,
      (SELECT COUNT(*) FROM tags WHERE last_seen > NOW() - INTERVAL '1 minute') as active_tags,
      (SELECT COUNT(*) FROM gateways WHERE name NOT LIKE '%(Archived)%') as total_gateways,
      (SELECT COUNT(*) FROM gateways WHERE status = 'online' AND name NOT LIKE '%(Archived)%') as online_gateways
    FROM (SELECT 1) AS dummy
  `);
  
  const data = stats.rows[0];
  
  return {
    totalTags: parseInt(data.total_tags) || 0,
    activeTags: parseInt(data.active_tags) || 0,
    inactiveTags: (parseInt(data.total_tags) || 0) - (parseInt(data.active_tags) || 0),
    totalGateways: parseInt(data.total_gateways) || 0,
    onlineGateways: parseInt(data.online_gateways) || 0,
    offlineGateways: (parseInt(data.total_gateways) || 0) - (parseInt(data.online_gateways) || 0)
  };
}

async function getCurrentPositions() {
  const result = await pool.query(`
    SELECT 
      t.id as db_id, 
      COALESCE(t.name, 'Unknown Tag') as display_name,
      t.mac_address as mac, 
      t.equipment_name, 
      r.name as room_name, 
      h.entered_at
    FROM tags t 
    JOIN tag_room_history h ON t.id = h.tag_id
    JOIN rooms r ON h.room_id = r.id 
    WHERE h.exited_at IS NULL 
    AND t.last_seen > NOW() - INTERVAL '1 minute' 
    ORDER BY h.entered_at DESC
  `);
  return result.rows;
}

module.exports = { getDashboardStats, getCurrentPositions, getAllTags, createTag, updateTag, deleteTag };