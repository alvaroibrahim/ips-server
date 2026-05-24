import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

// [BARU] Menangkap props user dan onLogout
const Sidebar = ({ isCollapsed, toggleSidebar, user, onLogout }) => {
  // Mengecek apakah yang login adalah admin
  const isAdmin = user && user.role === 'admin';

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      
      {/* Tombol Melayang untuk melipat/membuka sidebar */}
      <button className="sidebar-toggle-btn" onClick={toggleSidebar} title="Toggle Sidebar">
        <svg 
          className="toggle-icon" 
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        >
          {/* Ikon panah akan diputar otomatis oleh CSS */}
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      {/* Brand & Logo Area */}
      <div className="sidebar-brand">
        <div className="brand-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
          </svg>
        </div>
        <div className="brand-text">
          <h2>InTrackSystem</h2>
          <p>by AeroLocus</p>
        </div>
      </div>

      {/* Navigation Menu */}
      <div className="sidebar-menu">
        <span className="menu-label">MAIN MENU</span>
        
        <NavLink to="/" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"} end>
          <span className="menu-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          </span>
          <span className="menu-text">Dashboard</span>
        </NavLink>
        
        {/* [BARU] Analytics hanya untuk Admin */}
        {isAdmin && (
          <NavLink to="/analytics" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
            <span className="menu-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
            </span>
            <span className="menu-text">Analytics & Reports</span>
          </NavLink>
        )}
        
        <NavLink to="/logs" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
          <span className="menu-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </span>
          <span className="menu-text">Activity Logs</span>
        </NavLink>

        {/* [BARU] Smart Alerts hanya untuk Admin */}
        {isAdmin && (
          <NavLink to="/alerts" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"} style={({isActive}) => isActive ? { color: '#ef4444', backgroundColor: '#fef2f2' } : {}}>
            <span className="menu-icon" style={{ color: '#ef4444' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
            </span>
            <span className="menu-text" style={{ fontWeight: '700' }}>Smart Alerts</span>
          </NavLink>
        )}

        {/* [BARU] Seluruh System Management disembunyikan dari Viewer */}
        {isAdmin && (
          <>
            <span className="menu-label" style={{ marginTop: '25px' }}>SYSTEM MANAGEMENT</span>

            <NavLink to="/equipment" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
              <span className="menu-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line>
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </span>
              <span className="menu-text">Equipment</span>
            </NavLink>

            <NavLink to="/rooms" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
              <span className="menu-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18"></path>
                  <path d="M9 21V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v16"></path>
                  <path d="M14 12h.01"></path>
                </svg>
              </span>
              <span className="menu-text">Rooms</span>
            </NavLink>

            <NavLink to="/gateways" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
              <span className="menu-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.55a11 11 0 0 1 14.08 0"></path>
                  <path d="M1.42 9a16 16 0 0 1 21.16 0"></path>
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path>
                  <line x1="12" y1="20" x2="12.01" y2="20"></line>
                </svg>
              </span>
              <span className="menu-text">Gateways</span>
            </NavLink>

            <NavLink to="/tags" className={({ isActive }) => isActive ? "menu-item active" : "menu-item"}>
              <span className="menu-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                  <line x1="7" y1="7" x2="7.01" y2="7"></line>
                </svg>
              </span>
              <span className="menu-text">Tags</span>
            </NavLink>
          </>
        )}

        {/* [BARU] Tombol Logout yang didorong ke paling bawah */}
        <div style={{ marginTop: 'auto', paddingTop: '15px' }}>
          <button 
            onClick={onLogout} 
            className="menu-item" 
            style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer', color: '#ef4444' }}
            title="Keluar dari sistem"
          >
            <span className="menu-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </span>
            <span className="menu-text">Logout</span>
          </button>
        </div>

      </div>
    </div>
  );
};

export default Sidebar;