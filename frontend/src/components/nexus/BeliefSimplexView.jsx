import React, { useMemo } from 'react';
import { Shield, AlertTriangle, Activity, Scale, Info, Sparkles } from 'lucide-react';

export default function BeliefSimplexView({
  trustState = null,
  activeEvent = null,
  policyThresholds = { restricted: 0.60, critical: 0.85 },
}) {
  const mT = trustState?.m_T ?? 0.50;
  const mU = trustState?.m_U ?? 0.10;
  const mTheta = trustState?.m_Theta ?? 0.40;
  const conflictK = trustState?.conflict_K ?? 0.0;
  const policyState = trustState?.policy_state ?? 'NORMAL';

  // Triangle dimensions
  const width = 340;
  const height = 240;
  const pad = 24;

  // Vertex coordinates
  // Top Apex: Ignorance Theta (x: width/2, y: pad)
  // Bottom Left: Distrust U (x: pad, y: height - pad)
  // Bottom Right: Trust T (x: width - pad, y: height - pad)
  const pTheta = { x: width / 2, y: pad };
  const pU = { x: pad, y: height - pad };
  const pT = { x: width - pad, y: height - pad };

  // Barycentric to Cartesian coordinate mapping
  // P = mTheta * pTheta + mU * pU + mT * pT
  const pointPos = useMemo(() => {
    const x = mTheta * pTheta.x + mU * pU.x + mT * pT.x;
    const y = mTheta * pTheta.y + mU * pU.y + mT * pT.y;
    return { x, y };
  }, [mT, mU, mTheta]);

  // Determine policy posture color
  const stateColor = policyState === 'CRITICAL' ? '#ef4444' : policyState === 'RESTRICTED' ? '#f59e0b' : '#10b981';

  // Plain language explanation of belief dynamics
  const explanation = useMemo(() => {
    if (mU >= policyThresholds.critical) {
      return {
        title: 'Critical Distrust & Containment Threshold Reached',
        desc: `Distrust mass m(U) = ${mU.toFixed(2)} exceeds critical ceiling (${policyThresholds.critical}). Reference Monitor enforces complete privilege revocation.`,
        severity: 'CRITICAL',
      };
    } else if (mU >= policyThresholds.restricted) {
      return {
        title: 'Restricted Security Boundary Triggered',
        desc: `Distrust mass m(U) = ${mU.toFixed(2)} crossed restriction threshold (${policyThresholds.restricted}). Ephemeral write capabilities are quarantined.`,
        severity: 'RESTRICTED',
      };
    } else if (conflictK > 0.35) {
      return {
        title: 'High Invariant Discordance (Conflict K)',
        desc: `Observed conflicting evidence signals (K = ${conflictK.toFixed(3)}). Dempster normalization penalizes contradictory telemetry.`,
        severity: 'AMBER',
      };
    } else {
      return {
        title: 'Compliant Execution Within Bounded Envelope',
        desc: `Trust mass m(T) = ${mT.toFixed(2)} dominates. Operations remain inside authorized capability leases.`,
        severity: 'NORMAL',
      };
    }
  }, [mT, mU, conflictK, policyThresholds]);

  return (
    <div
      className="belief-simplex-container"
      style={{
        background: 'rgba(6, 21, 15, 0.85)',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        borderRadius: '10px',
        padding: '16px',
        color: '#f0fdf4',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.6)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Scale size={16} color="#8b5cf6" />
          <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em' }}>
            DEMPSTER–SHAFER BELIEF SIMPLEX
          </span>
        </div>
        <div
          style={{
            fontSize: '11px',
            fontFamily: 'monospace',
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: '4px',
            backgroundColor: `${stateColor}20`,
            color: stateColor,
            border: `1px solid ${stateColor}60`,
          }}
        >
          POSTURE: {policyState}
        </div>
      </div>

      {/* SVG Barycentric Triangle */}
      <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
        <svg width={width} height={height} style={{ overflow: 'visible' }}>
          {/* Shaded Policy Zones */}
          <defs>
            <linearGradient id="simplexGrad" x1="0%" y1="100%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(239, 68, 68, 0.15)" />
              <stop offset="50%" stopColor="rgba(245, 158, 11, 0.1)" />
              <stop offset="100%" stopColor="rgba(16, 185, 129, 0.15)" />
            </linearGradient>
          </defs>

          {/* Main Simplex Triangle */}
          <polygon
            points={`${pTheta.x},${pTheta.y} ${pU.x},${pU.y} ${pT.x},${pT.y}`}
            fill="url(#simplexGrad)"
            stroke="rgba(148, 163, 184, 0.4)"
            strokeWidth="1.5"
          />

          {/* Policy Threshold Lines */}
          {/* Restricted Line (mU = 0.60) */}
          <line
            x1={pU.x + (pTheta.x - pU.x) * (1 - policyThresholds.restricted)}
            y1={pU.y + (pTheta.y - pU.y) * (1 - policyThresholds.restricted)}
            x2={pU.x + (pT.x - pU.x) * policyThresholds.restricted}
            y2={pU.y}
            stroke="rgba(245, 158, 11, 0.6)"
            strokeDasharray="4 3"
            strokeWidth="1.2"
          />

          {/* Critical Line (mU = 0.85) */}
          <line
            x1={pU.x + (pTheta.x - pU.x) * (1 - policyThresholds.critical)}
            y1={pU.y + (pTheta.y - pU.y) * (1 - policyThresholds.critical)}
            x2={pU.x + (pT.x - pU.x) * policyThresholds.critical}
            y2={pU.y}
            stroke="rgba(239, 68, 68, 0.7)"
            strokeDasharray="4 3"
            strokeWidth="1.2"
          />

          {/* Vertex Labels */}
          <text x={pTheta.x} y={pTheta.y - 8} fill="#a855f7" fontSize="11" fontWeight="700" textAnchor="middle">
            m(Θ) Ignorance ({mTheta.toFixed(2)})
          </text>
          <text x={pU.x} y={pU.y + 16} fill="#ef4444" fontSize="11" fontWeight="700" textAnchor="middle">
            m(U) Distrust ({mU.toFixed(2)})
          </text>
          <text x={pT.x} y={pT.y + 16} fill="#10b981" fontSize="11" fontWeight="700" textAnchor="middle">
            m(T) Trust ({mT.toFixed(2)})
          </text>

          {/* Animated Belief Point */}
          <circle
            cx={pointPos.x}
            cy={pointPos.y}
            r="12"
            fill={`${stateColor}30`}
          />
          <circle
            cx={pointPos.x}
            cy={pointPos.y}
            r="6"
            fill={stateColor}
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Orthogonal Conflict K Gauge */}
      <div style={{ marginTop: '16px', background: 'rgba(30, 41, 59, 0.6)', borderRadius: '6px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '6px' }}>
          <span style={{ color: '#cbd5e1', fontWeight: 600 }}>Orthogonal Conflict Gauge (K):</span>
          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: conflictK > 0.4 ? '#ef4444' : '#38bdf8' }}>
            {conflictK.toFixed(4)}
          </span>
        </div>
        <div style={{ width: '100%', height: '6px', backgroundColor: 'rgba(15, 23, 42, 0.8)', borderRadius: '3px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(100, conflictK * 100)}%`,
              height: '100%',
              backgroundColor: conflictK > 0.4 ? '#ef4444' : conflictK > 0.2 ? '#f59e0b' : '#38bdf8',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
        <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>
          Note: Conflict K measures mass collision under Dempster's rule; not a fourth mass.
        </div>
      </div>

      {/* Plain Language Forensic Explanation Card */}
      <div
        style={{
          marginTop: '12px',
          padding: '10px 12px',
          borderRadius: '6px',
          borderLeft: `3px solid ${stateColor}`,
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#f8fafc', marginBottom: '4px' }}>
          {explanation.title}
        </div>
        <div style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.4 }}>
          {explanation.desc}
        </div>
      </div>
    </div>
  );
}
