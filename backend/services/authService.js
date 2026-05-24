const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "aerolocus_super_secret_key_2026";

const authService = {
  // Fungsi untuk membuat akun default jika tabel users masih kosong
  initializeDefaultUsers: async () => {
    try {
      const { rows } = await pool.query("SELECT COUNT(*) FROM users");
      if (parseInt(rows[0].count) === 0) {
        console.log("🛠️ Inisialisasi Akun Default...");
        const salt = await bcrypt.genSalt(10);
        
        // Buat akun Admin (Akses Penuh)
        const adminPass = await bcrypt.hash("admin123", salt);
        await pool.query(
          "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)",
          ["admin", adminPass, "admin"]
        );

        // Buat akun Viewer (Hanya Baca)
        const viewerPass = await bcrypt.hash("viewer123", salt);
        await pool.query(
          "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)",
          ["viewer", viewerPass, "viewer"]
        );
        console.log("✅ Akun default berhasil dibuat! (admin/admin123 & viewer/viewer123)");
      }
    } catch (err) {
      console.error("Gagal menginisialisasi users:", err);
    }
  },

  login: async (username, password) => {
    // 1. Cari user di database
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    if (result.rows.length === 0) {
      throw new Error("Username atau password salah!");
    }

    const user = result.rows[0];

    // 2. Cocokkan password (yang diinput vs yang dienkripsi di DB)
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new Error("Username atau password salah!");
    }

    // 3. Buat "Kunci Masuk" (Token JWT) yang berlaku selama 12 jam
    const payload = {
      user: { id: user.id, username: user.username, role: user.role }
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });

    return { 
      token, 
      user: { id: user.id, username: user.username, role: user.role } 
    };
  }
};

module.exports = authService;