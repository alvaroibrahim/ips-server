import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './EquipmentManagement.css';

const EquipmentManagement = () => {
  const [items, setItems] = useState([]);
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState({ total: 0, available: 0, unavailable: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [formData, setFormData] = useState({
    code: '', name: '', type: '', brand: '', model: '', serial_number: '', tag_id: ''
  });

  const fetchData = async () => {
    try {
      const [resItems, resStats, resTags] = await Promise.all([
        axios.get(`${process.env.REACT_APP_API_URL}/api/equipment`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/equipment/stats`),
        axios.get(`${process.env.REACT_APP_API_URL}/api/tags`)
      ]);
      setItems(resItems.data);
      setStats(resStats.data);
      setTags(resTags.data);
    } catch (err) { console.error("Error fetching data:", err); }
  };

  useEffect(() => { fetchData(); }, []);

  const openEditModal = (item) => {
    setEditId(item.id);
    setFormData({
      code: item.code,
      name: item.name,
      type: item.type || '',
      brand: item.brand || '',
      model: item.model || '',
      serial_number: item.serial_number || '',
      tag_id: item.tag_id || ''
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditId(null);
    setFormData({ code: '', name: '', type: '', brand: '', model: '', serial_number: '', tag_id: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`${process.env.REACT_APP_API_URL}/api/equipment/${editId}`, formData);
      } else {
        await axios.post(`${process.env.REACT_APP_API_URL}/api/equipment`, formData);
      }
      handleCloseModal();
      fetchData();
    } catch (err) { alert("Error saving equipment"); }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this equipment? This will also unassign the tag.")) {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/equipment/${id}`);
      fetchData();
    }
  };

  return (
    <div className="equipment-container animate-fade-in">
      
      {/* =========================================
          HEADER HALAMAN
          ========================================= */}
      <div className="equipment-header-section">
        <div>
          <h2 className="page-title">Equipment Management</h2>
          <p className="page-subtitle">Track and manage inventory synced with BLE Tags</p>
        </div>
        <button className="btn-neu-action btn-blue" onClick={() => setIsModalOpen(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          ADD NEW EQUIPMENT
        </button>
      </div>

      {/* =========================================
          KARTU STATISTIK - NEUMORPHISM
          ========================================= */}
      <div className="stats-cards-container">
        
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">TOTAL EQUIPMENT</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-icon neu-inset icon-blue">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
          </div>
        </div>

        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">AVAILABLE</span>
            <span className="stat-value">{stats.available}</span>
          </div>
          <div className="stat-icon neu-inset icon-green">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          </div>
        </div>

        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">UNAVAILABLE</span>
            <span className="stat-value">{stats.unavailable}</span>
          </div>
          <div className="stat-icon neu-inset icon-red">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
          </div>
        </div>

      </div>

      {/* =========================================
          TABEL EQUIPMENT - FLOATING ROWS NEUMORPHISM
          ========================================= */}
      <div className="inventory-card neu-outset">
        
        <div className="neu-table-header">
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            </div>
            <h3 className="filter-section-title">EQUIPMENT INVENTORY</h3>
          </div>
        </div>

        <div className="table-responsive">
          <table className="equipment-table neu-table">
            <thead>
              <tr>
                <th className="center-align">CODE</th>
                <th>NAME</th>
                <th className="center-align">TYPE</th>
                <th className="center-align">BRAND</th>
                <th className="center-align">MODEL</th>
                <th className="center-align">SERIAL</th>
                <th className="center-align">TAG</th>
                <th className="center-align">STATUS</th>
                <th className="center-align">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={`${item.id}-${index}`} className="row-animate">
                  <td className="center-align font-bold-dark">{item.code}</td>
                  <td><strong>{item.name}</strong></td>
                  <td className="center-align">{item.type || '-'}</td>
                  <td className="center-align">{item.brand || '-'}</td>
                  <td className="center-align">{item.model || '-'}</td>
                  <td className="center-align">{item.serial_number || '-'}</td>
                  <td className="center-align">
                    {item.tag_display_name ? (
                      <span className="tag-badge-solid">🏷️ {item.tag_display_name}</span>
                    ) : (
                      <span className="no-tag-text">No Tag</span>
                    )}
                  </td>
                  <td className="center-align">
                    <span className={`status-pill ${item.status && item.status.toLowerCase() === 'available' ? 'available' : 'unavailable'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="center-align">
                    <div className="action-buttons-group">
                      <button className="btn-mini-action btn-mini-blue" onClick={() => openEditModal(item)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                      </button>
                      <button className="btn-mini-action btn-mini-red" onClick={() => handleDelete(item.id)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan="9" className="center-align font-bold-dark">No equipment found...</td></tr>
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
            <h3 className="modal-title">{editId ? "EDIT EQUIPMENT" : "ADD NEW EQUIPMENT"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                
                <div className="form-group">
                  <label>Equipment Code</label>
                  <input className="neu-inset-input" placeholder="e.g., IT-001" required value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} />
                </div>
                
                <div className="form-group">
                  <label>Equipment Name</label>
                  <input className="neu-inset-input" placeholder="e.g., Laptop Asus" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                
                <div className="form-group">
                  <label>Type</label>
                  <input className="neu-inset-input" placeholder="e.g., IT Equipment" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} />
                </div>
                
                <div className="form-group">
                  <label>Brand</label>
                  <input className="neu-inset-input" placeholder="e.g., Lenovo" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} />
                </div>
                
                <div className="form-group">
                  <label>Model</label>
                  <input className="neu-inset-input" placeholder="e.g., ThinkPad" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} />
                </div>
                
                <div className="form-group">
                  <label>Serial Number</label>
                  <input className="neu-inset-input" placeholder="Serial Number" value={formData.serial_number} onChange={e => setFormData({...formData, serial_number: e.target.value})} />
                </div>
                
                <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                  <label>Assign BLE Tag</label>
                  <select className="neu-inset-input forced-select" value={formData.tag_id} onChange={e => setFormData({...formData, tag_id: e.target.value})}>
                    <option value="">-- No Tag Assigned --</option>
                    {tags.map(tag => (
                      <option key={tag.id} value={tag.id}>{tag.name} ({tag.mac_address})</option>
                    ))}
                  </select>
                </div>

              </div>
              <div className="modal-actions">
                <button type="button" className="btn-neu-action btn-red" onClick={handleCloseModal}>CANCEL</button>
                <button type="submit" className="btn-neu-action btn-blue">SAVE DATA</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default EquipmentManagement;