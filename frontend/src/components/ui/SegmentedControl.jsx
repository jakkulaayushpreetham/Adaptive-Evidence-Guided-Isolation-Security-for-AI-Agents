import React from 'react';
import './SegmentedControl.css';

export default function SegmentedControl({
  options = [], // [{ value, label, count }]
  value,
  onChange,
  className = '',
}) {
  return (
    <div className={`segmented-control ${className}`} role="radiogroup">
      {options.map((opt) => {
        const isSelected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(opt.value)}
            className={`segmented-item ${isSelected ? 'is-selected' : ''}`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="segmented-count mono">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
