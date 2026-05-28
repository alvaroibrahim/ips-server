import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SummaryCards.css';

const SummaryCards = () => {
  // LOGIKA BACKEND & POLLING (AMAN & DIPERTAHANKAN)
  const [stats, setStats] = useState({
    totalTags: 0, activeTags: 0, inactiveTags: 0,
    totalGateways: 0, onlineGateways: 0, offlineGateways: 0
  });

  useEffect(() => {
    const fetchStats = () => {
      axios.get(`${process.env.REACT_APP_API_URL}/api/analytics/summary`)
        .then(res => setStats(res.data))
        .catch(err => console.error("Error fetching stats:", err));
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000); 
    return () => clearInterval(interval);
  }, []);

  // DESAIN UI BARU: NEUMORPHISM / SOFT UI
  const cardsData = [
    {
      id: 1,
      title: "TOTAL TAGS",
      value: stats.totalTags,
      colorClass: "blue",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
          <line x1="7" y1="7" x2="7.01" y2="7"></line>
        </svg>
      )
    },
    {
      id: 2,
      title: "ACTIVE TAGS",
      value: stats.activeTags,
      colorClass: "green",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
        </svg>
      )
    },
    {
      id: 3,
      title: "INACTIVE TAGS",
      value: stats.inactiveTags,
      colorClass: "red",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
      )
    },
    {
      id: 4,
      title: "TOTAL GATEWAYS",
      value: stats.totalGateways,
      colorClass: "blue",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect>
          <rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
          <line x1="6" y1="6" x2="6.01" y2="6"></line>
          <line x1="6" y1="18" x2="6.01" y2="18"></line>
        </svg>
      )
    },
    {
      id: 5,
      title: "ONLINE GATEWAYS",
      value: stats.onlineGateways,
      colorClass: "green",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.55a11 11 0 0 1 14.08 0"></path>
          <path d="M1.42 9a16 16 0 0 1 21.16 0"></path>
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path>
          <line x1="12" y1="20" x2="12.01" y2="20"></line>
        </svg>
      )
    },
    {
      id: 6,
      title: "OFFLINE GATEWAYS",
      value: stats.offlineGateways,
      colorClass: "red",
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
          <line x1="12" y1="9" x2="12" y2="13"></line>
          <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
      )
    }
  ];

  return (
    <div className="summary-cards-container neumorphism">
      {cardsData.map((card) => (
        <div className="summary-card neu-outset" key={card.id}>
          
          <div className="card-content">
            <div className="card-info">
              <h4 className="card-title">{card.title}</h4>
              <h2 className="card-value">{card.value}</h2>
            </div>
            {/* Kotak Ikon dengan bayangan tertekan ke dalam (inset) */}
            <div className={`card-icon-box neu-inset icon-${card.colorClass}`}>
              {card.icon}
            </div>
          </div>

        </div>
      ))}
    </div>
  );
};

export default SummaryCards;