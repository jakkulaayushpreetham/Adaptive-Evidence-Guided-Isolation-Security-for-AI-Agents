import React from 'react';
import './Metric.css';

export default function Metric({
  label,
  value,
  subvalue,
  thresholdBar = false, // If true, shows inline threshold bar
  current = 0,
  max = 1,
  restrictTick = 0.6, // RESTRICT threshold tick
  criticalTick = 0.85, // CRITICAL threshold tick
  className = '',
  status = 'neutral', // 'neutral' | 'trust' | 'caution' | 'danger'
}) {
  const percent = Math.min(100, Math.max(0, (current / max) * 100));
  const restrictPercent = (restrictTick / max) * 100;
  const criticalPercent = (criticalTick / max) * 100;

  return (
    <div className={`metric-box ${className}`}>
      <div className="metric-header">
        <span className="metric-label">{label}</span>
        {subvalue && <span className="metric-subvalue">{subvalue}</span>}
      </div>

      <div className={`metric-value mono ${status !== 'neutral' ? `text-${status}` : ''}`}>
        {value}
      </div>

      {thresholdBar && (
        <div className="threshold-bar-container" title={`Value: ${current} (Restricted >= ${restrictTick}, Critical >= ${criticalTick})`}>
          <div className="threshold-track">
            {/* Value fill */}
            <div
              className={`threshold-fill fill-${status}`}
              style={{ width: `${percent}%` }}
            />
            {/* Restrict Tick */}
            <div
              className="threshold-tick tick-restrict"
              style={{ left: `${restrictPercent}%` }}
              title={`Restrict: ${restrictTick}`}
            />
            {/* Critical Tick */}
            <div
              className="threshold-tick tick-critical"
              style={{ left: `${criticalPercent}%` }}
              title={`Critical: ${criticalTick}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
