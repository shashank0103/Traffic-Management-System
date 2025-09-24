import React from 'react';
import './MetricsPanel.css';

const MetricsPanel = ({ metrics }) => {
  const { commuteReduction, busiestStreet, calmestStreet, congestionTrend } = metrics;

  return (
    <div className="metrics-panel">
      <h2 className="panel-title">Performance Metrics</h2>
      
      <div className="metrics-grid">
        <div className="metric-card primary">
          <div className="metric-icon">⏱️</div>
          <div className="metric-content">
            <h3>Commute Time Reduction</h3>
            <div className="metric-value">{commuteReduction}%</div>
            <p className="metric-description">Average improvement vs traditional signals</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🚗</div>
          <div className="metric-content">
            <h3>Busiest Street</h3>
            <div className="metric-value">{busiestStreet.name}</div>
            <p className="metric-description">{busiestStreet.vehicles}/min</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🛣️</div>
          <div className="metric-content">
            <h3>Calmest Street</h3>
            <div className="metric-value">{calmestStreet.name}</div>
            <p className="metric-description">{calmestStreet.vehicles}/min</p>
          </div>
        </div>
      </div>

      <div className="trend-section">
        <h3>Congestion Trend (24h)</h3>
        <div className="trend-chart">
          {congestionTrend.map((point, index) => (
            <div 
              key={index}
              className="trend-bar"
              style={{ 
                height: `${point.level}%`,
                backgroundColor: point.level > 70 ? '#ef4444' : point.level > 40 ? '#f59e0b' : '#4ade80'
              }}
              title={`${point.time}: ${point.level}% congestion`}
            />
          ))}
        </div>
        <div className="trend-labels">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
          <span>12 AM</span>
        </div>
      </div>
    </div>
  );
};

export default MetricsPanel;
