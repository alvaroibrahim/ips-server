const pool = require("../config/db");

async function getAllEquipment() {
  const result = await pool.query(`
    SELECT e.*, t.name as tag_display_name, t.mac_address as tag_mac
    FROM equipment e 
    LEFT JOIN tags t ON e.tag_id = t.id 
    ORDER BY e.id DESC
  `);
  return result.rows;
}

async function getEquipmentStats() {
  const result = await pool.query(`
    SELECT 
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE status = 'AVAILABLE') as available,
      COUNT(*) FILTER (WHERE status = 'UNAVAILABLE') as unavailable
    FROM equipment
  `);
  return result.rows[0];
}

async function createEquipment(data) {
  const { code, name, type, brand, model, serial_number, tag_id } = data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const status = tag_id ? 'UNAVAILABLE' : 'AVAILABLE';
    const res = await client.query(
      `INSERT INTO equipment (code, name, type, brand, model, serial_number, tag_id, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [code, name, type, brand, model, serial_number, tag_id || null, status]
    );
    
    if (tag_id) {
      // PERBAIKAN UX/PM: Menggabungkan Kode dan Nama agar tidak ambigu di Peta
      const fullName = `[${code}] ${name}`;
      await client.query("UPDATE tags SET equipment_name = $1 WHERE id = $2", [fullName, tag_id]);
    }
    await client.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}

async function updateEquipment(id, data) {
  const { code, name, type, brand, model, serial_number, tag_id } = data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // 1. Bersihkan dulu tag_id lama di tabel tags (set ke Unassigned)
    await client.query("UPDATE tags SET equipment_name = 'Unassigned' WHERE id IN (SELECT tag_id FROM equipment WHERE id = $1)", [id]);

    // 2. Update Equipment
    const status = tag_id ? 'UNAVAILABLE' : 'AVAILABLE';
    const res = await client.query(
      `UPDATE equipment SET code=$1, name=$2, type=$3, brand=$4, model=$5, serial_number=$6, tag_id=$7, status=$8 
       WHERE id=$9 RETURNING *`,
      [code, name, type, brand, model, serial_number, tag_id || null, status, id]
    );

    // 3. Update tag_id baru di tabel tags
    if (tag_id) {
      // PERBAIKAN UX/PM: Menggabungkan Kode dan Nama agar tidak ambigu di Peta
      const fullName = `[${code}] ${name}`;
      await client.query("UPDATE tags SET equipment_name = $1 WHERE id = $2", [fullName, tag_id]);
    }

    await client.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}

async function deleteEquipment(id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const item = await client.query("SELECT tag_id FROM equipment WHERE id = $1", [id]);
    if (item.rows[0]?.tag_id) {
      await client.query("UPDATE tags SET equipment_name = 'Unassigned' WHERE id = $1", [item.rows[0].tag_id]);
    }
    const result = await client.query("DELETE FROM equipment WHERE id = $1 RETURNING *", [id]);
    await client.query('COMMIT');
    return result.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}

module.exports = { getAllEquipment, getEquipmentStats, createEquipment, updateEquipment, deleteEquipment };