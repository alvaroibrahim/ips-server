import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./SmartAlerts.css";

const SmartAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [rules, setRules] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [rooms, setRooms] = useState([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ equipment_id: "", room_id: "" });

  const API_ALERTS = `${process.env.REACT_APP_API_URL}/api/alerts`;
  
  const fetchData = useCallback(async () => {
    try {
      const [alertRes, rulesRes, equipRes, roomRes] = await Promise.all([
        axios.get(API_ALERTS),
        axios.get(`${API_ALERTS}/rules`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/equipment`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/rooms`)
      ]);
      setAlerts(alertRes.data);
      setRules(rulesRes.data);
      setEquipments(equipRes.data);
      setRooms(roomRes.data);
    } catch (err) {
      console.error("Gagal mengambil data Alerts:", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Polling tiap 10 detik
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleMarkAsRead = async (id) => {
    try {
      await axios.put(`${API_ALERTS}/${id}/read`);
      fetchData();
    } catch (err) { alert("Gagal menandai telah dibaca."); }
  };

  const handleAddRule = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_ALERTS}/rules`, formData);
      setIsModalOpen(false);
      setFormData({ equipment_id: "", room_id: "" });
      fetchData();
    } catch (err) { alert("Gagal menambah aturan baru."); }
  };

  const handleDeleteRule = async (id) => {
    if (window.confirm("Hapus aturan keamanan ini?")) {
      try {
        await axios.delete(`${API_ALERTS}/rules/${id}`);
        fetchData();
      } catch (err) { alert("Gagal menghapus aturan."); }
    }
  };

  // Menghitung statistik
  const unreadCount = alerts.filter(a => !a.is_read).length;

  return (
    <div className="alerts-container animate-fade-in">
      
      {/* HEADER HALAMAN */}
      <div className="alerts-header-section">
        <div>
          <h2 className="page-title">Smart Alerts & Geofencing</h2>
          <p className="page-subtitle">Configure restricted zones and monitor security breaches</p>
        </div>
        <button className="btn-neu-action btn-red" onClick={() => setIsModalOpen(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          ADD RESTRICTED ZONE
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="stats-cards-container" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title" style={{ color: '#ef4444' }}>UNREAD ALERTS</span>
            <span className="stat-value">{unreadCount}</span>
          </div>
          <div className="stat-icon neu-inset icon-red">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
          </div>
        </div>
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title" style={{ color: '#3b82f6' }}>ACTIVE RULES</span>
            <span className="stat-value">{rules.length}</span>
          </div>
          <div className="stat-icon neu-inset icon-blue">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          </div>
        </div>
      </div>

      {/* LAYOUT 2 KOLOM */}
      <div className="alerts-grid-layout">
        
        {/* KOLOM KIRI: DAFTAR ATURAN */}
        <div className="rules-card neu-outset">
          <div className="neu-table-header">
            <div className="header-title-section">
              <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
              </div>
              <h3 className="filter-section-title">GEOFENCE RULES</h3>
            </div>
          </div>
          <div className="table-responsive">
            <table className="alerts-table neu-table">
              <thead>
                <tr>
                  <th>RESTRICTED EQUIPMENT</th>
                  <th className="center-align">PROHIBITED ROOM</th>
                  <th className="center-align">ACTION</th>
                </tr>
              </thead>
              <tbody>
                {rules.map(rule => (
                  <tr key={rule.id} className="row-animate">
                    <td><strong>{rule.equipment_name}</strong></td>
                    <td className="center-align"><span className="room-badge">{rule.room_name}</span></td>
                    <td className="center-align">
                      <button className="btn-mini-action btn-mini-red" onClick={() => handleDeleteRule(rule.id)} title="Hapus Aturan">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </td>
                  </tr>
                ))}
                {rules.length === 0 && <tr><td colSpan="3" className="center-align font-bold-dark">No rules configured.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* KOLOM KANAN: LOG PERINGATAN */}
        <div className="logs-card neu-outset">
          <div className="neu-table-header">
            <div className="header-title-section">
              <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#ef4444' }}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              </div>
              <h3 className="filter-section-title">SECURITY ALERTS LOG</h3>
            </div>
          </div>
          <div className="table-responsive">
            <table className="alerts-table neu-table">
              <thead>
                <tr>
                  <th className="center-align">TIME</th>
                  <th>MESSAGE</th>
                  <th className="center-align">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map(alert => (
                  <tr key={alert.id} className="row-animate" style={{ backgroundColor: alert.is_read ? '#f4f7fe' : '#fee2e2' }}>
                    <td className="center-align font-bold-dark" style={{ fontSize: '11px' }}>
                      {new Date(alert.created_at).toLocaleTimeString('id-ID')}
                    </td>
                    <td style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569' }}>{alert.message}</td>
                    <td className="center-align">
                      {!alert.is_read ? (
                        <button className="btn-neu-action btn-blue" style={{ padding: '6px 12px', fontSize: '10px' }} onClick={() => handleMarkAsRead(alert.id)}>MARK READ</button>
                      ) : (
                        <span className="status-pill" style={{ backgroundColor: '#94a3b8' }}>READ</span>
                      )}
                    </td>
                  </tr>
                ))}
                {alerts.length === 0 && <tr><td colSpan="3" className="center-align font-bold-dark">All clear! No alerts detected.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH ATURAN */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content neu-outset">
            <h3 className="modal-title">ADD RESTRICTED ZONE</h3>
            <form onSubmit={handleAddRule}>
              <div className="form-group" style={{ marginBottom: '15px' }}>
                <label>Select Equipment</label>
                <select className="neu-inset-input forced-select" required value={formData.equipment_id} onChange={e => setFormData({...formData, equipment_id: e.target.value})}>
                  <option value="">-- Choose Equipment --</option>
                  {equipments.map(eq => <option key={eq.id} value={eq.id}>[{eq.code}] {eq.name}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: '30px' }}>
                <label>Prohibited Room (Cannot Enter)</label>
                <select className="neu-inset-input forced-select" required value={formData.room_id} onChange={e => setFormData({...formData, room_id: e.target.value})}>
                  <option value="">-- Choose Restricted Room --</option>
                  {rooms.map(room => <option key={room.id} value={room.id}>{room.room_name}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-neu-action btn-red" onClick={() => setIsModalOpen(false)}>CANCEL</button>
                <button type="submit" className="btn-neu-action btn-blue">SAVE RULE</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartAlerts;