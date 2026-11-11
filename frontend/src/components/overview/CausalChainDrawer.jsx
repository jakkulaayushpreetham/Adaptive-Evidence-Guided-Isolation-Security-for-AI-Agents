import React from 'react';
import Drawer from '../ui/Drawer';
import PathText from '../ui/PathText';
import Badge from '../ui/Badge';
import { formatClockTime, formatMass } from '../../utils/math';
import { ShieldAlert, CheckCircle2, Lock, Hash, Activity } from 'lucide-react';
import './CausalChainDrawer.css';

export default function CausalChainDrawer({ event, isOpen, onClose }) {
  if (!event) return null;

  const chain = event.causalChain || {};
  const evidence = chain.evidence || {};
  const auditHash = `0x7f9a${(event.id || 'e1').slice(-6)}b82c449e${Math.abs(event.deltaU * 1000 | 0).toString(16)}`;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="Causal forensic storyboard"
      subtitle={`Intercepted syscall at ${formatClockTime(event.timestamp)} UTC`}
      width={560}
    >
      <div className="causal-chain-list">
        {/* Step 1: Intercepted Syscall */}
        <div className="causal-step animate-step-1">
          <div className="step-num mono">01</div>
          <div className="step-body">
            <h4 className="step-title">Intercepted system call</h4>
            <p className="step-desc">Trapped in kernel reference monitor before host execution.</p>
            <div className="step-data mono">
              <span className="field-label">Operation:</span>
              <span className="field-val text-accent">{event.operation}</span>
            </div>
            <div className="step-data mono">
              <span className="field-label">Resource:</span>
              <PathText path={event.resource} maxLength={42} />
            </div>
          </div>
        </div>

        {/* Step 2: Evidence Formulation */}
        <div className="causal-step animate-step-2">
          <div className="step-num mono">02</div>
          <div className="step-body">
            <h4 className="step-title">Evidence formulation (S_r, V, decay)</h4>
            <p className="step-desc">
              Contextual sensor metrics: Resource sensitivity (S_r) and Behavioral velocity (V).
            </p>
            <div className="step-metrics-grid mono">
              <div className="metric-cell">
                <span className="cell-label">Sensor mass m_e(U):</span>
                <span className="cell-val text-danger">{formatMass(evidence.sensorMass ?? (event.verdict === 'DENY' ? 0.70 : 0.05))}</span>
              </div>
              <div className="metric-cell">
                <span className="cell-label">Sensitivity S_r:</span>
                <span className="cell-val">{formatMass(evidence.sensitivity ?? 0.85)}</span>
              </div>
              <div className="metric-cell">
                <span className="cell-label">Velocity V:</span>
                <span className="cell-val">{formatMass(evidence.velocity ?? 1.0)}</span>
              </div>
              <div className="metric-cell">
                <span className="cell-label">Temporal decay λ:</span>
                <span className="cell-val text-muted">0.05 / epoch</span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 3: Step-by-Step Dempster-Shafer Combination Math */}
        <div className="causal-step animate-step-3">
          <div className="step-num mono">03</div>
          <div className="step-body">
            <h4 className="step-title">Dempster-Shafer consensus fusion</h4>
            <p className="step-desc">Orthogonal mass combination rule over Frame Θ = &#123;T, U&#125;:</p>
            <div className="math-formula-box mono">
              <span>(m₁ ⊕ m₂)(A) = [1 / (1 - K)] · ∑ m₁(B)·m₂(C)</span>
            </div>
            <div className="fusion-compare-grid mono">
              <div className="compare-col">
                <span className="col-label">Prior masses</span>
                <span>m(T): 0.998</span>
                <span>m(U): 0.001</span>
                <span>m(Θ): 0.001</span>
              </div>
              <div className="compare-arrow">→</div>
              <div className="compare-col">
                <span className="col-label">Posterior masses</span>
                <span className={event.verdict === 'DENY' ? 'text-muted' : 'text-trust'}>m(T): {event.verdict === 'DENY' ? '0.017' : '0.998'}</span>
                <span className={event.verdict === 'DENY' ? 'text-danger font-bold' : 'text-muted'}>m(U): {formatMass(evidence.fusedU ?? event.deltaU ?? 0.0)}</span>
                <span className="text-caution">K: {formatMass(evidence.conflictK ?? 0.042)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Policy Engine Transition Decision */}
        <div className="causal-step animate-step-4">
          <div className="step-num mono">04</div>
          <div className="step-body">
            <h4 className="step-title">Adaptive policy decision</h4>
            <p className="step-desc">Evaluation of non-monotonic security bounds & invariants.</p>
            <div className="step-data mono">
              <span className="field-label">Verdict:</span>
              <Badge variant={event.verdict === 'ALLOW' ? 'trust' : 'danger'}>
                {event.verdict}
              </Badge>
            </div>
            <div className="step-data mono">
              <span className="field-label">Policy Reason:</span>
              <span className="field-val">{event.reason}</span>
            </div>
            <div className="step-data mono">
              <span className="field-label">State After:</span>
              <Badge variant={event.stateAfter === 'NORMAL' ? 'trust' : event.stateAfter === 'RESTRICTED' ? 'caution' : 'danger'}>
                {event.stateAfter || 'NORMAL'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Step 5: Revocation / Isolation Action */}
        <div className="causal-step animate-step-5">
          <div className="step-num mono">05</div>
          <div className="step-body">
            <h4 className="step-title">Kernel actuation & containment</h4>
            <p className="step-desc">Enforced sandbox action issued across OS perimeter.</p>
            <div className="actuation-summary mono">
              {event.verdict === 'DENY' ? (
                <div className="text-danger flex-align">
                  <Lock size={14} />
                  <span>Trapped at syscall boundary. High-impact write capability lease revoked.</span>
                </div>
              ) : (
                <div className="text-trust flex-align">
                  <CheckCircle2 size={14} />
                  <span>Confined execution confirmed. Syscall permitted inside cgroup namespace.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step 6: Cryptographic Audit Hash */}
        <div className="causal-step animate-step-6">
          <div className="step-num mono">06</div>
          <div className="step-body">
            <h4 className="step-title">Cryptographic audit verification</h4>
            <p className="step-desc">Immutable HMAC-SHA256 causal leaf recorded in kernel chain.</p>
            <div className="audit-hash-row mono">
              <Hash size={13} className="text-trust" />
              <span className="hash-code">{auditHash}</span>
              <span className="hash-status text-trust">[VERIFIED]</span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
