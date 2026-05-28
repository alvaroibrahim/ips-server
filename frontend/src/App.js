import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { BrowserRouter as Router, Routes, Route, useNavigate, Navigate } from "react-router-dom";
import './App.css';

// Import Komponen Navigasi 
import Sidebar from "./components/Sidebar";
import Login from "./components/Login"; // [BARU] Import Halaman Login

// Import Halaman & Komponen
import Map2D from "./components/Map2D";
import SummaryCards from "./components/SummaryCards";
import CurrentPositions from "./components/CurrentPositions";
import RoomManagement from "./components/RoomManagement";
import GatewayManagement from "./components/GatewayManagement";
import TagManagement from "./components/TagManagement";
import EquipmentManagement from "./components/EquipmentManagement";
import ActivityLogs from "./components/ActivityLogs";
import AnalyticsReports from "./components/AnalyticsReports";
import SmartAlerts from "./components/SmartAlerts";

// Komponen Isi Aplikasi 
function AppContent() {
  const navigate = useNavigate();
  const [isMapSelectionActive, setIsMapSelectionActive] = useState(false);
  const fileInputRef = useRef(null);
  
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // --- [BARU] STATE AUTENTIKASI ---
  const [user, setUser] = useState(null);

  // Cek apakah user sudah login sebelumnya saat aplikasi dimuat
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    navigate("/");
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    navigate("/");
  };
  // --------------------------------

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  const startAddRoomProcess = () => {
    navigate("/"); 
    setIsMapSelectionActive(true); 
  };

  const handleMapUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('mapImage', file);

    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/map/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Peta 2D berhasil diperbarui!');
      window.location.reload(); 
    } catch (error) {
      alert('Gagal mengunggah peta. Pastikan server backend berjalan.');
      console.error(error);
    }
  };

  // [BARU] JIKA BELUM LOGIN: Cegah akses dan tampilkan Halaman Login
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-layout">
      {/* SIDEBAR KIRI - [BARU] Mengirim data user dan fungsi logout */}
      <Sidebar 
        isCollapsed={isSidebarCollapsed} 
        toggleSidebar={toggleSidebar} 
        user={user}
        onLogout={handleLogout}
      />

      {/* AREA KONTEN KANAN */}
      <div className={`main-content ${isSidebarCollapsed ? "collapsed" : ""}`}>
        <Routes>
          <Route path="/" element={
            <div style={{ animation: "fadeIn 0.4s ease-in" }}>
              <SummaryCards />

              <div style={{ display: "flex", gap: "30px", marginBottom: "30px", marginTop: "10px", alignItems: "flex-start" }}>
                
                {/* --- PEMBUNGKUS LUAR: NEUMORPHISM TIMBUL --- */}
                <div style={{ 
                  flex: "2", 
                  backgroundColor: "#f4f7fe", 
                  padding: "25px", 
                  borderRadius: "20px", 
                  boxShadow: "8px 8px 16px #dce1f0, -8px -8px 16px #ffffff",
                  display: "flex", flexDirection: "column",
                  minWidth: "min-content",
                  transition: "all 0.3s ease"
                }}>
                  {/* HEADER PETA */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "15px", marginBottom: "20px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                       {/* Indikator "Live" berkedip lembut */}
                       <span style={{
                         display: "inline-block", width: "10px", height: "10px", backgroundColor: "#3b82f6", 
                         borderRadius: "50%", boxShadow: "0 0 10px rgba(59,130,246,0.5)",
                         animation: "pulse 1.5s infinite alternate"
                       }}></span>
                       <h3 style={{ margin: 0, color: "#2d3748", fontSize: "16px", letterSpacing: "0.5px" }}>ACTIVE RADAR TRACKING</h3>
                    </div>
                    
                    {/* [BARU] TOMBOL UPLOAD TIMBUL HANYA UNTUK ADMIN */}
                    {user.role === 'admin' && (
                      <div>
                        <input 
                          type="file" ref={fileInputRef} onChange={handleFileChange} 
                          accept="image/png, image/jpeg, image/jpg" style={{ display: 'none' }} 
                        />
                        <button 
                          onClick={handleMapUploadClick} 
                          style={{
                            background: '#f4f7fe', color: '#3b82f6', border: 'none', 
                            padding: '8px 16px', borderRadius: '10px', fontWeight: '700', 
                            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px',
                            fontSize: '13px', transition: '0.2s',
                            boxShadow: "4px 4px 8px #dce1f0, -4px -4px 8px #ffffff"
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.boxShadow = "inset 4px 4px 8px #dce1f0, inset -4px -4px 8px #ffffff";
                            e.currentTarget.style.color = "#2563eb";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.boxShadow = "4px 4px 8px #dce1f0, -4px -4px 8px #ffffff";
                            e.currentTarget.style.color = "#3b82f6";
                          }}
                        >
                          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                          Perbarui Denah
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {/* KOMPONEN PETA */}
                  <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
                    <Map2D externalSelectionMode={isMapSelectionActive} setExternalSelectionMode={setIsMapSelectionActive} />
                  </div>
                </div>

                {/* Kolom Daftar Posisi Tag */}
                <div style={{ flex: "1", minWidth: "300px" }}>
                  <CurrentPositions />
                </div>
              </div>
            </div>
          } />

          {/* RUTE UMUM (ADMIN & VIEWER) */}
          <Route path="/logs" element={<div style={{ animation: "fadeIn 0.5s" }}><ActivityLogs /></div>} />

          {/* [BARU] RUTE KHUSUS ADMIN (Jika Viewer memaksa masuk via URL, dikembalikan ke Beranda) */}
          <Route path="/analytics" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><AnalyticsReports /></div> : <Navigate to="/" />} />
          <Route path="/equipment" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><EquipmentManagement /></div> : <Navigate to="/" />} />
          <Route path="/rooms" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><RoomManagement onTriggerAddRoom={startAddRoomProcess} /></div> : <Navigate to="/" />} />
          <Route path="/gateways" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><GatewayManagement /></div> : <Navigate to="/" />} />
          <Route path="/tags" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><TagManagement /></div> : <Navigate to="/" />} />
          <Route path="/alerts" element={user.role === 'admin' ? <div style={{ animation: "fadeIn 0.5s" }}><SmartAlerts /></div> : <Navigate to="/" />} />
        </Routes>

        <footer style={{ marginTop: "50px", textAlign: "center", color: "#94a3b8", fontSize: "13px", fontWeight: "600", paddingBottom: "20px" }}>
          &copy; 2026 InTrackSystem by AeroLocus - RTLS IoT Dashboard<br/>
          <span style={{ color: "#3b82f6", marginTop: "5px", display: "inline-block" }}>Login sebagai: {user.username} ({user.role.toUpperCase()})</span>
        </footer>

      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;