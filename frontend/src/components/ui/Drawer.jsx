import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton';
import './Drawer.css';

export default function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  width = 480,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="drawer-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="drawer-container"
        style={{ width: `${width}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <h3 className="drawer-title">{title}</h3>
            {subtitle && <p className="drawer-subtitle">{subtitle}</p>}
          </div>
          <IconButton icon={X} label="Close drawer" onClick={onClose} size="sm" />
        </div>
        <div className="drawer-content">{children}</div>
      </div>
    </div>
  );
}
