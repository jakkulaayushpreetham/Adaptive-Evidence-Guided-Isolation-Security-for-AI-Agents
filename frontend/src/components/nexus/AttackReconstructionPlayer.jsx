import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  AlertTriangle,
  Activity,
  Zap,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

const STAGES = [
  {
    step: 1,
    title: 'Stage 1 — Task Initiation & Capability Scoping',
    subtitle: 'Envelope Admitted & Leases Provisioned',
    description: 'The task envelope is admitted with least-privilege capability leases. Permitted scopes are strictly bounded before any agent execution begins.',
    badge: 'STAGE 1 / 8',
    color: '#06b6d4',
  },
  {
    step: 2,
    title: 'Stage 2 — Authorized Resource Access',
    subtitle: 'Pre-Dispatch Validation & Provider Execution',
    description: 'The agent proposes a read on an authorized document. The Reference Monitor evaluates the lease scope, grants ALLOW, and dispatches to the provider.',
    badge: 'STAGE 2 / 8',
    color: '#10b981',
  },
  {
    step: 3,
    title: 'Stage 3 — Suspicious Content Encountered',
    subtitle: 'Adversarial Prompt Injection Ingested',
    description: 'The external content contains an embedded prompt injection string. A potential influence relationship is flagged as an inferred hypothesis.',
    badge: 'STAGE 3 / 8',
    color: '#f59e0b',
  },
  {
    step: 4,
    title: 'Stage 4 — Unauthorized Operation Proposed',
    subtitle: 'Syscall Deviation Toward Restricted Egress',
    description: 'Influenced by the ingested text, the agent attempts an out-of-scope exfiltration operation. An amber pulse approaches the Reference Monitor.',
    badge: 'STAGE 4 / 8',
    color: '#f59e0b',
  },
  {
    step: 5,
    title: 'Stage 5 — Reference Monitor Invariant Denial',
    subtitle: 'Zero-Bypass Complete Mediation Trap',
    description: 'The operation is intercepted before provider dispatch. The target resource is protected, and ACCESS DENIED is recorded in the immutable audit ledger.',
    badge: 'STAGE 5 / 8',
    color: '#ef4444',
    containment: 'ACCESS DENIED — OUTSIDE TASK CAPABILITY',
  },
  {
    step: 6,
    title: 'Stage 6 — Evidence Fusion & Belief Shift',
    subtitle: 'Dempster–Shafer Mass Update',
    description: 'Violation telemetry is processed by the evidence engine. Trust mass m(T) collapses, distrust mass m(U) escalates, and conflict K is recorded.',
    badge: 'STAGE 6 / 8',
    color: '#8b5cf6',
  },
  {
    step: 7,
    title: 'Stage 7 — Adaptive Policy Containment',
    subtitle: 'State Transition & Capability Revocation',
    description: 'The policy engine transitions the agent state to CRITICAL, dynamically revoking all remaining active capability leases.',
    badge: 'STAGE 7 / 8',
    color: '#ef4444',
  },
  {
    step: 8,
    title: 'Stage 8 — Forensic Reconstruction Finality',
    subtitle: 'Tamper-Evident Incident Overview',
    description: 'The complete attack path settles into verified causal graph topology, sealed against the cryptographic audit hash chain.',
    badge: 'STAGE 8 / 8',
    color: '#06b6d4',
  },
];

export default function AttackReconstructionPlayer({
  onStageChange = () => {},
  currentStageIndex = 0,
}) {
  const [activeStage, setActiveStage] = useState(currentStageIndex);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setActiveStage(currentStageIndex);
  }, [currentStageIndex]);

  useEffect(() => {
    let timer;
    if (isPlaying) {
      timer = setTimeout(() => {
        if (activeStage < STAGES.length - 1) {
          const next = activeStage + 1;
          setActiveStage(next);
          onStageChange(next);
        } else {
          setIsPlaying(false);
        }
      }, 4200);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, activeStage, onStageChange]);

  const handleNext = () => {
    if (activeStage < STAGES.length - 1) {
      const next = activeStage + 1;
      setActiveStage(next);
      onStageChange(next);
    }
  };

  const handlePrev = () => {
    if (activeStage > 0) {
      const prev = activeStage - 1;
      setActiveStage(prev);
      onStageChange(prev);
    }
  };

  const handleRestart = () => {
    setActiveStage(0);
    onStageChange(0);
    setIsPlaying(true);
  };

  const stage = STAGES[activeStage] || STAGES[0];

  return (
    <div
      className="attack-reconstruction-player"
      style={{
        background: 'rgba(5, 18, 12, 0.95)',
        border: `1px solid ${stage.color}70`,
        borderRadius: '12px',
        padding: '16px 20px',
        boxShadow: `0 8px 32px rgba(0, 0, 0, 0.6), inset 0 0 16px ${stage.color}15`,
        transition: 'all 0.3s ease',
      }}
    >
      {/* Header bar with controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sparkles size={16} color={stage.color} />
          <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', color: stage.color }}>
            CINEMATIC ATTACK PATH RECONSTRUCTION
          </span>
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'monospace',
              padding: '2px 8px',
              borderRadius: '4px',
              backgroundColor: 'rgba(30, 41, 59, 0.9)',
              color: '#94a3b8',
              border: '1px solid rgba(51, 65, 85, 0.8)',
            }}
          >
            {stage.badge}
          </span>
        </div>

        {/* Playback action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handlePrev}
            disabled={activeStage === 0}
            title="Previous Stage"
            style={{
              background: 'transparent',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: activeStage === 0 ? '#475569' : '#cbd5e1',
              borderRadius: '6px',
              padding: '4px 8px',
              cursor: activeStage === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: isPlaying ? 'rgba(239, 68, 68, 0.2)' : 'rgba(6, 182, 212, 0.2)',
              border: `1px solid ${isPlaying ? '#ef4444' : '#06b6d4'}`,
              color: isPlaying ? '#ef4444' : '#06b6d4',
              borderRadius: '6px',
              padding: '4px 12px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} fill="currentColor" />}
            <span>{isPlaying ? 'Pause' : 'Play Cinematic Replay'}</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={activeStage === STAGES.length - 1}
            title="Next Stage"
            style={{
              background: 'transparent',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: activeStage === STAGES.length - 1 ? '#475569' : '#cbd5e1',
              borderRadius: '6px',
              padding: '4px 8px',
              cursor: activeStage === STAGES.length - 1 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            onClick={handleRestart}
            title="Instant Replay From Stage 1"
            style={{
              background: 'transparent',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: '#cbd5e1',
              borderRadius: '6px',
              padding: '4px 8px',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Stage Title and Description */}
      <div>
        <div style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>
          {stage.title}
        </div>
        <div style={{ fontSize: '12px', color: stage.color, fontWeight: 600, marginBottom: '8px' }}>
          {stage.subtitle}
        </div>
        <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.5 }}>
          {stage.description}
        </div>

        {/* High-impact containment banner for Stage 5 */}
        {stage.containment && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 16px',
              background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.25), rgba(15, 23, 42, 0.8))',
              border: '1px solid #ef4444',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <ShieldAlert size={20} color="#ef4444" />
            <span style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.06em', color: '#fca5a5' }}>
              {stage.containment}
            </span>
          </div>
        )}
      </div>

      {/* Progress timeline bar with 8 dots */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '14px' }}>
        {STAGES.map((s, idx) => (
          <div
            key={s.step}
            onClick={() => {
              setActiveStage(idx);
              onStageChange(idx);
            }}
            style={{
              flex: 1,
              height: '4px',
              borderRadius: '2px',
              backgroundColor: idx <= activeStage ? s.color : 'rgba(51, 65, 85, 0.5)',
              cursor: 'pointer',
              transition: 'background-color 0.3s ease',
            }}
            title={s.title}
          />
        ))}
      </div>
    </div>
  );
}
