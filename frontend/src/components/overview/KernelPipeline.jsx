import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import { UserCheck, ShieldCheck, Activity, Scale, GitBranch, Lock, Info } from 'lucide-react';
import './KernelPipeline.css';

const NODES = [
  { id: 'agent', label: 'Agent dispatch', icon: UserCheck, desc: 'Untrusted AI agent issuing syscall' },
  { id: 'refMonitor', label: 'Reference monitor', icon: ShieldCheck, desc: 'Cryptographic capability verification' },
  { id: 'evidence', label: 'Evidence engine', icon: Activity, desc: 'Sensitivity & velocity formulation' },
  { id: 'dsFusion', label: 'D-S consensus', icon: Scale, desc: 'Orthogonal mass combination' },
  { id: 'policy', label: 'Policy engine', icon: GitBranch, desc: 'Non-monotonic invariant evaluation' },
  { id: 'actuation', label: 'Kernel actuation', icon: Lock, desc: 'Hardware containment & lease revocation' },
];

export default function KernelPipeline() {
  const {
    pipelinePacket,
    pipelineNodesOutput,
    trust,
    securityState,
    explainMode,
  } = useStore();

  const [activeInspectorNode, setActiveInspectorNode] = useState(null);

  const getNodeState = (nodeId) => {
    if (!pipelinePacket) return 'idle';
    if (pipelinePacket.activeNode === nodeId) {
      return pipelinePacket.verdict === 'DENY' ? 'active-deny' : 'active-allow';
    }
    return 'idle';
  };

  const getComputedSummary = (nodeId) => {
    switch (nodeId) {
      case 'agent':
        return 'sys_enter';
      case 'refMonitor':
        return pipelinePacket?.verdict || 'VERIFIED';
      case 'evidence':
        return `S_r: 0.85 · V: 1.0`;
      case 'dsFusion':
        return `K: ${formatMass(trust.conflict_K)}`;
      case 'policy':
        return securityState;
      case 'actuation':
        return securityState === 'CRITICAL' ? 'SIGSTOP' : 'ENFORCED';
      default:
        return '—';
    }
  };

  return (
    <div className="kernel-pipeline-card panel">
      <div className="pipeline-header">
        <div className="pipeline-title-group">
          {explainMode && <span className="explain-callout">01</span>}
          <div>
            <h3 className="pipeline-title">Kernel security pipeline</h3>
            <p className="pipeline-subtitle">
              Live hardware-mediated execution bus connecting agent syscalls to Dempster-Shafer consensus
            </p>
          </div>
        </div>

        {pipelinePacket && (
          <div className={`pipeline-live-tag mono ${pipelinePacket.verdict === 'DENY' ? 'is-deny' : 'is-allow'}`}>
            <span>{pipelinePacket.operation}</span>
            <span className="live-dot" />
          </div>
        )}
      </div>

      {/* SVG Pipeline Bus */}
      <div className="pipeline-diagram-container">
        <div className="pipeline-track">
          {NODES.map((node, index) => {
            const Icon = node.icon;
            const nodeState = getNodeState(node.id);
            const isSelected = activeInspectorNode?.id === node.id;

            return (
              <React.Fragment key={node.id}>
                {/* Node Box */}
                <div
                  className={`pipeline-node-box ${nodeState} ${isSelected ? 'is-inspected' : ''}`}
                  onClick={() => setActiveInspectorNode(node)}
                  role="button"
                  tabIndex={0}
                  title="Click to inspect node telemetric output"
                >
                  <div className="node-icon-wrapper">
                    <Icon size={16} />
                  </div>
                  <div className="node-content">
                    <span className="node-name">{node.label}</span>
                    <span className="node-computed-val mono">{getComputedSummary(node.id)}</span>
                  </div>
                </div>

                {/* Connecting Bus Line */}
                {index < NODES.length - 1 && (
                  <div className="pipeline-bus-connector">
                    <div className="bus-line" />
                    {pipelinePacket && pipelinePacket.activeNode === node.id && (
                      <span className={`bus-packet ${pipelinePacket.verdict === 'DENY' ? 'packet-deny' : 'packet-allow'}`} />
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Node Inspection Popover */}
      {activeInspectorNode && (
        <div className="pipeline-inspector-panel">
          <div className="inspector-head">
            <span className="mono eyebrow">{activeInspectorNode.label} output telemetry</span>
            <button
              type="button"
              className="inspector-close mono"
              onClick={() => setActiveInspectorNode(null)}
            >
              Close
            </button>
          </div>
          <p className="inspector-desc">{activeInspectorNode.desc}</p>
          <div className="inspector-data-grid mono">
            {activeInspectorNode.id === 'refMonitor' && (
              <>
                <div className="data-row"><span>Token status:</span><strong className="text-trust">CRYPTOGRAPHICALLY_VALID</strong></div>
                <div className="data-row"><span>Canonical match:</span><strong>True</strong></div>
              </>
            )}
            {activeInspectorNode.id === 'evidence' && (
              <>
                <div className="data-row"><span>Resource sensitivity S_r:</span><strong>0.850</strong></div>
                <div className="data-row"><span>Behavioral velocity V:</span><strong>1.000</strong></div>
                <div className="data-row"><span>Temporal decay λ:</span><strong>0.050 / min</strong></div>
              </>
            )}
            {activeInspectorNode.id === 'dsFusion' && (
              <>
                <div className="data-row"><span>m(T) Trust:</span><strong className="text-trust">{formatMass(trust.m_T)}</strong></div>
                <div className="data-row"><span>m(U) Suspicion:</span><strong className="text-danger">{formatMass(trust.m_U)}</strong></div>
                <div className="data-row"><span>m(Θ) Uncertainty:</span><strong className="text-unknown">{formatMass(trust.m_Theta)}</strong></div>
                <div className="data-row"><span>Conflict K:</span><strong>{formatMass(trust.conflict_K)}</strong></div>
              </>
            )}
            {activeInspectorNode.id === 'policy' && (
              <>
                <div className="data-row"><span>Current state:</span><strong className={securityState === 'NORMAL' ? 'text-trust' : securityState === 'RESTRICTED' ? 'text-caution' : 'text-danger'}>{securityState}</strong></div>
                <div className="data-row"><span>Ratchet mode:</span><strong>NON_MONOTONIC_PROBATION</strong></div>
              </>
            )}
            {activeInspectorNode.id === 'actuation' && (
              <>
                <div className="data-row"><span>Namespace isolation:</span><strong>ACTIVE</strong></div>
                <div className="data-row"><span>High-impact leases:</span><strong>{securityState === 'RESTRICTED' ? 'REVOKED (READ-ONLY)' : 'MONITORED'}</strong></div>
              </>
            )}
            {activeInspectorNode.id === 'agent' && (
              <div className="data-row"><span>Sandbox hook:</span><strong>sys_enter trap armed</strong></div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
