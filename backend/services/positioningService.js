const pool = require("../config/db");
const alertService = require("./alertService");

// ============================================================================
// KELAS KALMAN FILTER (LOGIKA MATEMATIKA)
// ============================================================================
class KalmanFilter {
  constructor(R = 0.008, Q = 4) {
    this.R = R;
    this.Q = Q;
    this.A = 1;
    this.C = 1;
    this.cov = NaN;
    this.x = NaN;
  }

  filter(measurement) {
    if (isNaN(this.x)) {
      this.x = (1 / this.C) * measurement;
      this.cov = (1 / this.C) * this.Q * (1 / this.C);
    } else {
      const predX = this.A * this.x;
      const predCov = (this.A * this.cov * this.A) + this.R;
      const K = predCov * this.C * (1 / ((this.C * predCov * this.C) + this.Q));
      this.x = predX + K * (measurement - (this.C * predX));
      this.cov = predCov - (K * this.C * predCov);
    }
    return this.x;
  }
}

// ============================================================================
// MANAJEMEN MEMORI SERVER (STATE MANAGEMENT)
// ============================================================================
const kalmanMemories = new Map();
const tagSignalState = new Map();

// Memori untuk mengingat di mana Tag saat ini "terkunci"
const tagActiveRoom = new Map();

// Batas Toleransi Hysteresis (dalam dBm)
const HYSTERESIS_MARGIN = 5;

const positioningService = {
  // [PERBAIKAN] Fungsi jarak sekarang menerima parameter kalibrasi A dan n dari database
  calculateDistance: (rssi, A = -60, n = 2.5) => {
    if (!rssi || rssi === 0) return 999;
    return Math.pow(10, (A - rssi) / (10 * n));
  },

  // ============================================================================
  // FUNGSI PEMROSESAN SINYAL KALMAN + HYSTERESIS
  // ============================================================================
  getSmoothedRssiAndBestRoom: (tagId, gatewayId, rawRssi, roomId, rssiBaseA = -60, pathLossN = 2.5) => {
    const memoryKey = `${tagId}_${gatewayId}`;

    if (!kalmanMemories.has(memoryKey)) {
      kalmanMemories.set(memoryKey, new KalmanFilter(0.008, 4));
    }
    const kf = kalmanMemories.get(memoryKey);
    const smoothedRssi = kf.filter(rawRssi);

    // [PERBAIKAN UTAMA] Eksekusi Log-Normal Shadowing setelah sinyal dihaluskan
    const estimatedDist = positioningService.calculateDistance(smoothedRssi, rssiBaseA, pathLossN);

    if (!tagSignalState.has(tagId)) {
      tagSignalState.set(tagId, new Map());
    }
    const tagMemory = tagSignalState.get(tagId);
    
    tagMemory.set(gatewayId, { rssi: smoothedRssi, roomId: roomId, lastUpdated: Date.now() });

    // --- LOGIKA HYSTERESIS ---
    if (!tagActiveRoom.has(tagId)) {
      tagActiveRoom.set(tagId, roomId);
    }
    const activeRoomId = tagActiveRoom.get(tagId);

    let strongestRssi = -999;
    let strongestRoomId = roomId;
    let currentRoomRssi = -999; 

    const now = Date.now();
    for (const [gwId, data] of tagMemory.entries()) {
      if (now - data.lastUpdated > 15000) {
        tagMemory.delete(gwId);
      } else {
        if (data.rssi > strongestRssi) {
          strongestRssi = data.rssi;
          strongestRoomId = data.roomId;
        }
        if (data.roomId === activeRoomId && data.rssi > currentRoomRssi) {
          currentRoomRssi = data.rssi;
        }
      }
    }

    let finalBestRoomId = activeRoomId;

    if (strongestRoomId !== activeRoomId) {
      if (currentRoomRssi === -999) {
        finalBestRoomId = strongestRoomId;
        tagActiveRoom.set(tagId, finalBestRoomId);
      } else if (strongestRssi > (currentRoomRssi + HYSTERESIS_MARGIN)) {
        finalBestRoomId = strongestRoomId;
        tagActiveRoom.set(tagId, finalBestRoomId); 
      }
    }

    // [PERBAIKAN UTAMA] Mengembalikan nilai jarak meteran ke server.js
    return {
      smoothedRssi: Math.round(smoothedRssi),
      estimatedDistance: parseFloat(estimatedDist.toFixed(2)), // Angka jarak dibulatkan 2 desimal
      bestRoomId: finalBestRoomId
    };
  },

  // ============================================================================
  // FUNGSI UPDATE DATABASE & SMART ALERTS
  // ============================================================================
  updateTagState: async (tagId, newRoomId) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const activeSession = await client.query(
        "SELECT id, room_id FROM tag_room_history WHERE tag_id = $1 AND exited_at IS NULL",
        [tagId]
      );

      if (activeSession.rows.length > 0) {
        const session = activeSession.rows[0];

        if (parseInt(session.room_id) === parseInt(newRoomId)) {
          await client.query('COMMIT');
          return newRoomId;
        }

        await client.query(
          "UPDATE tag_room_history SET exited_at = NOW() WHERE id = $1",
          [session.id]
        );
      }

      await client.query(
        "INSERT INTO tag_room_history (tag_id, room_id, entered_at) VALUES ($1, $2, NOW())",
        [tagId, newRoomId]
      );

      alertService.checkGeofenceViolation(tagId, newRoomId).catch(err => console.error("Geofence Check Error:", err));

      await client.query('COMMIT');
      return newRoomId;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};

module.exports = positioningService;