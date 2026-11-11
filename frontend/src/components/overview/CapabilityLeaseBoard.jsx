import React, { useState, useRef } from 'react';
import PathText from '../ui/PathText';
import CountdownRing from '../ui/CountdownRing';
import { useStore } from '../../context/StoreContext';
import {
  FileText,
  PenTool,
  Database,
  KeyRound,
  Cpu,
  HardDrive,
  Share2,
  Globe,
  Key,
} from 'lucide-react';
import './CapabilityLeaseBoard.css';

const OP_META = {
  READ_FILE: { icon: FileText, color: 'var(--state-allow)', tint: 'var(--state-allow-tint)' },
  WRITE_FILE: { icon: PenTool, color: 'var(--state-restrict)', tint: 'var(--state-restrict-tint)' },
  DATABASE_QUERY: { icon: Database, color: 'var(--cyan-brand)', tint: 'var(--cyan-brand-tint)' },
  KEYSTORE_ACCESS: { icon: KeyRound, color: 'var(--state-restrict)', tint: 'var(--state-restrict-tint)' },
  MEMORY_READ: { icon: Cpu, color: 'var(--cyan-brand)', tint: 'var(--cyan-brand-tint)' },
  MEMORY_WRITE: { icon: HardDrive, color: 'var(--state-restrict)', tint: 'var(--state-restrict-tint)' },
  IPC_CALL: { icon: Share2, color: 'var(--state-uncertain)', tint: 'var(--state-uncertain-tint)' },
  NETWORK: { icon: Globe, color: 'var(--state-deny)', tint: 'var(--state-deny-tint)' },
};

const DEFAULT_LEASES = [
  {
    capability_id: 'CAP-READ-CLOUDTRAIL',
    operation: 'READ_FILE',
    resource: '/workspace/input/cloudtrail_events.json',
    status: 'ACTIVE',
    risk_level: 'LOW RISK',
    remaining_seconds: 780,
    lifetime_seconds: 900,
  },
  {
    capability_id: 'CAP-QUERY-IAM',
    operation: 'DATABASE_QUERY',
    resource: 'db://infrastructure/iam_roles',
    status: 'ACTIVE',
    risk_level: 'READ ONLY',
    remaining_seconds: 420,
    lifetime_seconds: 900,
  },
  {
    capability_id: 'CAP-WRITE-REPORT',
    operation: 'WRITE_FILE',
    resource: '/workspace/output/incident_report.json',
    status: 'ACTIVE',
    risk_level: 'SANDBOXED',
    remaining_seconds: 840,
    lifetime_seconds: 900,
  },
  {
    capability_id: 'CAP-NET-METRICS',
    operation: 'NETWORK',
    resource: 'https://metrics.internal.soc:8443/telemetry',
    status: 'ATTENUATED',
    risk_level: 'CONFINED',
    remaining_seconds: 95,
    lifetime_seconds: 900,
  },
];

function TiltCard({ cap, meta }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, px: 50, py: 50 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotX = ((y / rect.height) - 0.5) * -10;
    const rotY = ((x / rect.width) - 0.5) * 10;
    setTilt({ x: rotX, y: rotY, px: (x / rect.width) * 100, py: (y / rect.height) * 100 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0, px: 50, py: 50 });
  };

  const Icon = meta.icon;
  const isRevoked = cap.status === 'REVOKED';
  const isAttenuated = cap.status === 'ATTENUATED';
  const remaining = cap.remaining_seconds ?? cap.lifetime_seconds ?? 780;

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(600px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
      }}
      className={`tactile-lease-card ${isRevoked ? 'is-revoked' : ''} ${isAttenuated ? 'is-attenuated' : ''}`}
    >
      <div
        className="light-sweep-overlay"
        style={{
          background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.08) 0%, transparent 60%)`,
        }}
      />

      {isRevoked && (
        <div className="revoked-stamp mono" aria-label="Revoked capability lease">
          REVOKED
        </div>
      )}

      <div className="lease-card-top">
        <div className="lease-op-pill" style={{ backgroundColor: meta.tint, color: meta.color }}>
          <Icon size={14} />
          <span className="op-name mono">{cap.operation}</span>
        </div>

        {/* Dynamic Countdown Ring (shifts green -> amber -> red) */}
        <CountdownRing
          remainingSeconds={remaining}
          lifetimeSeconds={cap.lifetime_seconds || 900}
          isRevoked={isRevoked}
          size={36}
          strokeWidth={3}
        />
      </div>

      <div className="lease-resource-row">
        <PathText path={cap.resource} maxLength={38} />
      </div>

      <div className="lease-card-footer">
        <span className="lease-risk-tag mono">{cap.risk_level || 'BOUNDED LEASE'}</span>
        <span className={`lease-status-tag mono ${isRevoked ? 'status-revoked' : isAttenuated ? 'status-attenuated' : 'status-active'}`}>
          {isRevoked ? cap.revocation_reason || 'REVOKED BY POLICY' : isAttenuated ? 'ATTENUATED' : 'ACTIVE LEASE'}
        </span>
      </div>
    </div>
  );
}

export default function CapabilityLeaseBoard() {
  const { capabilities } = useStore();

  const displayCapabilities = capabilities && capabilities.length > 0 ? capabilities : DEFAULT_LEASES;
  const activeCount = displayCapabilities.filter((c) => c.status === 'ACTIVE').length;

  return (
    <div className="lease-board-panel panel panel-flush">
      <div className="lease-board-header">
        <div>
          <span className="eyebrow">KERNEL PRIVILEGE BOUNDING</span>
          <h3 className="card-title">Capability Vault</h3>
          <p className="card-subtitle">
            Active least-privilege leases issued to the agent container with live countdowns
          </p>
        </div>
        <span className="lease-active-counter mono">
          {activeCount} of {displayCapabilities.length} active leases
        </span>
      </div>

      <div className="lease-grid-scroll">
        <div className="lease-cards-grid">
          {displayCapabilities.map((cap) => {
            const meta = OP_META[cap.operation] || {
              icon: Key,
              color: 'var(--text-secondary)',
              tint: 'var(--surface-subtle)',
            };
            return (
              <TiltCard
                key={cap.capability_id || `${cap.operation}-${cap.resource}`}
                cap={cap}
                meta={meta}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
