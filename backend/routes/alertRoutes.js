const express = require('express');
const router = express.Router();
const alertService = require('../services/alertService');

// --- RUTE UNTUK NOTIFIKASI ALERTS ---
router.get('/', async (req, res) => {
  try { res.json(await alertService.getAlerts()); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id/read', async (req, res) => {
  try { await alertService.markAsRead(req.params.id); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- RUTE UNTUK ATURAN GEOFENCING ---
router.get('/rules', async (req, res) => {
  try { res.json(await alertService.getRules()); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/rules', async (req, res) => {
  try {
    const { equipment_id, room_id } = req.body;
    if (!equipment_id || !room_id) return res.status(400).json({ error: "Equipment dan Room wajib diisi" });
    const newRule = await alertService.addRule(equipment_id, room_id);
    res.json({ success: true, data: newRule });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/rules/:id', async (req, res) => {
  try { await alertService.deleteRule(req.params.id); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;