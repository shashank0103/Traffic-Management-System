import React from 'react';
import './Header.css';

const Header = ({ systemStatus, lastUpdate }) => {
  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <h1 className="header-title">Smart Traffic Management System</h1>
          <p className="header-subtitle">AI-Optimized Traffic Control Dashboard</p>
        </div>
        <div className="header-right">
          <div className="status-indicator">
            <div className={`status-dot ${systemStatus}`}></div>
            <span className="status-text">
              System {systemStatus === 'online' ? 'Online' : 'Offline'}
            </span>
          </div>
          <div className="last-update">
            Last Update: {lastUpdate}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
