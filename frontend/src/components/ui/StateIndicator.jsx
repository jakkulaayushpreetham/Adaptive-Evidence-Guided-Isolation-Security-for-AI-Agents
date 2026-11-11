import React from 'react';
import './StateIndicator.css';

export default function StateIndicator({
  state = 'NORMAL', // 'NORMAL' | 'RESTRICTED' | 'CRITICAL' | 'UNKNOWN'
  showLabel = true,
  size = 'md', // 'sm' | 'md' | 'lg'
  className = '',
}) {
  const normalizedState = (state || 'UNKNOWN').toUpperCase();

  const colorClass =
    normalizedState === 'NORMAL'
      ? 'indicator-trust'
      : normalizedState === 'RESTRICTED'
      ? 'indicator-caution'
      : normalizedState === 'CRITICAL'
      ? 'indicator-danger'
      : 'indicator-unknown';

  return (
    <div className={`state-indicator state-indicator-${size} ${className}`}>
      <span className={`state-dot ${colorClass}`} aria-hidden="true" />
      {showLabel && <span className={`state-label ${colorClass}-text`}>{normalizedState}</span>}
    </div>
  );
}
