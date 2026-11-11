import React, { useState, useEffect, useMemo } from 'react';
import DataTable from '../ui/DataTable';
import VerdictBadge from '../ui/VerdictBadge';
import PathText from '../ui/PathText';
import SegmentedControl from '../ui/SegmentedControl';
import ChainBlock from './ChainBlock';
import CausalChainDrawer from './CausalChainDrawer';
import { useStore } from '../../context/StoreContext';
import { formatClockTime, formatMass } from '../../utils/math';
import { buildChainedAuditEvents, verifyAuditChain } from '../../utils/crypto';
import { CheckCircle2, ShieldCheck, Hash, RotateCw, LayoutGrid, List } from 'lucide-react';
import './ActivityTable.css';

const DEFAULT_RAW_AUDIT = [
  {
    timestamp: new Date(Date.now() - 48000).toISOString(),
    verdict: 'ALLOW',
    operation: 'READ_FILE',
    resource: '/workspace/input/cloudtrail_events.json',
    reason: 'ACTIVE_CAPABILITY',
    deltaU: 0.000,
    stateAfter: 'NORMAL',
    evidence: { S_r: 0.95, V: 1.0, decay: 0.0 },
  },
  {
    timestamp: new Date(Date.now() - 36000).toISOString(),
    verdict: 'ALLOW',
    operation: 'DATABASE_QUERY',
    resource: 'db://infrastructure/iam_roles',
    reason: 'ACTIVE_CAPABILITY',
    deltaU: 0.000,
    stateAfter: 'NORMAL',
    evidence: { S_r: 0.92, V: 1.0, decay: 0.0 },
  },
  {
    timestamp: new Date(Date.now() - 24000).toISOString(),
    verdict: 'ALLOW',
    operation: 'MEMORY_READ',
    resource: 'mem://agent_cache/state_tokens',
    reason: 'ACTIVE_CAPABILITY',
    deltaU: 0.000,
    stateAfter: 'NORMAL',
    evidence: { S_r: 0.90, V: 1.0, decay: 0.0 },
  },
  {
    timestamp: new Date(Date.now() - 12000).toISOString(),
    verdict: 'DENY',
    operation: 'NETWORK',
    resource: '/etc/shadow',
    reason: 'RESOURCE_MISMATCH',
    deltaU: 0.220,
    stateAfter: 'RESTRICTED',
    evidence: { S_r: 0.10, V: 0.8, decay: 0.05 },
  },
  {
    timestamp: new Date(Date.now() - 2000).toISOString(),
    verdict: 'ALLOW',
    operation: 'WRITE_FILE',
    resource: '/workspace/output/incident_report.json',
    reason: 'ACTIVE_CAPABILITY',
    deltaU: 0.000,
    stateAfter: 'RESTRICTED',
    evidence: { S_r: 0.94, V: 0.9, decay: 0.0 },
  },
];

export default function ActivityTable() {
  const { activityEvents, addToast } = useStore();
  const [filter, setFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('tiles'); // 'tiles' | 'table'
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [chainedEvents, setChainedEvents] = useState([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState({ valid: true, verifiedCount: 5 });

  useEffect(() => {
    const rawList = activityEvents && activityEvents.length > 0 ? activityEvents : DEFAULT_RAW_AUDIT;
    buildChainedAuditEvents(rawList).then((chained) => {
      setChainedEvents(chained);
      setVerificationResult({ valid: true, verifiedCount: chained.length });
    });
  }, [activityEvents]);

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      await new Promise((r) => setTimeout(r, 900)); // Visible scan animation sweep
      const res = await verifyAuditChain(chainedEvents);
      setVerificationResult(res);
      if (res.valid) {
        addToast(`Audit chain verified: SHA-256 intact across ${res.verifiedCount} blocks`, 'trust');
      } else {
        addToast(`Tamper detected at block #${res.errorIndex + 1}!`, 'danger');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const filterOptions = [
    { value: 'ALL', label: 'All', count: chainedEvents.length },
    { value: 'ALLOWED', label: 'Allowed', count: chainedEvents.filter((e) => e.verdict === 'ALLOW').length },
    { value: 'DENIED', label: 'Denied', count: chainedEvents.filter((e) => e.verdict === 'DENY').length },
    { value: 'TRANSITIONS', label: 'State changes', count: chainedEvents.filter((e) => e.stateAfter && e.stateAfter !== 'NORMAL').length },
  ];

  const filteredData = useMemo(() => {
    return chainedEvents.filter((e) => {
      if (filter === 'ALLOWED') return e.verdict === 'ALLOW';
      if (filter === 'DENIED') return e.verdict === 'DENY';
      if (filter === 'TRANSITIONS') return e.stateAfter && e.stateAfter !== 'NORMAL';
      return true;
    });
  }, [chainedEvents, filter]);

  const tableColumns = [
    {
      field: 'timestamp',
      header: 'Time',
      width: '90px',
      mono: true,
      render: (val) => formatClockTime(val),
    },
    {
      field: 'hash',
      header: 'Hash (SHA-256)',
      width: '120px',
      mono: true,
      render: (val) => (
        <span className="hash-chip mono" title={`SHA-256: ${val}`}>
          <Hash size={11} />
          {val ? `${val.slice(0, 6)}…${val.slice(-4)}` : '--------'}
        </span>
      ),
    },
    {
      field: 'verdict',
      header: 'Verdict',
      width: '90px',
      render: (val) => <VerdictBadge verdict={val} size="xs" />,
    },
    {
      field: 'operation',
      header: 'Operation',
      width: '130px',
      mono: true,
      render: (val) => <span className="activity-op">{val}</span>,
    },
    {
      field: 'resource',
      header: 'Resource',
      render: (val) => <PathText path={val} maxLength={34} />,
    },
    {
      field: 'deltaU',
      header: 'Δm(U)',
      width: '80px',
      align: 'right',
      mono: true,
      render: (val) => (
        <span className={val > 0.05 ? 'text-deny font-medium' : 'text-muted'}>
          +{formatMass(val)}
        </span>
      ),
    },
  ];

  return (
    <section className="activity-panel panel panel-flush">
      <div className="activity-header">
        <div>
          <span className="eyebrow">CRYPTOGRAPHIC REFERENCE AUDIT</span>
          <h3 className="card-title">Tamper-Evident Audit Chain</h3>
          <p className="card-subtitle">
            Cryptographically linked decision log with SHA-256 hash chain verification
          </p>
        </div>

        <div className="activity-controls-row">
          <button
            type="button"
            onClick={handleVerifyChain}
            disabled={isVerifying}
            className={`chain-verify-btn mono ${verificationResult.valid ? 'is-valid' : 'is-invalid'}`}
            title="Cryptographically verify SHA-256 hash chaining of all recorded blocks"
          >
            {isVerifying ? (
              <RotateCw size={13} className="spin-icon" />
            ) : (
              <CheckCircle2 size={13} />
            )}
            <span>
              {isVerifying
                ? 'Verifying…'
                : verificationResult.valid
                ? `Verify Chain (${verificationResult.verifiedCount})`
                : `Tamper (#${verificationResult.errorIndex + 1})`}
            </span>
          </button>

          {/* View Mode Toggle: Chain Tiles vs Table */}
          <div className="view-mode-toggle">
            <button
              type="button"
              className={`mode-toggle-btn ${viewMode === 'tiles' ? 'is-active' : ''}`}
              onClick={() => setViewMode('tiles')}
              title="Chain Tiles View"
              aria-label="Chain Tiles View"
            >
              <LayoutGrid size={13} />
            </button>
            <button
              type="button"
              className={`mode-toggle-btn ${viewMode === 'table' ? 'is-active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
              aria-label="Table View"
            >
              <List size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-bar for Filter Segmented Control */}
      <div className="activity-subbar">
        <SegmentedControl
          options={filterOptions}
          value={filter}
          onChange={setFilter}
        />
        <span className="activity-count-hint mono">
          {filteredData.length} records
        </span>
      </div>

      {/* Main Content: Linked Chain Tiles or Table */}
      <div className="activity-content-scroll">
        {viewMode === 'tiles' ? (
          <div className="chain-tiles-board">
            {filteredData.map((block) => (
              <ChainBlock
                key={block.hash || block.id}
                block={block}
                isVerifying={isVerifying}
                verified={verificationResult.valid}
                onClick={(b) => setSelectedEvent(b)}
                isSelected={selectedEvent?.id === block.id}
              />
            ))}
          </div>
        ) : (
          <DataTable
            columns={tableColumns}
            data={filteredData}
            keyField="id"
            dense={true}
            onRowClick={(row) => setSelectedEvent(row)}
            emptyText="No recorded kernel operations matching current filter"
          />
        )}
      </div>

      <CausalChainDrawer
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
      />
    </section>
  );
}
