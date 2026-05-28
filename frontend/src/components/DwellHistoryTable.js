import React, { useEffect, useState } from "react";
import "./DwellHistoryTable.css";

// [PERBAIKAN]: Menambahkan parameter prop "onUpdateTotal"
function DwellHistoryTable({ onUpdateTotal }) {
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ==========================================
  // STATE UNTUK FILTER
  // ==========================================
  const [filterEquipment, setFilterEquipment] = useState("");
  const [filterRoom, setFilterRoom] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    equipment: "",
    room: "",
    dateFrom: "",
    dateTo: ""
  });

  // ==========================================
  // FETCH DATA
  // ==========================================
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/analytics/history`);
        const data = await response.json();
        
        const sortedData = data.sort((a, b) => new Date(b.entered_at) - new Date(a.entered_at));
        setHistory(sortedData);
        setLoading(false);
      } catch (err) {
        console.error("Gagal mengambil riwayat:", err);
        setLoading(false);
      }
    };

    fetchHistory();
    const interval = setInterval(fetchHistory, 5000);
    return () => clearInterval(interval);
  }, []);

  // ==========================================
  // MENDAPATKAN OPSI DROPDOWN (UNIQUE)
  // ==========================================
  const uniqueEquipment = [...new Set(history.map(item => item.equipment_name).filter(Boolean))];
  const uniqueRooms = [...new Set(history.map(item => item.room_name).filter(Boolean))];

  // ==========================================
  // LOGIKA MENERAPKAN FILTER
  // ==========================================
  useEffect(() => {
    let temp = history;

    if (appliedFilters.equipment) {
      temp = temp.filter(item => item.equipment_name === appliedFilters.equipment);
    }
    if (appliedFilters.room) {
      temp = temp.filter(item => item.room_name === appliedFilters.room);
    }
    if (appliedFilters.dateFrom) {
      const fromTime = new Date(appliedFilters.dateFrom).getTime();
      temp = temp.filter(item => new Date(item.entered_at).getTime() >= fromTime);
    }
    if (appliedFilters.dateTo) {
      const toDate = new Date(appliedFilters.dateTo);
      toDate.setHours(23, 59, 59, 999); 
      temp = temp.filter(item => new Date(item.entered_at).getTime() <= toDate.getTime());
    }

    setFilteredHistory(temp);

    // [FITUR BARU]: Mengirimkan jumlah data yang sudah difilter ke halaman utama
    if (onUpdateTotal) {
      onUpdateTotal(temp.length);
    }
  }, [history, appliedFilters, onUpdateTotal]); 

  const handleApplyFilter = () => {
    setAppliedFilters({
      equipment: filterEquipment,
      room: filterRoom,
      dateFrom: filterDateFrom,
      dateTo: filterDateTo
    });
    setCurrentPage(1); 
  };

  const handleResetFilter = () => {
    setFilterEquipment("");
    setFilterRoom("");
    setFilterDateFrom("");
    setFilterDateTo("");
    setAppliedFilters({ equipment: "", room: "", dateFrom: "", dateTo: "" });
    setCurrentPage(1);
  };

  // ==========================================
  // FUNGSI BANTUAN FORMATTING
  // ==========================================
  const renderTwoRowDateTime = (dateString) => {
    if (!dateString) return "-";
    const d = new Date(dateString);
    const datePart = d.toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const timePart = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/:/g, '.');

    return (
      <div className="enter-time-container">
        <div className="date-line">{datePart}</div>
        <div className="time-line">{timePart}</div>
      </div>
    );
  };

  const formatExitTime = (dateString) => {
    if (!dateString) {
      return <span className="still-inside-badge-oval">Still Inside</span>;
    }
    return renderTwoRowDateTime(dateString);
  };

  const getDurationText = (totalSeconds) => {
    const secs = totalSeconds ? parseInt(totalSeconds, 10) : 0;
    const h = Math.floor(secs / 3600).toString().padStart(2, '0');
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const formatDurationBadge = (totalSeconds) => {
    return <span className="duration-badge-oval">{getDurationText(totalSeconds)}</span>;
  };

  // ==========================================
  // LOGIKA PERHITUNGAN SUMMARY CARDS 
  // ==========================================
  
  const totalSecondsUsed = filteredHistory.reduce((acc, curr) => acc + (Number(curr.duration_seconds) || 0), 0);
  const totalTimeUsedText = getDurationText(totalSecondsUsed);

  let maxDurationItem = null;
  let maxSeconds = 0;

  filteredHistory.forEach(item => {
    const secs = Number(item.duration_seconds) || 0;
    if (secs > maxSeconds) {
      maxSeconds = secs;
      maxDurationItem = item;
    }
  });

  const longestStayText = getDurationText(maxSeconds);
  const longestStayTagName = maxDurationItem ? (maxDurationItem.tag_name || `T${maxDurationItem.tag_id}`) : "-";
  const longestStayRoomName = maxDurationItem ? (maxDurationItem.room_name || `Room ${maxDurationItem.room_id}`) : "";

  const roomCounts = {};
  filteredHistory.forEach(item => {
    if (item.room_name) {
      roomCounts[item.room_name] = (roomCounts[item.room_name] || 0) + 1;
    }
  });
  
  let mostUsedRoomName = "-";
  let maxRoomVisits = 0;
  for (const [room, count] of Object.entries(roomCounts)) {
    if (count > maxRoomVisits) {
      maxRoomVisits = count;
      mostUsedRoomName = room;
    }
  }

  // ==========================================
  // LOGIKA PAGINATION & EXPORT
  // ==========================================
  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredHistory.slice(indexOfFirstItem, indexOfLastItem);

  const exportToCSV = () => {
    if (filteredHistory.length === 0) return alert("Tidak ada data untuk di-export!");
    const headers = ["EQUIPMENT NAME", "TAG NAME", "MAC ADDRESS", "ROOM", "ENTER TIME", "EXIT TIME", "DURATION", "LAST SEEN"];
    const csvRows = filteredHistory.map(row => {
      const exitTxt = row.exited_at ? new Date(row.exited_at).toLocaleString('id-ID') : "Still Inside";
      const durationTxt = getDurationText(row.duration_seconds); 
      return `"${row.equipment_name || "-"}","${row.tag_name || `T${row.tag_id}`}","${row.mac_address || "-"}","${row.room_name || `Room ${row.room_id}`}","${new Date(row.entered_at).toLocaleString('id-ID')}","${exitTxt}","${durationTxt}","${new Date(row.last_seen || row.entered_at).toLocaleString('id-ID')}"`;
    });
    
    const csvContent = [headers.join(","), ...csvRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Detailed_Reports_${new Date().getTime()}.csv`;
    link.click();
  };

  return (
    <div className="dwell-history-wrapper">
      
      {/* =========================================
          KARTU SUMMARY
          ========================================= */}
      <div className="summary-cards-container">
        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">TOTAL TIME USED</span>
            <span className="stat-value">{totalTimeUsedText}</span>
          </div>
          <div className="stat-icon neu-inset icon-blue">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          </div>
        </div>

        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">MOST USED ROOM</span>
            <span className="stat-value">{mostUsedRoomName}</span>
            <span className="stat-subtext" style={{ color: '#10b981' }}>⭐ {maxRoomVisits} total visits</span>
          </div>
          <div className="stat-icon neu-inset icon-green">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"></path><path d="M9 21V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v16"></path><path d="M14 12h.01"></path></svg>
          </div>
        </div>

        <div className="stat-card neu-outset">
          <div className="stat-info">
            <span className="stat-title">LONGEST STAY</span>
            <span className="stat-value">{longestStayText}</span>
            {maxDurationItem && (
              <span className="stat-subtext" style={{ color: '#ef4444' }}>🏷️ {longestStayTagName} (in {longestStayRoomName})</span>
            )}
          </div>
          <div className="stat-icon neu-inset icon-red">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
          </div>
        </div>
      </div>

      {/* =========================================
          KARTU 1: FILTER OPTIONS
          ========================================= */}
      <div className="filter-card neu-outset">
        <div className="filter-header">
          <div className="filter-icon-inset">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6' }}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
          </div>
          <h2 className="filter-section-title">DATA FILTERING</h2>
        </div>
        
        <div className="filter-controls-wrapper">
          <div className="filter-group">
            <label>Equipment Name</label>
            <select className="neu-inset-input" value={filterEquipment} onChange={(e) => setFilterEquipment(e.target.value)}>
              <option value="">All Equipment</option>
              {uniqueEquipment.map((eq, idx) => (
                <option key={idx} value={eq}>{eq}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Room Target</label>
            <select className="neu-inset-input" value={filterRoom} onChange={(e) => setFilterRoom(e.target.value)}>
              <option value="">All Rooms</option>
              {uniqueRooms.map((room, idx) => (
                <option key={idx} value={room}>{room}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Date From</label>
            <input className="neu-inset-input" type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          </div>

          <div className="filter-group">
            <label>Date To</label>
            <input className="neu-inset-input" type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          </div>

          <div className="filter-actions">
            <button className="btn-neu-action btn-blue" onClick={handleApplyFilter}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              APPLY
            </button>
            <button className="btn-neu-action btn-red" onClick={handleResetFilter}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"></polyline><polyline points="23 20 23 14 17 14"></polyline><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"></path></svg>
              RESET
            </button>
          </div>
        </div>
      </div>

      {/* =========================================
          KARTU 2: TABEL DETAILED REPORTS - FLOATING ROWS
          ========================================= */}
      <div className="history-table-container neu-outset">
        
        <div className="neu-table-header">
          <div className="header-title-section">
            <div className="filter-icon-inset" style={{ marginRight: '12px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#10b981' }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            </div>
            <h3 className="filter-section-title">DETAILED REPORTS</h3>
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
                <th className="center-align">EQUIPMENT NAME</th>
                <th>TAG NAME</th>
                <th className="center-align">MAC ADDRESS</th>
                <th className="center-align">ROOM</th>
                <th className="center-align">ENTER TIME</th>
                <th className="center-align">EXIT TIME</th>
                <th className="center-align">DURATION</th>
                <th className="center-align">LAST SEEN</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center">Memuat data...</td></tr>
              ) : currentItems.length > 0 ? (
                currentItems.map((row, index) => (
                  <tr key={index}>
                    <td className="center-align"><strong>{row.equipment_name || "-"}</strong></td>
                    <td><strong>{row.tag_name || `T${row.tag_id}`}</strong></td>
                    {/* BADGE SAMA SEKALI TIDAK DIUBAH */}
                    <td className="center-align">
                      <span className="mac-badge-oval">{row.mac_address || "-"}</span>
                    </td>
                    <td className="center-align">
                      <span className="room-badge">{row.room_name || `Room ${row.room_id}`}</span>
                    </td>
                    <td className="center-align">{renderTwoRowDateTime(row.entered_at)}</td>
                    <td className="center-align">{formatExitTime(row.exited_at)}</td>
                    <td className="center-align">{formatDurationBadge(row.duration_seconds)}</td>
                    <td className="center-align">{renderTwoRowDateTime(row.last_seen || row.exited_at || row.entered_at)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="8" className="text-center">Tidak ada data yang sesuai dengan filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination-controls neu-pagination">
          <button className="btn-neu-action" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>PREV</button>
          <span>PAGE {currentPage} OF {totalPages}</span>
          <button className="btn-neu-action" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>NEXT</button>
        </div>
      </div>
      
    </div>
  );
}

export default DwellHistoryTable;