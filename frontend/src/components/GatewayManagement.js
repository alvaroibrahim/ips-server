import React, { useState, useEffect, useCallback } from 'react';
import GatewayModal from './GatewayModal';
import GatewayWiFiModal from './GatewayWiFiModal';
import './GatewayManagement.css';

const GatewayManagement = () => {
    const [gateways, setGateways] = useState([]);
    const [stats, setStats] = useState({ total: 0, online: 0, offline: 0 });
    
    // State untuk Modal CRUD
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editData, setEditData] = useState(null);

    // State untuk Modal WiFi
    const [isWifiModalOpen, setIsWifiModalOpen] = useState(false);
    const [wifiTargetGateway, setWifiTargetGateway] = useState(null);

    const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/gateways`;

    const fetchGateways = useCallback(async () => {
        try {
            const response = await fetch(API_URL);
            
            if (!response.ok) {
                throw new Error(`Server Error: ${response.status}`);
            }

            const result = await response.json();

            if (result.success) {
                setGateways(result.data || []);
                setStats(result.stats || { total: 0, online: 0, offline: 0 });
            }
        } catch (error) {
            console.error("Gagal mengambil data gateway:", error);
        }
    }, [API_URL]);

    useEffect(() => {
        fetchGateways();
        const interval = setInterval(fetchGateways, 10000);
        return () => clearInterval(interval);
    }, [fetchGateways]);

    // Handlers untuk Modal CRUD
    const handleOpenAdd = () => {
        setEditData(null);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (gw) => {
        setEditData(gw);
        setIsModalOpen(true);
    };

    // Handler untuk Modal WiFi
    const handleOpenWifiConfig = (gw) => {
        setWifiTargetGateway(gw);
        setIsWifiModalOpen(true);
    };

    const handleSaveGateway = async (formData) => {
        const method = editData ? 'PUT' : 'POST';
        const url = editData ? `${API_URL}/${editData.id}` : API_URL;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.success) {
                setIsModalOpen(false);
                fetchGateways();
            } else {
                alert(`Gagal: ${result.message}`);
            }
        } catch (error) {
            console.error("Save error:", error);
            alert("Terjadi kesalahan saat menghubungi server. Pastikan Backend berjalan.");
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Apakah Anda yakin ingin menghapus gateway ini?")) {
            try {
                const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
                const result = await response.json();
                if (result.success) {
                    fetchGateways();
                } else {
                    alert("Gagal menghapus: " + result.message);
                }
            } catch (error) {
                console.error("Delete error:", error);
            }
        }
    };

    return (
        <div className="gateway-container animate-fade-in">
            
            {/* =========================================
                HEADER HALAMAN
                ========================================= */}
            <div className="header-section">
                <div>
                    <h2 className="page-title">Gateways Management</h2>
                    <p className="page-subtitle">Manage and monitor all your gateway devices</p>
                </div>
                <button className="btn-neu-action btn-blue" onClick={handleOpenAdd}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    ADD NEW GATEWAY
                </button>
            </div>

            {/* =========================================
                KARTU STATISTIK - NEUMORPHISM
                ========================================= */}
            <div className="stats-cards-container">
                <div className="stat-card neu-outset">
                    <div className="stat-info">
                        <span className="stat-title">TOTAL GATEWAYS</span>
                        <span className="stat-value">{stats.total}</span>
                    </div>
                    <div className="stat-icon neu-inset icon-blue">
                        <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>
                    </div>
                </div>
                
                <div className="stat-card neu-outset">
                    <div className="stat-info">
                        <span className="stat-title" style={{ color: '#10b981' }}>ONLINE GATEWAYS</span>
                        <span className="stat-value">{stats.online}</span>
                    </div>
                    <div className="stat-icon neu-inset icon-green">
                        <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                    </div>
                </div>
                
                <div className="stat-card neu-outset">
                    <div className="stat-info">
                        <span className="stat-title" style={{ color: '#ef4444' }}>OFFLINE GATEWAYS</span>
                        <span className="stat-value">{stats.offline}</span>
                    </div>
                    <div className="stat-icon neu-inset icon-red">
                        <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                    </div>
                </div>
            </div>

            {/* =========================================
                TABEL GATEWAYS
                ========================================= */}
            <div className="registry-table-container neu-outset">
                
                <div className="neu-table-header">
                    <div className="header-title-section">
                        <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                        </div>
                        <h3 className="filter-section-title">ALL GATEWAYS REGISTRY</h3>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="gateway-table neu-table">
                        <thead>
                            <tr>
                                <th>NAME</th>
                                <th className="center-align">MAC ADDRESS</th>
                                <th className="center-align">MODEL</th>
                                <th className="center-align">ROOM</th>
                                <th className="center-align">STATUS</th>
                                <th className="center-align">ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {gateways.length > 0 ? (
                                gateways.map(gw => (
                                    <tr key={gw.id} className="row-animate">
                                        <td><strong className="font-bold-dark">{gw.name}</strong></td>
                                        <td className="center-align"><span className="mac-badge-oval">{gw.mac_address}</span></td>
                                        <td className="center-align">{gw.model}</td>
                                        <td className="center-align">
                                            {gw.room_name ? <span className="room-badge">{gw.room_name}</span> : <span className="no-tag-text">Not Assigned</span>}
                                        </td>
                                        <td className="center-align">
                                            <span className={`status-pill ${gw.status && gw.status.toLowerCase() === 'online' ? 'online' : 'offline'}`}>
                                                {gw.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="center-align">
                                            <div className="action-buttons-group">
                                                
                                                {/* TOMBOL UPDATE WIFI */}
                                                <button 
                                                    className="btn-mini-action" 
                                                    style={{ color: '#10b981' }} 
                                                    onClick={() => handleOpenWifiConfig(gw)} 
                                                    title="Update WiFi"
                                                >
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M5 12.55a11 11 0 0 1 14.08 0"></path>
                                                        <path d="M1.42 9a16 16 0 0 1 21.16 0"></path>
                                                        <path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path>
                                                        <line x1="12" y1="20" x2="12.01" y2="20"></line>
                                                    </svg>
                                                </button>

                                                {/* TOMBOL EDIT */}
                                                <button className="btn-mini-action btn-mini-blue" onClick={() => handleOpenEdit(gw)} title="Edit">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                                                </button>

                                                {/* TOMBOL DELETE */}
                                                <button className="btn-mini-action btn-mini-red" onClick={() => handleDelete(gw.id)} title="Delete">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="center-align font-bold-dark">
                                        No gateways found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal CRUD Gateway (Bawaan) */}
            <GatewayModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveGateway}
                editData={editData}
            />

            {/* Modal Konfigurasi WiFi Gateway (Baru) */}
            <GatewayWiFiModal 
                isOpen={isWifiModalOpen}
                onClose={() => setIsWifiModalOpen(false)}
                targetGateway={wifiTargetGateway}
            />
        </div>
    );
};

export default GatewayManagement;