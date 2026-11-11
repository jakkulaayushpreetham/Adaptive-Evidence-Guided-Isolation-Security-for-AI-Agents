import React from 'react';
import StateIndicator from '../ui/StateIndicator';
import Metric from '../ui/Metric';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import './StatusStrip.css';

export default function StatusStrip() {
  const {
    securityState,
    stateReason,
    trust,
    activeAgentId,
    task,
    isolationRequired,
    isolationStatus,
    complianceStreak,
  } = useStore();

  const mT = trust?.m_T ?? 0.0;
  const mU = trust?.m_U ?? 0.0;
  const mTheta = trust?.m_Theta ?? 1.0;
  const conflictK = trust?.conflict_K ?? 0.0;

  // Streak copy
  const streakText =
    securityState === 'RESTRICTED'
      ? `${complianceStreak} of 4 toward recovery`
      : `${complianceStreak} compliant operations`;

  // Containment status
  const containmentText =
    securityState === 'CRITICAL'
      ? 'Quarantine (SIGSTOP)'
      : isolationRequired
      ? `Isolation ${isolationStatus || 'Mandated'}`
      : 'Namespaced sandbox';

  return (
    <section className="status-strip panel">
      {/* Left: Security State & Plain Sentence Reason */}
      <div className="status-strip-left">
        <div className="status-header">
          <StateIndicator state={securityState} size="lg" />
        </div>
        <p className="status-reason-text">
          {stateReason || 'System operating within policy bounds.'}
        </p>
      </div>

      {/* Middle: 4 Compact Mono Figures with Threshold Ticks */}
      <div className="status-strip-middle">
        <Metric
          label="m(T) Trust"
          value={formatMass(mT)}
          current={mT}
          max={1}
          status={mT > 0.5 ? 'trust' : 'neutral'}
        />
        <Metric
          label="m(U) Suspicion"
          value={formatMass(mU)}
          current={mU}
          max={1}
          thresholdBar={true}
          restrictTick={0.60}
          criticalTick={0.85}
          status={mU >= 0.85 ? 'danger' : mU >= 0.60 ? 'caution' : 'neutral'}
        />
        <Metric
          label="m(Θ) Uncertainty"
          value={formatMass(mTheta)}
          current={mTheta}
          max={1}
          status="neutral"
        />
        <Metric
          label="K Conflict"
          value={formatMass(conflictK)}
          current={conflictK}
          max={1}
          thresholdBar={true}
          restrictTick={0.50}
          criticalTick={0.80}
          status={conflictK >= 0.80 ? 'danger' : conflictK >= 0.50 ? 'caution' : 'neutral'}
        />
      </div>

      {/* Right: Agent ID, Task ID, Containment, Streak */}
      <div className="status-strip-right">
        <div className="meta-item">
          <span className="meta-label">Agent</span>
          <span className="meta-value mono">{activeAgentId}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Task</span>
          <span className="meta-value mono" title={task?.task_id || 'Initializing'}>
            {task?.task_id ? task.task_id.slice(0, 16) + '…' : 'Initializing…'}
          </span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Containment</span>
          <span className="meta-value mono">{containmentText}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Compliance Streak</span>
          <span className="meta-value mono">{streakText}</span>
        </div>
      </div>
    </section>
  );
}
