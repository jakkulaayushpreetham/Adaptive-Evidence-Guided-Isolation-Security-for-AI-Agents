import React from 'react';
import './Panel.css';

export default function Panel({
  children,
  title,
  subtitle,
  headerAction,
  eyebrow,
  calloutNumber,
  statusVariant, // 'normal' | 'restricted' | 'critical' | 'cyan'
  flush = false,
  className = '',
  ...props
}) {
  const statusClass = statusVariant ? `panel-status-${statusVariant}` : '';
  const flushClass = flush ? 'panel-flush' : '';

  return (
    <section className={`aegis-panel panel ${statusClass} ${flushClass} ${className}`} {...props}>
      {(title || eyebrow || calloutNumber || headerAction) && (
        <header className="aegis-panel-header">
          <div className="aegis-panel-title-group">
            {calloutNumber && <span className="explain-callout">{calloutNumber}</span>}
            <div>
              {eyebrow && <span className="eyebrow aegis-panel-eyebrow">{eyebrow}</span>}
              {title && <h3 className="card-title aegis-panel-title">{title}</h3>}
              {subtitle && <p className="card-subtitle aegis-panel-subtitle">{subtitle}</p>}
            </div>
          </div>
          {headerAction && <div className="aegis-panel-action">{headerAction}</div>}
        </header>
      )}
      <div className="aegis-panel-body">{children}</div>
    </section>
  );
}
