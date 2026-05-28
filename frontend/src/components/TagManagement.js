import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './TagManagement.css';

const TagManagement = () => {
  const [tags, setTags] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]); 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null); 
  const [formData, setFormData] = useState({
    name: '', mac_address: '', model: 'ESP32-S3', equipment_name: ''
  });

  const fetchData = async () => {
    try {
      const [resTags, resEquip] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/api/tags`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/equipment`)
      ]);
      setTags(resTags.data);
      setEquipmentList(resEquip.data);
    } catch (err) { 
      console.error("Fetch error:", err); 
    }
  };

  useEffect(() => { 
    fetchData(); 
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const openEditModal = (tag) => {
    setEditId(tag.id);
    setFormData({
      name: tag.name,
      mac_address: tag.mac_address,
      model: tag.model || 'ESP32-S3',
      equipment_name: tag.equipment_name || ''
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setFormData({ name: '', mac_address: '', model: 'ESP32-S3', equipment_name: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`${process.env.REACT_APP_API_URL}/api/tags/${editId}`, formData);
      } else {
        await axios.post(`${process.env.REACT_APP_API_URL}/api/tags`, formData);
      }
      handleCloseModal();
      fetchData();
    } catch (err) { 
      alert("Gagal memproses data. Pastikan MAC Address unik."); 
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Hapus tag ${name}? Semua data history akan ikut terhapus.`)) {
      try {
        await axios.delete(`${process.env.REACT_APP_API_URL}/api/tags/${id}`);
        fetchData();
      } catch (err) {
        alert("Gagal menghapus tag.");
      }
    }
  };

  const isOnline = (lastSeen) => {
    return new Date(lastSeen) > new Date(Date.now() - 60000);
  };

  return (
    <div className="tag-mgmt-wrapper animate-fade-in">
      
      {/* =========================================
          HEADER HALAMAN
          ========================================= */}
      <div className="tag-mgmt-header">
        <div>
          <h2 className="page-title">Tags Management</h2>
          <p className="page-subtitle">Manage BLE tags & objects connected to equipment</p>
        </div>
        <button className="btn-neu-action btn-blue" onClick={() => setIsModalOpen(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          ADD NEW TAG
        </button>
      </div>

      {/* =========================================
          KARTU STATISTIK - NEUMORPHISM
          ========================================= */}
      <div className="stats-cards-container" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 300px))', justifyContent: 'flex-start' }}>
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">TOTAL TAGS</span>
            <span className="stat-value">{tags.length}</span>
          </div>
          <div className="stat-icon neu-inset icon-blue">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
          </div>
        </div>
        
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title" style={{ color: '#10b981' }}>ACTIVE NOW</span>
            <span className="stat-value">{tags.filter(t => isOnline(t.last_seen)).length}</span>
          </div>
          <div className="stat-icon neu-inset icon-green">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </div>
        </div>
      </div>

      {/* =========================================
          TABEL TAG REGISTRY - FLOATING ROWS
          ========================================= */}
      <div className="tag-table-card neu-outset">
        
        <div className="neu-table-header">
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            </div>
            <h3 className="filter-section-title">ALL TAGS REGISTRY</h3>
          </div>
        </div>

        <div className="table-responsive">
          <table className="tag-table neu-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th className="center-align">MAC ADDRESS</th>
                <th className="center-align">MODEL</th>
                <th className="center-align">ASSIGNED EQUIPMENT</th>
                <th className="center-align">STATUS</th>
                <th className="center-align">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {tags.map((tag) => (
                <tr key={tag.id} className="row-animate">
                  <td><strong className="font-bold-dark">{tag.name}</strong></td>
                  <td className="center-align"><span className="mac-badge-oval">{tag.mac_address}</span></td>
                  <td className="center-align">{tag.model}</td>
                  <td className="center-align">
                    <span className={tag.equipment_name ? "eq-badge active-eq" : "no-tag-text"}>
                      {tag.equipment_name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="center-align">
                    <span className={`status-pill ${isOnline(tag.last_seen) ? "online" : "offline"}`}>
                      {isOnline(tag.last_seen) ? "ACTIVE" : "OFFLINE"}
                    </span>
                  </td>
                  <td className="center-align">
                    <div className="action-buttons-group">
                      <button className="btn-mini-action btn-mini-blue" onClick={() => openEditModal(tag)} title="Edit">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </button>
                      <button className="btn-mini-action btn-mini-red" onClick={() => handleDelete(tag.id, tag.name)} title="Delete">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {tags.length === 0 && (
                <tr><td colSpan="6" className="center-align font-bold-dark">No tags registered yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================
          MODAL FORM - NEUMORPHISM
          ========================================= */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content neu-outset">
            <h3 className="modal-title">{editId ? "EDIT TAG CONFIGURATION" : "REGISTER NEW BLE TAG"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Tag Identifier Name</label>
                <input 
                  className="neu-inset-input"
                  type="text" required placeholder="e.g. Tag-Room1" 
                  value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} 
                />
              </div>
              
              <div className="form-group">
                <label>MAC Address</label>
                <input 
                  className="neu-inset-input"
                  type="text" disabled={!!editId} required placeholder="AA:BB:CC:00:11:22" 
                  value={formData.mac_address} onChange={(e) => setFormData({...formData, mac_address: e.target.value})} 
                  style={editId ? { opacity: 0.6, cursor: 'not-allowed' } : {}}
                />
                {editId && <small style={{ color: '#ef4444', marginTop: '6px', fontWeight: 'bold' }}>Hardware MAC cannot be changed after registration</small>}
              </div>

              <div className="form-group">
                <label>Hardware Model</label>
                <select 
                  className="neu-inset-input forced-select"
                  value={formData.model} onChange={(e) => setFormData({...formData, model: e.target.value})}
                >
                  <option value="ESP32-S3">ESP32-S3 (Gateway/Tag)</option>
                  <option value="ESP32-C3">ESP32-C3 (Nano Tag)</option>
                  <option value="ESP32-WROOM">ESP32-WROOM (Legacy)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Link to Equipment</label>
                <select 
                  className="neu-inset-input forced-select"
                  value={formData.equipment_name} 
                  onChange={(e) => setFormData({...formData, equipment_name: e.target.value})}
                >
                  <option value="">-- No Equipment (Standalone) --</option>
                  {equipmentList.map(eq => (
                    <option key={eq.id} value={eq.name}>
                      {eq.name} ({eq.code})
                    </option>
                  ))}
                  {formData.equipment_name && !equipmentList.find(e => e.name === formData.equipment_name) && (
                    <option value={formData.equipment_name}>{formData.equipment_name}</option>
                  )}
                </select>
                <small style={{ color: '#8292a6', marginTop: '6px', fontStyle: 'italic', fontWeight: '600' }}>Select an item from Equipment Management to link this tag</small>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-neu-action btn-red" onClick={handleCloseModal}>CANCEL</button>
                <button type="submit" className="btn-neu-action btn-blue">{editId ? "APPLY CHANGES" : "REGISTER TAG"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TagManagement;