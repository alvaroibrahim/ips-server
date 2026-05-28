import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import "./ActivityLogs.css";

const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [equipments, setEquipments] = useState([]); 
  const [chartData, setChartData] = useState([]);
  
  const [filters, setFilters] = useState({
    equipment: "",
    room: "",
    dateFrom: "",
    dateTo: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [logsPerPage] = useState(10);

  const API_BASE_URL = `${process.env.REACT_APP_API_URL}/api/analytics`;

  const fetchRooms = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/rooms`);
      if (res.data && Array.isArray(res.data)) setRooms(res.data);
    } catch (err) { console.error("Gagal mengambil data ruangan:", err); }
  }, [API_BASE_URL]);

  const fetchEquipments = useCallback(async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/equipment`);
      if (res.data && Array.isArray(res.data)) {
        const taggedEquipment = res.data.filter(eq => eq.tag_id !== null);
        setEquipments(taggedEquipment);
      }
    } catch (err) { console.error("Gagal mengambil data equipment:", err); }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/activity-logs`, { params: filters });
      const data = res.data || [];
      setLogs(data);
      
      const formattedData = [...data]
        .slice(0, 20)
        .reverse()
        .map((log, index) => ({
          // [BUG FIX]: Kunci unik gabungan waktu & index agar grafik Recharts tidak melompat
          uniqueKey: `${new Date(log.timestamp).getTime()}_${index}`,
          // Waktu yang diformat rapi untuk ditampilkan di layar
          displayTime: new Date(log.timestamp).toLocaleTimeString('id-ID', { 
            hour: '2-digit', minute: '2-digit', second: '2-digit' 
          }),
          rssi: log.signal,
          tag: log.tag_name || "Unknown"
        }));
      setChartData(formattedData);
    } catch (err) { console.error("Gagal mengambil logs:", err); }
  }, [API_BASE_URL, filters]);

  useEffect(() => {
    fetchRooms();
    fetchEquipments(); 
    fetchLogs();
    const interval = setInterval(() => { fetchLogs(); }, 3000); 
    return () => clearInterval(interval);
  }, [fetchRooms, fetchEquipments, fetchLogs]);

  const handleFilter = (e) => {
    e.preventDefault();
    setCurrentPage(1); 
    fetchLogs();
  };

  const getSignalClass = (rssi) => {
    if (rssi >= -70) return "signal-good";
    if (rssi >= -85) return "signal-medium";
    return "signal-bad";
  };

  // =========================================
  // FUNGSI EXPORT KE CSV (EXCEL)
  // =========================================
  const exportToCSV = () => {
    if (logs.length === 0) {
      alert("Tidak ada data untuk di-export!");
      return;
    }

    const headers = ["TIMESTAMP", "EQUIPMENT", "ROOM", "TAG NAME", "TAG MAC", "SIGNAL (dBm)"];

    const csvRows = logs.map(log => {
      const timestamp = new Date(log.timestamp).toLocaleString('id-ID').replace(/,/g, ''); 
      const equipment = log.equipment || "-";
      const room = log.room || "-";
      const tagName = log.tag_name || "-";
      const tagMac = log.tag_mac || "-";
      const signal = log.signal || "";

      return `"${timestamp}","${equipment}","${room}","${tagName}","${tagMac}","${signal}"`;
    });

    const csvContent = [headers.join(","), ...csvRows].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Export_Logs_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const indexOfLastLog = currentPage * logsPerPage;
  const indexOfFirstLog = indexOfLastLog - logsPerPage;
  const currentLogs = logs.slice(indexOfFirstLog, indexOfLastLog);
  const totalPages = Math.ceil(logs.length / logsPerPage);

  return (
    <div className="logs-container animate-fade-in">
      
      {/* Header Halaman */}
      <div className="analytics-header-container">
        <h2 className="analytics-page-title">Activity Logs & Signal Trends</h2>
      </div>
      
      {/* =========================================
          KARTU GRAFIK SIGNAL - NEUMORPHISM
          ========================================= */}
      <div className="chart-card neu-outset">
        <div className="neu-table-header" style={{ marginBottom: '15px' }}>
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#1e90ff' }}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            </div>
            <h3 className="filter-section-title">LIVE SIGNAL STRENGTH (RSSI)</h3>
          </div>
        </div>
        
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dce1f0" />
              
              {/* [BUG FIX]: Menggunakan uniqueKey sebagai dasar sumbu X */}
              <XAxis 
                dataKey="uniqueKey" 
                tickFormatter={(value, index) => {
                  if (chartData[index]) return chartData[index].displayTime;
                  return value;
                }}
                fontSize={12} 
                tick={{fill: '#8292a6'}} 
              />
              
              <YAxis domain={[-100, -30]} fontSize={12} tick={{fill: '#8292a6'}} unit="dBm" />
              
              <Tooltip 
                labelFormatter={(value, payload) => {
                  if (payload && payload.length > 0 && payload[0].payload) {
                    return payload[0].payload.displayTime;
                  }
                  return value;
                }}
                contentStyle={{ backgroundColor: '#f4f7fe', borderRadius: '12px', border: 'none', boxShadow: '6px 6px 12px #dce1f0, -6px -6px 12px #ffffff', color: '#2d3748', fontWeight: 'bold' }} 
              />
              
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px', fontWeight: '600' }}/>
              <Line type="monotone" dataKey="rssi" name="Signal Strength" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 6, fill: '#ef4444' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* =========================================
          KARTU FILTER - NEUMORPHISM
          ========================================= */}
      <div className="filter-card neu-outset">
        <div className="filter-header">
          <div className="filter-icon-inset">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
          </div>
          <h2 className="filter-section-title">DATA FILTERING</h2>
        </div>

        <form onSubmit={handleFilter} className="filter-controls-wrapper">
          <div className="filter-group">
            <label>Equipment Target</label>
            <select className="neu-inset-input forced-select" value={filters.equipment} onChange={(e) => setFilters({...filters, equipment: e.target.value})}>
              <option value="">All Equipment...</option>
              {equipments.map((eq) => {
                const eqFullName = `[${eq.code}] ${eq.name}`;
                return (
                  <option key={eq.id} value={eq.tag_mac}>
                    {eqFullName} (MAC: {eq.tag_mac})
                  </option>
                );
              })}
            </select>
          </div>
          
          <div className="filter-group">
            <label>Room Area</label>
            <select className="neu-inset-input forced-select" value={filters.room} onChange={(e) => setFilters({...filters, room: e.target.value})}>
              <option value="">All Rooms...</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name || `Room ${r.id}`} 
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Date From</label>
            <input type="date" className="neu-inset-input" value={filters.dateFrom} onChange={(e) => setFilters({...filters, dateFrom: e.target.value})} />
          </div>

          <div className="filter-group">
            <label>Date To</label>
            <input type="date" className="neu-inset-input" value={filters.dateTo} onChange={(e) => setFilters({...filters, dateTo: e.target.value})} />
          </div>

          <div className="filter-actions">
            <button type="submit" className="btn-neu-action btn-blue">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              FILTER LOGS
            </button>
          </div>
        </form>
      </div>

      {/* =========================================
          KARTU TABEL - FLOATING ROWS NEUMORPHISM
          ========================================= */}
      <div className="table-card history-table-container neu-outset">
        
        <div className="neu-table-header">
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#10b981' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            </div>
            <h3 className="filter-section-title">MOVEMENT HISTORY</h3>
          </div>
          
          <div className="header-actions-section">
            <button className="btn-neu-action btn-green" onClick={exportToCSV}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              EXPORT DATA
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="custom-history-table neu-table">
            <thead>
              <tr>
                <th className="center-align">TIMESTAMP</th>
                <th>EQUIPMENT</th>
                <th className="center-align">ROOM</th>
                <th>TAG NAME</th>
                <th className="center-align">TAG MAC</th>
                <th className="center-align">SIGNAL</th>
              </tr>
            </thead>
            <tbody>
              {currentLogs.length > 0 ? (
                currentLogs.map((log, index) => (
                  <tr key={index} className="row-animate">
                    <td className="center-align font-bold-dark">{new Date(log.timestamp).toLocaleString('id-ID')}</td>
                    <td><strong style={{ color: '#2d3748' }}>{log.equipment || "-"}</strong></td>
                    <td className="center-align"><span className="room-badge">{log.room}</span></td>
                    <td><strong>{log.tag_name}</strong></td>
                    <td className="center-align"><span className="mac-badge-oval">{log.tag_mac}</span></td>
                    <td className="center-align"><span className={`signal-badge ${getSignalClass(log.signal)}`}>{log.signal} dBm</span></td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="6" className="text-center font-bold-dark">Data tidak ditemukan...</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {logs.length > 0 && (
          <div className="pagination-controls neu-pagination">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="btn-neu-action"
            >
              PREVIOUS
            </button>
            <span>HALAMAN {currentPage} DARI {totalPages}</span>
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="btn-neu-action"
            >
              NEXT
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default ActivityLogs;