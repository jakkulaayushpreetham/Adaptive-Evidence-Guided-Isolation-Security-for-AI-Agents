import React from 'react';
import { Check } from 'lucide-react';
import './Checkbox.css';

export default function Checkbox({
  checked = false,
  onChange,
  disabled = false,
  label,
  id,
  className = '',
}) {
  const checkboxId = id || (label ? `cb-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <label
      htmlFor={checkboxId}
      className={`checkbox-label ${disabled ? 'is-disabled' : ''} ${className}`}
    >
      <input
        type="checkbox"
        id={checkboxId}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.checked)}
        className="checkbox-input sr-only"
      />
      <span className={`checkbox-box ${checked ? 'is-checked' : ''}`}>
        {checked && <Check size={12} className="checkbox-check" />}
      </span>
      {label && <span className="checkbox-text">{label}</span>}
    </label>
  );
}
