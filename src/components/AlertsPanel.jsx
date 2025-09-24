import React from 'react';
import './AlertsPanel.css';

const AlertsPanel = ({ alerts }) => {
  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return '🚨';
      case 'major': return '⚠️';
      case 'minor': return 'ℹ️';
      default: return 'ℹ️';
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#ef4444';
      case 'major': return '#f59e0b';
      case 'minor': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  return (
    <div className="alerts-panel">
      <h2 className="panel-title">Traffic Alerts & Predictions</h2>
      
      {alerts.length === 0 ? (
        <div className="no-alerts">
          <div className="no-alerts-icon">✅</div>
          <p>No congestion alerts at this time</p>
          <span className="no-alerts-subtitle">All intersections operating normally</span>
        </div>
      ) : (
        <div className="alerts-list">
          {alerts.map((alert, index) => (
            <div key={index} className={`alert-item ${alert.severity}`}>
              <div className="alert-header">
                <div className="alert-icon">
                  {getSeverityIcon(alert.severity)}
                </div>
                <div className="alert-content">
                  <h3 className="alert-title">{alert.title}</h3>
                  <p className="alert-description">{alert.description}</p>
                </div>
                <div 
                  className="alert-severity"
                  style={{ backgroundColor: getSeverityColor(alert.severity) }}
                >
                  {alert.severity.toUpperCase()}
                </div>
              </div>
              
              <div className="alert-details">
                <div className="alert-detail">
                  <span className="detail-label">Location:</span>
                  <span className="detail-value">{alert.location}</span>
                </div>
                <div className="alert-detail">
                  <span className="detail-label">Predicted Time:</span>
                  <span className="detail-value">{alert.predictedTime}</span>
                </div>
                <div className="alert-detail">
                  <span className="detail-label">Current Wait:</span>
                  <span className="detail-value">{alert.currentWait}</span>
                </div>
              </div>
              
              <div className="alert-actions">
                <button className="action-button primary">
                  View Details
                </button>
                <button className="action-button secondary">
                  Optimize Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlertsPanel;
