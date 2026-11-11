import React from 'react';
import './IconButton.css';

export default function IconButton({
  icon: Icon,
  label,
  variant = 'ghost', // 'ghost' | 'secondary'
  size = 'md', // 'sm' | 'md'
  disabled = false,
  className = '',
  onClick,
  ...props
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`icon-btn icon-btn-${variant} icon-btn-${size} ${className}`}
      {...props}
    >
      <Icon size={size === 'sm' ? 14 : 16} />
    </button>
  );
}
