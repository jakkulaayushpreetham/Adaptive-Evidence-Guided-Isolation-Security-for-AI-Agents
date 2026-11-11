import React, { useState, useEffect } from 'react';
import { X, GitCompare, ArrowRight, ShieldAlert, ShieldCheck, Scale, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client';

export default function IncidentComparisonModal({
  isOpen = false,
  onClose = () => {},
  currentIncidentId = '',
  availableIncidents = [],
}) {
  const [incidentAId, setIncidentAId] = useState(currentIncidentId);
  const [incidentBId, setIncidentBId] = useState('');
  const [dataA, setDataA] = useState(null);
  const [dataB, setDataB] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentIncidentId) {
      setIncidentAId(currentIncidentId);
    }
    if (availableIncidents.length > 1 && !incidentBId) {
      const other = availableIncidents.find((i) => i.incident_id !== currentIncidentId);
      if (other) setIncidentBId(other.incident_id);
    }
  }, [currentIncidentId, availableIncidents]);

  useEffect(() => {
    if (!isOpen || !incidentAId || !incidentBId) return;

    let isMounted = true;
    setLoading(true);

    Promise.all([
      api.nexusGetGraph(incidentAId).catch(() => null),
      api.nexusGetGraph(incidentBId).catch(() => null),
    ]).then(([resA, resB]) => {
      if (!isMounted) return;
      setDataA(resA);
      setDataB(resB);
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, incidentAId, incidentBId]);

  if (!isOpen) return null;

  return (
    <div
      className="incident-comparison-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 7, 10, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="incident-comparison-modal-card"
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          backgroundColor: '#0f172a',
          border: '1px solid rgba(51, 65, 85, 0.8)',
          borderRadius: '12px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          color: '#f8fafc',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(51, 65, 85, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitCompare size={18} color="#06b6d4" />
            <span style={{ fontSize: '15px', fontWeight: 700 }}>
              INCIDENT FORENSIC COMPARISON MODE
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Selector row */}
        <div
          style={{
            padding: '16px 20px',
            background: 'rgba(30, 41, 59, 0.4)',
            borderBottom: '1px solid rgba(51, 65, 85, 0.6)',
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            gap: '16px',
            alignItems: 'center',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
              Primary Incident (Baseline):
            </label>
            <select
              value={incidentAId}
              onChange={(e) => setIncidentAId(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                border: '1px solid rgba(51, 65, 85, 0.8)',
                fontSize: '12px',
              }}
            >
              {availableIncidents.map((inc) => (
                <option key={inc.incident_id} value={inc.incident_id}>
                  {inc.incident_id} ({inc.source_module})
                </option>
              ))}
            </select>
          </div>

          <div style={{ color: '#06b6d4', fontWeight: 700, fontSize: '14px', paddingTop: '16px' }}>
            VS
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
              Comparison Incident:
            </label>
            <select
              value={incidentBId}
              onChange={(e) => setIncidentBId(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 10px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                color: '#f8fafc',
                border: '1px solid rgba(51, 65, 85, 0.8)',
                fontSize: '12px',
              }}
            >
              {availableIncidents.map((inc) => (
                <option key={inc.incident_id} value={inc.incident_id}>
                  {inc.incident_id} ({inc.source_module})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              Loading comparative topology models...
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Metric Row: Graph Nodes */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px 1fr',
                  background: 'rgba(30, 41, 59, 0.4)',
                  padding: '12px',
                  borderRadius: '6px',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#06b6d4' }}>
                  {dataA?.summary?.nodes_count ?? 0} Nodes
                </div>
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  Graph Entities
                </div>
                <div style={{ textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#38bdf8' }}>
                  {dataB?.summary?.nodes_count ?? 0} Nodes
                </div>
              </div>

              {/* Metric Row: Denials Count */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px 1fr',
                  background: 'rgba(30, 41, 59, 0.4)',
                  padding: '12px',
                  borderRadius: '6px',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#ef4444' }}>
                  {dataA?.summary?.denials_count ?? 0} Denials
                </div>
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  Reference Monitor
                </div>
                <div style={{ textAlign: 'right', fontSize: '13px', fontWeight: 700, color: '#ef4444' }}>
                  {dataB?.summary?.denials_count ?? 0} Denials
                </div>
              </div>

              {/* Metric Row: Revocations Count */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px 1fr',
                  background: 'rgba(30, 41, 59, 0.4)',
                  padding: '12px',
                  borderRadius: '6px',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#f59e0b' }}>
                  {dataA?.summary?.revocations_count ?? 0} Revoked
                </div>
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  Dynamic Revocations
                </div>
                <div style={{ textAlign: 'right', fontSize: '13px', fontWeight: 700, color: '#f59e0b' }}>
                  {dataB?.summary?.revocations_count ?? 0} Revoked
                </div>
              </div>

              {/* Metric Row: Monitored Actor */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px 1fr',
                  background: 'rgba(30, 41, 59, 0.4)',
                  padding: '12px',
                  borderRadius: '6px',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#f1f5f9' }}>
                  {dataA?.summary?.actor ?? 'Unknown'}
                </div>
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  Principal Actor
                </div>
                <div style={{ textAlign: 'right', fontSize: '12px', fontFamily: 'monospace', color: '#f1f5f9' }}>
                  {dataB?.summary?.actor ?? 'Unknown'}
                </div>
              </div>

              {/* Verification Integrity */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 140px 1fr',
                  background: 'rgba(30, 41, 59, 0.4)',
                  padding: '12px',
                  borderRadius: '6px',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#10b981' }}>
                  {dataA?.tamper_evident_status ?? 'UNVERIFIED'}
                </div>
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  Audit Seal
                </div>
                <div style={{ textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#10b981' }}>
                  {dataB?.tamper_evident_status ?? 'UNVERIFIED'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid rgba(51, 65, 85, 0.7)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '6px 16px',
              backgroundColor: '#1e293b',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              color: '#f8fafc',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
}
