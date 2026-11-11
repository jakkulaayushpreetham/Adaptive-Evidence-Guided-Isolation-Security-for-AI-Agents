import React, { useEffect, useState, useRef } from 'react';
import { X, ArrowRight, ShieldAlert, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import './Toast.css';

export default function Toast({
  message,
  type = 'info', // 'info' | 'trust' | 'caution' | 'danger' | 'error'
  onClose,
  duration = 5000,
}) {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const startXRef = useRef(0);
  const currentXRef = useRef(0);
  const toastRef = useRef(null);

  useEffect(() => {
    if (duration > 0 && !isDragging && !isDismissing) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, isDragging, isDismissing]);

  const handleDismiss = () => {
    setIsDismissing(true);
    setTimeout(() => {
      onClose();
    }, 220);
  };

  const onPointerDown = (e) => {
    // Prevent drag if clicking close button
    if (e.target.closest('.toast-close')) return;
    setIsDragging(true);
    startXRef.current = e.clientX;
    currentXRef.current = 0;
    if (toastRef.current) {
      toastRef.current.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e) => {
    if (!isDragging || isDismissing) return;
    const diff = e.clientX - startXRef.current;
    // Only allow sliding rightwards (diff > 0)
    if (diff > 0) {
      currentXRef.current = diff;
      setDragX(diff);
    } else {
      currentXRef.current = 0;
      setDragX(0);
    }
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (toastRef.current) {
      try {
        toastRef.current.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }

    // If dragged right more than 55px, dismiss
    if (currentXRef.current > 55) {
      handleDismiss();
    } else {
      // Spring back to 0
      setDragX(0);
    }
  };

  // Determine icon by type
  const getIcon = () => {
    if (type === 'danger' || type === 'error') return <ShieldAlert size={14} className="toast-type-icon text-deny" />;
    if (type === 'caution' || type === 'warning') return <AlertTriangle size={14} className="toast-type-icon text-restrict" />;
    if (type === 'trust' || type === 'success') return <CheckCircle2 size={14} className="toast-type-icon text-allow" />;
    return <Info size={14} className="toast-type-icon text-cyan" />;
  };

  const opacity = isDismissing ? 0 : Math.max(0.15, 1 - dragX / 160);
  const translateX = isDismissing ? '120%' : `${dragX}px`;

  return (
    <div
      ref={toastRef}
      className={`toast-item toast-${type} ${isDragging ? 'is-dragging' : ''} ${isDismissing ? 'is-dismissing' : ''}`}
      role="alert"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        transform: `translateX(${translateX})`,
        opacity: opacity,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'pan-y',
        transition: isDragging
          ? 'none'
          : 'transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.22s ease',
      }}
      title="Slide or swipe right to clear notification"
    >
      <div className="toast-left-icon">
        {getIcon()}
      </div>

      <div className="toast-message-wrap">
        <span className="toast-message">{message}</span>
        {dragX > 15 && (
          <span className="toast-swipe-indicator mono">
            <span>Slide right to clear</span>
            <ArrowRight size={11} className="animate-pulse" />
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
        aria-label="Close notification"
        className="toast-close"
        title="Dismiss"
      >
        <X size={13} />
      </button>
    </div>
  );
}
