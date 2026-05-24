/**
 * simulate.js
 * Script Simulator BLE Terstruktur untuk Pengujian Kalman Filter
 */

const mqtt = require('mqtt');

// Konfigurasi koneksi ke broker MQTT
const mqttBroker = process.env.MQTT_BROKER || 'mqtt://localhost';
const client = mqtt.connect(mqttBroker);
const topic = 'ble/rssi';

// Sesuaikan dengan MAC di DB Anda
const gateways = [
  "F8:B3:B7:20:AB:84", // Gateway A (misal: Ruang Server)
  "AA:BB:CC:11:22:33", // Gateway B (misal: Gudang)
];

const tags = [
  "1C:DB:D4:C4:84:36", // Tag 1 (Genset)
  "28:05:A5:10:20:82"  // Tag 2 (Kursi Roda)
];

// State untuk melacak posisi simulasi Tag
const tagStates = {
  "1C:DB:D4:C4:84:36": { currentGwIndex: 0, baseRssi: -50, ticksInRoom: 0 },
  "28:05:A5:10:20:82": { currentGwIndex: 1, baseRssi: -60, ticksInRoom: 0 }
};

client.on('connect', () => {
  console.log("=====================================================");
  console.log(`✅ Terhubung ke MQTT Broker: ${mqttBroker}`);
  console.log("🚀 Simulasi Kalman Filter & Geofencing dimulai...");
  console.log("💡 Interval dipercepat (2 detik) agar filter cepat konvergen.");
  console.log("=====================================================");

  // Interval pengiriman data dipercepat menjadi setiap 2 detik
  setInterval(() => {
    const timestamp = new Date().toLocaleTimeString();
    
    tags.forEach((tagMac) => {
      const state = tagStates[tagMac];
      
      // 1. Logika Pergerakan Ruangan (Pindah gateway setiap ~30 detik)
      state.ticksInRoom++;
      if (state.ticksInRoom > 30) { // 15 ticks * 2s = 30 detik
        state.currentGwIndex = state.currentGwIndex === 0 ? 1 : 0; // Pindah Gateway
        state.ticksInRoom = 0;
        console.log(`\n🚶 [SIMULATOR] Tag ${tagMac.substring(12)} berjalan ke Gateway ${gateways[state.currentGwIndex].substring(12)}...\n`);
      }

      const currentGWMac = gateways[state.currentGwIndex];
      
      // 2. Simulasi Sinyal Kotor (Noise)
      // Base RSSI ditambah gangguan acak (spike) antara -15 hingga +15 dBm
      // Inilah yang akan disaring dan dihaluskan oleh Kalman Filter di server!
      const noise = Math.floor(Math.random() * 31) - 15; 
      const rawRSSI = state.baseRssi + noise;

      // 3. Susun payload JSON
      const payload = JSON.stringify({ 
        tag: tagMac, 
        gw: currentGWMac, 
        filt: rawRSSI 
      });

      // 4. Publish ke topic MQTT
      client.publish(topic, payload);
      
      process.stdout.write(`📡 [${timestamp}] Terkirim -> Tag: ${tagMac.substring(12)} via GW: ${currentGWMac.substring(12)} | Raw RSSI: ${rawRSSI} dBm   \r`);
    });

  }, 10000); // 2000 ms = 2 Detik
});

client.on('error', (err) => {
  console.error("❌ Gagal terhubung ke MQTT Broker:", err);
});