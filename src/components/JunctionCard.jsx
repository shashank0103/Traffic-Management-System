import React, { useEffect, useRef, useState } from 'react';
import './JunctionCard.css';
import { demoExists, apiBase } from '../services/api';

const JunctionCard = ({ junction, onVideoClick }) => {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const inlineVideoRef = useRef(null);
  const modalVideoRef = useRef(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [showAnalyzed, setShowAnalyzed] = useState(false);
  const [liveCounts, setLiveCounts] = useState({ total: 0, breakdown: {} });
  const statsTimerRef = useRef(null);
  const frameTimerRef = useRef(null);
  const [isStreamLoading, setIsStreamLoading] = useState(false);

  const handleVideoClick = () => {
    setIsVideoOpen(true);
    onVideoClick(junction.id);
  };

  const closeVideo = () => {
    setIsVideoOpen(false);
    setShowAnalyzed(false);
    stopStatsPolling();
  };

  const startStatsPolling = (videoId) => {
    stopStatsPolling();
    statsTimerRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/demo/stats/${videoId}`);
        const data = await res.json();
        setLiveCounts(data);
      } catch (_e) {}
    }, 1000);
  };

  const stopStatsPolling = () => {
    if (statsTimerRef.current) {
      clearInterval(statsTimerRef.current);
      statsTimerRef.current = null;
    }
  };

  const stopFramePolling = () => {
    if (frameTimerRef.current) {
      clearInterval(frameTimerRef.current);
      frameTimerRef.current = null;
    }
  };

  useEffect(() => () => { stopStatsPolling(); stopFramePolling(); }, []);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setIsVideoOpen(true);
    setIsStreamLoading(true);
    try {
      const { exists } = await demoExists(junction.id);
      if (!exists) {
        alert(`Demo video not found for junction ${junction.id}. Place it at backend/demo_videos/junction${junction.id}.mp4`);
        setAnalyzing(false);
        return;
      }
      setShowAnalyzed(true);
      startStatsPolling(junction.id);
    } catch (_) {
      // proceed anyway; stream endpoint may still serve
      setShowAnalyzed(true);
      startStatsPolling(junction.id);
    } finally {
      setTimeout(() => setAnalyzing(false), 300);
    }
  };

  // Ensure only one video plays at a time to avoid decoding glitches
  useEffect(() => {
    const inlineEl = inlineVideoRef.current;
    const modalEl = modalVideoRef.current;
    if (isVideoOpen) {
      if (inlineEl && !inlineEl.paused) {
        inlineEl.pause();
      }
      // Slight delay to ensure modal element is mounted before play
      const t = setTimeout(() => {
        if (modalEl) {
          try { modalEl.play(); } catch (_) {}
        }
      }, 50);
      return () => clearTimeout(t);
    } else {
      if (modalEl && !modalEl.paused) {
        modalEl.pause();
      }
      // Keep inline video paused as per requirement
      if (inlineEl && !inlineEl.paused) {
        try { inlineEl.pause(); } catch (_) {}
      }
    }
  }, [isVideoOpen]);

  const getTrafficColor = (level) => {
    switch (level) {
      case 'low': return '#4ade80';
      case 'medium': return '#f59e0b';
      case 'high': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <div className="junction-card">
      {/* Header and stats removed for minimal prototype view */}

      <div className="video-inline-wrapper" onClick={handleVideoClick}>
        <video 
          ref={inlineVideoRef}
          className="junction-inline-video"
          muted
          playsInline
          preload="metadata"
          controls={false}
          disablePictureInPicture
        >
          <source src={junction.videoSrc} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>

      {/* Controls moved into modal per request */}

      {isVideoOpen && (
        <div className="video-modal" onClick={closeVideo}>
          <div className="video-content" onClick={(e) => e.stopPropagation()}>
            <div className="video-header" style={{ justifyContent: 'space-between' }}>
              <div>
                {!showAnalyzed && (
                  <button className="control-button" onClick={handleAnalyze}>
                    Analyze
                  </button>
                )}
              </div>
              <button className="close-button" onClick={closeVideo}>×</button>
            </div>
            {!showAnalyzed && (
              <video 
                ref={modalVideoRef}
                className="junction-video"
                autoPlay 
                loop 
                muted
                controls
                playsInline
                preload="auto"
                disablePictureInPicture
              >
                <source src={junction.videoSrc} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}
            {showAnalyzed && (
              <div style={{ position: 'relative' }}>
                <img
                  id={`stream-${junction.id}`}
                  src={`${apiBase()}/demo/stream/${junction.id}?t=${Date.now()}`}
                  alt="Analyzed Stream"
                  className="junction-video"
                  style={{ objectFit: 'contain', background: '#000' }}
                  onLoad={() => setIsStreamLoading(false)}
                  onError={(e) => {
                    // Fallback: emulate stream by polling /demo/frame
                    const el = e.currentTarget;
                    stopFramePolling();
                    frameTimerRef.current = setInterval(() => {
                      el.src = `${apiBase()}/demo/frame/${junction.id}?t=${Date.now()}`;
                    }, 500);
                    setIsStreamLoading(false);
                  }}
                />
                {isStreamLoading && (
                  <div className="spinner-overlay">
                    <div className="spinner" />
                  </div>
                )}
                <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,0.6)', color: '#fff', padding: '6px 10px', borderRadius: 8, fontSize: 14 }}>
                  Vehicles: <strong>{liveCounts.total}</strong>
                  {Object.keys(liveCounts.breakdown || {}).length > 0 && (
                    <span style={{ marginLeft: 8 }}>
                      {Object.entries(liveCounts.breakdown).map(([k,v]) => `${k}:${v}`).join(', ')}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default JunctionCard;
