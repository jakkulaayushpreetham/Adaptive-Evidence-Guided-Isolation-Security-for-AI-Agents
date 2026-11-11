import React from 'react';
import VerdictBadge from '../ui/VerdictBadge';
import PathText from '../ui/PathText';
import { formatClockTime, formatMass } from '../../utils/math';
import { Hash, Link2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import './ChainBlock.css';

export default function ChainBlock({
  block,
  isVerifying = false,
  verified = true,
  onClick = null,
  isSelected = false,
}) {
  const isDeny = block.verdict === 'DENY';
  const shortHash = block.hash ? `${block.hash.slice(0, 6)}…${block.hash.slice(-6)}` : '000000…000000';
  const shortPrev = block.prevHash ? `${block.prevHash.slice(0, 6)}…${block.prevHash.slice(-6)}` : 'GENESIS';

  return (
    <div
      onClick={() => onClick && onClick(block)}
      className={`chain-block-tile ${isSelected ? 'is-selected' : ''} ${
        isDeny ? 'block-denied' : 'block-allowed'
      } ${isVerifying ? 'is-verifying-scan' : ''}`}
    >
      {/* Verification scanning sweep light */}
      {isVerifying && <div className="chain-verify-sweep-line" />}

      <div className="chain-block-top">
        <div className="block-meta-row">
          <span className="block-number mono">#{String(block.blockNumber || block.index + 1).padStart(2, '0')}</span>
          <span className="block-time mono">{formatClockTime(block.timestamp)}</span>
        </div>
        <VerdictBadge verdict={block.verdict} size="xs" />
      </div>

      <div className="chain-block-body">
        <div className="block-op-row">
          <span className="block-op mono">{block.operation}</span>
          <span className="block-delta mono">{block.deltaU > 0 ? `+${formatMass(block.deltaU)} ΔU` : '0.000'}</span>
        </div>
        <div className="block-resource-row">
          <PathText path={block.resource} maxLength={32} />
        </div>
      </div>

      <div className="chain-block-hash-footer mono">
        <div className="hash-flow" title={`Prev: ${block.prevHash}\nCurrent: ${block.hash}`}>
          <span className="hash-prev">{shortPrev}</span>
          <Link2 size={12} className="hash-link-icon" />
          <span className="hash-curr">{shortHash}</span>
        </div>
      </div>
    </div>
  );
}
