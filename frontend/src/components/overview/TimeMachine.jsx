import React, { useState, useEffect } from 'react';
import { Play, Pause, Radio, FastForward, Clock, History } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatClockTime } from '../../utils/math';
import './TimeMachine.css';

export default function TimeMachine() {
  const {
    trustHistory,
    replayIndex,
    setReplayIndex,
    isReplay,
    timeMachineSpeed,
    setTimeMachineSpeed,
    explainMode,
  } = useStore();

  const [isPlaying, setIsPlaying] = useState(false);

  const totalPoints = trustHistory ? trustHistory.length : 0;
  const currentIndex = replayIndex !== null ? replayIndex : (totalPoints > 0 ? totalPoints - 1 : 0);

  // Auto-play through timeline snapshots with selected speed
  useEffect(() => {
    let timer = null;
    if (isPlaying && totalPoints > 0) {
      const intervalMs = Math.max(150, Math.floor(700 / timeMachineSpeed));
      timer = setInterval(() => {
        setReplayIndex((prev) => {
          const next = (prev === null ? 0 : prev) + 1;
          if (next >= totalPoints) {
            setIsPlaying(false);
            return null; // Return to live
          }
          return next;
        });
      }, intervalMs);
    }
    return () => clearInterval(timer);
  }, [isPlaying, totalPoints, timeMachineSpeed, setReplayIndex]);

  const handleSliderChange = (e) => {
    const val = parseInt(e.target.value, 10);
    if (val >= totalPoints - 1) {
      setReplayIndex(null); // Jump to live
      setIsPlaying(false);
    } else {
      setReplayIndex(val);
    }
  };

  const jumpToLive = () => {
    setIsPlaying(false);
    setReplayIndex(null);
  };

  const togglePlay = () => {
    if (!isPlaying && replayIndex === null && totalPoints > 0) {
      setReplayIndex(0);
    }
    setIsPlaying(!isPlaying);
  };

  const currentPoint = trustHistory && trustHistory[currentIndex] ? trustHistory[currentIndex] : null;
  const timeLabel = currentPoint?.timestamp ? formatClockTime(currentPoint.timestamp) : '--:--:--';

  return (
    <div className={`time-machine-bar panel ${isReplay ? 'is-active-rewind' : ''}`}>
      <div className="tm-controls-left">
        <div className="tm-brand-tag">
          <History size={14} className="text-accent" />
          <span className="mono tm-title">TIME MACHINE</span>
        </div>

        <button
          type="button"
          className="tm-btn-play"
          onClick={togglePlay}
          title={isPlaying ? 'Pause timeline playback' : 'Play timeline replay'}
        >
          {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
        </button>

        {/* Speed Toggles */}
        <div className="tm-speed-group mono">
          {[1, 2, 4].map((speed) => (
            <button
              key={speed}
              type="button"
              onClick={() => setTimeMachineSpeed(speed)}
              className={`tm-speed-btn ${timeMachineSpeed === speed ? 'is-active' : ''}`}
            >
              {speed}x
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`tm-live-btn mono ${!isReplay ? 'is-live-active' : ''}`}
          onClick={jumpToLive}
          title="Return to real-time live telemetry"
        >
          <Radio size={12} className={!isReplay ? 'pulse-icon' : ''} />
          <span>{isReplay ? 'RETURN TO LIVE' : 'LIVE TELEMETRY'}</span>
        </button>
      </div>

      <div className="tm-scrubber-center">
        <div className="tm-slider-container">
          <input
            type="range"
            min="0"
            max={Math.max(0, totalPoints - 1)}
            value={currentIndex}
            onChange={handleSliderChange}
            className="tm-slider"
            aria-label="Session timeline scrubber"
          />

          {/* Event markers along scrubber */}
          <div className="tm-event-markers">
            {(trustHistory || []).map((pt, idx) => {
              if (!pt.isViolation && (pt.m_U || 0) < 0.6) return null;
              const leftPct = totalPoints > 1 ? (idx / (totalPoints - 1)) * 100 : 50;
              return (
                <span
                  key={idx}
                  className="tm-marker dot-danger"
                  style={{ left: `${leftPct}%` }}
                  title={`Violation / Escalation at ${formatClockTime(pt.timestamp)}`}
                />
              );
            })}
          </div>
        </div>

        <div className="tm-track-meta mono">
          <span className="tm-time-val">
            {isReplay ? (
              <strong className="text-caution">REWOUND: {timeLabel} UTC</strong>
            ) : (
              <span>LIVE CURRENT: {timeLabel} UTC</span>
            )}
          </span>
          <span className="tm-counter">
            SNAPSHOT {currentIndex + 1} OF {totalPoints || 1}
          </span>
        </div>
      </div>

      {explainMode && (
        <div className="tm-controls-right mono">
          <span className="explain-tag">UNIVERSAL TIME MACHINE</span>
        </div>
      )}
    </div>
  );
}
