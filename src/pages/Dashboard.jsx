import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import JunctionCard from '../components/JunctionCard';
import MetricsPanel from '../components/MetricsPanel';
import AlertsPanel from '../components/AlertsPanel';
import ComparisonPanel from '../components/ComparisonPanel';
import ControlPanel from '../components/ControlPanel';
import MainAnalysis from '../components/MainAnalysis';
import { fetchJunctions, fetchMetrics, fetchAlerts, fetchComparison, setManualOverride, setEmergency } from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
  const [systemStatus, setSystemStatus] = useState({
    aiOptimization: true,
    sensors: true,
    controllers: true
  });
  const [lastUpdate, setLastUpdate] = useState(new Date().toLocaleTimeString());
  const [isManualOverride, setIsManualOverride] = useState(false);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);

  // Junctions from backend
  const [junctions, setJunctions] = useState([]);

  const [metrics, setMetrics] = useState({ commuteReduction: 0, busiestStreet: { name: '-', vehicles: 0 }, calmestStreet: { name: '-', vehicles: 0 }, congestionTrend: [] });

  const [alerts, setAlerts] = useState([]);

  const [comparisonData, setComparisonData] = useState({ traditional: {}, aiOptimized: {} });

  // Initial fetch & periodic refresh
  useEffect(() => {
    let timer;
    const refresh = async () => {
      try {
        const [j, m, a, c] = await Promise.all([
          fetchJunctions(),
          fetchMetrics(),
          fetchAlerts(),
          fetchComparison(),
        ]);
        setJunctions(j.map(x => ({
          ...x,
          videoSrc: `/src/assets/junction${x.id}.mp4`,
        })));
        setMetrics(m);
        setAlerts(a);
        setComparisonData(c);
        setLastUpdate(new Date().toLocaleTimeString());
      } catch (_) {
        // Fallback to local demo data if backend is unavailable
        setJunctions([
          { id: 1, videoSrc: '/src/assets/junction1.mp4', trafficLevel: 'high', vehicleCount: 0, currentCycle: 120, aiOptimizedCycle: 95 },
          { id: 2, videoSrc: '/src/assets/junction2.mp4', trafficLevel: 'medium', vehicleCount: 0, currentCycle: 90, aiOptimizedCycle: 75 },
          { id: 3, videoSrc: '/src/assets/junction3.mp4', trafficLevel: 'low', vehicleCount: 0, currentCycle: 60, aiOptimizedCycle: 55 },
          { id: 4, videoSrc: '/src/assets/junction4.mp4', trafficLevel: 'high', vehicleCount: 0, currentCycle: 150, aiOptimizedCycle: 110 },
        ]);
      }
      timer = setTimeout(refresh, 5000);
    };
    refresh();
    return () => clearTimeout(timer);
  }, []);

  // Backend health check → reflect in header status
  useEffect(() => {
    let timer;
    const checkHealth = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/health`);
        const ok = res.ok;
        setSystemStatus(prev => ({ ...prev, controllers: ok, sensors: ok, aiOptimization: ok && !isManualOverride }));
      } catch (_) {
        setSystemStatus(prev => ({ ...prev, controllers: false, sensors: false, aiOptimization: false }));
      }
      timer = setTimeout(checkHealth, 10000);
    };
    checkHealth();
    return () => clearTimeout(timer);
  }, [isManualOverride]);

  // Optional demo randomization to keep UI lively when no live streams
  useEffect(() => {
    if (import.meta.env.VITE_DEMO_RANDOM !== '1') return;
    const interval = setInterval(() => {
      setLastUpdate(new Date().toLocaleTimeString());
      setJunctions(prev => prev.map(j => ({
        ...j,
        vehicleCount: Math.max(0, (j.vehicleCount ?? 0) + Math.floor(Math.random() * 7) - 3),
        currentCycle: Math.max(25, (j.currentCycle ?? 60) + Math.floor(Math.random() * 9) - 4),
        aiOptimizedCycle: Math.max(20, (j.aiOptimizedCycle ?? 55) + Math.floor(Math.random() * 7) - 3),
      })));
      setMetrics(prev => ({
        ...prev,
        commuteReduction: Math.max(15, Math.min(35, (prev.commuteReduction ?? 23) + (Math.random() < 0.5 ? -1 : 1))),
      }));
      // Light alert churn
      setAlerts(prev => {
        if (prev.length > 0 && Math.random() < 0.3) return prev.slice(1);
        if (prev.length < 3 && Math.random() < 0.4) {
          const sev = ['minor','major','critical'][Math.floor(Math.random()*3)];
          return [...prev, {
            title: 'Traffic Alert',
            description: 'Dynamic congestion change detected',
            location: 'Random Intersection',
            severity: sev,
            predictedTime: new Date(Date.now() + 5*60000).toLocaleTimeString(),
            currentWait: `${(Math.random()*5+1).toFixed(1)} minutes`,
          }];
        }
        return prev;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleManualOverride = (isOverride) => {
    setIsManualOverride(isOverride);
    setSystemStatus(prev => ({
      ...prev,
      aiOptimization: !isOverride
    }));
    setManualOverride(isOverride).catch(() => {});
  };

  const handleEmergencyToggle = (isEmergency) => {
    setIsEmergencyMode(isEmergency);
    setEmergency(isEmergency).catch(() => {});
  };

  const handleVideoClick = (junctionId) => {
    console.log(`Opening video for junction ${junctionId}`);
  };

  return (
    <div className="dashboard">
      <Header 
        systemStatus={systemStatus.aiOptimization ? 'online' : 'offline'}
        lastUpdate={lastUpdate}
      />
      
      <main className="dashboard-main">
        <div className="dashboard-grid">
          {/* Top Row - Main Analysis */}
          <div className="dashboard-row">
            <div className="dashboard-column" style={{ gridColumn: '1 / -1' }}>
              <MainAnalysis />
            </div>
          </div>

          {/* Next Row - Metrics and Alerts */}
          <div className="dashboard-row">
            <div className="dashboard-column metrics-column">
              <MetricsPanel metrics={metrics} />
            </div>
            <div className="dashboard-column alerts-column">
              <AlertsPanel alerts={alerts} />
            </div>
          </div>

          {/* Middle Row - Junction Cards */}
          <div className="dashboard-row">
            <div className="junctions-section">
              <h2 className="section-title">Live Junction Feeds</h2>
              <div className="junctions-grid">
                {junctions.map(junction => (
                  <JunctionCard
                    key={junction.id}
                    junction={junction}
                    onVideoClick={handleVideoClick}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Row - Comparison and Controls */}
          <div className="dashboard-row">
            <div className="dashboard-column comparison-column">
              <ComparisonPanel comparisonData={comparisonData} />
            </div>
            <div className="dashboard-column controls-column">
              <ControlPanel
                onManualOverride={handleManualOverride}
                onEmergencyToggle={handleEmergencyToggle}
                systemStatus={systemStatus}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
