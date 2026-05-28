import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './CurrentPositions.css';

const CurrentPositions = () => {
  const [positions, setPositions] = useState([]);
  const [now, setNow] = useState(new Date());

  // Hook untuk menjalankan timer setiap detik agar durasi berjalan real-time
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchPositions = () => {
      // Frontend memanggil API Backend, bukan memanggil Database langsung
      axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/current-positions`)
        .then(res => setPositions(res.data))
        .catch(err => console.error("Error fetching positions:", err));
    };

    fetchPositions();
    const interval = setInterval(fetchPositions, 3000); 
    return () => clearInterval(interval);
  }, []);

  const formatDuration = (startTime) => {
    const start = new Date(startTime);
    const diff = Math.floor((now - start) / 1000); 

    if (diff < 0) return "00:00:00";

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = diff % 60;

    return [hours, minutes, seconds]
      .map(v => v < 10 ? "0" + v : v)
      .join(":");
  };

  return (
    <div className="positions-container neu-outset-container">
      {/* Header Neumorphic selaras dengan Header Peta */}
      <div className="positions-header">
        <div className="header-title-group">
          <span className="live-pulse-dot"></span>
          <h3>LIVE POSITIONS</h3>
        </div>
        <span className="tag-count-badge">{positions.length} ACTIVE</span>
      </div>

      {/* Area Daftar Tenggelam (Inset Ticker Track) */}
      <div className="positions-list neu-inset-track">
        {positions.length > 0 ? (
          positions.map((tag) => (
            <div key={tag.db_id} className="tag-card neu-plate">
              
              <div className="tag-info">
                <div className="tag-name-row">
                  <span className="tag-name">{tag.display_name}</span>
                  {tag.equipment_name && tag.equipment_name !== 'Unassigned' && (
                    <span className="equipment-badge-small">{tag.equipment_name}</span>
                  )}
                </div>
                <span className="tag-mac">ID: {tag.mac}</span> 
                
                <div className="status-duration-group">
                  <span className="tag-status">
                    <span className="status-dot"></span> Active Now
                  </span>
                  <span className="dwell-time-text">⏱ {formatDuration(tag.entered_at)}</span>
                </div>
              </div>

              <div className="tag-location">
                <span className="location-badge">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '4px'}}>
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  {tag.room_name}
                </span>
              </div>
              
            </div>
          ))
        ) : (
          <div className="no-data-plate">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity: 0.5, marginBottom: '10px'}}>
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <p>Tidak ada perangkat terdeteksi.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CurrentPositions;