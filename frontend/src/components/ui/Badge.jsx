import React from 'react';
import './Badge.css';

export default function Badge({
  children,
  variant = 'neutral', // 'neutral' | 'trust' | 'caution' | 'danger' | 'unknown'
  size = 'sm', // 'sm' | 'md'
  className = '',
  ...props
}) {
  return (
    <span className={`badge badge-${variant} badge-${size} ${className}`} {...props}>
      {children}
    </span>
  );
}
