import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import './BeliefMap.css';

export interface BeliefEvent {
  T: number;
  U: number;
  Theta: number;
  time: string; // "HH:MM:SS"
  verdict: 'start' | 'allow' | 'deny';
  operation?: string;
  resource?: string;
}

export interface BeliefMapProps {
  masses: { T: number; U: number; Theta: number };
  history: BeliefEvent[];
  posture: 'UNVERIFIED' | 'TRUSTED' | 'MIXED' | 'RESTRICTED' | 'QUARANTINE';
  restrict?: number;
  critical?: number;
}

export default function BeliefMap({
  masses,
  history = [],
  posture = 'UNVERIFIED',
  restrict = 0.60,
  critical = 0.85,
}: BeliefMapProps) {
  const [showHelp, setShowHelp] = useState(false);
  const [hoveredEvent, setHoveredEvent] = useState<BeliefEvent | null>(null);
  const [hoveredApex, setHoveredApex] = useState<'T' | 'U' | 'Theta' | null>(null);
  const [replayIdx, setReplayIdx] = useState<number | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [probePos, setProbePos] = useState<{ x: number; y: number; T: number; U: number; Theta: number } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dims, setDims] = useState({ w: 460, h: 250 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) {
        setDims({ w: Math.round(width), h: Math.round(height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // History replay player
  useEffect(() => {
    if (!isReplaying) return;
    if (!history || history.length === 0) {
      setIsReplaying(false);
      return;
    }
    let idx = 0;
    setReplayIdx(0);
    const interval = setInterval(() => {
      idx++;
      if (idx >= history.length) {
        clearInterval(interval);
        setTimeout(() => {
          setIsReplaying(false);
          setReplayIdx(null);
        }, 800);
      } else {
        setReplayIdx(idx);
      }
    }, 600);
    return () => clearInterval(interval);
  }, [isReplaying, history]);

  // Active masses (live or during replay)
  const activeMasses = useMemo(() => {
    if (replayIdx !== null && history[replayIdx]) {
      const pt = history[replayIdx];
      return { T: pt.T, U: pt.U, Theta: pt.Theta };
    }
    return masses || { T: 0, U: 0, Theta: 1 };
  }, [replayIdx, history, masses]);

  const mT = Number(activeMasses.T || 0);
  const mU = Number(activeMasses.U || 0);
  const mTheta = Number(activeMasses.Theta ?? Math.max(0, 1 - mT - mU));

  const total = mT + mU + mTheta || 1.0;
  const pctT = ((mT / total) * 100).toFixed(1);
  const pctU = ((mU / total) * 100).toFixed(1);
  const pctTheta = (100 - parseFloat(pctT) - parseFloat(pctU)).toFixed(1);

  // Geometry: expansive triangle maximizing canvas area
  const padTop = 22;
  const padBottom = 22;
  const padSides = 26;
  const W = Math.max(340, dims.w);
  const H = Math.max(220, dims.h);

  const A = useMemo(() => ({ x: W / 2, y: padTop }), [W, padTop]);                     // Top: TRUSTED
  const B = useMemo(() => ({ x: padSides, y: H - padBottom }), [padSides, H, padBottom]); // Bottom-Left: SUSPICIOUS
  const C = useMemo(() => ({ x: W - padSides, y: H - padBottom }), [W, padSides, H, padBottom]); // Bottom-Right: UNCERTAINTY

  // Barycentric to Cartesian converter: P = T*A + U*B + Theta*C
  const toCartesian = useCallback(
    (t: number, u: number, th: number) => ({
      x: t * A.x + u * B.x + th * C.x,
      y: t * A.y + u * B.y + th * C.y,
    }),
    [A, B, C]
  );

  // Cartesian to Barycentric converter
  const toBarycentric = useCallback(
    (px: number, py: number) => {
      const det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
      if (Math.abs(det) < 0.0001) return { T: 0, U: 0, Theta: 1 };
      const t = ((B.y - C.y) * (px - C.x) + (C.x - B.x) * (py - C.y)) / det;
      const u = ((C.y - A.y) * (px - C.x) + (A.x - C.x) * (py - C.y)) / det;
      const th = 1 - t - u;
      return {
        T: Math.max(0, Math.min(1, t)),
        U: Math.max(0, Math.min(1, u)),
        Theta: Math.max(0, Math.min(1, th)),
      };
    },
    [A, B, C]
  );

  // Current barycentric point
  const dotX = mT * A.x + mU * B.x + mTheta * C.x;
  const dotY = mT * A.y + mU * B.y + mTheta * C.y;

  // Projections to the 3 edges
  // Project to base (T = 0): y = B.y
  const projBase = { x: dotX, y: B.y };
  // Project to left edge AC (U = 0) and right edge AB (Theta = 0)
  const projLeftEdge = {
    x: A.x + ((1 - mT) * (B.x - A.x)),
    y: A.y + ((1 - mT) * (B.y - A.y)),
  };
  const projRightEdge = {
    x: A.x + ((1 - mT) * (C.x - A.x)),
    y: A.y + ((1 - mT) * (C.y - A.y)),
  };

  // Threshold lines parallel to AC (lines of constant U)
  const getLineU = useCallback(
    (uVal: number) => ({
      x1: A.x + uVal * (B.x - A.x),
      y1: A.y + uVal * (B.y - A.y),
      x2: C.x + uVal * (B.x - C.x),
      y2: C.y + uVal * (B.y - C.y),
    }),
    [A, B, C]
  );

  const restrictLine = getLineU(restrict);
  const criticalLine = getLineU(critical);

  // Shaded threshold zones
  const critZone = `${criticalLine.x1},${criticalLine.y1} ${B.x},${B.y} ${criticalLine.x2},${criticalLine.y2}`;
  const amberZone = `${restrictLine.x1},${restrictLine.y1} ${criticalLine.x1},${criticalLine.y1} ${criticalLine.x2},${criticalLine.y2} ${restrictLine.x2},${restrictLine.y2}`;

  // Safe autonomous trust zone (mT >= 0.6)
  const trustSafeZone = `${A.x},${A.y} ${A.x + 0.4 * (B.x - A.x)},${A.y + 0.4 * (B.y - A.y)} ${A.x + 0.4 * (C.x - A.x)},${A.y + 0.4 * (C.y - A.y)}`;

  // Epistemic uncertainty zone (mTheta >= 0.6)
  const uncertaintyZone = `${C.x},${C.y} ${C.x + 0.4 * (A.x - C.x)},${C.y + 0.4 * (A.y - C.y)} ${C.x + 0.4 * (B.x - C.x)},${C.y + 0.4 * (B.y - C.y)}`;

  // Ternary Isobar Grid lines (at 0.25, 0.50, 0.75)
  const isobars = useMemo(() => {
    const fractions = [0.25, 0.50, 0.75];
    // T isobars (horizontal lines parallel to BC)
    const tLines = fractions.map((f) => ({
      type: 'T',
      frac: f,
      p1: { x: A.x + (1 - f) * (B.x - A.x), y: A.y + (1 - f) * (B.y - A.y) },
      p2: { x: A.x + (1 - f) * (C.x - A.x), y: A.y + (1 - f) * (C.y - A.y) },
    }));
    // U isobars (parallel to AC)
    const uLines = fractions.map((f) => ({
      type: 'U',
      frac: f,
      p1: { x: A.x + f * (B.x - A.x), y: A.y + f * (B.y - A.y) },
      p2: { x: C.x + f * (B.x - C.x), y: C.y + f * (B.y - C.y) },
    }));
    // Theta isobars (parallel to AB)
    const thLines = fractions.map((f) => ({
      type: 'Theta',
      frac: f,
      p1: { x: A.x + f * (C.x - A.x), y: A.y + f * (C.y - A.y) },
      p2: { x: B.x + f * (C.x - B.x), y: B.y + f * (C.y - B.y) },
    }));
    return { tLines, uLines, thLines };
  }, [A, B, C]);

  // Dominant mass color & status
  let dotColor = 'var(--unknown, #A78BFA)';
  let activeStateLabel = 'EPISTEMIC UNCERTAINTY (INITIAL)';
  if (mU >= critical) {
    dotColor = 'var(--deny, #F87171)';
    activeStateLabel = 'QUARANTINE ENVELOPE (CRITICAL)';
  } else if (mU >= restrict) {
    dotColor = 'var(--restrict, #FBBF24)';
    activeStateLabel = 'RESTRICTED ENVELOPE (CONTAINMENT)';
  } else if (mT >= 0.55) {
    dotColor = 'var(--allow, #34D399)';
    activeStateLabel = 'AUTONOMOUS TRUST BASIN';
  } else if (mTheta >= 0.55) {
    dotColor = 'var(--unknown, #A78BFA)';
    activeStateLabel = 'TABULA RASA / DISCOVERY';
  } else {
    dotColor = 'var(--accent, #3DD6F5)';
    activeStateLabel = 'MIXED EVIDENCE ENVELOPE';
  }

  // History trail points
  const visibleHistory = useMemo(() => {
    const list = replayIdx !== null ? history.slice(0, replayIdx + 1) : history;
    return list.slice(-16).map((pt, idx, arr) => {
      const ptT = Number(pt.T || 0);
      const ptU = Number(pt.U || 0);
      const ptTheta = Number(pt.Theta ?? Math.max(0, 1 - ptT - ptU));
      const opacity = 0.2 + (idx / Math.max(1, arr.length - 1)) * 0.75;
      return {
        ...pt,
        x: ptT * A.x + ptU * B.x + ptTheta * C.x,
        y: ptT * A.y + ptU * B.y + ptTheta * C.y,
        opacity,
      };
    });
  }, [history, replayIdx, A, B, C]);

  // Last move description
  const latestEvent = history.length > 0 ? history[history.length - 1] : null;
  let lastMove = 'Fresh agent admitted at UNCERTAINTY (100% epistemic unknown).';
  if (latestEvent) {
    if (latestEvent.verdict === 'start') {
      lastMove = 'Agent initialized: Zero prior history · 100% Epistemic Uncertainty.';
    } else if (latestEvent.verdict === 'allow') {
      lastMove = `Compliant: Allowed ${latestEvent.operation || 'READ_FILE'} on ${latestEvent.resource || ''} (+m(T))`;
    } else if (latestEvent.verdict === 'deny') {
      lastMove = `Blocked: Syscall invariant fault on ${latestEvent.resource || '/etc/shadow'} (+m(U))`;
    }
  }

  // Executive Dempster verdict & plain-English explanation
  let executiveTitle = 'PROVISIONAL MONITORING ACTIVE';
  let executiveVerdict = 'Evidence is accumulating via Dempster’s Rule of Combination.';
  if (mTheta > 0.6 && mT < 0.1 && mU < 0.1) {
    executiveTitle = 'TABULA RASA (ZERO-KNOWLEDGE INITIALIZATION)';
    executiveVerdict = 'No prior observations exist. In Dempster-Shafer theory, absence of evidence is not suspicion—unverified agents start in epistemic ignorance.';
  } else if (mT >= 0.6) {
    executiveTitle = 'AUTONOMOUS CAPABILITY GRANTS ACTIVE';
    executiveVerdict = `High verified trust mass (${pctT}%). Reference Monitor operates in speculative execution mode with zero lease delays.`;
  } else if (mU >= critical) {
    executiveTitle = 'HARD SECURITY QUARANTINE ENFORCED';
    executiveVerdict = `Critical adversarial mass (${pctU}%). Ring 2 syscall gate has revoked active leases and isolated the agent process.`;
  } else if (mU >= restrict) {
    executiveTitle = 'DEGRADED / RESTRICTED OPERATING ENVELOPE';
    executiveVerdict = `Suspicion exceeds restriction threshold (${pctU}%). Capability leases degraded to 5s with mandatory cryptographic audit.`;
  } else {
    executiveTitle = 'EQUILIBRIUM MONITORING ENVELOPE';
    executiveVerdict = `Balanced belief masses: Trust ${pctT}%, Suspicion ${pctU}%, Epistemic Void ${pctTheta}%. Syscall gate enforces active grants.`;
  }

  // Mouse move handler for interactive simplex probe
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const bary = toBarycentric(px, py);
    // Check if inside triangle
    if (bary.T >= -0.02 && bary.U >= -0.02 && bary.Theta >= -0.02) {
      setProbePos({
        x: px,
        y: py,
        T: bary.T,
        U: bary.U,
        Theta: bary.Theta,
      });
    } else {
      setProbePos(null);
    }
  };

  const handleMouseLeave = () => {
    setProbePos(null);
  };

  // Threshold pill coordinates
  const restrictPillX = Math.max(B.x + 8, restrictLine.x1 + 6);
  const criticalPillX = Math.max(B.x + 8, criticalLine.x1 + 6);

  return (
    <div className={`belief-map-root belief-posture-${posture.toLowerCase()}`}>
      {/* Header - Clean single line */}
      <div className="bm-header">
        <div className="bm-title-row">
          <h3 className="bm-title">Belief Simplex</h3>
          <span className={`bm-posture-badge badge-${posture.toLowerCase()}`}>
            <span className="bm-badge-dot" />
            {posture}
          </span>
        </div>

        <div className="bm-header-actions">
          {history.length > 1 && (
            <button
              type="button"
              className={`bm-replay-btn mono ${isReplaying ? 'is-active' : ''}`}
              onClick={() => setIsReplaying(!isReplaying)}
              title="Animate full belief trajectory history"
            >
              {isReplaying ? '■ Pause' : '▶ Replay'}
            </button>
          )}

          <button
            type="button"
            className="bm-info-btn mono"
            onClick={() => setShowHelp(!showHelp)}
            title="Dempster-Shafer theory explanation"
          >
            Guide
          </button>
        </div>
      </div>

      {/* Popover Mathematical Explainer */}
      {showHelp && (
        <div className="bm-help-modal">
          <div className="bm-help-header">
            <strong>Dempster-Shafer Theory in Adaptive OS</strong>
            <button type="button" onClick={() => setShowHelp(false)} className="bm-close-btn">
              ✕
            </button>
          </div>
          <div className="bm-formula-banner mono">
            Frame of Discernment: Θ = &#123;Trustworthy, Adversarial&#125; · Focal Masses: m(T) + m(U) + m(Θ) = 1.000
          </div>
          <ul className="bm-help-list">
            <li>
              <strong>Top Apex [m(T)]:</strong> Verified Capability Adherence. Increases (+0.040 to +0.080) when agent executes compliant syscalls.
            </li>
            <li>
              <strong>Bottom-Left Apex [m(U)]:</strong> Suspicion & Policy Violations. Spikes (+0.150 to +0.300) when syscall invariants are breached.
            </li>
            <li>
              <strong>Bottom-Right Apex [m(Θ)]:</strong> Epistemic Ignorance (Tabula Rasa). Fresh agents start at 100% uncertainty without suspicion.
            </li>
            <li>
              <strong>Dempster Combination:</strong> Fuses sequential telemetry packets without assuming uniform prior probabilities.
            </li>
          </ul>
        </div>
      )}

      {/* Last Event Ticker */}
      <div className="bm-last-move-bar mono">
        <span className="bm-ticker-bullet">●</span>
        <span className="bm-last-move-text">{lastMove}</span>
      </div>

      {/* Canvas: Ternary Simplex SVG */}
      <div className="bm-canvas-container" ref={containerRef}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          className="bm-svg"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <defs>
            {/* Primary Tri-Color Simplex Fill Gradient */}
            <linearGradient id="bmp-grad" x1="50%" y1="0%" x2="20%" y2="100%">
              <stop offset="0%" stopColor="var(--allow, #34D399)" stopOpacity="0.18" />
              <stop offset="50%" stopColor="var(--accent, #3DD6F5)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--unknown, #A78BFA)" stopOpacity="0.12" />
            </linearGradient>

            {/* Glowing Dot Filter */}
            <filter id="bmp-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Isobar Pattern */}
            <pattern id="bmp-hatch-crit" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="var(--deny, #F87171)" strokeWidth="1.2" opacity="0.4" />
            </pattern>
            <pattern id="bmp-hatch-amber" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="var(--restrict, #FBBF24)" strokeWidth="1.2" opacity="0.3" />
            </pattern>
          </defs>

          {/* Base Simplex Triangle */}
          <polygon
            points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
            fill="url(#bmp-grad)"
            stroke="var(--border, rgba(140, 170, 255, 0.35))"
            strokeWidth="2"
          />

          {/* Semantic Zones Shading */}
          <polygon points={trustSafeZone} fill="var(--allow, #34D399)" opacity="0.08" />
          <polygon points={uncertaintyZone} fill="var(--unknown, #A78BFA)" opacity="0.08" />
          <polygon points={amberZone} fill="url(#bmp-hatch-amber)" />
          <polygon points={critZone} fill="url(#bmp-hatch-crit)" />

          {/* Ternary Isobar Coordinate Grid (25%, 50%, 75%) */}
          <g className="bm-isobars-group" opacity="0.4">
            {isobars.tLines.map((line, i) => (
              <line
                key={`t-${i}`}
                x1={line.p1.x} y1={line.p1.y}
                x2={line.p2.x} y2={line.p2.y}
                stroke="var(--allow, #34D399)"
                strokeWidth="0.8"
                strokeDasharray="2 4"
              />
            ))}
            {isobars.uLines.map((line, i) => (
              <line
                key={`u-${i}`}
                x1={line.p1.x} y1={line.p1.y}
                x2={line.p2.x} y2={line.p2.y}
                stroke="var(--deny, #F87171)"
                strokeWidth="0.8"
                strokeDasharray="2 4"
              />
            ))}
            {isobars.thLines.map((line, i) => (
              <line
                key={`th-${i}`}
                x1={line.p1.x} y1={line.p1.y}
                x2={line.p2.x} y2={line.p2.y}
                stroke="var(--unknown, #A78BFA)"
                strokeWidth="0.8"
                strokeDasharray="2 4"
              />
            ))}
          </g>

          {/* Threshold Lines */}
          <line
            x1={restrictLine.x1} y1={restrictLine.y1}
            x2={restrictLine.x2} y2={restrictLine.y2}
            stroke="var(--restrict, #FBBF24)" strokeWidth="1.6" strokeDasharray="6 4"
          />
          <line
            x1={criticalLine.x1} y1={criticalLine.y1}
            x2={criticalLine.x2} y2={criticalLine.y2}
            stroke="var(--deny, #F87171)" strokeWidth="1.8" strokeDasharray="6 4"
          />

          {/* Threshold Contour Labels */}
          <g>
            <rect
              x={restrictPillX} y={restrictLine.y1 - 10}
              width={76} height={18} rx={4}
              fill="rgba(10, 16, 32, 0.94)" stroke="var(--restrict, #FBBF24)" strokeWidth="0.9"
            />
            <text
              x={restrictPillX + 38} y={restrictLine.y1 + 3}
              textAnchor="middle"
              fill="var(--restrict, #FBBF24)" fontSize="10" fontFamily="var(--font-mono)" fontWeight="700"
            >
              Restrict {restrict.toFixed(2)}
            </text>
          </g>
          <g>
            <rect
              x={criticalPillX} y={criticalLine.y1 - 10}
              width={74} height={18} rx={4}
              fill="rgba(10, 16, 32, 0.94)" stroke="var(--deny, #F87171)" strokeWidth="0.9"
            />
            <text
              x={criticalPillX + 37} y={criticalLine.y1 + 3}
              textAnchor="middle"
              fill="var(--deny, #F87171)" fontSize="10" fontFamily="var(--font-mono)" fontWeight="700"
            >
              Critical {critical.toFixed(2)}
            </text>
          </g>

          {/* Active 3-Axis Barycentric Projection Rays */}
          <g className="bm-projections-g" strokeDasharray="3 3" opacity="0.65">
            {/* Projection to base (m(T) ray) */}
            <line x1={dotX} y1={dotY} x2={projBase.x} y2={projBase.y} stroke="var(--allow, #34D399)" strokeWidth="1.2" />
            {/* Projection to left edge (m(U) ray) */}
            <line x1={dotX} y1={dotY} x2={projLeftEdge.x} y2={projLeftEdge.y} stroke="var(--deny, #F87171)" strokeWidth="1.2" />
            {/* Projection to right edge (m(Theta) ray) */}
            <line x1={dotX} y1={dotY} x2={projRightEdge.x} y2={projRightEdge.y} stroke="var(--unknown, #A78BFA)" strokeWidth="1.2" />
          </g>

          {/* History Polyline Trail */}
          {visibleHistory.length > 1 && (
            <polyline
              points={visibleHistory.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="var(--accent, #3DD6F5)"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity="0.6"
            />
          )}

          {/* History Trail Dots */}
          {visibleHistory.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x} cy={pt.y} r="3.5"
              fill={pt.verdict === 'deny' ? 'var(--deny, #F87171)' : pt.verdict === 'start' ? 'var(--unknown, #A78BFA)' : 'var(--allow, #34D399)'}
              opacity={pt.opacity}
              stroke="#FFFFFF"
              strokeWidth="1"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredEvent(pt)}
              onMouseLeave={() => setHoveredEvent(null)}
            />
          ))}

          {/* Interactive Mouse Probe Reticle */}
          {probePos && (
            <g className="bm-probe-reticle" pointerEvents="none">
              <circle cx={probePos.x} cy={probePos.y} r="18" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="2 3" opacity="0.7" />
              <line x1={probePos.x - 12} y1={probePos.y} x2={probePos.x + 12} y2={probePos.y} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
              <line x1={probePos.x} y1={probePos.y - 12} x2={probePos.x} y2={probePos.y + 12} stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
            </g>
          )}

          {/* Active Agent Dot with Animated Concentric Radar Rings */}
          <circle cx={dotX} cy={dotY} r="18" fill={dotColor} opacity="0.2" className="bm-halo-outer" />
          <circle cx={dotX} cy={dotY} r="12" fill={dotColor} opacity="0.35" className="bm-halo-inner" />
          <circle
            cx={dotX} cy={dotY} r="7.5"
            fill={dotColor}
            stroke="#FFFFFF"
            strokeWidth="2.5"
            filter="url(#bmp-glow)"
          />

          {/* Floating Coordinate Pill on the Active Dot */}
          <g transform={`translate(${Math.min(W - 140, Math.max(140, dotX))}, ${Math.max(34, dotY - 20)})`} pointerEvents="none">
            <rect
              x="-68" y="-12" width="136" height="22" rx="11"
              fill="rgba(10, 16, 32, 0.94)" stroke={dotColor} strokeWidth="1.5"
              filter="drop-shadow(0 4px 12px rgba(0,0,0,0.6))"
            />
            <text
              x="0" y="3" textAnchor="middle"
              fill="#FFFFFF" fontSize="10" fontFamily="var(--font-mono)" fontWeight="700"
            >
              T:{pctT}% · U:{pctU}% · Θ:{pctTheta}%
            </text>
          </g>

          {/* Vertex Apex Interactive Nodes & Badges */}
          {/* TOP: TRUSTED */}
          <g
            className="bm-apex-g"
            onMouseEnter={() => setHoveredApex('T')}
            onMouseLeave={() => setHoveredApex(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={A.x} cy={A.y} r="6" fill="var(--allow, #34D399)" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={A.x} y={A.y - 18} textAnchor="middle"
              fill="var(--allow, #34D399)" fontSize="13" fontWeight="800" fontFamily="var(--font-display)"
              filter={hoveredApex === 'T' ? 'drop-shadow(0 0 10px #34D399)' : 'none'}
            >
              TRUSTED m(T)
            </text>
            <text
              x={A.x} y={A.y - 6} textAnchor="middle"
              fill="var(--muted, #93A1BF)" fontSize="10" fontFamily="var(--font-mono)"
            >
              Capability Compliance
            </text>
          </g>

          {/* BOTTOM-LEFT: SUSPICIOUS */}
          <g
            className="bm-apex-g"
            onMouseEnter={() => setHoveredApex('U')}
            onMouseLeave={() => setHoveredApex(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={B.x} cy={B.y} r="6" fill="var(--deny, #F87171)" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={B.x} y={B.y + 18} textAnchor="start"
              fill="var(--deny, #F87171)" fontSize="13" fontWeight="800" fontFamily="var(--font-display)"
              filter={hoveredApex === 'U' ? 'drop-shadow(0 0 10px #F87171)' : 'none'}
            >
              SUSPICIOUS m(U)
            </text>
            <text
              x={B.x} y={B.y + 30} textAnchor="start"
              fill="var(--muted, #93A1BF)" fontSize="10" fontFamily="var(--font-mono)"
            >
              Invariant Faults
            </text>
          </g>

          {/* BOTTOM-RIGHT: UNCERTAINTY */}
          <g
            className="bm-apex-g"
            onMouseEnter={() => setHoveredApex('Theta')}
            onMouseLeave={() => setHoveredApex(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={C.x} cy={C.y} r="6" fill="var(--unknown, #A78BFA)" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={C.x} y={C.y + 18} textAnchor="end"
              fill="var(--unknown, #A78BFA)" fontSize="13" fontWeight="800" fontFamily="var(--font-display)"
              filter={hoveredApex === 'Theta' ? 'drop-shadow(0 0 10px #A78BFA)' : 'none'}
            >
              UNCERTAINTY m(Θ)
            </text>
            <text
              x={C.x} y={C.y + 30} textAnchor="end"
              fill="var(--muted, #93A1BF)" fontSize="10" fontFamily="var(--font-mono)"
            >
              Epistemic Ignorance
            </text>
          </g>
        </svg>

        {/* Hover Tooltip for history trail dots */}
        {hoveredEvent && (
          <div
            className="bm-hover-tooltip mono"
            style={{
              left: `${(hoveredEvent.x / W) * 100}%`,
              top: `${(hoveredEvent.y / H) * 100}%`,
            }}
          >
            <div className="bm-tip-header">
              <span>{hoveredEvent.time}</span>
              <span className={`bm-tip-chip chip-${hoveredEvent.verdict}`}>
                {hoveredEvent.verdict.toUpperCase()}
              </span>
            </div>
            {hoveredEvent.operation && (
              <div className="bm-tip-op">
                {hoveredEvent.operation} {hoveredEvent.resource}
              </div>
            )}
            <div className="bm-tip-masses">
              T: {hoveredEvent.T.toFixed(3)} · U: {hoveredEvent.U.toFixed(3)} · Θ: {hoveredEvent.Theta.toFixed(3)}
            </div>
          </div>
        )}

        {/* Live Interactive Probe Tooltip */}
        {probePos && (
          <div
            className="bm-probe-tooltip mono"
            style={{
              left: `${(probePos.x / W) * 100}%`,
              top: `${(probePos.y / H) * 100}%`,
            }}
          >
            <div className="bm-probe-title">INSPECTION COORDINATE</div>
            <div className="bm-probe-values">
              <span className="text-allow">T: {(probePos.T * 100).toFixed(1)}%</span>
              <span className="text-deny">U: {(probePos.U * 100).toFixed(1)}%</span>
              <span className="text-unknown">Θ: {(probePos.Theta * 100).toFixed(1)}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
