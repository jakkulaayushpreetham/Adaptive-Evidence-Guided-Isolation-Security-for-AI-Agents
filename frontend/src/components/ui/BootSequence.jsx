import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle2, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import './BootSequence.css';

const CHECKS = [
  { id: 1, text: 'Hardware Reference Monitor online (eBPF syscall gate)', status: 'ok' },
  { id: 2, text: 'Dempster-Shafer Consensus engine loaded [Frame Θ = {T, U}]', status: 'ok' },
  { id: 3, text: 'Policy engine invariants initialized (RESTRICT: 0.60, CRITICAL: 0.85)', status: 'ok' },
  { id: 4, text: 'Cryptographic capability lease store ready (HMAC-SHA256 tokens)', status: 'ok' },
  { id: 5, text: 'Isolation sandbox namespace: cgroups v2 freezer verified', status: 'ok' },
];

export default function BootSequence({ onComplete }) {
  const { setBootComplete } = useStore();
  const [currentLine, setCurrentLine] = useState(0);
  const [scanlineDone, setScanlineDone] = useState(false);

  useEffect(() => {
    // 1. Scanline animation
    const t0 = setTimeout(() => {
      setScanlineDone(true);
    }, 600);

    // 2. Type out health checks
    const t1 = setTimeout(() => setCurrentLine(1), 1000);
    const t2 = setTimeout(() => setCurrentLine(2), 1500);
    const t3 = setTimeout(() => setCurrentLine(3), 2000);
    const t4 = setTimeout(() => setCurrentLine(4), 2500);
    const t5 = setTimeout(() => setCurrentLine(5), 3000);
    const t6 = setTimeout(() => {
      finishBoot();
    }, 3800);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
    };
  }, []);

  const finishBoot = () => {
    localStorage.setItem('aegis_boot_skipped', 'true');
    setBootComplete(true);
    if (onComplete) onComplete();
  };

  return (
    <div className="boot-sequence-overlay">
      <div className="boot-scanline" />

      <div className="boot-content">
        <div className={`boot-shield-container ${scanlineDone ? 'is-drawn' : ''}`}>
          <Shield size={44} className="boot-shield-icon" />
          <div className="boot-title-row">
            <span className="boot-title">AEGIS-AI</span>
            <span className="boot-version mono">KERNEL v2.4.0-PROD</span>
          </div>
        </div>

        <div className="boot-log-terminal mono">
          {CHECKS.slice(0, currentLine).map((chk) => (
            <div key={chk.id} className="boot-log-line">
              <CheckCircle2 size={13} className="text-trust" />
              <span className="boot-check-text">{chk.text}</span>
              <span className="boot-check-status text-trust">[ONLINE]</span>
            </div>
          ))}
          {currentLine < CHECKS.length && (
            <div className="boot-cursor-line">
              <span className="boot-cursor-prompt">&gt;</span>
              <span className="boot-cursor" />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={finishBoot}
          className="boot-skip-btn mono"
        >
          <span>Skip initialization</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
