import React from 'react';
import './Select.css';

export default function Select({
  options = [], // [{ value, label }]
  value,
  onChange,
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`select-control mono ${className}`}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
