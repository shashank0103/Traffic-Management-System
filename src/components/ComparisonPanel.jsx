import React from 'react';
import './ComparisonPanel.css';

const ComparisonPanel = ({ comparisonData }) => {
  const { traditional, aiOptimized } = comparisonData;

  return (
    <div className="comparison-panel">
      <h2 className="panel-title">Simulation vs AI-Optimized Signals</h2>
      
      <div className="comparison-grid">
        <div className="comparison-card traditional">
          <div className="comparison-header">
            <h3>Traditional Fixed Signals</h3>
            <div className="comparison-badge traditional-badge">Fixed Timing</div>
          </div>
          
          <div className="comparison-metrics">
            <div className="metric-row">
              <span className="metric-label">Average Wait Time:</span>
              <span className="metric-value">{traditional.avgWaitTime}s</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Queue Length:</span>
              <span className="metric-value">{traditional.queueLength} vehicles</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Throughput:</span>
              <span className="metric-value">{traditional.throughput} vehicles/min</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Signal Cycle:</span>
              <span className="metric-value">{traditional.signalCycle}s</span>
            </div>
          </div>

          <div className="comparison-visual">
            <div className="visual-title">Traffic Flow</div>
            <div className="traffic-flow traditional-flow">
              {[...Array(8)].map((_, i) => (
                <div key={i} className={`traffic-dot traditional-dot delay-${i}`}></div>
              ))}
            </div>
          </div>
        </div>

        <div className="comparison-card ai-optimized">
          <div className="comparison-header">
            <h3>AI-Optimized Signals</h3>
            <div className="comparison-badge ai-badge">Dynamic Timing</div>
          </div>
          
          <div className="comparison-metrics">
            <div className="metric-row">
              <span className="metric-label">Average Wait Time:</span>
              <span className="metric-value optimized">{aiOptimized.avgWaitTime}s</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Queue Length:</span>
              <span className="metric-value optimized">{aiOptimized.queueLength} vehicles</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Throughput:</span>
              <span className="metric-value optimized">{aiOptimized.throughput} vehicles/min</span>
            </div>
            <div className="metric-row">
              <span className="metric-label">Signal Cycle:</span>
              <span className="metric-value optimized">{aiOptimized.signalCycle}s</span>
            </div>
          </div>

          <div className="comparison-visual">
            <div className="visual-title">Traffic Flow</div>
            <div className="traffic-flow ai-flow">
              {[...Array(8)].map((_, i) => (
                <div key={i} className={`traffic-dot ai-dot delay-${i}`}></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="improvement-summary">
        <h3>Performance Improvement</h3>
        <div className="improvement-stats">
          <div className="improvement-item">
            <span className="improvement-label">Wait Time Reduction:</span>
            <span className="improvement-value positive">
              -{traditional.avgWaitTime - aiOptimized.avgWaitTime}s ({Math.round(((traditional.avgWaitTime - aiOptimized.avgWaitTime) / traditional.avgWaitTime) * 100)}%)
            </span>
          </div>
          <div className="improvement-item">
            <span className="improvement-label">Throughput Increase:</span>
            <span className="improvement-value positive">
              +{aiOptimized.throughput - traditional.throughput} vehicles/min ({Math.round(((aiOptimized.throughput - traditional.throughput) / traditional.throughput) * 100)}%)
            </span>
          </div>
          <div className="improvement-item">
            <span className="improvement-label">Queue Reduction:</span>
            <span className="improvement-value positive">
              -{traditional.queueLength - aiOptimized.queueLength} vehicles ({Math.round(((traditional.queueLength - aiOptimized.queueLength) / traditional.queueLength) * 100)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonPanel;
