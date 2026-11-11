import React from 'react';
import './Skeleton.css';

export default function Skeleton({
  width = '100%',
  height = '16px',
  borderRadius = 'var(--radius-control)',
  className = '',
}) {
  return (
    <div
      className={`skeleton-block ${className}`}
      style={{
        width,
        height,
        borderRadius,
      }}
      aria-hidden="true"
    />
  );
}
