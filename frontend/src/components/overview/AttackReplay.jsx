import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, FastForward, Radio } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatClockTime } from '../../utils/math';
import './AttackReplay.css';

export default function AttackReplay() {
  const {
    trustHistory,
    replayIndex,
    setReplayIndex,
    isReplay,
    explainMode,
  } = useStore();

  const [isPlaying, setIsPlaying] = useState(false);

  const totalPoints = trustHistory ? trustHistory.length : 0;
  const currentIndex = replayIndex !== null ? replayIndex : (totalPoints > 0 ? totalPoints - 1 : 0);

  // Auto-play through timeline snapshots
  useEffect(() => {
    let timer = null;
    if (isPlaying && totalPoints > 0) {
      timer = setInterval(() => {
        setReplayIndex((prev) => {
          const next = (prev === null ? 0 : prev) + 1;
          if (next >= totalPoints) {
            setIsPlaying(false);
            return null; // Return to live
          }
          return next;
        });
      }, 700);
    }
    return () => clearInterval(timer);
  }, [isPlaying, totalPoints, setReplayIndex]);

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
    <div className={`attack-replay-bar ${isReplay ? 'is-active-replay' : ''}`}>
      <div className="replay-controls-left">
        <button
          type="button"
          className="replay-icon-btn"
          onClick={togglePlay}
          title={isPlaying ? 'Pause replay' : 'Play replay sequence'}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <button
          type="button"
          className={`live-badge-btn mono ${!isReplay ? 'is-live-active' : ''}`}
          onClick={jumpToLive}
          title="Return to real-time live telemetry"
        >
          <Radio size={12} className={!isReplay ? 'pulse-icon' : ''} />
          <span>{isReplay ? 'RETURN TO LIVE' : 'LIVE TELEMETRY'}</span>
        </button>
      </div>

      <div className="replay-scrubber-center">
        <input
          type="range"
          min="0"
          max={Math.max(0, totalPoints - 1)}
          value={currentIndex}
          onChange={handleSliderChange}
          className="replay-slider"
          aria-label="Attack timeline scrubber"
        />
        <div className="replay-track-meta mono">
          <span className="replay-time-indicator">
            {isReplay ? (
              <strong className="text-caution">REWOUND: {timeLabel}</strong>
            ) : (
              <span>NOW: {timeLabel}</span>
            )}
          </span>
          <span className="replay-point-counter">
            {currentIndex + 1} / {totalPoints || 1} points
          </span>
        </div>
      </div>

      <div className="replay-controls-right">
        {explainMode && (
          <span className="explain-tag mono">REPLAY SCRUBBER</span>
        )}
      </div>
    </div>
  );
}
