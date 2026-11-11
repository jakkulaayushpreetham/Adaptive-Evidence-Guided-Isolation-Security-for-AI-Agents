import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  AlertOctagon,
  Lock,
  Flame,
  Clock,
} from 'lucide-react';

export default function TimeMachineControls({
  timeline = [],
  currentStep = 1,
  onStepChange = () => {},
  bookmarks = {},
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0); // 0.25, 0.5, 1, 2, 4

  const totalSteps = timeline.length || 1;
  const currentEvent = timeline[currentStep - 1] || timeline[0] || {};

  // Auto-play interval
  useEffect(() => {
    let interval;
    if (isPlaying) {
      const baseMs = 1200;
      const intervalMs = Math.max(150, baseMs / playbackSpeed);

      interval = setInterval(() => {
        onStepChange((prev) => {
          if (prev >= totalSteps) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, intervalMs);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, totalSteps, onStepChange]);

  const handleScrubberChange = (e) => {
    const step = parseInt(e.target.value, 10);
    onStepChange(step);
  };

  const handleStepBack = () => {
    onStepChange((prev) => Math.max(1, prev - 1));
  };

  const handleStepForward = () => {
    onStepChange((prev) => Math.min(totalSteps, prev + 1));
  };

  const handleRestart = () => {
    onStepChange(1);
    setIsPlaying(false);
  };

  return (
    <div
      className="time-machine-controls"
      style={{
        background: 'rgba(4, 16, 11, 0.94)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        borderRadius: '8px',
        padding: '8px 14px',
        color: '#f0fdf4',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.6)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
      }}
    >
      {/* Primary Control Strip: Title + Step + Scrubber + Playback + Bookmarks */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        {/* Step Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <Clock size={13} color="#10b981" />
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', letterSpacing: '0.04em' }}>
            TIME MACHINE
          </span>
          <span
            style={{
              fontSize: '11px',
              fontFamily: "'JetBrains Mono', monospace",
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              padding: '2px 7px',
              borderRadius: '4px',
              color: '#a7f3d0',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              fontWeight: 700,
            }}
          >
            {currentStep}/{totalSteps}
          </span>
        </div>

        {/* Playback Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleRestart}
            title="Restart Replay"
            style={{
              background: 'rgba(8, 28, 19, 0.6)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#a7f3d0',
              borderRadius: '5px',
              padding: '4px 7px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            onClick={handleStepBack}
            disabled={currentStep <= 1}
            title="Step Backward"
            style={{
              background: 'rgba(8, 28, 19, 0.6)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: currentStep <= 1 ? '#064e3b' : '#a7f3d0',
              borderRadius: '5px',
              padding: '4px 7px',
              cursor: currentStep <= 1 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <SkipBack size={12} />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: isPlaying ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.25)',
              border: `1px solid ${isPlaying ? '#ef4444' : '#10b981'}`,
              color: isPlaying ? '#fca5a5' : '#6ee7b7',
              borderRadius: '5px',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {isPlaying ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleStepForward}
            disabled={currentStep >= totalSteps}
            title="Step Forward"
            style={{
              background: 'rgba(8, 28, 19, 0.6)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: currentStep >= totalSteps ? '#064e3b' : '#a7f3d0',
              borderRadius: '5px',
              padding: '4px 7px',
              cursor: currentStep >= totalSteps ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <SkipForward size={12} />
          </button>
        </div>

        {/* Scrubber Range Slider (Fills Available Width) */}
        <div style={{ flex: 1, minWidth: '140px', display: 'flex', alignItems: 'center' }}>
          <input
            type="range"
            min="1"
            max={totalSteps}
            value={currentStep}
            onChange={handleScrubberChange}
            style={{
              width: '100%',
              height: '4px',
              borderRadius: '2px',
              backgroundColor: '#06281c',
              accentColor: '#10b981',
              cursor: 'pointer',
            }}
          />
        </div>

        {/* Speed Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
          {[0.5, 1.0, 2.0].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => setPlaybackSpeed(spd)}
              style={{
                background: playbackSpeed === spd ? '#10b981' : 'transparent',
                border: `1px solid ${playbackSpeed === spd ? '#10b981' : 'rgba(16, 185, 129, 0.3)'}`,
                color: playbackSpeed === spd ? '#022013' : '#a7f3d0',
                borderRadius: '3px',
                padding: '2px 5px',
                fontSize: '10px',
                fontWeight: playbackSpeed === spd ? 800 : 500,
                cursor: 'pointer',
              }}
            >
              {spd}x
            </button>
          ))}
        </div>

        {/* Quick Jump Bookmarks */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
          {bookmarks?.first_denial_step && (
            <button
              type="button"
              onClick={() => onStepChange(bookmarks.first_denial_step)}
              title={`Jump to first denial (Step ${bookmarks.first_denial_step})`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #ef4444',
                color: '#f87171',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <AlertOctagon size={11} />
              <span>Denial ({bookmarks.first_denial_step})</span>
            </button>
          )}

          {bookmarks?.first_revocation_step && (
            <button
              type="button"
              onClick={() => onStepChange(bookmarks.first_revocation_step)}
              title={`Jump to first revocation (Step ${bookmarks.first_revocation_step})`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid #f59e0b',
                color: '#fbbf24',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Lock size={11} />
              <span>Revocation ({bookmarks.first_revocation_step})</span>
            </button>
          )}

          {bookmarks?.max_conflict_step && (
            <button
              type="button"
              onClick={() => onStepChange(bookmarks.max_conflict_step)}
              title={`Jump to max conflict (Step ${bookmarks.max_conflict_step})`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10b981',
                color: '#34d399',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Flame size={11} />
              <span>Max K ({bookmarks.max_conflict_step})</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Live Event Readout & Belief Dynamics */}
      {currentEvent && (
        <div
          style={{
            background: 'rgba(6, 22, 15, 0.8)',
            borderRadius: '5px',
            padding: '4px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            border: '1px solid rgba(16, 185, 129, 0.2)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <span style={{ color: '#6ee7b7', fontSize: '10px', fontWeight: 600 }}>EVENT:</span>
            <span
              style={{
                fontWeight: 700,
                color: currentEvent.is_denial ? '#f87171' : '#34d399',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {currentEvent.event_type} ({currentEvent.decision})
            </span>
            <span style={{ color: '#064e3b' }}>|</span>
            <span style={{ color: '#e2e8f0', fontFamily: "'JetBrains Mono', monospace", fontSize: '10px' }}>
              {currentEvent.resource || 'None'}
            </span>
          </div>

          <div style={{ flexShrink: 0 }}>
            {typeof currentEvent.trust_state === 'object' && currentEvent.trust_state !== null ? (
              <span style={{ color: '#6ee7b7', fontFamily: "'JetBrains Mono', monospace", fontSize: '10px' }}>
                m(T): <strong style={{ color: '#34d399' }}>{currentEvent.trust_state.m_T?.toFixed(2)}</strong> | m(U): <strong style={{ color: currentEvent.trust_state.m_U > 0.4 ? '#f87171' : '#fbbf24' }}>{currentEvent.trust_state.m_U?.toFixed(2)}</strong> | K: {currentEvent.trust_state.conflict_K?.toFixed(3)}
              </span>
            ) : (
              <span style={{ color: '#64748b', fontStyle: 'italic', fontSize: '10px' }}>
                Initial baseline state
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
