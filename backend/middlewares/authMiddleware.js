const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "aerolocus_super_secret_key_2026";

const verifyToken = (req, res, next) => {
  // Ambil token dari header request
  const token = req.header("Authorization");

  if (!token) {
    return res.status(401).json({ success: false, message: "Akses ditolak. Token tidak ditemukan." });
  }

  try {
    // Verifikasi token (biasanya formatnya "Bearer <token>")
    const decoded = jwt.verify(token.replace("Bearer ", ""), JWT_SECRET);
    req.user = decoded.user;
    next(); // Lanjutkan ke rute yang dituju
  } catch (err) {
    res.status(401).json({ success: false, message: "Token tidak valid atau sudah kedaluwarsa." });
  }
};

const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Akses ditolak. Hanya Admin yang diizinkan." });
    }
    next();
  });
};

module.exports = { verifyToken, verifyAdmin };