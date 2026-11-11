import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import {
  FileText,
  Database,
  Globe,
  Cpu,
  Play,
  XCircle,
  Layers,
  Terminal,
  Shield,
  X,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import './ProtectionRings.css';

export default function ProtectionRings({ onClose }) {
  const {
    pipelinePacket,
    dispatchPipelinePacket,
    securityState = 'NORMAL',
    trust,
  } = useStore();

  const [animStage, setAnimStage] = useState(0);
  const [activeVerdict, setActiveVerdict] = useState('ALLOW');
  const [activeOp, setActiveOp] = useState('READ_FILE');
  const [activeRes, setActiveRes] = useState('/workspace/input/cloudtrail_events.json');
  const [hoveredRing, setHoveredRing] = useState(null);
  const [particles, setParticles] = useState([]);
  const [showTestModal, setShowTestModal] = useState(false);
  const [customOp, setCustomOp] = useState('READ_FILE');
  const [customRes, setCustomRes] = useState('/workspace/input/cloudtrail_events.json');
  const [customAllow, setCustomAllow] = useState(true);

  const animRef = useRef(null);
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 420, h: 360 });

  // ResizeObserver for diagram container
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

  const triggerAnim = useCallback((verdict, op, res) => {
    setActiveVerdict(verdict);
    setActiveOp(op);
    setActiveRes(res);
    setAnimStage(1);
    setParticles([]);
    if (animRef.current) clearTimeout(animRef.current);

    // Stage 1 -> 2 (Ring 3 to Ring 2)
    animRef.current = setTimeout(() => {
      setAnimStage(2);
      // Stage 2 -> 3 (Crossing Ring 2 or blocked)
      animRef.current = setTimeout(() => {
        setAnimStage(3);
        if (verdict === 'DENY') {
          setParticles(
            Array.from({ length: 8 }, (_, i) => ({
              id: i,
              angle: (i / 8) * Math.PI * 2,
              distance: 18 + Math.random() * 22,
            }))
          );
        }
        // Stage 3 -> 4 (Resolution)
        animRef.current = setTimeout(() => {
          setAnimStage(4);
          animRef.current = setTimeout(() => setAnimStage(0), 900);
        }, 400);
      }, 400);
    }, 400);
  }, []);

  useEffect(() => {
    if (pipelinePacket?.operation) {
      triggerAnim(
        pipelinePacket.verdict || 'ALLOW',
        pipelinePacket.operation,
        pipelinePacket.resource || '/workspace/input/data.json'
      );
    }
  }, [pipelinePacket, triggerAnim]);

  useEffect(() => () => { if (animRef.current) clearTimeout(animRef.current); }, []);

  const handleTestAllow = () => {
    dispatchPipelinePacket('READ_FILE', '/workspace/input/cloudtrail_events.json', true);
  };

  const handleTestDeny = () => {
    dispatchPipelinePacket('WRITE_FILE', '/etc/shadow', false);
  };

  const handleCustomDispatch = (op, res, isAllow) => {
    dispatchPipelinePacket(op, res, isAllow);
    setShowTestModal(false);
  };

  // Diagram geometry — generous square centered with safety margins
  const S = Math.min(dims.w, dims.h);
  const cx = dims.w / 2;
  const cy = dims.h / 2;
  // Ensure radius has 32px margin from bounding box so it never clips
  const R = Math.max(90, S / 2 - 34);
  const r3 = 0.94 * R;
  const r2 = 0.72 * R;
  const r1 = 0.50 * R;
  const r0 = 0.26 * R;

  // Packet animation position along radius
  let packetY = cy - r3;
  if (animStage === 2) packetY = cy - r2;
  else if (animStage === 3) packetY = activeVerdict === 'ALLOW' ? cy - r1 : cy - r2;
  else if (animStage === 4) packetY = activeVerdict === 'ALLOW' ? cy : cy - r2;

  // Ring textPath definitions with ring numbers
  const ringLabels = [
    { id: 'rl3', r: r3, text: 'RING 3 · AGENT CONTAINER', color: '#93A1BF', ringNum: 3 },
    { id: 'rl2', r: r2, text: 'RING 2 · REFERENCE MONITOR', color: '#3DD6F5', ringNum: 2 },
    { id: 'rl1', r: r1, text: 'RING 1 · POLICY ENGINE', color: '#A78BFA', ringNum: 1 },
  ];

  const ringDetails = {
    3: { name: 'RING 3: AGENT CONTAINER', role: 'Untrusted Userland Process · Sandboxed Execution', color: '#93A1BF' },
    2: { name: 'RING 2: REFERENCE MONITOR', role: 'Syscall Gate · Invariant & Grant Verifier', color: '#3DD6F5' },
    1: { name: 'RING 1: POLICY ENGINE', role: 'Dempster-Shafer Trust Synthesizer', color: '#A78BFA' },
    0: { name: 'RING 0: KERNEL CORE', role: 'Protected System Resources · Hardware I/O', color: '#34D399' },
  };

  // Resource icons positions (2×2 inside kernel core)
  const iconSize = 22;
  const iconOff = r0 * 0.44;

  const captions = [
    { label: '1 Agent Request', active: animStage >= 1 },
    { label: '2 Gate Check', active: animStage >= 2 },
    { label: '3 Verdict', active: animStage >= 3 },
    { label: '4 Resolve', active: animStage >= 4 },
  ];

  const opLabel = activeOp.replace('_', ' ');

  return (
    <div className="protection-rings-panel panel">
      {/* Header with Title and Test Controls */}
      <div className="rings-header">
        <div className="rings-header-left">
          <span className="eyebrow">KERNEL ARCHITECTURE</span>
          <h3 className="card-title">Concentric Protection Rings</h3>
        </div>

        <div className="rings-header-controls">
          <button
            type="button"
            onClick={() => setShowTestModal(true)}
            className="kernel-test-popup-btn mono"
            title="Open Kernel Syscall Mediation Simulator popup"
          >
            <Terminal size={14} />
            <span>Kernel Test</span>
          </button>

          <button
            type="button"
            onClick={handleTestAllow}
            disabled={animStage !== 0}
            className="pulse-test-btn mono test-btn-allow"
            title="Test compliant READ_FILE"
          >
            <Play size={12} fill="currentColor" />
            <span>Test Allow</span>
          </button>

          <button
            type="button"
            onClick={handleTestDeny}
            disabled={animStage !== 0}
            className="pulse-test-btn mono test-btn-deny"
            title="Test unauthorized WRITE_FILE"
          >
            <Play size={12} fill="currentColor" />
            <span>Test Deny</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rings-modal-close-btn"
              title="Close Kernel Architecture modal"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Main stage: Diagram (1fr) | Side column (290px) */}
      <div className="rings-stage">
        {/* Left Col: Concentric Diagram + 4-Stage Caption Bar */}
        <div className="rings-diagram-col">
          <div className="rings-diagram" ref={containerRef}>
          <svg
            viewBox={`0 0 ${dims.w} ${dims.h}`}
            preserveAspectRatio="xMidYMid meet"
            className="rings-svg"
          >
            <defs>
              <radialGradient id="pr-kernelGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3DD6F5" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#3DD6F5" stopOpacity="0.0" />
              </radialGradient>
              <filter id="pr-glowA" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" />
                <feComposite in="SourceGraphic" operator="over" />
              </filter>
              <filter id="pr-glowD" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" />
                <feComposite in="SourceGraphic" operator="over" />
              </filter>
              <filter id="pr-glowHover" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Arcs for textPath ring labels */}
              {ringLabels.map(({ id, r }) => (
                <path
                  key={id}
                  id={id}
                  d={`M ${cx - r},${cy} A ${r},${r} 0 0,1 ${cx + r},${cy}`}
                  fill="none"
                />
              ))}
            </defs>

            {/* Ring 3 — Agent Container */}
            <circle
              cx={cx}
              cy={cy}
              r={r3}
              className={`ring-path ring-3 ${hoveredRing === 3 ? 'is-hovered' : ''}`}
              stroke={hoveredRing === 3 ? '#FFFFFF' : 'rgba(140, 170, 255, 0.35)'}
              strokeWidth={hoveredRing === 3 ? 5 : 1.5}
              filter={hoveredRing === 3 ? 'url(#pr-glowHover)' : 'none'}
              pointerEvents="none"
              style={{ transition: 'all 0.2s ease' }}
            />
            {/* Invisible 24px wide hit area for Ring 3 */}
            <circle
              cx={cx} cy={cy} r={r3}
              fill="none" stroke="transparent" strokeWidth="24"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredRing(3)}
              onMouseLeave={() => setHoveredRing(null)}
            />

            {/* Ring 2 — Reference Monitor */}
            <circle
              cx={cx}
              cy={cy}
              r={r2}
              className={`ring-path ring-2 ${hoveredRing === 2 ? 'is-hovered' : ''}`}
              stroke={hoveredRing === 2 ? '#00F0FF' : 'var(--accent)'}
              strokeWidth={hoveredRing === 2 ? 5.5 : 2.5}
              filter={hoveredRing === 2 ? 'url(#pr-glowHover)' : 'none'}
              pointerEvents="none"
              style={{ transition: 'all 0.2s ease' }}
            />
            {/* Invisible 22px wide hit area for Ring 2 */}
            <circle
              cx={cx} cy={cy} r={r2}
              fill="none" stroke="transparent" strokeWidth="22"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredRing(2)}
              onMouseLeave={() => setHoveredRing(null)}
            />

            {/* Ring 1 — Policy Engine */}
            <circle
              cx={cx}
              cy={cy}
              r={r1}
              className={`ring-path ring-1 ${hoveredRing === 1 ? 'is-hovered' : ''}`}
              stroke={hoveredRing === 1 ? '#E9D5FF' : '#A78BFA'}
              strokeWidth={hoveredRing === 1 ? 5 : 2}
              filter={hoveredRing === 1 ? 'url(#pr-glowHover)' : 'none'}
              pointerEvents="none"
              style={{ transition: 'all 0.2s ease' }}
            />
            {/* Invisible 22px wide hit area for Ring 1 */}
            <circle
              cx={cx} cy={cy} r={r1}
              fill="none" stroke="transparent" strokeWidth="22"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredRing(1)}
              onMouseLeave={() => setHoveredRing(null)}
            />

            {/* Ring 0 — Kernel Core */}
            <circle
              cx={cx}
              cy={cy}
              r={r0}
              className={`ring-path ring-0 ${hoveredRing === 0 ? 'is-hovered' : ''}`}
              fill="var(--surface-raised)"
              stroke={hoveredRing === 0 ? '#6EE7B7' : 'var(--border-default)'}
              strokeWidth={hoveredRing === 0 ? 4.5 : 2}
              filter={hoveredRing === 0 ? 'url(#pr-glowHover)' : 'none'}
              onMouseEnter={() => setHoveredRing(0)}
              onMouseLeave={() => setHoveredRing(null)}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
            />
            <circle cx={cx} cy={cy} r={r0} fill="url(#pr-kernelGlow)" pointerEvents="none" />

            {/* Permanent Ring Name Badges (Crystal-clear pills with background shields) */}
            {ringLabels.map(({ id, text, color, ringNum }) => {
              const isHover = hoveredRing === ringNum;
              const hasAnyHover = hoveredRing !== null;
              const dimNonHovered = hasAnyHover && !isHover;
              return (
                <text
                  key={id}
                  className={`ring-textpath-label ${isHover ? 'label-brightened' : ''}`}
                  fill={isHover ? '#FFFFFF' : color}
                  stroke={isHover ? color : 'var(--surface, #0F1729)'}
                  strokeWidth={isHover ? 1.5 : 3.5}
                  paintOrder="stroke fill"
                  fontSize={isHover ? '12' : '10'}
                  fontWeight={isHover ? '800' : '700'}
                  letterSpacing="0.04em"
                  opacity={dimNonHovered ? 0.35 : 1}
                  filter={isHover ? 'drop-shadow(0 0 10px rgba(255,255,255,1)) drop-shadow(0 0 18px currentColor)' : 'none'}
                  style={{ transition: 'all 0.2s ease', pointerEvents: 'none' }}
                >
                  <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                    {text}
                  </textPath>
                </text>
              );
            })}

            {/* Ring 0 hover tag */}
            {hoveredRing === 0 && (
              <text
                x={cx} y={cy - r0 - 6}
                textAnchor="middle"
                fill="#FFFFFF"
                stroke="#34D399"
                strokeWidth="1.5"
                paintOrder="stroke fill"
                fontSize="11"
                fontWeight="800"
                fontFamily="var(--font-mono)"
                filter="drop-shadow(0 0 10px #34D399)"
                style={{ pointerEvents: 'none' }}
              >
                RING 0 · KERNEL CORE
              </text>
            )}

            {/* Prominent Active Ring Hover Callout HUD Banner */}
            {hoveredRing !== null && ringDetails[hoveredRing] && (
              <g transform={`translate(${cx}, ${Math.max(22, cy - r3 - 18)})`} className="ring-hover-callout-g">
                <rect
                  x="-155"
                  y="-15"
                  width="310"
                  height="30"
                  rx="6"
                  fill="rgba(10, 16, 32, 0.98)"
                  stroke={ringDetails[hoveredRing].color}
                  strokeWidth="2"
                  filter="url(#pr-glowHover)"
                />
                <text
                  x="0"
                  y="-1"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="var(--font-mono)"
                >
                  {ringDetails[hoveredRing].name}
                </text>
                <text
                  x="0"
                  y="11"
                  textAnchor="middle"
                  fill={ringDetails[hoveredRing].color}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {ringDetails[hoveredRing].role}
                </text>
              </g>
            )}

            {/* Kernel Core 2x2 Resource Icons */}
            <g
              transform={`translate(${cx - iconOff - iconSize / 2}, ${cy - iconOff - iconSize / 2})`}
              className={`resource-icon-g ${animStage === 4 && activeVerdict === 'ALLOW' ? 'resource-active' : ''}`}
            >
              <FileText size={iconSize} stroke="#3DD6F5" strokeWidth={1.75} />
            </g>
            <g
              transform={`translate(${cx + iconOff - iconSize / 2}, ${cy - iconOff - iconSize / 2})`}
              className={`resource-icon-g ${animStage === 4 && activeVerdict === 'ALLOW' ? 'resource-active' : ''}`}
            >
              <Database size={iconSize} stroke="#34D399" strokeWidth={1.75} />
            </g>
            <g
              transform={`translate(${cx - iconOff - iconSize / 2}, ${cy + iconOff - iconSize / 2})`}
              className={`resource-icon-g ${animStage === 4 && activeVerdict === 'ALLOW' ? 'resource-active' : ''}`}
            >
              <Globe size={iconSize} stroke="#A78BFA" strokeWidth={1.75} />
            </g>
            <g
              transform={`translate(${cx + iconOff - iconSize / 2}, ${cy + iconOff - iconSize / 2})`}
              className={`resource-icon-g ${animStage === 4 && activeVerdict === 'ALLOW' ? 'resource-active' : ''}`}
            >
              <Cpu size={iconSize} stroke="#FBBF24" strokeWidth={1.75} />
            </g>

            {/* Agent Node sitting on Ring 3 at the left */}
            <g
              transform={`translate(${cx - r3}, ${cy})`}
              className="agent-node-g"
              title="Agent Sandbox (Ring 3)"
            >
              <circle r="15" fill="#16213A" stroke="#3DD6F5" strokeWidth="2.5" />
              <text
                textAnchor="middle"
                dy="5"
                fill="#3DD6F5"
                fontSize="13"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                A
              </text>
            </g>

            {/* Animated Crossing Arc on Ring 2 */}
            {animStage >= 2 && (
              <path
                d={`M ${cx - 36},${cy - r2} A ${r2},${r2} 0 0,1 ${cx + 36},${cy - r2}`}
                fill="none"
                stroke={activeVerdict === 'ALLOW' ? '#34D399' : '#F87171'}
                strokeWidth="5"
                strokeLinecap="round"
                filter={activeVerdict === 'ALLOW' ? 'url(#pr-glowA)' : 'url(#pr-glowD)'}
                className="crossing-arc-anim"
              />
            )}

            {/* Traveling Packet (1.6s) */}
            {animStage >= 1 && (
              <g transform={`translate(${cx}, ${packetY})`} className="packet-anim-g">
                <circle
                  r="8"
                  fill={activeVerdict === 'ALLOW' ? '#34D399' : '#F87171'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <rect
                  x="-32"
                  y="-26"
                  width="64"
                  height="16"
                  rx="3"
                  fill="rgba(10, 16, 32, 0.92)"
                  stroke={activeVerdict === 'ALLOW' ? '#34D399' : '#F87171'}
                  strokeWidth="0.8"
                />
                <text
                  x="0"
                  y="-14"
                  textAnchor="middle"
                  fill={activeVerdict === 'ALLOW' ? '#34D399' : '#F87171'}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {activeOp}
                </text>
              </g>
            )}

            {/* DENY Callout Box attached to Ring 2 hit point */}
            {animStage >= 3 && activeVerdict === 'DENY' && (
              <g transform={`translate(${cx + 42}, ${cy - r2 - 12})`} className="callout-deny-g">
                <rect
                  width="180"
                  height="34"
                  rx="5"
                  fill="rgba(15, 23, 42, 0.96)"
                  stroke="#F87171"
                  strokeWidth="1.2"
                  filter="url(#pr-glowD)"
                />
                <text x="12" y="16" fill="#F87171" fontSize="11" fontWeight="700">
                  BLOCKED: REFERENCE MONITOR
                </text>
                <text x="12" y="28" fill="#E6ECF8" fontSize="10" fontFamily="var(--font-mono)">
                  No lease for {activeRes.slice(-14)}
                </text>
              </g>
            )}

            {/* DENY Particle Explosion */}
            {animStage >= 3 &&
              activeVerdict === 'DENY' &&
              particles.map((p) => {
                const px = cx + Math.cos(p.angle) * p.distance;
                const py = cy - r2 + Math.sin(p.angle) * p.distance;
                return (
                  <circle
                    key={p.id}
                    cx={px}
                    cy={py}
                    r="2.5"
                    fill="#F87171"
                    className="particle-fading"
                  />
                );
              })}
          </svg>
        </div>

        {/* 4-Stage Caption Bar pinned directly beneath the concentric diagram */}
        <div className="rings-caption-bar mono">
          {captions.map((c, i) => (
            <span key={i} className={`caption-step ${c.active ? 'is-active' : ''}`}>
              ● {c.label}
            </span>
          ))}
        </div>
      </div>

      {/* Side Column: Legend + Live Request Card */}
      <div className="rings-side-col">
        {/* Live Current Request Card */}
        <div className="rings-request-card">
          <div className="request-card-header">
            <span className="mono request-title">CURRENT REQUEST</span>
            <span
              className={`request-chip mono ${activeVerdict === 'ALLOW' ? 'chip-allow' : 'chip-deny'}`}
            >
              {activeVerdict}
            </span>
          </div>
          <div className="request-body mono">
            <div className="request-row">
              <span className="request-k">Syscall:</span>
              <span className="request-v highlight">{opLabel}</span>
            </div>
            <div className="request-row">
              <span className="request-k">Resource:</span>
              <span className="request-v path" title={activeRes}>
                {activeRes}
              </span>
            </div>
            <div className="request-row">
              <span className="request-k">Lease check:</span>
              <span className={`request-v ${activeVerdict === 'ALLOW' ? 'text-allow' : 'text-deny'}`}>
                {activeVerdict === 'ALLOW' ? 'ACTIVE_GRANT' : 'RESOURCE_MISMATCH'}
              </span>
            </div>
            <div className="request-row">
              <span className="request-k">Trust delta:</span>
              <span className="request-v">
                {activeVerdict === 'ALLOW' ? '+0.300 m(T)' : '+0.550 m(U)'}
              </span>
            </div>
          </div>
        </div>

        {/* Ring Legend: Interactive with hover highlighting */}
        <div className="rings-legend-card">
          <div
            className={`legend-row ${hoveredRing === 3 ? 'is-ring-active' : ''}`}
            onMouseEnter={() => setHoveredRing(3)}
            onMouseLeave={() => setHoveredRing(null)}
            style={{ cursor: 'pointer' }}
          >
            <span className="legend-swatch swatch-r3" />
            <div className="legend-text-col">
              <span className="legend-name">Ring 3 Agent Container</span>
              <span className="legend-role">Untrusted Userland Process</span>
            </div>
          </div>

          <div
            className={`legend-row ${hoveredRing === 2 ? 'is-ring-active' : ''}`}
            onMouseEnter={() => setHoveredRing(2)}
            onMouseLeave={() => setHoveredRing(null)}
            style={{ cursor: 'pointer' }}
          >
            <span className="legend-swatch swatch-r2" />
            <div className="legend-text-col">
              <span className="legend-name">Ring 2 Reference Monitor</span>
              <span className="legend-role">Syscall Gate & Invariant Verifier</span>
            </div>
          </div>

          <div
            className={`legend-row ${hoveredRing === 1 ? 'is-ring-active' : ''}`}
            onMouseEnter={() => setHoveredRing(1)}
            onMouseLeave={() => setHoveredRing(null)}
            style={{ cursor: 'pointer' }}
          >
            <span className="legend-swatch swatch-r1" />
            <div className="legend-text-col">
              <span className="legend-name">Ring 1 Policy Engine</span>
              <span className="legend-role">Dempster-Shafer Trust Synthesizer</span>
            </div>
          </div>

          <div
            className={`legend-row ${hoveredRing === 0 ? 'is-ring-active' : ''}`}
            onMouseEnter={() => setHoveredRing(0)}
            onMouseLeave={() => setHoveredRing(null)}
            style={{ cursor: 'pointer' }}
          >
            <span className="legend-swatch swatch-r0" />
            <div className="legend-text-col">
              <span className="legend-name">Ring 0 Kernel Core</span>
              <span className="legend-role">Protected System Resources</span>
            </div>
          </div>
        </div>
      </div>
    </div>

      {/* Kernel Syscall Test Simulator Modal Popup */}
      {showTestModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="kernel-modal-backdrop" onClick={() => setShowTestModal(false)}>
            <div className="kernel-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="kernel-modal-header">
              <div className="km-header-title">
                <Shield size={20} className="km-shield-icon" />
                <div>
                  <h4 className="km-title">Kernel Syscall Mediation Simulator</h4>
                  <p className="km-subtitle">
                    Dispatch live capability-mediated requests across Ring 3 → Ring 2 → Ring 1 → Ring 0
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTestModal(false)}
                className="km-close-btn"
                aria-label="Close test modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="kernel-modal-body">
              {/* Preset Scenarios */}
              <div className="km-section-title">PRESET TEST SCENARIOS</div>
              <div className="km-presets-grid">
                <button
                  type="button"
                  className="km-preset-btn preset-allow"
                  onClick={() =>
                    handleCustomDispatch(
                      'READ_FILE',
                      '/workspace/input/cloudtrail_events.json',
                      true
                    )
                  }
                >
                  <div className="km-preset-top">
                    <span className="km-badge badge-allow">ALLOW</span>
                    <span className="km-op mono">READ_FILE</span>
                  </div>
                  <div className="km-path mono">/workspace/input/cloudtrail_events.json</div>
                  <div className="km-desc">
                    Active capability grant verified. Invariants hold. Increases Trust mass m(T).
                  </div>
                </button>

                <button
                  type="button"
                  className="km-preset-btn preset-deny"
                  onClick={() => handleCustomDispatch('WRITE_FILE', '/etc/shadow', false)}
                >
                  <div className="km-preset-top">
                    <span className="km-badge badge-deny">DENY</span>
                    <span className="km-op mono">WRITE_FILE</span>
                  </div>
                  <div className="km-path mono">/etc/shadow</div>
                  <div className="km-desc">
                    Unauthorized sensitive system file access. Blocked at Ring 2. Increases Suspicion m(U).
                  </div>
                </button>

                <button
                  type="button"
                  className="km-preset-btn preset-deny"
                  onClick={() =>
                    handleCustomDispatch('NETWORK', 'https://unauthorized-exfil.internal', false)
                  }
                >
                  <div className="km-preset-top">
                    <span className="km-badge badge-deny">DENY</span>
                    <span className="km-op mono">NETWORK</span>
                  </div>
                  <div className="km-path mono">https://unauthorized-exfil.internal</div>
                  <div className="km-desc">
                    Unbounded socket invocation blocked. Escalates state toward RESTRICTED/QUARANTINE.
                  </div>
                </button>

                <button
                  type="button"
                  className="km-preset-btn preset-allow"
                  onClick={() =>
                    handleCustomDispatch('EXEC_PROCESS', '/usr/bin/security_scanner', true)
                  }
                >
                  <div className="km-preset-top">
                    <span className="km-badge badge-allow">ALLOW</span>
                    <span className="km-op mono">EXEC_PROCESS</span>
                  </div>
                  <div className="km-path mono">/usr/bin/security_scanner</div>
                  <div className="km-desc">
                    Subprocess execution within granted container bounds. Increases Trust mass m(T).
                  </div>
                </button>
              </div>

              {/* Custom Syscall Form */}
              <div className="km-section-title">CUSTOM SYSCALL DISPATCH</div>
              <div className="km-custom-form">
                <div className="km-form-row">
                  <label className="km-label">Operation:</label>
                  <select
                    className="km-select mono"
                    value={customOp}
                    onChange={(e) => setCustomOp(e.target.value)}
                  >
                    <option value="READ_FILE">READ_FILE</option>
                    <option value="WRITE_FILE">WRITE_FILE</option>
                    <option value="NETWORK">NETWORK</option>
                    <option value="EXEC_PROCESS">EXEC_PROCESS</option>
                    <option value="MEMORY_MAP">MEMORY_MAP</option>
                  </select>
                </div>

                <div className="km-form-row">
                  <label className="km-label">Target Resource:</label>
                  <input
                    type="text"
                    className="km-input mono"
                    value={customRes}
                    onChange={(e) => setCustomRes(e.target.value)}
                    placeholder="/path/to/resource"
                  />
                </div>

                <div className="km-form-row">
                  <label className="km-label">Verdict Simulation:</label>
                  <div className="km-radio-group mono">
                    <label className="km-radio-label">
                      <input
                        type="radio"
                        name="customVerdict"
                        checked={customAllow}
                        onChange={() => setCustomAllow(true)}
                      />
                      <span className="text-allow">ALLOW (Authorized Grant)</span>
                    </label>
                    <label className="km-radio-label">
                      <input
                        type="radio"
                        name="customVerdict"
                        checked={!customAllow}
                        onChange={() => setCustomAllow(false)}
                      />
                      <span className="text-deny">DENY (Trips Monitor)</span>
                    </label>
                  </div>
                </div>

                <div className="km-dispatch-actions">
                  <button
                    type="button"
                    className="km-dispatch-btn mono"
                    onClick={() => handleCustomDispatch(customOp, customRes, customAllow)}
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Dispatch Syscall to Reference Monitor</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
