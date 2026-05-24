const pool = require('../config/db');

const gatewayService = {
    getAllGateways: async () => {
        const query = `
            SELECT 
                g.id, g.name, g.mac_address, g.model, 
                COALESCE(g.status, 'offline') as status, g.last_seen, 
                COALESCE(r.name, 'Unassigned') as room_name, 
                r.floor, r.x_pos, r.y_pos, r.id as room_id
            FROM gateways g 
            LEFT JOIN rooms r ON g.room_id = r.id 
            ORDER BY g.id DESC
        `;
        const result = await pool.query(query);
        return result.rows;
    },

    getAvailableRooms: async () => {
        const query = `
            SELECT r.id, r.name, r.floor 
            FROM rooms r
            LEFT JOIN gateways g ON r.id = g.room_id
            WHERE g.id IS NULL
            ORDER BY r.name ASC
        `;
        const result = await pool.query(query);
        return result.rows;
    },

    getActiveTagsByRoom: async (roomId) => {
        const query = `
            SELECT 
                t.mac_address, 
                t.name as tag_name, 
                COALESCE(e.name, 'No Equipment') as assigned_equipment
            FROM tags t
            LEFT JOIN equipment e ON t.id = e.tag_id
            WHERE t.current_room_id = $1
        `;
        const result = await pool.query(query, [roomId]);
        return result.rows;
    },

    // PERBAIKAN: Kembali ke Insert sederhana karena fitur Archived sudah dimatikan
    createGateway: async (data) => {
        const { name, mac_address, model, room_id } = data;
        const validRoomId = room_id ? room_id : null; 
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const gwQuery = `
                INSERT INTO gateways (name, mac_address, model, room_id, status, last_seen) 
                VALUES ($1, $2, $3, $4, 'offline', NOW()) RETURNING id
            `;
            const gwResult = await client.query(gwQuery, [name, mac_address, model, validRoomId]);
            const newGwId = gwResult.rows[0].id;

            // Update tabel rooms hanya jika ada ruangan yang dipilih
            if (validRoomId) {
                await client.query('UPDATE rooms SET gateway_id = NULL WHERE gateway_id = $1', [newGwId]);
                await client.query('UPDATE rooms SET gateway_id = $1 WHERE id = $2', [newGwId, validRoomId]);
            }
            
            await client.query('COMMIT');
            return { id: newGwId, ...data };
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    },

    updateGateway: async (id, data) => {
        const { name, mac_address, model, room_id, status } = data;
        const validRoomId = room_id ? room_id : null; 
        const client = await pool.connect();

        try {
            await client.query('BEGIN');
            
            await client.query('UPDATE rooms SET gateway_id = NULL WHERE gateway_id = $1', [id]);
            
            const query = `
                UPDATE gateways 
                SET name = $1, mac_address = $2, model = $3, room_id = $4, status = $5, last_seen = NOW()
                WHERE id = $6 RETURNING *
            `;
            const result = await client.query(query, [name, mac_address, model, validRoomId, status, id]);
            
            if (validRoomId) {
                await client.query('UPDATE rooms SET gateway_id = $1 WHERE id = $2', [id, validRoomId]);
            }
            
            await client.query('COMMIT');
            return result.rows[0];
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    },

    // PERBAIKAN: Hard Delete beserta penghapusan riwayat log sinyalnya
    deleteGateway: async (id) => {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            // 1. Putuskan relasi dari tabel rooms
            await client.query('UPDATE rooms SET gateway_id = NULL WHERE gateway_id = $1', [id]);
            
            // 2. Hapus riwayat sinyal (agar tidak error Foreign Key)
            await client.query('DELETE FROM rssi_logs WHERE gateway_id = $1', [id]);

            // 3. Hapus permanen gateway-nya
            const result = await client.query('DELETE FROM gateways WHERE id = $1 RETURNING name', [id]);
            
            await client.query('COMMIT');
            return result.rows[0];
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }
};

module.exports = gatewayService;