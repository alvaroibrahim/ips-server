const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Pastikan folder uploads ada, jika belum buat otomatis
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Konfigurasi Multer untuk penyimpanan file
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Hapus peta lama (jika ada) agar tidak menumpuk saat user mengunggah peta baru
        fs.readdirSync(uploadDir).forEach(f => {
            if (f.startsWith('current_map')) {
                fs.unlinkSync(path.join(uploadDir, f));
            }
        });
        
        // Simpan peta baru dengan nama konstan 'current_map' beserta ekstensinya (.png/.jpg)
        const ext = path.extname(file.originalname);
        cb(null, 'current_map' + ext);
    }
});

// Filter agar hanya menerima file gambar
const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Hanya file gambar yang diperbolehkan!'));
        }
    }
});

/**
 * @route   POST /api/map/upload
 * @desc    Mengunggah dan mengganti peta 2D
 */
router.post('/upload', upload.single('mapImage'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
        }
        
        // Buat URL yang bisa diakses oleh frontend
        const baseUrl = process.env.BASE_URL || `http://${req.headers.host}`;
        
        // Ambil nama file langsung dari req.file hasil olahan Multer
        const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;
        
        // Kirimkan SATU respons JSON yang lengkap
        res.json({ 
            success: true, 
            message: 'Peta berhasil diunggah dan diperbarui!', 
            imageUrl: imageUrl 
        });
    } catch (err) {
        console.error("Upload error:", err);
        res.status(500).json({ success: false, message: 'Gagal mengunggah peta' });
    }
});

/**
 * @route   GET /api/map/current
 * @desc    Mendapatkan URL peta 2D saat ini
 */
router.get('/current', (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) return res.status(500).json({ success: false, message: 'Gagal membaca folder uploads' });
        
        const mapFile = files.find(f => f.startsWith('current_map'));
        if (mapFile) {
            const baseUrl = process.env.BASE_URL || `http://${req.headers.host}`;
            res.json({ success: true, imageUrl: `${baseUrl}/uploads/${mapFile}` });
        } else {
            // Jika belum ada peta yang diunggah, kirim null (frontend bisa pakai gambar default bawaan)
            res.json({ success: true, imageUrl: null }); 
        }
    });
});

module.exports = router;