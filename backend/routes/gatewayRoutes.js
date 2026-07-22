const express = require('express');
const router = express.Router();
const gatewayService = require('../services/gatewayService');

/**
 * @route   GET /api/gateways
 * @desc    Mengambil semua data gateway dan statistik
 */
router.get('/', async (req, res) => {
    try {
        const gateways = await gatewayService.getAllGateways();
        
        const stats = {
            total: gateways.length,
            online: gateways.filter(g => g.status === 'online').length,
            offline: gateways.filter(g => g.status !== 'online').length
        };

        res.json({ 
            success: true, 
            data: gateways, 
            stats 
        });
    } catch (err) {
        console.error("Error in GET /api/gateways:", err);
        res.status(500).json({ success: false, message: "Gagal mengambil data gateway." });
    }
});

/**
 * @route   GET /api/gateways/available-rooms
 * @desc    Mengambil daftar ruangan yang belum terpasang gateway
 */
router.get('/available-rooms', async (req, res) => {
    try {
        const rooms = await gatewayService.getAvailableRooms();
        res.json({ success: true, data: rooms });
    } catch (err) {
        console.error("Error in GET /available-rooms:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});

/**
 * @route   POST /api/gateways
 * @desc    Menambah gateway baru dengan validasi Unique Constraint
 */
router.post('/', async (req, res) => {
    try {
        const { name, mac_address } = req.body;
        
        if (!name || !mac_address) {
            return res.status(400).json({ 
                success: false, 
                message: "Kolom Nama dan MAC Address wajib diisi." 
            });
        }

        const newGateway = await gatewayService.createGateway(req.body);
        res.status(201).json({ 
            success: true, 
            message: "Gateway berhasil ditambahkan.", 
            data: newGateway 
        });
    } catch (err) {
        console.error("Error in POST /api/gateways:", err);
        if (err.code === '23505') {
            return res.status(400).json({ 
                success: false, 
                message: `Gagal: MAC Address ${req.body.mac_address} sudah terdaftar!` 
            });
        }
        res.status(500).json({ success: false, message: "Terjadi kesalahan pada server." });
    }
});

/**
 * @route   PUT /api/gateways/:id
 * @desc    Update data gateway berdasarkan ID
 */
router.put('/:id', async (req, res) => {
    try {
        const updatedGateway = await gatewayService.updateGateway(req.params.id, req.body);
        res.json({ 
            success: true, 
            message: "Gateway berhasil diperbarui.", 
            data: updatedGateway 
        });
    } catch (err) {
        console.error("Error in PUT /api/gateways:", err);
        if (err.code === '23505') {
            return res.status(400).json({ 
                success: false, 
                message: `Gagal: MAC Address ${req.body.mac_address} sudah digunakan perangkat lain!` 
            });
        }
        res.status(400).json({ success: false, message: err.message });
    }
});

/**
 * @route   DELETE /api/gateways/:id
 * @desc    Hapus gateway dan lepaskan relasi di tabel rooms
 */
router.delete('/:id', async (req, res) => {
    try {
        await gatewayService.deleteGateway(req.params.id);
        res.json({ 
            success: true, 
            message: "Gateway berhasil dihapus." 
        });
    } catch (err) {
        console.error("Error in DELETE /api/gateways:", err);
        res.status(500).json({ success: false, message: "Gagal menghapus gateway." });
    }
});

/**
 * @route   POST /api/gateways/:mac/wifi
 * @desc    Mengirim perintah perubahan jaringan WiFi ke Gateway via MQTT
 */
router.post('/:mac/wifi', async (req, res) => {
    try {
        const { mac } = req.params;
        const { ssid, password } = req.body;

        if (!ssid || !password) {
            return res.status(400).json({ 
                success: false, 
                message: "Kolom SSID dan Password wajib diisi." 
            });
        }

        await gatewayService.updateGatewayWiFi(mac, ssid, password);

        res.status(200).json({ 
            success: true, 
            message: "Perintah update WiFi berhasil dikirim ke Gateway." 
        });
    } catch (err) {
        console.error("Error in POST /api/gateways/:mac/wifi:", err);
        res.status(500).json({ 
            success: false, 
            message: err.message || "Gagal mengirim perintah ke Gateway." 
        });
    }
});

module.exports = router;