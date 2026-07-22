const mqtt = require('mqtt');

const MQTT_BROKER = 'mqtt://34.128.120.106'; 
const TOPIC = 'ble/rssi';
const EXPECTED_PACKETS = 30; // Batas jumlah paket pengujian
const PACKET_BIT_SIZE = 1032; // Konstanta ukuran bit

const client = mqtt.connect(MQTT_BROKER);

let packetsReceived = 0;
let totalDelay = 0;
let totalThroughput = 0;

// Fungsi pemformatan waktu
function formatTime(epochMs) {
    const date = new Date(epochMs);
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0');
    return `${h}:${m}:${s}.${ms}`;
}

// Mencetak Header Tabel di Terminal
console.log('No\tHeader+Payload(bit)\tWaktuKirim\tWaktuTerima\tDelay(detik)\tThroughput(kb/s)');

client.on('connect', () => {
    client.subscribe(TOPIC);
});

client.on('message', (topic, message) => {
    const receiveTimeEpoch = Date.now(); 
    
    try {
        const data = JSON.parse(message.toString());
        packetsReceived++;

        const sendTimeEpoch = parseInt(data.ts);
        
        // Kalkulasi QoS
        let delaySeconds = (receiveTimeEpoch - sendTimeEpoch) / 1000;
        if (delaySeconds <= 0) delaySeconds = 0.001; 

        const throughputKbps = (PACKET_BIT_SIZE / 1000) / delaySeconds;

        totalDelay += delaySeconds;
        totalThroughput += throughputKbps;

        // Persiapan cetak baris
        const strNo = String(data.id).padEnd(2, ' ');
        const strSize = String(PACKET_BIT_SIZE).padEnd(4, ' ');
        const strWaktuKirim = formatTime(sendTimeEpoch);
        const strWaktuTerima = formatTime(receiveTimeEpoch);
        const strDelay = delaySeconds.toFixed(3);
        const strThroughput = throughputKbps.toFixed(2);

        // Cetak data ke layar
        console.log(`${strNo}\t${strSize}\t\t\t${strWaktuKirim}\t${strWaktuTerima}\t${strDelay}\t\t${strThroughput}`);

        // Jika sudah mencapai target, cetak Rata-Rata dan hentikan program
        if (packetsReceived === EXPECTED_PACKETS) {
            const avgDelay = (totalDelay / EXPECTED_PACKETS).toFixed(3);
            const avgThroughput = (totalThroughput / EXPECTED_PACKETS).toFixed(2);
            
            console.log(`Rata-Rata\t\t\t\t\t\t\t${avgDelay}\t\t${avgThroughput}`);
            console.log('\n✅ Pengujian Selesai!');
            
            client.end();
            process.exit(0);
        }
    } catch (e) {
        console.log("Error parsing JSON:", e);
    }
});