import React from 'react';
import './CountdownRing.css';

export default function CountdownRing({
  remainingSeconds = 780,
  lifetimeSeconds = 900,
  isRevoked = false,
  size = 36,
  strokeWidth = 3,
}) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;

  const pct = isRevoked
    ? 0
    : Math.min(1, Math.max(0, remainingSeconds / (lifetimeSeconds || 900)));
  const dashoffset = circumference - pct * circumference;

  // Dynamic Color Shifting: Green (>50%) -> Amber (15-50%) -> Red (<15%)
  let strokeColor = 'var(--state-allow)';
  if (isRevoked || pct < 0.15) {
    strokeColor = 'var(--state-deny)';
  } else if (pct <= 0.50) {
    strokeColor = 'var(--state-restrict)';
  }

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeDisplay = isRevoked ? '0m' : mins > 0 ? `${mins}m` : `${secs}s`;

  return (
    <div className="countdown-ring-box" style={{ width: size, height: size }}>
      <svg
        className="countdown-ring-svg"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="countdown-track"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="countdown-val"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="countdown-label mono">{timeDisplay}</span>
    </div>
  );
}
