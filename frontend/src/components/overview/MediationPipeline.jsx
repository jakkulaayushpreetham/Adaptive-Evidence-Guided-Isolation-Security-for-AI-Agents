import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Bot, Shield, ShieldCheck, ShieldAlert, Cpu, CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import './MediationPipeline.css';

export default function MediationPipeline() {
  const { pipelinePacket, dispatchPipelinePacket } = useStore();

  const [activeStage, setActiveStage] = useState('idle'); // 'agent' | 'monitor' | 'policy' | 'kernel' | 'idle'
  const [lastVerdict, setLastVerdict] = useState('ALLOW'); // 'ALLOW' | 'DENY'
  const [reasonLabel, setReasonLabel] = useState('Active lease verified');

  useEffect(() => {
    if (!pipelinePacket) {
      setActiveStage('idle');
      return;
    }

    if (pipelinePacket.activeNode === 'agent') {
      setActiveStage('agent');
      setLastVerdict(pipelinePacket.verdict || 'PENDING');
      setReasonLabel('Agent intent dispatched');
    } else if (pipelinePacket.activeNode === 'refMonitor' || pipelinePacket.activeNode === 'evidence') {
      setActiveStage('monitor');
      setLastVerdict(pipelinePacket.verdict || 'PENDING');
      setReasonLabel(pipelinePacket.verdict === 'DENY' ? 'No lease for this path' : 'Valid lease token verified');
    } else if (pipelinePacket.activeNode === 'dsFusion' || pipelinePacket.activeNode === 'policy') {
      setActiveStage('policy');
      setLastVerdict(pipelinePacket.verdict || 'PENDING');
      setReasonLabel(pipelinePacket.verdict === 'DENY' ? 'Policy: Containment Escaped' : 'Policy: Invariants Maintained');
    } else if (pipelinePacket.activeNode === 'actuation') {
      setActiveStage('kernel');
      setLastVerdict(pipelinePacket.verdict || 'PENDING');
      setReasonLabel(pipelinePacket.verdict === 'DENY' ? 'Blocked at syscall entry' : 'Syscall executed in sandbox');
    }
  }, [pipelinePacket]);

  const stages = [
    {
      id: 'agent',
      number: '01',
      title: 'AGENT INTENT',
      subtitle: 'Syscall Request',
      icon: Bot,
      detail: pipelinePacket?.resource ? pipelinePacket.resource.split('/').pop() : 'cloudtrail_events.json',
    },
    {
      id: 'monitor',
      number: '02',
      title: 'REFERENCE MONITOR',
      subtitle: 'Capability Bounds Check',
      icon: Shield,
      detail: activeStage === 'monitor' && lastVerdict === 'DENY' ? 'Access Denied: Blocked' : 'Token: VALID LEASE',
    },
    {
      id: 'policy',
      number: '03',
      title: 'POLICY ENGINE',
      subtitle: 'D-S Trust & Hysteresis',
      icon: ShieldCheck,
      detail: activeStage === 'policy' && lastVerdict === 'DENY' ? 'Δm(U) +0.22' : 'Streak: 4/4 Normal',
    },
    {
      id: 'kernel',
      number: '04',
      title: 'KERNEL SANCTUARY',
      subtitle: 'Isolated Execution',
      icon: Cpu,
      detail: lastVerdict === 'DENY' ? 'SIGSTOP Trapped' : 'Hardware Dispatched',
    },
  ];

  return (
    <div className="mediation-pipeline-panel panel panel-flush">
      <div className="pipeline-header">
        <div className="pipeline-title-box">
          <span className="eyebrow">Kernel Mediation Story</span>
          <h3 className="pipeline-title">Live Mediation Pipeline</h3>
          <p className="pipeline-subtitle">
            Every agent syscall is mediated across 4 deterministic security gates in real time
          </p>
        </div>

        <div className="pipeline-quick-actions">
          <button
            type="button"
            className="pulse-btn pulse-allow mono"
            onClick={() => dispatchPipelinePacket('READ_FILE', '/workspace/input/cloudtrail_events.json', true)}
            title="Simulate authorized read syscall traversing the full pipeline"
          >
            <CheckCircle2 size={13} />
            <span>Simulate Allow</span>
          </button>

          <button
            type="button"
            className="pulse-btn pulse-deny mono"
            onClick={() => dispatchPipelinePacket('WRITE_FILE', '/etc/shadow', false)}
            title="Simulate unauthorized path traversal shattering at reference monitor"
          >
            <XCircle size={13} />
            <span>Simulate Deny</span>
          </button>
        </div>
      </div>

      {/* 4 Connected Stages Board */}
      <div className="pipeline-stages-grid">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          const isCurrent = activeStage === st.id;
          const isPast =
            (activeStage === 'monitor' && idx === 0) ||
            (activeStage === 'policy' && idx <= 1) ||
            (activeStage === 'kernel' && idx <= 2);
          const isDeniedHere = activeStage === 'monitor' && st.id === 'monitor' && lastVerdict === 'DENY';

          let stageStatus = 'idle';
          if (isCurrent) stageStatus = isDeniedHere ? 'denied' : 'active';
          else if (isPast) stageStatus = 'passed';

          return (
            <React.Fragment key={st.id}>
              <div className={`pipeline-stage-card stage-${stageStatus} ${isDeniedHere ? 'is-bursting' : ''}`}>
                <div className="stage-top-row">
                  <span className="stage-num mono">{st.number}</span>
                  <div className="stage-icon-circle">
                    <Icon size={16} />
                  </div>
                </div>

                <div className="stage-text-block">
                  <span className="stage-name">{st.title}</span>
                  <span className="stage-desc">{st.subtitle}</span>
                </div>

                <div className="stage-detail-chip mono">
                  {st.detail}
                </div>

                {/* Red Shield Burst Banner if denied at monitor gate */}
                {isDeniedHere && (
                  <div className="monitor-burst-banner mono">
                    <ShieldAlert size={14} />
                    <span>No lease for this path</span>
                  </div>
                )}
              </div>

              {/* Connecting Connector Line between stages */}
              {idx < stages.length - 1 && (
                <div className={`pipeline-connector ${isPast || isCurrent ? 'connector-active' : ''}`}>
                  <div className={`pulse-bead ${isCurrent ? 'bead-pulsing' : ''}`} />
                  <ArrowRight size={14} className="connector-arrow" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
