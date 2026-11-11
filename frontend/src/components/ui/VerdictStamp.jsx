import React from 'react';
import './VerdictStamp.css';

export default function VerdictStamp({
  verdict = 'ALLOWED', // 'ALLOWED' | 'BLOCKED' | 'REVOKED' | 'QUARANTINE'
  className = '',
}) {
  const norm = verdict.toUpperCase();
  const isBlock = norm === 'BLOCKED' || norm === 'DENIED' || norm === 'REVOKED' || norm === 'QUARANTINE';

  return (
    <div className={`verdict-stamp-container ${isBlock ? 'stamp-blocked' : 'stamp-allowed'} ${className}`}>
      <span className="verdict-stamp-text mono">
        {isBlock ? 'BLOCKED' : 'ALLOWED'}
      </span>
    </div>
  );
}
