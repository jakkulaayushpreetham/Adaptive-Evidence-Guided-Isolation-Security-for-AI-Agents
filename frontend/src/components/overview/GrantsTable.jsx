import React from 'react';
import Table from '../ui/Table';
import PathText from '../ui/PathText';
import Badge from '../ui/Badge';
import { useStore } from '../../context/StoreContext';
import './GrantsTable.css';

export default function GrantsTable() {
  const { capabilities } = useStore();

  const columns = [
    {
      field: 'operation',
      header: 'Operation',
      width: '140px',
      render: (val, row) => {
        const isRevoked = row.status === 'REVOKED';
        return (
          <span className={`grant-op mono ${isRevoked ? 'is-revoked' : ''}`}>
            {val}
          </span>
        );
      },
    },
    {
      field: 'resource',
      header: 'Resource',
      render: (val, row) => {
        const isRevoked = row.status === 'REVOKED';
        return (
          <div className="grant-resource-cell">
            <PathText path={val} maxLength={32} className={isRevoked ? 'is-revoked' : ''} />
            {isRevoked && row.revocation_reason && (
              <span className="revocation-reason-subtext">
                {row.revocation_reason}
              </span>
            )}
          </div>
        );
      },
    },
    {
      field: 'lifetime_seconds',
      header: 'Lease Remaining',
      width: '120px',
      align: 'right',
      render: (val, row) => {
        if (row.status === 'REVOKED') return <span className="mono text-muted">0s</span>;
        const remaining = row.remaining_seconds ?? val ?? 900;
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        return <span className="mono">{mins}m {secs.toString().padStart(2, '0')}s</span>;
      },
    },
    {
      field: 'status',
      header: 'Status',
      width: '100px',
      align: 'right',
      render: (val) => {
        const variant =
          val === 'ACTIVE'
            ? 'trust'
            : val === 'REVOKED'
            ? 'danger'
            : val === 'ATTENUATED'
            ? 'caution'
            : 'neutral';
        return <Badge variant={variant}>{val}</Badge>;
      },
    },
  ];

  return (
    <section className="grants-panel panel panel-flush">
      <div className="grants-header">
        <div>
          <h3 className="grants-title">Active grants</h3>
          <p className="grants-subtitle">Canonical resource capability leases</p>
        </div>
        <span className="grants-count mono">
          {capabilities.filter((c) => c.status === 'ACTIVE').length} / {capabilities.length} active
        </span>
      </div>

      <div className="grants-table-scroll">
        <Table
          columns={columns}
          data={capabilities}
          keyField="capability_id"
          dense={true}
          emptyText="No capabilities granted to this agent"
        />
      </div>
    </section>
  );
}
