import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import VerdictBadge from '../ui/VerdictBadge';
import './StateHeroGauge.css';

export default function StateHeroGauge() {
  const {
    trust,
    securityState,
    stateReason,
    complianceStreak,
    activeAgentId,
  } = useStore();

  const mT = trust?.m_T ?? 0.0;
  const mU = trust?.m_U ?? 0.0;
  const mTheta = trust?.m_Theta ?? 1.0;
  const conflictK = trust?.conflict_K ?? 0.0;

  // Animated trust value for smooth transition over 600ms
  const [displayMt, setDisplayMt] = useState(mT);
  useEffect(() => {
    const startTime = performance.now();
    const startVal = displayMt;
    const targetVal = mT;
    const duration = 600;

    let animId;
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayMt(startVal + (targetVal - startVal) * eased);
      if (progress < 1) animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [mT]);

  const postureLabel =
    (mTheta > 0.6 && mT < 0.1 && mU < 0.1) || securityState === 'UNVERIFIED'
      ? 'UNVERIFIED'
      : securityState === 'QUARANTINE' || securityState === 'CRITICAL' || mU >= 0.85
      ? 'QUARANTINE'
      : securityState === 'RESTRICTED' || mU >= 0.60
      ? 'RESTRICTED'
      : mT >= 0.60
      ? 'TRUSTED'
      : 'NORMAL';

  // Color mapping based on posture state
  const stateColor =
    postureLabel === 'TRUSTED' || postureLabel === 'NORMAL'
      ? '#34D399'
      : postureLabel === 'RESTRICTED'
      ? '#FBBF24'
      : postureLabel === 'QUARANTINE'
      ? '#F87171'
      : '#A78BFA'; // UNVERIFIED

  const stateVariant = postureLabel.toLowerCase();

  // SVG Gauge calculations (140px diameter)
  const R = 54;
  const circ = 2 * Math.PI * R;
  const trustDash = displayMt * circ;

  return (
    <div className={`posture-hero-panel panel is-${stateVariant}`}>
      {/* Header with badge */}
      <div className="posture-header">
        <div className="posture-title-wrap">
          <span className="eyebrow">KERNEL SECURITY POSTURE</span>
          <h3 className="card-title">Security Posture & Trust</h3>
        </div>
        <VerdictBadge verdict={postureLabel} size="md" />
      </div>

      {/* Main body: Compact Gauge (136px) | Metrics 2x2 */}
      <div className="posture-center-row">
        {/* Gauge ring (136px) */}
        <div className="gauge-container" title={`Trust: ${formatMass(mT)}\nSuspicion: ${formatMass(mU)}\nUnknown: ${formatMass(mTheta)}`}>
          <svg viewBox="0 0 140 140" className="gauge-svg">
            <defs>
              <linearGradient id="shg-trustGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
              <linearGradient id="shg-suspGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FCA5A5" />
                <stop offset="100%" stopColor="#F87171" />
              </linearGradient>
            </defs>

            {/* Track */}
            <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(140, 170, 255, 0.08)" strokeWidth="10" />

            {/* Posture-colored arc (trust value) */}
            <circle
              cx="70" cy="70" r={R}
              fill="none"
              stroke={stateColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${trustDash} ${circ}`}
              strokeDashoffset={circ * 0.25}
              className="gauge-arc"
            />

            {/* Suspicion overlay arc */}
            {mU > 0.01 && (
              <circle
                cx="70" cy="70" r={R - 14}
                fill="none"
                stroke="url(#shg-suspGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${mU * 2 * Math.PI * (R - 14)} ${2 * Math.PI * (R - 14)}`}
                strokeDashoffset={2 * Math.PI * (R - 14) * 0.25}
                className="gauge-arc"
                opacity="0.75"
              />
            )}
          </svg>

            {/* Center value: 28px mono + 11px label */}
          <div className="gauge-center">
            <span className="gauge-value mono">{formatMass(displayMt)}</span>
            <span className="gauge-label mono">Trust</span>
          </div>
        </div>

        {/* Metrics 2×2 grid */}
        <div className="metrics-col">
          <div className="metrics-grid">
            <div className="metric-chip" title="m(T) Trust: Verified adherence to capability bounds">
              <div className="metric-chip-header">
                <span className="metric-sym text-allow">m(T)</span>
                <span className="metric-val mono">{formatMass(mT)}</span>
              </div>
              <span className="metric-name">Trust</span>
              <div className="metric-bar"><div className="metric-bar-fill bar-trust" style={{ width: `${mT * 100}%` }} /></div>
            </div>

            <div className="metric-chip" title="m(U) Suspicion: Disbelief from policy violations">
              <div className="metric-chip-header">
                <span className="metric-sym text-deny">m(U)</span>
                <span className="metric-val mono">{formatMass(mU)}</span>
              </div>
              <span className="metric-name">Suspicion</span>
              <div className="metric-bar"><div className="metric-bar-fill bar-suspicion" style={{ width: `${mU * 100}%` }} /></div>
            </div>

            <div className="metric-chip" title="m(Θ) Unknown: Epistemic uncertainty mass">
              <div className="metric-chip-header">
                <span className="metric-sym text-unknown">m(Θ)</span>
                <span className="metric-val mono">{formatMass(mTheta)}</span>
              </div>
              <span className="metric-name">Unknown</span>
              <div className="metric-bar"><div className="metric-bar-fill bar-unknown" style={{ width: `${mTheta * 100}%` }} /></div>
            </div>

            <div className="metric-chip" title="Conflict K: Dempster evidence contradiction measure">
              <div className="metric-chip-header">
                <span className="metric-sym text-restrict">K</span>
                <span className="metric-val mono">{formatMass(conflictK)}</span>
              </div>
              <span className="metric-name">Conflict</span>
              <div className="metric-bar"><div className="metric-bar-fill bar-conflict" style={{ width: `${Math.min(conflictK * 100, 100)}%` }} /></div>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance Streak: 16px margin below metrics */}
      <div className="compliance-section">
        <div className="compliance-header">
          <span className="compliance-label mono">Compliance streak</span>
          <span className="compliance-count mono">{complianceStreak}/4 verified</span>
        </div>
        <div className="compliance-track">
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = idx < complianceStreak;
            const segType = securityState === 'RESTRICTED' ? 'seg-caution' : 'seg-allow';
            return (
              <div
                key={idx}
                className={`compliance-seg ${isFilled ? `filled ${segType}` : ''}`}
                title={`Step ${idx + 1}: ${isFilled ? 'Verified compliant syscall' : 'Pending verification'}`}
              />
            );
          })}
        </div>
      </div>

    </div>
  );
}
