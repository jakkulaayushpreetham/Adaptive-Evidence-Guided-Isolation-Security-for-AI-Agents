import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { formatClockTime, formatMass } from '../../utils/math';
import { Sparkles, Clock } from 'lucide-react';
import './NarrationCard.css';

export default function NarrationCard() {
  const { activityEvents, securityState, trust, activeAgentId } = useStore();

  const latestEvent = activityEvents && activityEvents.length > 0 ? activityEvents[0] : null;

  // Synthesize clean narration without duplicate timestamps
  const targetNarration = useMemo(() => {
    if (!latestEvent) {
      return `Agent ${activeAgentId} initialized under least-privilege boundary.\nEpistemic uncertainty: m(Θ)=1.000 (no events recorded yet).`;
    }

    const isDeny = latestEvent.verdict === 'DENY';
    const op = latestEvent.operation || 'SYSCALL';
    const res = latestEvent.resource || '/resource';
    const status = isDeny ? 'BLOCKED' : 'ALLOWED';

    if (isDeny) {
      const prevU = latestEvent.prevU !== undefined ? latestEvent.prevU : 0.0;
      const currU = latestEvent.currU !== undefined ? latestEvent.currU : (trust?.m_U ?? 0.55);
      const reason = latestEvent.reason || 'No grant covers this path';
      return `${op} ${res} — ${status}\n${reason}. Suspicion ${formatMass(prevU)} -> ${formatMass(currU)}.`;
    } else {
      const prevT = latestEvent.prevT !== undefined ? latestEvent.prevT : 0.0;
      const currT = latestEvent.currT !== undefined ? latestEvent.currT : (trust?.m_T ?? 0.30);
      return `${op} ${res} — ${status}\nActive capability grant verified. Trust ${formatMass(prevT)} -> ${formatMass(currT)}.`;
    }
  }, [latestEvent, trust, activeAgentId]);

  const verdictType = latestEvent ? (latestEvent.verdict === 'DENY' ? 'deny' : 'allow') : 'normal';

  // Smooth fade-in
  const [displayedText, setDisplayedText] = useState(targetNarration);
  const [fadeAnim, setFadeAnim] = useState(true);

  useEffect(() => {
    setFadeAnim(false);
    const t = setTimeout(() => {
      setDisplayedText(targetNarration);
      setFadeAnim(true);
    }, 50);
    return () => clearTimeout(t);
  }, [targetNarration]);

  return (
    <div className={`narration-card panel panel-flush narration-${verdictType}`}>
      <div className="narration-header">
        <div className="narration-badge-group">
          <Sparkles size={14} className="narration-sparkle-icon" />
          <span className="narration-eyebrow eyebrow">WHAT JUST HAPPENED</span>
        </div>
        <div className="narration-time-box mono">
          <Clock size={13} />
          <span>{latestEvent ? formatClockTime(latestEvent.timestamp) : 'Live Engine'}</span>
        </div>
      </div>

      <div className="narration-body">
        <pre className={`narration-text mono ${fadeAnim ? 'is-faded-in' : 'is-fading'}`}>
          {displayedText}
        </pre>
      </div>

      <div className="narration-footer">
        <span className="narration-subtext mono">
          {securityState === 'UNVERIFIED'
            ? 'State: UNVERIFIED · Baseline zero-trust induction'
            : securityState === 'NORMAL'
            ? 'State: NORMAL · Deterministic containment active'
            : securityState === 'RESTRICTED'
            ? 'State: RESTRICTED · Lease probation active'
            : 'State: QUARANTINE · Container process frozen'}
        </span>
      </div>
    </div>
  );
}
