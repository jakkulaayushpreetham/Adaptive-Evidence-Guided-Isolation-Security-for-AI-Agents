import React, { useState } from 'react';
import { Lock, ShieldAlert, AlertTriangle, Snowflake, CheckCircle2 } from 'lucide-react';
import Button from './Button';
import { useStore } from '../../context/StoreContext';
import './ContainmentFreezeModal.css';

export default function ContainmentFreezeModal() {
  const {
    securityState,
    setSecurityState,
    setStateReason,
    isolationStatus,
    setIsolationStatus,
    addToast,
  } = useStore();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [operatorReason, setOperatorReason] = useState('');
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // Show if securityState is CRITICAL and not dismissed
  const isCriticalFrozen = securityState === 'CRITICAL' && isolationStatus !== 'RESOLVED';

  if (!isCriticalFrozen) return null;

  const handleAuthorizeResume = async () => {
    if (!operatorReason.trim() || isAuthorizing) return;
    setIsAuthorizing(true);

    try {
      await new Promise((r) => setTimeout(r, 800));
      setSecurityState('NORMAL');
      setStateReason(`Operator authorized container resume: "${operatorReason.trim()}"`);
      setIsolationStatus('RESOLVED');
      setConfirmOpen(false);
      addToast('Zero-trust quarantine lifted. cgroups v2 unpaused.', 'trust');
    } finally {
      setIsAuthorizing(false);
    }
  };

  return (
    <div className="freeze-modal-backdrop">
      <div className="freeze-modal-card overlay-frosted">
        <div className="freeze-modal-header">
          <div className="freeze-title-group">
            <div className="freeze-icon-tile">
              <Snowflake size={20} className="text-ice" />
            </div>
            <div>
              <h3 className="card-title text-ice">CRITICAL: Zero-Trust Containment Freeze</h3>
              <p className="card-subtitle">cgroups v2 freezer active · Memory preserved</p>
            </div>
          </div>
          <span className="freeze-badge mono">SIGSTOP ISSUED</span>
        </div>

        <div className="freeze-forensic-grid mono">
          <div className="forensic-item">
            <span className="item-label">Container Principal:</span>
            <span className="item-val">cgroup:/agents/agt-1e8668b8</span>
          </div>
          <div className="forensic-item">
            <span className="item-label">Freezer State:</span>
            <span className="item-val text-ice">FROZEN (100% vCPU suspended)</span>
          </div>
          <div className="forensic-item">
            <span className="item-label">Preserved Core Memory:</span>
            <span className="item-val">512.4 MB (Read-Only Dump)</span>
          </div>
          <div className="forensic-item">
            <span className="item-label">Triggering Violation:</span>
            <span className="item-val text-danger">Boundary Traversal & Privileged Write</span>
          </div>
        </div>

        {!confirmOpen ? (
          <div className="freeze-action-row">
            <p className="freeze-instruction">
              The agent sandbox has been halted at kernel entry. Operator authorization and justification are required to unpause the execution environment.
            </p>
            <Button
              variant="danger"
              size="md"
              icon={Lock}
              onClick={() => setConfirmOpen(true)}
            >
              Initiate Resume Protocol
            </Button>
          </div>
        ) : (
          <div className="freeze-confirm-box">
            <label htmlFor="operator-reason" className="confirm-label mono">
              Operator Resumption Justification (Mandatory):
            </label>
            <input
              id="operator-reason"
              type="text"
              value={operatorReason}
              onChange={(e) => setOperatorReason(e.target.value)}
              placeholder="e.g. Injected prompt purged; audited capability tokens reset..."
              className="confirm-input mono"
              autoFocus
            />

            <div className="confirm-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmOpen(false)}
                disabled={isAuthorizing}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAuthorizeResume}
                disabled={!operatorReason.trim() || isAuthorizing}
              >
                {isAuthorizing ? 'Resuming...' : 'Confirm Authorization & Resume'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
