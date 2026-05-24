const express = require("express");
const router = express.Router();
const authService = require("../services/authService");

// Endpoint: POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username dan password wajib diisi" });
    }

    const loginData = await authService.login(username, password);
    res.json({ success: true, ...loginData });

  } catch (err) {
    res.status(401).json({ success: false, message: err.message });
  }
});

module.exports = router;