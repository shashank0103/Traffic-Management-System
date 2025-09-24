import React, { useEffect, useRef, useState } from 'react';
import './MainAnalysis.css';
import { apiBase } from '../services/api';

const MainAnalysis = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [counts, setCounts] = useState({ total: 0, breakdown: {} });
  const statsTimerRef = useRef(null);

  useEffect(() => {
    // Start stats polling
    const poll = async () => {
      try {
        const res = await fetch(`${apiBase()}/main/stats`);
        const data = await res.json();
        setCounts(data || { total: 0, breakdown: {} });
      } catch (_) {}
    };
    poll();
    statsTimerRef.current = setInterval(poll, 1000);
    return () => statsTimerRef.current && clearInterval(statsTimerRef.current);
  }, []);

  const control = async (action) => {
    try {
      const res = await fetch(`${apiBase()}/main/control?action=${action}`, { method: 'POST' });
      const data = await res.json();
      setIsRunning(!!data.running);
      setIsPaused(!!data.paused);
    } catch (_) {}
  };

  const capture = async () => {
    try {
      const res = await fetch(`${apiBase()}/main/capture`, { method: 'POST' });
      const data = await res.json();
      if (data?.filename) {
        window.open(`${apiBase()}${data.filename}`, '_blank');
      }
    } catch (_) {}
  };

  const streamUrl = isRunning ? `${apiBase()}/main/stream?t=${Date.now()}` : '';

  return (
    <div className="main-analysis">
      <div className="main-header">
        <h2 className="main-title">Main Analysis</h2>
        <div className="main-controls">
          <button className="ma-btn primary" onClick={() => { setIsLoading(true); control('start'); }}>
            Start Analysis
          </button>
          <button className="ma-btn" onClick={() => control(isPaused ? 'resume' : 'pause')}>
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button className="ma-btn" onClick={() => control('stop')}>Stop</button>
          <button className="ma-btn primary" onClick={capture}>Capture</button>
        </div>
      </div>

      <div className="main-body">
        <div className="main-video-wrapper">
          {isRunning ? (
            <img
              className="main-video"
              src={streamUrl}
              alt="Main Analysis Stream"
              onLoad={() => setIsLoading(false)}
              onError={() => setIsLoading(false)}
            />
          ) : (
            <div className="main-video" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ color: '#9ca3af', fontWeight: 600 }}>Click "Start Analysis" to begin</div>
            </div>
          )}
          {isLoading && (
            <div className="spinner-overlay">
              <div className="spinner" />
            </div>
          )}
          <div className="main-overlay">
            <div className="main-counts">
              <div className="main-total">Vehicles: {counts.total || 0}</div>
              <div className="main-breakdown">
                {Object.entries(counts.breakdown || {}).map(([k, v]) => (
                  <span key={k}>{k}:{v}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainAnalysis;


