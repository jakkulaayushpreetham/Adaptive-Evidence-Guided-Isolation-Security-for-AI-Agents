import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatMass, formatClockTime } from '../../utils/math';
import { Info, X } from 'lucide-react';
import './BeliefMap.css';

export default function BeliefMap() {
  const { trust, trustHistory } = useStore();
  const [showHelp, setShowHelp] = useState(false);
  const [hoveredEvent, setHoveredEvent] = useState(null);
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 400, h: 260 });

  // Measure container using ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDims({ w: Math.round(width), h: Math.round(height) });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const mT = trust?.m_T ?? 0.0;
  const mU = trust?.m_U ?? 0.0;
  const mTheta = trust?.m_Theta ?? 1.0;

  // Normalized percentages that strictly sum to 100%
  const total = (mT + mU + mTheta) || 1.0;
  const pctT = ((mT / total) * 100).toFixed(1);
  const pctU = ((mU / total) * 100).toFixed(1);
  const pctTheta = (100 - parseFloat(pctT) - parseFloat(pctU)).toFixed(1);

  // Triangle geometry with 48px inset from every edge
  const pad = 48;
  const W = dims.w;
  const H = dims.h;
  const A = { x: W / 2, y: pad };           // Top: TRUSTED
  const B = { x: pad, y: H - pad };          // Bottom-Left: SUSPICIOUS
  const C = { x: W - pad, y: H - pad };      // Bottom-Right: UNKNOWN

  // Barycentric point: P = mT*A + mU*B + mTheta*C
  const dotX = mT * A.x + mU * B.x + mTheta * C.x;
  const dotY = mT * A.y + mU * B.y + mTheta * C.y;

  // Dominant mass color
  const dotColor = mU >= 0.6 ? '#F87171' : mT >= 0.5 ? '#34D399' : '#A78BFA';

  // Threshold contour for constant m(U) = c is a straight line parallel to side AC:
  // from A + c*(B - A) to C + c*(B - C)
  const thresholdLine = useCallback((c) => {
    return {
      x1: A.x + c * (B.x - A.x), y1: A.y + c * (B.y - A.y),
      x2: C.x + c * (B.x - C.x), y2: C.y + c * (B.y - C.y),
    };
  }, [A, B, C]);

  const restrict = thresholdLine(0.60);
  const critical = thresholdLine(0.85);

  // Zone polygon for m(U) >= 0.85 (below critical line to B)
  const critZone = `${critical.x1},${critical.y1} ${B.x},${B.y} ${critical.x2},${critical.y2}`;
  // Zone polygon for 0.60 <= m(U) < 0.85 (between restrict and critical)
  const amberZone = `${restrict.x1},${restrict.y1} ${critical.x1},${critical.y1} ${critical.x2},${critical.y2} ${restrict.x2},${restrict.y2}`;

  // History comet trail (last 12 points)
  const cometPoints = useMemo(() => {
    if (!trustHistory || trustHistory.length === 0) return [];
    return trustHistory.slice(-12).map((pt, idx, arr) => {
      const ptT = pt.m_T ?? 0;
      const ptU = pt.m_U ?? 0;
      const ptTheta = pt.m_Theta ?? (1 - ptT - ptU);
      const opacity = 0.15 + ((idx / Math.max(1, arr.length - 1)) * 0.75);
      return {
        idx: idx + 1,
        x: ptT * A.x + ptU * B.x + ptTheta * C.x,
        y: ptT * A.y + ptU * B.y + ptTheta * C.y,
        opacity,
        verdict: pt.verdict || (pt.isViolation ? 'DENY' : 'ALLOW'),
        operation: pt.operation || 'SYSCALL',
        m_T: ptT, m_U: ptU, m_Theta: ptTheta,
        timestamp: pt.timestamp,
      };
    });
  }, [trustHistory, A, B, C]);

  // Live sentence based on dominant mass
  let liveSentence;
  if (mTheta > 0.6 && mT < 0.1 && mU < 0.1) {
    liveSentence = `Unknown 100%: no evidence yet. Every agent starts here.`;
  } else if (mT >= 0.7) {
    liveSentence = `Trusted ${pctT}%: consistent authorised behaviour.`;
  } else if (mU >= 0.6) {
    liveSentence = `Suspicious ${pctU}%: restricted after repeated violations.`;
  } else if (mT > mU) {
    liveSentence = `Evidence accumulating toward Trusted: ${pctT}% confidence, ${pctTheta}% still uncertain.`;
  } else {
    liveSentence = `Mixed evidence: Trust ${pctT}%, Suspicion ${pctU}%, Unknown ${pctTheta}%.`;
  }

  // Pill positions clamped safely on canvas
  const restrictPillX = Math.max(8, restrict.x1 - 92);
  const criticalPillX = Math.max(8, critical.x1 - 92);

  return (
    <div className="belief-map-panel panel">
      {/* Header */}
      <div className="belief-map-header">
        <div className="belief-title-group">
          <span className="eyebrow">DEMPSTER-SHAFER GEOMETRY</span>
          <div className="title-with-info">
            <h3 className="card-title">Belief Map</h3>
            <button
              type="button"
              onClick={() => setShowHelp(!showHelp)}
              className="info-help-btn"
              title="How to read the Dempster-Shafer belief simplex"
              aria-label="How to read this"
            >
              <Info size={14} />
              <span>How to read</span>
            </button>
          </div>
        </div>
      </div>

      {/* Popover Explainer */}
      {showHelp && (
        <div className="belief-help-popover">
          <div className="popover-header">
            <strong>How to read the Belief Map</strong>
            <button type="button" onClick={() => setShowHelp(false)} className="close-popover-btn">
              <X size={14} />
            </button>
          </div>
          <ol className="popover-list">
            <li>Every agent starts at the bottom-right: <strong>UNKNOWN m(Θ) = 1.0</strong></li>
            <li>Authorised syscalls pull the dot toward <strong>TRUSTED m(T)</strong> (top).</li>
            <li>Violations pull toward <strong>SUSPICIOUS m(U)</strong> (bottom-left), crossing restriction contours.</li>
            <li>Constraint: <strong>m(T) + m(U) + m(Θ) = 1.0</strong></li>
          </ol>
        </div>
      )}

      {/* Main Triangle Canvas (ResizeObserver driven) */}
      <div className="belief-canvas-wrapper" ref={containerRef}>
        <svg
          className="belief-svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMidYMid meet"
          width="100%"
          height="100%"
        >
          <defs>
            <linearGradient id="bm-trustGrad" x1="50%" y1="0%" x2="20%" y2="100%">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#3DD6F5" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.10" />
            </linearGradient>
            <filter id="bm-dotGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Triangle fill — soft gradient */}
          <polygon
            points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
            fill="url(#bm-trustGrad)"
            stroke="rgba(140, 170, 255, 0.22)"
            strokeWidth="1.5"
          />

          {/* Red zone: m(U) >= 0.85 */}
          <polygon points={critZone} fill="#F87171" opacity="0.14" />

          {/* Amber zone: 0.60 <= m(U) < 0.85 */}
          <polygon points={amberZone} fill="#FBBF24" opacity="0.10" />

          {/* RESTRICT threshold line (m(U) = 0.60) */}
          <line
            x1={restrict.x1} y1={restrict.y1}
            x2={restrict.x2} y2={restrict.y2}
            stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="6 4"
          />

          {/* CRITICAL threshold line (m(U) = 0.85) */}
          <line
            x1={critical.x1} y1={critical.y1}
            x2={critical.x2} y2={critical.y2}
            stroke="#F87171" strokeWidth="1.5" strokeDasharray="6 4"
          />

          {/* Threshold labels — OUTSIDE triangle, left edge, horizontal, with pill bg */}
          <g>
            <rect
              x={restrictPillX} y={restrict.y1 - 10}
              width={88} height={20} rx={4}
              fill="rgba(10, 16, 32, 0.90)" stroke="#FBBF24" strokeWidth="0.8"
            />
            <text
              x={restrictPillX + 44} y={restrict.y1 + 4}
              textAnchor="middle"
              fill="#FBBF24" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600"
            >
              Restrict 0.60
            </text>
          </g>
          <g>
            <rect
              x={criticalPillX} y={critical.y1 - 10}
              width={88} height={20} rx={4}
              fill="rgba(10, 16, 32, 0.90)" stroke="#F87171" strokeWidth="0.8"
            />
            <text
              x={criticalPillX + 44} y={critical.y1 + 4}
              textAnchor="middle"
              fill="#F87171" fontSize="13" fontFamily="var(--font-mono)" fontWeight="600"
            >
              Critical 0.85
            </text>
          </g>

          {/* History trail polyline */}
          {cometPoints.length > 1 && (
            <polyline
              points={cometPoints.map(p => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              opacity="0.5"
            />
          )}

          {/* History dots */}
          {cometPoints.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x} cy={pt.y} r="4"
              fill={pt.verdict === 'DENY' ? '#F87171' : '#34D399'}
              opacity={pt.opacity}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredEvent(pt)}
              onMouseLeave={() => setHoveredEvent(null)}
            />
          ))}

          {/* Current Barycentric Point: 10px dot, dominant color, 2px white stroke, halo */}
          <circle
            cx={dotX} cy={dotY} r="18"
            fill={dotColor} opacity="0.25"
            className="bm-halo-pulse"
          />
          <circle
            cx={dotX} cy={dotY} r="10"
            fill={dotColor}
            stroke="#FFFFFF"
            strokeWidth="2.5"
            filter="url(#bm-dotGlow)"
          />

          {/* Corner labels: 15px semibold word + 13px muted symbol below */}
          {/* Top: TRUSTED */}
          <text x={A.x} y={A.y - 20} textAnchor="middle"
            fill="#34D399" fontSize="15" fontWeight="600" fontFamily="var(--font-mono)">
            TRUSTED
          </text>
          <text x={A.x} y={A.y - 6} textAnchor="middle"
            fill="#93A1BF" fontSize="13" fontFamily="var(--font-mono)">
            m(T)
          </text>

          {/* Bottom-left: SUSPICIOUS */}
          <text x={B.x} y={B.y + 20} textAnchor="start"
            fill="#F87171" fontSize="15" fontWeight="600" fontFamily="var(--font-mono)">
            SUSPICIOUS
          </text>
          <text x={B.x} y={B.y + 34} textAnchor="start"
            fill="#93A1BF" fontSize="13" fontFamily="var(--font-mono)">
            m(U)
          </text>

          {/* Bottom-right: UNKNOWN */}
          <text x={C.x} y={C.y + 20} textAnchor="end"
            fill="#A78BFA" fontSize="15" fontWeight="600" fontFamily="var(--font-mono)">
            UNKNOWN
          </text>
          <text x={C.x} y={C.y + 34} textAnchor="end"
            fill="#93A1BF" fontSize="13" fontFamily="var(--font-mono)">
            m(Θ)
          </text>
        </svg>

        {/* Hover tooltip for history dots */}
        {hoveredEvent && (
          <div
            className="bm-tooltip mono"
            style={{
              left: `${(hoveredEvent.x / W) * 100}%`,
              top: `${(hoveredEvent.y / H) * 100}%`,
            }}
          >
            <strong>#{hoveredEvent.idx} {hoveredEvent.operation}</strong>
            <span className={hoveredEvent.verdict === 'DENY' ? 'text-deny' : 'text-allow'}>
              {hoveredEvent.verdict}
            </span>
            <span>T: {formatMass(hoveredEvent.m_T)} · U: {formatMass(hoveredEvent.m_U)} · Θ: {formatMass(hoveredEvent.m_Theta)}</span>
            {hoveredEvent.timestamp && (
              <span className="tt-time">{formatClockTime(hoveredEvent.timestamp)}</span>
            )}
          </div>
        )}
      </div>

      {/* Bottom: Stacked bar (10px tall, rounded) + 15px values + 15px sentence */}
      <div className="belief-bars-footer">
        <div className="stacked-progress-track">
          <div className="stacked-seg seg-trust" style={{ width: `${pctT}%` }} title={`Trusted: ${pctT}%`} />
          <div className="stacked-seg seg-suspicion" style={{ width: `${pctU}%` }} title={`Suspicious: ${pctU}%`} />
          <div className="stacked-seg seg-uncertain" style={{ width: `${pctTheta}%` }} title={`Unknown: ${pctTheta}%`} />
        </div>

        <div className="stacked-legend-row mono">
          <div className="legend-chip-item">
            <span className="chip-dot dot-allow" />
            <span className="legend-text-15">Trusted {pctT}%</span>
          </div>
          <div className="legend-chip-item">
            <span className="chip-dot dot-deny" />
            <span className="legend-text-15">Suspicious {pctU}%</span>
          </div>
          <div className="legend-chip-item">
            <span className="chip-dot dot-uncertain" />
            <span className="legend-text-15">Unknown {pctTheta}%</span>
          </div>
        </div>

        <p className="belief-live-sentence">{liveSentence}</p>
      </div>
    </div>
  );
}
