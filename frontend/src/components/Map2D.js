import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import './Map2D.css';

const socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000');

// Standardisasi MAC Address agar data dari Socket (Backend) 
// 100% cocok dengan data dari Database (PostgreSQL)
const formatMac = (mac) => {
  if (!mac) return "";
  return String(mac).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
};

const Map2D = ({ externalSelectionMode, setExternalSelectionMode }) => {
  const [roomCapacity, setRoomCapacity] = useState({});
  const [roomsData, setRoomsData] = useState([]);
  const latencyResults = useRef([]);

  // [STATE BARU] Menyimpan Gateway ID dari ruangan yang sedang diklik/dibuka modalnya
  const [currentGatewayId, setCurrentGatewayId] = useState(null);

  // Menampung data jarak Log-Normal Shadowing langsung dari Backend Server
  const [tagDistances, setTagDistances] = useState({});

  const [selectedRoomTags, setSelectedRoomTags] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentRoomName, setCurrentRoomName] = useState("");

  const [tempCoords, setTempCoords] = useState(null);
  const [gateways, setGateways] = useState([]);
  const [newRoomForm, setNewRoomForm] = useState({ name: '', gatewayId: '' });

  const [mapUrl, setMapUrl] = useState('/floorplan.png');

  // Mengambil nilai awal dari localStorage (jika ada), jika tidak ada maka false
  const [showLabels, setShowLabels] = useState(() => {
    const savedSetting = localStorage.getItem('showMapLabels');
    return savedSetting === 'true'; 
  });

  const mapRef = useRef(null);

  const fetchRoomsStatus = async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/rooms`);
      setRoomsData(response.data.filter(r => r.x_pos !== null));
    } catch (error) { console.error("Error fetching rooms:", error); }
  };

  const fetchGateways = async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/gateways-list`);
      setGateways(response.data);
    } catch (err) { console.error("Error fetching gateways:", err); }
  };

  const fetchCurrentMap = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/map/current`);
      if (res.data.imageUrl) {
        setMapUrl(`${res.data.imageUrl}?t=${new Date().getTime()}`);
      }
    } catch (err) { console.error("Gagal mengambil peta terbaru", err); }
  };

  // Efek khusus untuk menyimpan pilihan checkbox ke localStorage setiap kali diubah
  useEffect(() => {
    localStorage.setItem('showMapLabels', showLabels);
  }, [showLabels]);

  useEffect(() => {
    fetchRoomsStatus();
    fetchGateways();
    fetchCurrentMap();

    socket.on("tag_update", (data) => {
      if (data && data.roomId) {
        setRoomCapacity(prev => ({ ...prev, [String(data.roomId)]: data.count || 0 }));
      }
    });

    socket.on("gateway_detect", (data) => {
      // Menggunakan Kunci Komposit Mutlak (Gateway ID + Tag MAC)
      if (data.tagMac && data.distance !== undefined && data.gatewayId) {
        const cleanMac = formatMac(data.tagMac);
        setTagDistances(prev => ({
          ...prev,
          [`${data.gatewayId}_${cleanMac}`]: data.distance
        }));
      }
    });

    socket.on("room_transition", (data) => {

      const latency =
      Date.now() - data.transitionTimestamp;

      latencyResults.current.push(latency);

      console.log(
      `[LATENCY] ${latency} ms`
      );

      });

    window.showLatencyResults = () => {
      console.table(latencyResults.current);
    };

    window.exportLatency = () => {
      console.table(latencyResults.current);

      const avg =
        latencyResults.current.reduce((a,b)=>a+b,0)
        / latencyResults.current.length;

      console.log("Jumlah Data :", latencyResults.current.length);
      console.log("Rata-rata :", avg.toFixed(2), "ms");
    };

    return () => {
      socket.off("tag_update");
      socket.off("gateway_detect");
      socket.off("room_transition");
    };
  }, []);

  const handleMapClick = (e) => {
    if (!externalSelectionMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;

    setTempCoords({
      x: Math.round(xPercent),
      y: Math.round(yPercent)
    });
  };

  const handleSaveNewRoom = async () => {
    if (!newRoomForm.name || !tempCoords) return alert("Silakan isi nama ruangan!");
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/analytics/rooms`, {
        name: newRoomForm.name,
        x_pos: tempCoords.x,
        y_pos: tempCoords.y
      });
      if (newRoomForm.gatewayId) {
        await axios.put(`${process.env.REACT_APP_API_URL}/api/analytics/rooms/${res.data.id}/gateway`, {
          gatewayId: newRoomForm.gatewayId
        });
      }
      alert("Ruangan berhasil ditambahkan!");
      cancelSelection();
      fetchRoomsStatus();
    } catch (err) { alert("Gagal menyimpan ruangan."); }
  };

  const cancelSelection = () => {
    setExternalSelectionMode(false);
    setTempCoords(null);
    setNewRoomForm({ name: '', gatewayId: '' });
  };

  // Menangkap gatewayId saat ruangan diklik
  const handleRoomClick = async (roomId, roomName, gatewayId) => {
    if (externalSelectionMode) return;
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/analytics/active-tags/${roomId}`);
      const data = await response.json();
      setSelectedRoomTags(data);
      setCurrentRoomName(roomName);
      
      // Simpan Gateway ID ke state agar modal tahu laci jarak milik Gateway mana yang harus dibaca
      setCurrentGatewayId(gatewayId);

      setIsModalOpen(true);
    } catch (error) { console.error(error); }
  };

  const getPositionUnit = (val) => val > 100 ? 'px' : '%';

  return (
    <div className="map-view-wrapper">
      {externalSelectionMode && (
        <div className="selection-banner-instruction">
          <span>📍 <strong>Mode Tambah Ruangan:</strong> Klik pada denah untuk menentukan letak Gateway/Zona.</span>
          <button onClick={cancelSelection} className="cancel-text-btn">Batal</button>
        </div>
      )}

      {/* Toggle Switch untuk Menampilkan/Menyembunyikan Label */}
      {!externalSelectionMode && (
        <div style={{ width: '100%', maxWidth: '900px', display: 'flex', justifyContent: 'flex-end', marginBottom: '5px' }}>
          <label style={{
            fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
            color: '#555', backgroundColor: '#f8f9fa', padding: '6px 12px', borderRadius: '6px', border: '1px solid #ddd'
          }}>
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            Tampilkan Label Ruangan Web
          </label>
        </div>
      )}

      <div className="map-container" onClick={handleMapClick} style={{
        cursor: externalSelectionMode ? 'crosshair' : 'default',
        boxShadow: externalSelectionMode ? '0 0 15px rgba(0,123,255,0.3)' : 'none',
      }}>
        <img ref={mapRef} src={mapUrl} alt="Floor Plan" />

        {roomsData.map((dbRoom) => {
          // Status aktif (hijau/animasi) hanya ditentukan oleh kapasitas tag resmi
          const count = roomCapacity[String(dbRoom.id)] || 0;
          const isActive = count > 0;
          
          // Sabuk Pengaman Ganda: Mencari Gateway ID yang sah jika struktur DB bersilang
          const linkedGw = gateways.find(gw => String(gw.room_id) === String(dbRoom.id));
          const safeGatewayId = dbRoom.gateway_id || (linkedGw ? linkedGw.id : null);

          return (
            <div key={dbRoom.id} style={{
              position: "absolute",
              left: `${dbRoom.x_pos}${getPositionUnit(dbRoom.x_pos)}`,
              top: `${dbRoom.y_pos}${getPositionUnit(dbRoom.y_pos)}`,
              transform: "translate(-50%, -50%)",
              zIndex: 100,
              pointerEvents: externalSelectionMode ? 'none' : 'auto'
            }}>
              {/* Animasi Radar HANYA muncul jika ruangan terisi (isActive === true) */}
              {isActive && <div className="gateway-pulse-ring"></div>}
              
              <div
                className={`gateway-marker-default ${isActive ? 'active' : ''}`}
                // Sisipkan safeGatewayId sebagai parameter ketiga agar akurat
                onClick={() => handleRoomClick(dbRoom.id, dbRoom.room_name, safeGatewayId)}
              >
                {isActive && <div className="tag-superscript">{count}</div>}
              </div>
              
              {/* Logika Kondisional: Render label HANYA jika showLabels bernilai true */}
              {showLabels && (
                <span className="room-label-fixed">{dbRoom.room_name}</span>
              )}
            </div>
          );
        })}

        {externalSelectionMode && tempCoords && (
          <div className="temp-marker-yellow" style={{ left: `${tempCoords.x}%`, top: `${tempCoords.y}%` }} />
        )}
      </div>

      {/* Form Tambah Ruangan */}
      {externalSelectionMode && tempCoords && (
        <div className="floating-form-card">
          <h3>Detail Zona/Ruangan Baru</h3>
          <div className="coord-info">
            <label>Koordinat Persentase:</label>
            <div>X: {tempCoords.x}%, Y: {tempCoords.y}%</div>
          </div>
          <input
            type="text"
            placeholder="Nama Ruangan (contoh: Poli Umum)"
            value={newRoomForm.name}
            onChange={(e) => setNewRoomForm({...newRoomForm, name: e.target.value})}
          />
          <select
            value={newRoomForm.gatewayId}
            onChange={(e) => setNewRoomForm({...newRoomForm, gatewayId: e.target.value})}
          >
            <option value="">-- Hubungkan ke Gateway (Opsional) --</option>
            {gateways.map(gw => <option key={gw.id} value={gw.id}>{gw.name}</option>)}
          </select>
          <div className="form-buttons">
            <button onClick={handleSaveNewRoom} className="btn-save-room">Simpan Zona</button>
            <button onClick={() => setTempCoords(null)} className="btn-retry">Ulang</button>
          </div>
        </div>
      )}

      {/* Modal Detail Tag */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content-map" onClick={e => e.stopPropagation()}>
            <div className="modal-header-map">
              <h3>📍 {currentRoomName}</h3>
              <p className="modal-subtitle">Perangkat yang terdeteksi di zona ini</p>
            </div>
            <div className="tag-list-container">
              {selectedRoomTags.length > 0 ? (
                selectedRoomTags.map((tag, i) => {
                  
                  const safeMac = formatMac(tag.mac_address);
                  // Membaca jarak secara eksklusif menggunakan ID Gateway dari Modal
                  const dist = tagDistances[`${currentGatewayId}_${safeMac}`];

                  return (
                    <div key={i} className="tag-item-card">
                      <div className="tag-item-icon">📦</div>
                      <div className="tag-item-details">
                        <div className="equipment-name-text">{tag.assigned_equipment || tag.name}</div>
                        <div className="mac-address-subtext">ID: {tag.mac_address}</div>
                        
                        {/* INDIKATOR LOG-NORMAL SHADOWING */}
                        <div className="distance-indicator">
                          <span className="dist-icon">📏</span>
                          Jarak Estimasi: 
                          <strong className="dist-value">
                            {dist !== undefined 
                              ? ` ${dist} meter` 
                              : ' Menghitung...'}
                          </strong>
                        </div>
                        
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-tag-state"><p>Tidak ada perangkat aktif.</p></div>
              )}
            </div>
            <button onClick={() => setIsModalOpen(false)} className="btn-close-modal">Tutup</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Map2D;