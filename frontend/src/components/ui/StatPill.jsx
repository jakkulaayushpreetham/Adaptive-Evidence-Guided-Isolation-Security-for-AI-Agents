import React from 'react';
import './StatPill.css';

export default function StatPill({
  label,
  value,
  delta,
  dotColor, // 'allow' | 'restrict' | 'deny' | 'cyan' | 'uncertain'
  variant = 'default',
  className = '',
}) {
  return (
    <div className={`stat-pill stat-pill-${variant} ${className}`}>
      <div className="stat-pill-left">
        {dotColor && <span className={`stat-pill-dot dot-${dotColor}`} />}
        {label && <span className="stat-pill-label">{label}</span>}
      </div>
      <span className="stat-pill-val mono">{value}</span>
      {delta !== undefined && (
        <span
          className={`stat-pill-delta mono ${
            Number(delta) >= 0 ? 'delta-positive' : 'delta-negative'
          }`}
        >
          {Number(delta) >= 0 ? `+${delta}` : delta}
        </span>
      )}
    </div>
  );
}
