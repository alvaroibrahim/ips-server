import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RoomManagement.css';

const RoomManagement = ({ onTriggerAddRoom }) => {
  const [rooms, setRooms] = useState([]);
  const [gateways, setGateways] = useState([]);
  
  // --- STATE UNTUK MODAL KALIBRASI ---
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [editA, setEditA] = useState(-60);
  const [editN, setEditN] = useState(2.5);

  const fetchData = async () => {
    try {
      const [roomRes, gwRes] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/rooms`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/gateways-list`)
      ]);
      setRooms(roomRes.data);
      setGateways(gwRes.data);
    } catch (err) { console.error("Fetch error:", err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleGatewayUpdate = async (roomId, gatewayId) => {
    if (!gatewayId) {
      await axios.put(`${process.env.REACT_APP_API_URL}/api/analytics/rooms/${roomId}/gateway`, { gatewayId: null });
      return fetchData();
    }
    const selectedGw = gateways.find(g => g.id === parseInt(gatewayId));
    if (selectedGw && selectedGw.assigned_to) {
      const confirmMove = window.confirm(`Gateway "${selectedGw.name}" is already used. Proceed?`);
      if (!confirmMove) return;
    }
    try {
      await axios.put(`${process.env.REACT_APP_API_URL}/api/analytics/rooms/${roomId}/gateway`, { gatewayId });
      fetchData();
    } catch (err) { alert("Update failed"); }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this room?")) {
      try {
        await axios.delete(`${process.env.REACT_APP_API_URL}/api/analytics/rooms/${id}`);
        fetchData(); 
      } catch (err) {
        const errorMessage = err.response?.data?.message 
          || err.response?.data?.error 
          || "Gagal menghapus ruangan. Pastikan status Gateway di ruangan ini sudah 'Not assigned'.";
        
        alert(`Error: ${errorMessage}`);
        console.error("Detail Error Penghapusan:", err);
      }
    }
  };

  // --- FUNGSI UNTUK MODAL KALIBRASI ---
  const openEditModal = (room) => {
    setEditingRoom(room);
    setEditA(room.rssi_base_a !== null ? room.rssi_base_a : -60);
    setEditN(room.path_loss_n !== null ? parseFloat(room.path_loss_n) : 2.5);
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingRoom(null);
  };

  const handleSaveCalibration = async () => {
    try {
      // Mengirim request PUT ke backend untuk update A dan n
      await axios.put(`${process.env.REACT_APP_API_URL}/api/analytics/rooms/${editingRoom.id}/calibration`, {
        rssi_base_a: editA,
        path_loss_n: editN
      });
      alert("Kalibrasi ruangan berhasil diperbarui!");
      closeEditModal();
      fetchData(); // Refresh data tabel
    } catch (err) {
      alert("Gagal menyimpan kalibrasi. Pastikan API route sudah dibuat di backend.");
      console.error(err);
    }
  };

  return (
    <div className="room-mgmt-container animate-fade-in">
      
      {/* =========================================
          HEADER HALAMAN
          ========================================= */}
      <div className="mgmt-header">
        <div className="title-section">
          <h2 className="page-title">Room Management</h2>
          <p className="page-subtitle">Configure room settings, gateways, and signal calibration</p>
        </div>
        
        <button className="btn-neu-action btn-blue" onClick={onTriggerAddRoom}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          ADD NEW ROOM (MAP)
        </button>
      </div>

      {/* =========================================
          KARTU STATISTIK
          ========================================= */}
      <div className="stats-cards-container" style={{ gridTemplateColumns: 'repeat(1, minmax(0, 300px))', justifyContent: 'flex-start' }}>
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">TOTAL ROOMS</span>
            <span className="stat-value">{rooms.length}</span>
          </div>
          <div className="stat-icon neu-inset icon-green">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"></path><path d="M9 21V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v16"></path><path d="M14 12h.01"></path></svg>
          </div>
        </div>
      </div>

      {/* =========================================
          TABEL ROOM REGISTRY
          ========================================= */}
      <div className="room-registry-card neu-outset">
        
        <div className="neu-table-header">
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>
            </div>
            <h3 className="filter-section-title">ROOM REGISTRY</h3>
          </div>
        </div>

        <div className="table-responsive">
          <table className="room-table neu-table">
            <thead>
              <tr>
                <th>ROOM NAME</th>
                <th className="center-align">COORDINATES</th>
                {/* [BARU] Kolom Kalibrasi */}
                <th className="center-align">CALIBRATION (A / n)</th>
                <th className="center-align">GATEWAY ASSIGNMENT</th>
                <th className="center-align">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map(room => (
                <tr key={room.id} className="row-animate">
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="room-icon-badge">🚪</span>
                      <strong className="room-name-cell">{room.room_name}</strong>
                    </div>
                  </td>
                  <td className="center-align">
                    <span className="coord-badge">
                      {room.x_pos > 100 ? `${room.x_pos}px` : `${room.x_pos}%`} , {room.y_pos > 100 ? `${room.y_pos}px` : `${room.y_pos}%`}
                    </span>
                  </td>
                  {/* [BARU] Tampilan Nilai Kalibrasi */}
                  <td className="center-align">
                    <span className="coord-badge" style={{ backgroundColor: '#f0f4ff', color: '#3b82f6' }}>
                      A: {room.rssi_base_a !== null ? room.rssi_base_a : -60} | n: {room.path_loss_n !== null ? parseFloat(room.path_loss_n).toFixed(1) : '2.5'}
                    </span>
                  </td>
                  <td className="center-align">
                    <select 
                      className="neu-inset-select"
                      value={room.gateway_id || ""}
                      onChange={(e) => handleGatewayUpdate(room.id, e.target.value)}
                    >
                      <option value="">-- Not Assigned --</option>
                      {gateways.map(gw => (
                        <option key={gw.id} value={gw.id}>{gw.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="center-align">
                    <div className="action-buttons-group">
                      {/* [BARU] Tombol Edit Kalibrasi */}
                      <button className="btn-mini-action btn-mini-blue" onClick={() => openEditModal(room)} title="Edit Signal Calibration">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </button>
                      <button className="btn-mini-action btn-mini-red" onClick={() => handleDelete(room.id)} title="Delete Room">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {rooms.length === 0 && (
                <tr><td colSpan="5" className="center-align font-bold-dark">No rooms configured yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* =========================================
          [BARU] MODAL KALIBRASI NEUMORPHISM
          ========================================= */}
      {isEditModalOpen && (
        <div className="neu-modal-overlay">
          <div className="neu-modal-card">
            <div className="neu-modal-header">
              <h3>Signal Calibration</h3>
              <p>Ruang: <strong>{editingRoom?.room_name}</strong></p>
            </div>
            
            <div className="neu-modal-body">
              <div className="neu-input-group">
                <label>
                  Base RSSI di 1 Meter (A)
                  <span className="tooltip-text">Kekuatan sinyal referensi. Semakin kecil angkanya (misal -70), sistem menganggap pemancar lebih lemah.</span>
                </label>
                <input 
                  type="number" 
                  className="neu-inset-input" 
                  value={editA} 
                  onChange={(e) => setEditA(parseInt(e.target.value))}
                />
              </div>

              <div className="neu-input-group">
                <label>
                  Path Loss Exponent (n)
                  <span className="tooltip-text">Faktor rintangan (2.0 = Ruang Terbuka, 3.0 = Sekat Kaca/Kayu, 4.0 = Rak Logam/Gudang).</span>
                </label>
                <input 
                  type="number" 
                  step="0.1"
                  className="neu-inset-input" 
                  value={editN} 
                  onChange={(e) => setEditN(parseFloat(e.target.value))}
                />
              </div>
            </div>

            <div className="neu-modal-footer">
              <button className="btn-neu-action" onClick={closeEditModal} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              <button className="btn-neu-action btn-blue" onClick={handleSaveCalibration} style={{ flex: 1, justifyContent: 'center' }}>Save Tuning</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default RoomManagement;