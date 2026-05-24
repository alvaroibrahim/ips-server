import React, { useState } from 'react';
import DwellHistoryTable from './DwellHistoryTable';
import './AnalyticsReports.css';

const AnalyticsReports = () => {
  // State untuk menyimpan total laporan yang didapat dari tabel
  const [totalReports, setTotalReports] = useState(0);

  return (
    <div className="analytics-page-wrapper">
      
      {/* Container header agar Judul dan Badge sejajar kiri-kanan */}
      <div className="analytics-header-container">
        <h2 className="analytics-page-title">Analytics & Reports</h2>
        
        {/* Badge Total Reports dengan desain Neumorphic Inset (Tenggelam) */}
        <div className="total-reports-badge neu-inset-badge">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#8292a6' }}>
            <line x1="8" y1="6" x2="21" y2="6"></line>
            <line x1="8" y1="12" x2="21" y2="12"></line>
            <line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line>
            <line x1="3" y1="12" x2="3.01" y2="12"></line>
            <line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
          TOTAL REPORTS: <span>{totalReports}</span>
        </div>
      </div>

      <div style={{ marginTop: '25px' }}>
        {/* Mengirimkan fungsi setTotalReports ke dalam tabel sebagai prop */}
        <DwellHistoryTable onUpdateTotal={setTotalReports} />
      </div>

    </div>
  );
};

export default AnalyticsReports;