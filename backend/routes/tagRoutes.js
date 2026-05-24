const express = require('express');
const router = express.Router();
const tagService = require('../services/tagService');

router.get('/', async (req, res) => {
  try { res.json(await tagService.getAllTags()); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try { res.status(201).json(await tagService.createTag(req.body)); } 
  catch (err) { res.status(500).json({ error: "MAC Address must be unique" }); }
});

router.put('/:id', async (req, res) => {
  try { res.json(await tagService.updateTag(req.params.id, req.body)); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try { await tagService.deleteTag(req.params.id); res.json({ message: "Deleted" }); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;