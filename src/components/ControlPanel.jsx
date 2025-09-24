import React, { useState } from 'react';
import './ControlPanel.css';
import { analyzeVideo } from '../services/api';

const ControlPanel = ({ onManualOverride, onEmergencyToggle, systemStatus }) => {
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [isManualOverride, setIsManualOverride] = useState(false);

  const handleEmergencyToggle = () => {
    const newEmergencyMode = !isEmergencyMode;
    setIsEmergencyMode(newEmergencyMode);
    onEmergencyToggle(newEmergencyMode);
  };

  const handleManualOverride = () => {
    const newManualMode = !isManualOverride;
    setIsManualOverride(newManualMode);
    onManualOverride(newManualMode);
  };

  const [uploadFile, setUploadFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [showDemo, setShowDemo] = useState(false);

  const handleAnalyze = async () => {
    if (!uploadFile) return;
    setIsAnalyzing(true);
    setError('');
    setAnalysis(null);
    try {
      const result = await analyzeVideo(uploadFile);
      setAnalysis(result);
    } catch (e) {
      setError(typeof e?.message === 'string' ? e.message : 'Failed to analyze');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="control-panel">
      <h2 className="panel-title">System Controls</h2>
      
      <div className="control-grid">
        <div className="control-section">
          <h3>Manual Override</h3>
          <div className="control-item">
            <div className="control-info">
              <span className="control-label">Authority Intervention</span>
              <span className="control-description">
                Override AI optimization for manual control
              </span>
            </div>
            <button 
              className={`control-button ${isManualOverride ? 'active' : ''}`}
              onClick={handleManualOverride}
            >
              {isManualOverride ? 'Disable Override' : 'Enable Override'}
            </button>
          </div>
        </div>

        <div className="control-section">
          <h3>Emergency Priority</h3>
          <div className="control-item">
            <div className="control-info">
              <span className="control-label">Emergency Lane Priority</span>
              <span className="control-description">
                Prioritize emergency vehicles (ambulances, fire trucks)
              </span>
            </div>
            <button 
              className={`control-button emergency ${isEmergencyMode ? 'active' : ''}`}
              onClick={handleEmergencyToggle}
            >
              {isEmergencyMode ? 'Disable Priority' : 'Enable Priority'}
            </button>
          </div>
        </div>

        <div className="control-section">
          <h3>Video Analysis (Backend)</h3>
          <div className="control-item">
            <div className="control-info">
              <span className="control-label">Upload Traffic Video</span>
              <span className="control-description">
                Send a video to backend for YOLO-based vehicle analysis
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              />
              <button
                className={`control-button ${isAnalyzing ? 'disabled' : ''}`}
                onClick={handleAnalyze}
                disabled={!uploadFile || isAnalyzing}
              >
                {isAnalyzing ? 'Analyzing…' : 'Analyze'}
              </button>
              <button
                className={`control-button ${showDemo ? 'active' : ''}`}
                onClick={() => setShowDemo((v) => !v)}
              >
                {showDemo ? 'Hide Demo' : 'Run YOLO Demo'}
              </button>
            </div>
          </div>
          {error && (
            <div style={{ color: '#ff6b6b', marginTop: '8px' }}>{error}</div>
          )}
          {analysis && (
            <div style={{ marginTop: '12px' }}>
              <div style={{ marginBottom: '6px' }}>
                <strong>Total Vehicles:</strong> {analysis.total_vehicles}
              </div>
              <div style={{ marginBottom: '6px' }}>
                <strong>Breakdown:</strong>{' '}
                {Object.entries(analysis.vehicle_breakdown).map(([k, v]) => `${k}: ${v}`).join(', ')}
              </div>
              {analysis.filename && (
                <img
                  src={`${import.meta.env.VITE_API_URL}${analysis.filename}`}
                  alt="Snapshot"
                  style={{ width: '100%', maxWidth: 480, borderRadius: 8, border: '1px solid #2c3e50' }}
                />
              )}
            </div>
          )}
          {showDemo && (
            <div style={{ marginTop: '12px' }}>
              <div style={{ marginBottom: '8px', color: '#6b7280' }}>
                Live YOLO demo (processing backend/demo_videos/2.mp4)
              </div>
              <img
                src={`${import.meta.env.VITE_API_URL}/demo/stream`}
                alt="YOLO Demo Stream"
                style={{ width: '100%', maxWidth: 640, borderRadius: 8, border: '1px solid #e5e7eb' }}
              />
            </div>
          )}
        </div>

        <div className="control-section">
          <h3>System Status</h3>
          <div className="status-grid">
            <div className="status-item">
              <span className="status-label">AI Optimization:</span>
              <span className={`status-value ${systemStatus.aiOptimization ? 'online' : 'offline'}`}>
                {systemStatus.aiOptimization ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Traffic Sensors:</span>
              <span className={`status-value ${systemStatus.sensors ? 'online' : 'offline'}`}>
                {systemStatus.sensors ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Signal Controllers:</span>
              <span className={`status-value ${systemStatus.controllers ? 'online' : 'offline'}`}>
                {systemStatus.controllers ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="status-item">
              <span className="status-label">Emergency Mode:</span>
              <span className={`status-value ${isEmergencyMode ? 'emergency' : 'normal'}`}>
                {isEmergencyMode ? 'Active' : 'Normal'}
              </span>
            </div>
          </div>
        </div>

        <div className="control-section">
          <h3>Quick Actions</h3>
          <div className="quick-actions">
            <button className="quick-action-button">
              <span className="action-icon">🔄</span>
              <span>Reset All Signals</span>
            </button>
            <button className="quick-action-button">
              <span className="action-icon">📊</span>
              <span>Generate Report</span>
            </button>
            <button className="quick-action-button">
              <span className="action-icon">⚙️</span>
              <span>System Settings</span>
            </button>
            <button className="quick-action-button">
              <span className="action-icon">🔔</span>
              <span>Test Alerts</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;
