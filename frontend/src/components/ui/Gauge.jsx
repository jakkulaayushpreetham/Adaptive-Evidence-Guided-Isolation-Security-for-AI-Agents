import React from 'react';
import './Gauge.css';

export default function Gauge({
  value = 0, // 0 to 1
  min = 0,
  max = 1,
  size = 120,
  strokeWidth = 8,
  label = 'm(T)',
  sublabel = 'Trust Mass',
  color = 'var(--state-allow)',
  trackColor = 'rgba(148, 163, 184, 0.1)',
  thresholds = [
    { value: 0.60, color: 'var(--state-restrict)', label: 'RESTRICT' },
    { value: 0.85, color: 'var(--state-deny)', label: 'CRITICAL' },
  ],
  secondaryValue = null, // Optional outer/secondary ring (e.g. m(U))
  secondaryColor = 'var(--state-deny)',
}) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalizedVal = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const strokeDashoffset = circumference - normalizedVal * circumference;

  // Secondary ring calculation if provided
  const secRadius = radius + strokeWidth + 2;
  const secCircumference = 2 * Math.PI * secRadius;
  const secNormalized = secondaryValue !== null ? Math.min(1, Math.max(0, (secondaryValue - min) / (max - min))) : 0;
  const secDashoffset = secCircumference - secNormalized * secCircumference;

  const viewBoxSize = secondaryValue !== null ? size + strokeWidth * 2 + 8 : size;
  const center = viewBoxSize / 2;

  return (
    <div className="aegis-gauge" style={{ width: size, height: size }}>
      <svg
        className="aegis-gauge-svg"
        width={size}
        height={size}
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      >
        {/* Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          className="gauge-track"
        />

        {/* Secondary Track & Value if provided */}
        {secondaryValue !== null && (
          <>
            <circle
              cx={center}
              cy={center}
              r={secRadius}
              fill="none"
              stroke={trackColor}
              strokeWidth={strokeWidth / 2}
              className="gauge-sec-track"
            />
            <circle
              cx={center}
              cy={center}
              r={secRadius}
              fill="none"
              stroke={secondaryColor}
              strokeWidth={strokeWidth / 2}
              strokeDasharray={secCircumference}
              strokeDashoffset={secDashoffset}
              strokeLinecap="round"
              className="gauge-sec-val"
              transform={`rotate(-90 ${center} ${center})`}
            />
          </>
        )}

        {/* Primary Value Arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="gauge-value-arc"
          transform={`rotate(-90 ${center} ${center})`}
        />

        {/* Threshold ticks */}
        {thresholds.map((th, idx) => {
          const angle = (th.value * 360 - 90) * (Math.PI / 180);
          const x1 = center + (radius - strokeWidth / 2 - 2) * Math.cos(angle);
          const y1 = center + (radius - strokeWidth / 2 - 2) * Math.sin(angle);
          const x2 = center + (radius + strokeWidth / 2 + 2) * Math.cos(angle);
          const y2 = center + (radius + strokeWidth / 2 + 2) * Math.sin(angle);
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={th.color}
              strokeWidth={1.5}
              strokeDasharray="2 1"
              className="gauge-threshold-tick"
            />
          );
        })}
      </svg>

      <div className="aegis-gauge-center">
        <span className="gauge-center-val mono">{Number(value).toFixed(3)}</span>
        {label && <span className="gauge-center-label mono">{label}</span>}
      </div>
    </div>
  );
}
