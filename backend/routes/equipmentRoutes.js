const express = require('express');
const router = express.Router();
const equipmentService = require('../services/equipmentService');

router.get('/', async (req, res) => {
  try { res.json(await equipmentService.getAllEquipment()); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/stats', async (req, res) => {
  try { res.json(await equipmentService.getEquipmentStats()); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try { res.json(await equipmentService.createEquipment(req.body)); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try { res.json(await equipmentService.updateEquipment(req.params.id, req.body)); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try { await equipmentService.deleteEquipment(req.params.id); res.json({ success: true }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;