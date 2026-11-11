import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Radio,
  Sliders,
  Layers,
  Terminal,
  Play,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../api/client';

export default function PresentationModeOverlay({
  isOpen = false,
  onClose = () => {},
}) {
  const [mode, setMode] = useState('LIVE'); // 'LIVE' | 'SIMULATED'
  const [data, setData] = useState(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoading(true);

    api.nexusGetDemonstration(mode)
      .then((res) => {
        if (!isMounted) return;
        setData(res);
        setChapterIdx(0);
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, mode]);

  // Keyboard navigation (Arrow keys, Escape)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setChapterIdx((prev) => Math.min((data?.chapters?.length || 1) - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setChapterIdx((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, data, onClose]);

  if (!isOpen) return null;

  const chapters = data?.chapters || [];
  const currentChapter = chapters[chapterIdx] || {
    title: 'Loading Chapter...',
    subtitle: '',
    narration: '',
  };

  const isSimulated = mode === 'SIMULATED' || data?.is_simulated;

  return (
    <div
      className="nexus-presentation-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#05070a',
        zIndex: 200,
        display: 'flex',
        flexDirection: 'column',
        color: '#f8fafc',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      {/* Top Presentation Bar */}
      <div
        style={{
          height: '64px',
          borderBottom: '1px solid rgba(51, 65, 85, 0.6)',
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 32px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={20} color="#06b6d4" />
            <span style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '0.06em' }}>
              AEGIS NEXUS
            </span>
            <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 500 }}>
              | FACULTY DEMONSTRATION SUITE
            </span>
          </div>

          {/* Persistent Simulated Data Warning Pill */}
          {isSimulated ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                backgroundColor: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid #f59e0b',
                borderRadius: '6px',
                color: '#fbbf24',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              <Radio size={12} className="pulse-icon" />
              <span>SIMULATED DATA (DETERMINISTIC ACADEMIC BENCHMARK)</span>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10b981',
                borderRadius: '6px',
                color: '#34d399',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              <ShieldCheck size={13} />
              <span>LIVE EVIDENCE MODE (REAL AUDIT LEDGER)</span>
            </div>
          )}
        </div>

        {/* Mode Switcher & Exit Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              background: '#0f172a',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              borderRadius: '6px',
              padding: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setMode('LIVE')}
              style={{
                padding: '4px 12px',
                fontSize: '11px',
                fontWeight: 600,
                borderRadius: '4px',
                border: 'none',
                backgroundColor: mode === 'LIVE' ? '#06b6d4' : 'transparent',
                color: mode === 'LIVE' ? '#082f49' : '#94a3b8',
                cursor: 'pointer',
              }}
            >
              LIVE
            </button>
            <button
              type="button"
              onClick={() => setMode('SIMULATED')}
              style={{
                padding: '4px 12px',
                fontSize: '11px',
                fontWeight: 600,
                borderRadius: '4px',
                border: 'none',
                backgroundColor: mode === 'SIMULATED' ? '#f59e0b' : 'transparent',
                color: mode === 'SIMULATED' ? '#451a03' : '#94a3b8',
                cursor: 'pointer',
              }}
            >
              SIMULATED
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Exit Presentation Mode (Esc)"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: '#f8fafc',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <X size={15} />
            <span>Exit (Esc)</span>
          </button>
        </div>
      </div>

      {/* Main Presentation Stage */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 380px',
          overflow: 'hidden',
        }}
      >
        {/* Left Side: Cinematic Narrative Focus */}
        <div
          style={{
            padding: '48px 64px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {/* Chapter Step Indicator */}
          <div
            style={{
              fontSize: '13px',
              fontFamily: 'monospace',
              fontWeight: 700,
              color: '#06b6d4',
              letterSpacing: '0.08em',
              marginBottom: '12px',
            }}
          >
            CHAPTER {chapterIdx + 1} OF {chapters.length}
          </div>

          {/* Chapter Main Title */}
          <h1
            style={{
              fontSize: '36px',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              margin: '0 0 8px 0',
              lineHeight: 1.2,
            }}
          >
            {currentChapter.title}
          </h1>

          {/* Subtitle */}
          <div
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#38bdf8',
              marginBottom: '28px',
            }}
          >
            {currentChapter.subtitle}
          </div>

          {/* Narration Body */}
          <p
            style={{
              fontSize: '18px',
              lineHeight: 1.6,
              color: '#cbd5e1',
              maxWidth: '720px',
              margin: '0 0 32px 0',
            }}
          >
            {currentChapter.narration}
          </p>

          {/* Containment Banner if chapter specifies */}
          {currentChapter.containment_banner && (
            <div
              style={{
                maxWidth: '680px',
                padding: '16px 24px',
                backgroundColor: 'rgba(239, 68, 68, 0.25)',
                border: '2px solid #ef4444',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                boxShadow: '0 8px 32px rgba(239, 68, 68, 0.3)',
                marginBottom: '28px',
              }}
            >
              <ShieldAlert size={28} color="#ef4444" />
              <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.06em', color: '#fca5a5' }}>
                {currentChapter.containment_banner}
              </div>
            </div>
          )}

          {/* Active Security Invariant Box */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 16px',
              backgroundColor: 'rgba(30, 41, 59, 0.6)',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              borderRadius: '6px',
              fontSize: '13px',
              color: '#94a3b8',
              width: 'fit-content',
            }}
          >
            <span style={{ color: '#06b6d4', fontWeight: 700 }}>Active Invariant:</span>
            <span>{currentChapter.active_boundary}</span>
          </div>
        </div>

        {/* Right Side: Chapter Navigator & Forensic Checklist */}
        <div
          style={{
            borderLeft: '1px solid rgba(51, 65, 85, 0.6)',
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.06em', marginBottom: '16px' }}>
            DEMONSTRATION ROADMAP
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflowY: 'auto' }}>
            {chapters.map((ch, idx) => (
              <div
                key={ch.chapter_index}
                onClick={() => setChapterIdx(idx)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '6px',
                  backgroundColor: idx === chapterIdx ? 'rgba(6, 182, 212, 0.15)' : 'rgba(30, 41, 59, 0.4)',
                  border: `1px solid ${idx === chapterIdx ? '#06b6d4' : 'rgba(51, 65, 85, 0.6)'}`,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ fontSize: '11px', color: idx === chapterIdx ? '#38bdf8' : '#94a3b8', fontFamily: 'monospace' }}>
                  CHAPTER {ch.chapter_index}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: idx === chapterIdx ? '#ffffff' : '#cbd5e1' }}>
                  {ch.title.split(': ')[1] || ch.title}
                </div>
              </div>
            ))}
          </div>

          {/* Navigation Controls */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
            <button
              type="button"
              onClick={() => setChapterIdx((prev) => Math.max(0, prev - 1))}
              disabled={chapterIdx === 0}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                border: '1px solid rgba(51, 65, 85, 0.8)',
                color: chapterIdx === 0 ? '#475569' : '#f8fafc',
                fontSize: '13px',
                fontWeight: 600,
                cursor: chapterIdx === 0 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => setChapterIdx((prev) => Math.min(chapters.length - 1, prev + 1))}
              disabled={chapterIdx === chapters.length - 1}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#06b6d4',
                border: 'none',
                color: '#082f49',
                fontSize: '13px',
                fontWeight: 700,
                cursor: chapterIdx === chapters.length - 1 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>Next Chapter</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
