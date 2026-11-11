import React from 'react';
import VerdictBadge from './VerdictBadge';
import './Timeline.css';

export default function Timeline({
  items = [],
  activeIndex = null,
  onItemClick = null,
  className = '',
}) {
  return (
    <div className={`aegis-timeline ${className}`}>
      {items.map((item, idx) => {
        const isActive = activeIndex === idx;
        const isPast = activeIndex !== null && idx < activeIndex;
        const statusClass = isActive ? 'is-active' : isPast ? 'is-past' : 'is-upcoming';

        return (
          <div
            key={item.id || idx}
            onClick={() => onItemClick && onItemClick(item, idx)}
            className={`timeline-item ${statusClass} ${onItemClick ? 'is-clickable' : ''}`}
          >
            {/* Connector Line */}
            {idx < items.length - 1 && <div className="timeline-connector" />}

            {/* Marker Node */}
            <div className="timeline-node">
              <span className="timeline-node-dot" />
            </div>

            {/* Content Card */}
            <div className="timeline-content">
              <div className="timeline-header">
                <span className="timeline-time mono">{item.time || item.timestamp}</span>
                {item.verdict && <VerdictBadge verdict={item.verdict} size="xs" />}
              </div>
              <div className="timeline-title">{item.title || item.operation}</div>
              {item.subtitle && <div className="timeline-subtitle mono">{item.subtitle}</div>}
              {item.description && <p className="timeline-desc">{item.description}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
