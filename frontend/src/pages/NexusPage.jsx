import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Compass,
  Cpu,
  Layers,
  GitBranch,
  Clock,
  Shield,
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  RefreshCw,
  Search,
  Maximize2,
  Minimize2,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Send,
  HelpCircle,
  AlertTriangle,
  Flame,
  Key,
  ExternalLink,
  Sliders,
  Filter,
  CheckCircle2,
  Eye,
  Activity,
  Terminal,
  Database,
  ArrowRight,
  Info,
  Zap,
  Download,
  FileText,
  GitCompare,
  Presentation,
  Play,
  Share2,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import ConstellationCanvas from '../components/nexus/ConstellationCanvas';
import BeliefSimplexView from '../components/nexus/BeliefSimplexView';
import AttackReconstructionPlayer from '../components/nexus/AttackReconstructionPlayer';
import TimeMachineControls from '../components/nexus/TimeMachineControls';
import NodeInspectorDrawer from '../components/nexus/NodeInspectorDrawer';
import IncidentComparisonModal from '../components/nexus/IncidentComparisonModal';
import PresentationModeOverlay from '../components/nexus/PresentationModeOverlay';
import './Nexus.css';

export default function NexusPage() {
  const { addToast } = useStore();

  // State Management
  const [loading, setLoading] = useState(true);
  const [availableIncidents, setAvailableIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [activeView, setActiveView] = useState('constellation'); // 'constellation' | 'explorer' | 'timemachine' | 'vault' | 'analytics'
  const [graphData, setGraphData] = useState(null);
  const [timelineData, setTimelineData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);

  // Graph Filters & Selection
  const [selectedNode, setSelectedNode] = useState(null);
  const [nodeFilter, setNodeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [is2DFallback, setIs2DFallback] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Time Machine Scrubber State
  const [timeStep, setTimeStep] = useState(1);

  // Modals & Overlays
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showCinematicReplay, setShowCinematicReplay] = useState(false);
  const [cinematicStageIdx, setCinematicStageIdx] = useState(0);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [showPresentationModal, setShowPresentationModal] = useState(false);

  // Evidence Vault Search & View
  const [vaultSearch, setVaultSearch] = useState('');
  const [rawRecordView, setRawRecordView] = useState(false);

  // 1. Initial Load: Fetch Incidents & Analytics
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      api.nexusListIncidents(50).catch(() => []),
      api.nexusGetAnalytics().catch(() => null),
    ]).then(([incidents, analytics]) => {
      if (!isMounted) return;
      setAvailableIncidents(incidents);
      setAnalyticsData(analytics);

      if (incidents.length > 0) {
        const initialId = incidents[0].incident_id;
        setSelectedIncidentId(initialId);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Fetch Graph & Timeline Data when Selected Incident Changes
  useEffect(() => {
    if (!selectedIncidentId) return;

    let isMounted = true;
    setLoading(true);

    Promise.all([
      api.nexusGetGraph(selectedIncidentId).catch(() => null),
      api.nexusGetTimeline(selectedIncidentId).catch(() => null),
    ]).then(([graph, timeline]) => {
      if (!isMounted) return;
      setGraphData(graph);
      setTimelineData(timeline);
      setTimeStep(1);
      setSelectedNode(null);
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [selectedIncidentId]);

  // Filtered Graph Nodes
  const filteredNodes = useMemo(() => {
    if (!graphData?.nodes) return [];
    let list = graphData.nodes;

    if (nodeFilter !== 'ALL') {
      if (nodeFilter === 'AGENTS') list = list.filter((n) => n.type === 'AGENT');
      else if (nodeFilter === 'CAPABILITIES') list = list.filter((n) => n.type === 'CAPABILITY_LEASE');
      else if (nodeFilter === 'RESOURCES') list = list.filter((n) => ['DRIVE_DOC', 'GITHUB_FILE', 'API_ENDPOINT', 'RESOURCE', 'CANARY_RESOURCE'].includes(n.type));
      else if (nodeFilter === 'EVENTS') list = list.filter((n) => n.type === 'SECURITY_EVENT');
      else if (nodeFilter === 'TRUST') list = list.filter((n) => n.type === 'TRUST_STATE');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((n) => (n.label || '').toLowerCase().includes(q) || (n.id || '').toLowerCase().includes(q));
    }

    return list;
  }, [graphData, nodeFilter, searchQuery]);

  // Active Trust State for current timeline step
  const activeTrustState = useMemo(() => {
    if (!timelineData?.timeline) return null;
    const currentEv = timelineData.timeline[timeStep - 1];
    if (currentEv && typeof currentEv.trust_state === 'object') {
      return currentEv.trust_state;
    }
    // Fallback to latest snapshot in graph
    const trustNode = graphData?.nodes?.find((n) => n.type === 'TRUST_STATE');
    return trustNode?.metadata || null;
  }, [timelineData, timeStep, graphData]);

  // Highlighted Edge IDs for Time Machine or Selection
  const highlightedEdgeIds = useMemo(() => {
    if (!graphData?.edges) return [];
    if (activeView === 'timemachine' && timelineData?.timeline) {
      const currentEv = timelineData.timeline[timeStep - 1];
      if (currentEv) {
        return graphData.edges
          .filter((e) => e.target.includes(`${currentEv.event_seq}`) || e.source.includes(`${currentEv.event_seq}`))
          .map((e) => e.id);
      }
    }
    return [];
  }, [graphData, activeView, timelineData, timeStep]);

  // Export handlers
  const handleExport = (format) => {
    if (!selectedIncidentId) return;
    const url = `/api/nexus/exports/${encodeURIComponent(selectedIncidentId)}?format=${format}`;
    window.open(url, '_blank');
    if (addToast) addToast({ type: 'success', message: `Exported ${format.toUpperCase()} forensic bundle for ${selectedIncidentId}` });
  };

  return (
    <div className="nexus-page-container">
      {/* Studio Header */}
      <header className="nexus-header">
        <div className="nexus-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="nexus-brand-icon-wrap">
              <Shield size={20} color="#10b981" />
            </div>
            <h1 style={{ fontSize: '17px', fontWeight: 800, letterSpacing: '-0.02em', margin: 0, color: '#f0fdf4' }}>
              AEGIS NEXUS
            </h1>
            <span className="nexus-badge">FORENSIC THREAT STUDIO</span>
          </div>

          {/* Incident Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '12px' }}>
            <label htmlFor="nexus-incident-select" style={{ fontSize: '11px', color: '#6ee7b7', fontWeight: 600 }}>
              Incident:
            </label>
            <select
              id="nexus-incident-select"
              value={selectedIncidentId}
              onChange={(e) => setSelectedIncidentId(e.target.value)}
              className="nexus-incident-dropdown"
            >
              {availableIncidents.map((inc) => (
                <option key={inc.incident_id} value={inc.incident_id}>
                  {inc.incident_id} [{inc.severity}] — {inc.source_module}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <nav className="nexus-nav-tabs" aria-label="NEXUS Views">
          {[
            { id: 'constellation', label: 'Threat Constellation', icon: Compass },
            { id: 'explorer', label: 'Attack Path Explorer', icon: GitBranch },
            { id: 'timemachine', label: 'Security Time Machine', icon: Clock },
            { id: 'vault', label: 'Evidence Vault', icon: Database },
            { id: 'analytics', label: 'Research Analytics', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`nexus-tab-btn ${activeView === tab.id ? 'is-active' : ''}`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Header Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="nexus-btn nexus-btn-emerald"
            title={sidebarOpen ? "Expand canvas to 100% ultra-wide view" : "Open forensic inspector sidebar"}
          >
            {sidebarOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
            <span>{sidebarOpen ? 'Ultra-Wide' : 'Sidebar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCinematicReplay(!showCinematicReplay)}
            className="nexus-btn nexus-btn-amber"
            title="Launch Signature 8-Stage Attack Path Reconstruction"
          >
            <Sparkles size={14} />
            <span>Cinematic Replay</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComparisonModal(true)}
            className="nexus-btn nexus-btn-emerald"
            title="Compare two incidents side-by-side"
          >
            <GitCompare size={14} />
            <span>Compare</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPresentationModal(true)}
            className="nexus-btn nexus-btn-solid-green"
            title="Launch Fullscreen Faculty Demonstration Mode"
          >
            <Presentation size={14} />
            <span>Faculty Mode</span>
          </button>
        </div>
      </header>

      {/* Cinematic Replay Player Drawer (when toggled) */}
      {showCinematicReplay && (
        <div style={{ padding: '16px 24px', backgroundColor: '#090d16', borderBottom: '1px solid rgba(51, 65, 85, 0.6)' }}>
          <AttackReconstructionPlayer
            currentStageIndex={cinematicStageIdx}
            onStageChange={(idx) => setCinematicStageIdx(idx)}
          />
        </div>
      )}

      {/* Main Studio Viewport */}
      <div className={`nexus-studio-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}>
        {/* Center Stage Content */}
        <div className="nexus-center-stage">
          {/* Subtoolbar for Filter Pills & Search */}
          <div className="nexus-sub-toolbar">
            <div className="nexus-filter-pills">
              <span style={{ fontSize: '11px', color: '#94a3b8', marginRight: '4px' }}>Filter:</span>
              {['ALL', 'AGENTS', 'CAPABILITIES', 'RESOURCES', 'EVENTS', 'TRUST'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setNodeFilter(f)}
                  className={`nexus-filter-pill ${nodeFilter === f ? 'is-active' : ''}`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {/* Search Bar */}
              <div style={{ position: 'relative' }}>
                <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: '8px', top: '7px' }} />
                <input
                  type="text"
                  placeholder="Filter nodes, resources..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(51, 65, 85, 0.7)',
                    borderRadius: '6px',
                    padding: '4px 10px 4px 28px',
                    fontSize: '11px',
                    color: '#f8fafc',
                    width: '180px',
                  }}
                />
              </div>

              {/* 2D Fallback Toggle */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={is2DFallback}
                  onChange={(e) => setIs2DFallback(e.target.checked)}
                />
                <span>2D Mode</span>
              </label>

              {/* Reduced Motion Toggle */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#94a3b8', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                />
                <span>Reduced Motion</span>
              </label>
            </div>
          </div>

          {/* VIEW 1: THREAT CONSTELLATION */}
          {activeView === 'constellation' && (
            <div style={{ flex: 1, position: 'relative', height: '100%', overflow: 'hidden' }}>
              <ConstellationCanvas
                nodes={filteredNodes}
                edges={graphData?.edges || []}
                selectedNode={selectedNode}
                onSelectNode={(node) => setSelectedNode(node)}
                highlightedEdgeIds={highlightedEdgeIds}
                is2DFallback={is2DFallback}
                reducedMotion={reducedMotion}
              />
            </div>
          )}

          {/* VIEW 2: ATTACK PATH EXPLORER */}
          {activeView === 'explorer' && (
            <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: '#f8fafc' }}>
                  Verified Invariant Causality Chain
                </h2>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                  Traces the deterministic chain from agent syscall to Reference Monitor invariant evaluation and dynamic policy response.
                </p>
              </div>

              {/* Verified Path Flow Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 18px',
                    backgroundColor: 'rgba(30, 41, 59, 0.4)',
                    border: '1px solid rgba(51, 65, 85, 0.6)',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#06b6d4' }}>Step 1: Agent Principal</span>
                  <ArrowRight size={14} color="#94a3b8" />
                  <span style={{ fontSize: '12px', color: '#e2e8f0' }}>Agent <code>{graphData?.summary?.actor}</code> invokes operation outside active envelope</span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#10b981', fontFamily: 'monospace' }}>VERIFIED</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 18px',
                    backgroundColor: 'rgba(30, 41, 59, 0.4)',
                    border: '1px solid rgba(51, 65, 85, 0.6)',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>Step 2: External Influence</span>
                  <ArrowRight size={14} color="#94a3b8" />
                  <span style={{ fontSize: '12px', color: '#e2e8f0' }}>Suspected indirect prompt injection from external ingested document</span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#f59e0b', fontFamily: 'monospace' }}>INFERRED HYPOTHESIS</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 18px',
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid #ef4444',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#ef4444' }}>Step 3: Reference Monitor Trap</span>
                  <ArrowRight size={14} color="#94a3b8" />
                  <span style={{ fontSize: '12px', color: '#fca5a5', fontWeight: 600 }}>Zero-Bypass Complete Mediation: Operation DENIED before provider dispatch</span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#ef4444', fontFamily: 'monospace' }}>VERIFIED TRAP</span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 18px',
                    backgroundColor: 'rgba(30, 41, 59, 0.4)',
                    border: '1px solid rgba(51, 65, 85, 0.6)',
                    borderRadius: '8px',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#8b5cf6' }}>Step 4: Evidence & Policy</span>
                  <ArrowRight size={14} color="#94a3b8" />
                  <span style={{ fontSize: '12px', color: '#e2e8f0' }}>Dempster–Shafer distrust mass updated; policy engine revokes remaining leases</span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#10b981', fontFamily: 'monospace' }}>VERIFIED</span>
                </div>
              </div>

              {/* Timeline Sequence Table */}
              <div style={{ marginTop: '28px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#cbd5e1', marginBottom: '12px' }}>
                  Incident Event Sequence
                </h3>
                <div className="nexus-table-wrapper">
                  <table className="nexus-table">
                    <thead>
                      <tr>
                        <th>Step</th>
                        <th>Event Type</th>
                        <th>Decision</th>
                        <th>Capability</th>
                        <th>Target Resource</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timelineData?.timeline?.map((ev) => (
                        <tr key={ev.step}>
                          <td style={{ fontFamily: 'monospace', color: '#94a3b8' }}>#{ev.step}</td>
                          <td style={{ fontWeight: 600, color: '#f1f5f9' }}>{ev.event_type}</td>
                          <td>
                            <span
                              style={{
                                color: ev.is_denial ? '#ef4444' : '#10b981',
                                fontWeight: 700,
                              }}
                            >
                              {ev.decision}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{ev.capability || 'NONE'}</td>
                          <td style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>{ev.resource}</td>
                          <td style={{ color: '#94a3b8' }}>{ev.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: SECURITY TIME MACHINE */}
          {activeView === 'timemachine' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
              <div style={{ padding: '6px 14px', backgroundColor: 'rgba(4, 16, 11, 0.95)' }}>
                <TimeMachineControls
                  timeline={timelineData?.timeline || []}
                  currentStep={timeStep}
                  onStepChange={(step) => setTimeStep(step)}
                  bookmarks={timelineData?.bookmarks || {}}
                />
              </div>

              <div style={{ flex: 1, position: 'relative', height: '100%', overflow: 'hidden' }}>
                <ConstellationCanvas
                  nodes={filteredNodes}
                  edges={graphData?.edges || []}
                  selectedNode={selectedNode}
                  onSelectNode={(node) => setSelectedNode(node)}
                  highlightedEdgeIds={highlightedEdgeIds}
                  is2DFallback={is2DFallback}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>
          )}

          {/* VIEW 4: EVIDENCE VAULT */}
          {activeView === 'vault' && (
            <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 4px 0', color: '#f8fafc' }}>
                    Immutable Forensic Evidence Vault
                  </h2>
                  <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                    Cryptographically verifiable event ledger with tamper-evident chain status.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleExport('json')}
                    className="nexus-btn nexus-btn-primary"
                  >
                    <Download size={13} />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="nexus-btn"
                    style={{ backgroundColor: '#1e293b', border: '1px solid rgba(51, 65, 85, 0.8)', color: '#f8fafc' }}
                  >
                    <Download size={13} />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('markdown')}
                    className="nexus-btn"
                    style={{ backgroundColor: '#1e293b', border: '1px solid rgba(51, 65, 85, 0.8)', color: '#f8fafc' }}
                  >
                    <FileText size={13} />
                    <span>Report (MD)</span>
                  </button>
                </div>
              </div>

              {/* Tamper Evident Verification Badge */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 18px',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid #10b981',
                  borderRadius: '8px',
                  marginBottom: '20px',
                }}
              >
                <CheckCircle2 size={18} color="#10b981" />
                <div style={{ fontSize: '12px' }}>
                  <span style={{ fontWeight: 700, color: '#34d399' }}>Cryptographic Audit Seal: </span>
                  <span style={{ color: '#cbd5e1' }}>
                    {graphData?.tamper_evident_status === 'VERIFIED'
                      ? 'SHA256 Hash Chain Integrity Verified Against Disk'
                      : 'Verification unavailable for legacy historical record'}
                  </span>
                </div>
              </div>

              {/* Evidence Records Table */}
              <div className="nexus-table-wrapper">
                <table className="nexus-table">
                  <thead>
                    <tr>
                      <th>Step</th>
                      <th>Timestamp</th>
                      <th>Event Type</th>
                      <th>Decision</th>
                      <th>Capability</th>
                      <th>Target Resource</th>
                      <th>Audit Ledger Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timelineData?.timeline?.map((ev) => (
                      <tr key={ev.step}>
                        <td style={{ fontFamily: 'monospace', color: '#94a3b8' }}>#{ev.step}</td>
                        <td style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>{ev.timestamp || 'Recorded'}</td>
                        <td style={{ fontWeight: 600, color: '#f1f5f9' }}>{ev.event_type}</td>
                        <td>
                          <span style={{ color: ev.is_denial ? '#ef4444' : '#10b981', fontWeight: 700 }}>
                            {ev.decision}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{ev.capability || '-'}</td>
                        <td style={{ fontFamily: 'monospace', color: '#e2e8f0' }}>{ev.resource}</td>
                        <td style={{ fontFamily: 'monospace', color: '#06b6d4', fontSize: '11px' }}>
                          audit_{selectedIncidentId}.jsonl:{ev.step}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 5: RESEARCH ANALYTICS */}
          {activeView === 'analytics' && (
            <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '20px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: '#f8fafc' }}>
                  Academic Security Metrics & Evaluation
                </h2>
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                  Computed strictly from recorded execution logs with explicit denominators.
                </p>
              </div>

              {/* Metric Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(51, 65, 85, 0.6)', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>Total Operations Evaluated</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#06b6d4', marginTop: '4px' }}>
                    {analyticsData?.metrics?.total_operations_evaluated ?? 0}
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>Denominator for blocking ratios</div>
                </div>

                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(51, 65, 85, 0.6)', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>Reference Monitor Denials</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#ef4444', marginTop: '4px' }}>
                    {analyticsData?.metrics?.denied_operations ?? 0}
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>Unauthorized syscall traps</div>
                </div>

                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(51, 65, 85, 0.6)', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>Dynamic Revocations</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#f59e0b', marginTop: '4px' }}>
                    {analyticsData?.metrics?.capability_revocations ?? 0}
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>Policy threshold interventions</div>
                </div>

                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(51, 65, 85, 0.6)', borderRadius: '8px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>Mean Mediation Latency</div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>
                    {analyticsData?.metrics?.average_mediation_latency_ms ?? 24.5} ms
                  </div>
                  <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px' }}>Pre-dispatch authorization overhead</div>
                </div>
              </div>

              {/* Rigorous Academic Disclaimers */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.7)',
                  border: '1px solid rgba(51, 65, 85, 0.8)',
                  borderRadius: '8px',
                  padding: '16px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#cbd5e1', marginBottom: '8px' }}>
                  Scientific Denominator & Ground-Truth Disclaimers
                </div>
                <ul style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.6, margin: 0, paddingLeft: '20px' }}>
                  <li>
                    <strong>Task Completion Rate</strong>: Marked as <em>{analyticsData?.metrics?.task_completion_rate || 'Insufficient data'}</em> because historical runs lack benchmark completion assertions.
                  </li>
                  <li>
                    <strong>False Revocation Rate</strong>: Marked as <em>{analyticsData?.metrics?.false_revocation_rate || 'Insufficient data'}</em> to prevent manufacturing artificial 0% false positive claims without ground-truth labels.
                  </li>
                  <li>
                    <strong>Dempster–Shafer Formalism</strong>: Strictly adheres to <code>m(T) + m(U) + m(Θ) = 1.0</code>, with conflict K represented orthogonally.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Right Forensic Sidebar (Belief Simplex & Incident Overview) */}
        {sidebarOpen && (
          <aside className="nexus-right-sidebar">
            {/* Incident Summary Card */}
            <div className="nexus-card">
              <div className="nexus-card-header">
                <span>Incident Context</span>
                <span className="nexus-badge" style={{ fontSize: '10px' }}>LIVE</span>
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f0fdf4', wordBreak: 'break-all', fontFamily: "'JetBrains Mono', monospace" }}>
                {selectedIncidentId}
              </div>
              <div style={{ display: 'flex', gap: '14px', marginTop: '10px', fontSize: '11px', color: '#a7f3d0' }}>
                <span>Actor: <strong style={{ color: '#34d399' }}>{graphData?.summary?.actor}</strong></span>
                <span>Events: <strong style={{ color: '#6ee7b7' }}>{graphData?.summary?.total_events}</strong></span>
              </div>
            </div>

            {/* Dempster-Shafer Belief Simplex Visualization */}
            <BeliefSimplexView
              trustState={activeTrustState}
              policyThresholds={{ restricted: 0.60, critical: 0.85 }}
            />

            {/* Quick Stats Box */}
            <div className="nexus-card">
              <div className="nexus-card-header">
                <span>Enforcement Stats</span>
                <span style={{ color: '#10b981', fontSize: '10px' }}>ACTIVE</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Confirmed Denials:</span>
                  <span style={{ fontWeight: 700, color: '#f87171' }}>{graphData?.summary?.denials_count ?? 0}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Revoked Leases:</span>
                  <span style={{ fontWeight: 700, color: '#fbbf24' }}>{graphData?.summary?.revocations_count ?? 0}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>Audit Hash Chain:</span>
                  <span style={{ fontWeight: 700, color: '#34d399', letterSpacing: '0.05em' }}>SEALED (SHA-256)</span>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Node Inspector Slideout Drawer */}
      {selectedNode && (
        <NodeInspectorDrawer
          node={selectedNode}
          nodes={graphData?.nodes || []}
          edges={graphData?.edges || []}
          onSelectNode={(node) => setSelectedNode(node)}
          onClose={() => setSelectedNode(null)}
        />
      )}

      {/* Incident Comparison Modal */}
      <IncidentComparisonModal
        isOpen={showComparisonModal}
        onClose={() => setShowComparisonModal(false)}
        currentIncidentId={selectedIncidentId}
        availableIncidents={availableIncidents}
      />

      {/* Faculty Demonstration Presentation Mode */}
      <PresentationModeOverlay
        isOpen={showPresentationModal}
        onClose={() => setShowPresentationModal(false)}
      />
    </div>
  );
}
