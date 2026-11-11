import React from 'react';
import './VerdictBadge.css';

export default function VerdictBadge({
  verdict = 'NORMAL', // 'UNVERIFIED' | 'NORMAL' | 'RESTRICTED' | 'QUARANTINE' | 'ALLOW' | 'DENY'
  size = 'sm', // 'xs' | 'sm' | 'md'
  showDot = true,
  className = '',
}) {
  const norm = (verdict || 'NORMAL').toUpperCase();

  let variant = 'allow';
  if (norm === 'DENY' || norm === 'CRITICAL' || norm === 'REVOKED' || norm === 'QUARANTINE') {
    variant = 'deny';
  } else if (norm === 'RESTRICT' || norm === 'RESTRICTED' || norm === 'CANARY') {
    variant = 'restrict';
  } else if (norm === 'UNVERIFIED' || norm === 'UNKNOWN') {
    variant = 'unknown';
  } else if (norm === 'EVALUATING' || norm === 'PENDING') {
    variant = 'evaluating';
  } else if (norm === 'QUEUED') {
    variant = 'queued';
  } else {
    variant = 'allow';
  }

  // Display text: if norm is ALLOW in context of posture, display NORMAL
  const displayText = norm;

  return (
    <span className={`verdict-badge verdict-${variant} verdict-size-${size} mono ${className}`}>
      {showDot && <span className={`verdict-dot dot-${variant}`} />}
      <span className="verdict-text">{displayText}</span>
    </span>
  );
}
