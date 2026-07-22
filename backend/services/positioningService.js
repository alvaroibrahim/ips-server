const pool = require("../config/db");
const alertService = require("./alertService");

class KalmanFilter {
  constructor(Q = 0.01, R = 1) {
    this.Q = Q;
    this.R = R;
    this.A = 1;
    this.C = 1;
    this.cov = NaN;
    this.x = NaN;
  }

  filter(measurement) {
    if (isNaN(this.x)) {
      this.x = (1 / this.C) * measurement;
      this.cov = (1 / this.C) * this.R * (1 / this.C);
    } else {
      const predX = this.A * this.x;
      const predCov = (this.A * this.cov * this.A) + this.Q;
      const K = predCov * this.C * (1 / ((this.C * predCov * this.C) + this.R));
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
const tagActiveRoom = new Map();

const HYSTERESIS_MARGIN = 3;
const DWELL_TIMEOUT_MS = 5000; 

const positioningService = {
  getSmoothedRssiAndBestRoom: (tagId, gatewayId, rawRssi, roomId) => {
    const memoryKey = `${tagId}_${gatewayId}`;

    if (!kalmanMemories.has(memoryKey)) {
      // Mengubah inisialisasi awal menggunakan parameter optimal Q = 0.01 dan R = 1
      kalmanMemories.set(memoryKey, new KalmanFilter(0.01, 1));
    }
    const kf = kalmanMemories.get(memoryKey);
    const smoothedRssi = kf.filter(rawRssi);

    if (!tagSignalState.has(tagId)) {
      tagSignalState.set(tagId, new Map());
    }
    const tagMemory = tagSignalState.get(tagId);
    
    tagMemory.set(gatewayId, { rssi: smoothedRssi, roomId: roomId, lastUpdated: Date.now() });

    if (!tagActiveRoom.has(tagId)) {
      tagActiveRoom.set(tagId, roomId);
    }
    const activeRoomId = tagActiveRoom.get(tagId);

    let strongestRssi = -999;
    let strongestRoomId = roomId;
    let currentRoomRssi = -999; 

    const now = Date.now();
    for (const [gwId, data] of tagMemory.entries()) {
      if (now - data.lastUpdated > DWELL_TIMEOUT_MS) {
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

    // Mengembalikan objek tanpa menyertakan estimasi jarak
    return {
      smoothedRssi: Math.round(smoothedRssi),
      bestRoomId: finalBestRoomId
    };
  },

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