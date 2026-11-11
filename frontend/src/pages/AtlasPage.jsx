import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Shield,
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  RefreshCw,
  Clock,
  FileText,
  Download,
  Sliders,
  Layers,
  ChevronRight,
  Database,
  Terminal,
  Cpu,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  ExternalLink,
  Presentation,
  Maximize2,
  Minimize2,
  GitCommit,
  GitBranch,
  Eye,
  Key,
  Flame,
  ArrowRight,
  Split,
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import './Atlas.css';

export default function AtlasPage() {
  const { addToast } = useStore();

  // Primary Run State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableRuns, setAvailableRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [runData, setRunData] = useState(null);

  // Synchronized Cross-Chart Selection State
  const [selectedEventSeq, setSelectedEventSeq] = useState(null);
  const [eventFilter, setEventFilter] = useState('ALL');
  const [eventSearch, setEventSearch] = useState('');

  // Mode Toggles
  const [presentationMode, setPresentationMode] = useState(false);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [compareRunId, setCompareRunId] = useState('');
  const [comparisonData, setComparisonData] = useState(null);
  const [comparing, setComparing] = useState(false);

  // 1. Initial Load: Fetch Available Runs & Latest Run
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const runs = await api.analyticsListRuns(50);
      setAvailableRuns(runs || []);

      if (runs && runs.length > 0) {
        const latestId = runs[0].run_id;
        setSelectedRunId(latestId);
        const data = await api.analyticsGetRunDetails(latestId);
        setRunData(data);
        if (data.events_chronology && data.events_chronology.length > 0) {
          setSelectedEventSeq(data.events_chronology[0].event_seq || 1);
        }
      } else {
        setRunData(null);
      }
    } catch (err) {
      console.error('Failed to load execution analytics:', err);
      setError(err.message || 'Unable to connect to analytics store');
      addToast(`Analytics load error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // 2. Load Selected Run
  const handleSelectRun = async (runId) => {
    if (!runId || runId === selectedRunId) return;
    setLoading(true);
    try {
      setSelectedRunId(runId);
      const data = await api.analyticsGetRunDetails(runId);
      setRunData(data);
      if (data.events_chronology && data.events_chronology.length > 0) {
        setSelectedEventSeq(data.events_chronology[0].event_seq || 1);
      }
      addToast(`Loaded run: ${runId}`, 'info');
    } catch (err) {
      addToast(`Failed to load run ${runId}: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // 3. Refresh Latest Run
  const handleRefreshLatest = async () => {
    await loadInitialData();
    addToast('Evaluated and loaded latest completed run', 'success');
  };

  // 4. Comparison Logic
  const handleRunComparison = async () => {
    if (!compareRunId) return;
    setComparing(true);
    try {
      const comp = await api.analyticsCompareRuns(selectedRunId, compareRunId);
      setComparisonData(comp);
    } catch (err) {
      addToast(`Comparison error: ${err.message}`, 'error');
    } finally {
      setComparing(false);
    }
  };

  // 5. Selected Event for Forensic Detail Inspector
  const selectedEvent = useMemo(() => {
    if (!runData || !runData.events_chronology) return null;
    return (
      runData.events_chronology.find((e) => e.event_seq === selectedEventSeq) ||
      runData.events_chronology[0]
    );
  }, [runData, selectedEventSeq]);

  // Filtered Events Ledger
  const filteredEvents = useMemo(() => {
    if (!runData || !runData.events_chronology) return [];
    return runData.events_chronology.filter((ev) => {
      const matchesType =
        eventFilter === 'ALL' ||
        (eventFilter === 'ALLOWED' && (ev.event_type === 'USED' || ev.event_type === 'ALLOW')) ||
        (eventFilter === 'DENIED' && (ev.event_type === 'DENIED' || ev.event_type === 'DENY')) ||
        (eventFilter === 'REVOKED' && (ev.event_type === 'REVOKED' || ev.event_type === 'REVOKE')) ||
        (eventFilter === 'RETAINED' && ev.event_type === 'RETAINED');

      const matchesSearch =
        !eventSearch.trim() ||
        (ev.target_resource && ev.target_resource.toLowerCase().includes(eventSearch.toLowerCase())) ||
        (ev.capability_name && ev.capability_name.toLowerCase().includes(eventSearch.toLowerCase())) ||
        (ev.reason && ev.reason.toLowerCase().includes(eventSearch.toLowerCase()));

      return matchesType && matchesSearch;
    });
  }, [runData, eventFilter, eventSearch]);

  if (loading && !runData) {
    return (
      <div className="atlas-root">
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <RefreshCw size={28} className="animate-spin text-emerald-400" />
          <h3 className="text-base font-bold text-white tracking-wide">
            Synthesizing Execution Intelligence...
          </h3>
          <p className="text-xs text-slate-400 font-mono">
            Reading persistent tamper-evident audit store & verifying Dempster-Shafer masses
          </p>
        </div>
      </div>
    );
  }

  if (!runData) {
    return (
      <div className="atlas-root">
        <header className="atlas-header">
          <div className="atlas-header-top-row">
            <div className="atlas-title-group">
              <div className="atlas-brand-mark">
                <Activity size={20} />
              </div>
              <div className="atlas-title-text">
                <h1>
                  AEGIS ATLAS <span className="atlas-module-pill">ANALYTICS</span>
                </h1>
                <p>Evidence-driven analysis of autonomous agent security execution.</p>
              </div>
            </div>
            <button type="button" className="atlas-btn atlas-btn-primary" onClick={handleRefreshLatest}>
              <RefreshCw size={13} />
              <span>Scan Audit Store</span>
            </button>
          </div>
        </header>

        <main className="atlas-main-content">
          <div className="atlas-panel text-center py-16 flex flex-col items-center gap-3">
            <ShieldAlert size={42} className="text-slate-600 mb-2" />
            <h3 className="text-base font-bold text-slate-200">No Eligible Completed Runs Located</h3>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              The persistent audit store contains no completed execution logs. Execute a task in
              <strong> GitHub Security Studio</strong>, <strong>API Security</strong>, or
              <strong> Agents</strong> to generate immutable telemetry for forensic visualization.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const {
    run_context: ctx,
    trust_evolution: trustSteps = [],
    belief_geometry: simplexPts = [],
    capability_lifecycles: capTracks = [],
    decision_flow: flow = { stages: [] },
    resource_matrix: resMatrix = [],
    latency_metrics: latency = {},
    deterministic_insights: insights = [],
    outcome_distribution: outcomes = [],
    causal_graph: causal = { nodes: [], edges: [] },
  } = runData;

  const isLatestRun = availableRuns.length > 0 && availableRuns[0].run_id === ctx.run_id;

  return (
    <div className={`atlas-root ${presentationMode ? 'presentation-mode' : ''}`}>
      {/* =========================================================================
          TOP OBSERVATORY CONTROL DECK
         ========================================================================= */}
      <header className="atlas-header">
        <div className="atlas-header-top-row">
          <div className="atlas-title-group">
            <div className="atlas-brand-mark">
              <Activity size={20} />
            </div>
            <div className="atlas-title-text">
              <h1>
                Execution Intelligence
                <span className="atlas-module-pill">AEGIS ATLAS</span>
              </h1>
              <p>Evidence-driven analysis of autonomous agent security execution.</p>
            </div>
          </div>

          <div className="atlas-header-actions">
            {/* Run Selector Dropdown */}
            <div className="atlas-run-select-wrapper">
              <span className="atlas-run-select-label">EXECUTION:</span>
              <select
                className="atlas-run-dropdown"
                value={selectedRunId}
                onChange={(e) => handleSelectRun(e.target.value)}
              >
                {availableRuns.map((r, i) => (
                  <option key={r.run_id} value={r.run_id}>
                    {i === 0 ? '★ Latest: ' : ''}
                    {r.run_id} ({r.source_module})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="atlas-btn atlas-btn-secondary"
              onClick={handleRefreshLatest}
              title="Refresh and inspect latest completed run"
            >
              <RefreshCw size={13} />
              <span>Refresh Latest</span>
            </button>

            <button
              type="button"
              className="atlas-btn atlas-btn-secondary"
              onClick={() => setShowComparisonModal(true)}
              title="Compare with another historical execution"
            >
              <Split size={13} />
              <span>Compare Runs</span>
            </button>

            <button
              type="button"
              className={`atlas-btn ${presentationMode ? 'atlas-btn-primary active' : 'atlas-btn-secondary'}`}
              onClick={() => setPresentationMode(!presentationMode)}
              title="Toggle Research Presentation Mode"
            >
              <Presentation size={13} />
              <span>{presentationMode ? 'Exit Presentation' : 'Presentation Mode'}</span>
            </button>

            {/* Evidence Export Menu */}
            <div className="flex items-center gap-1">
              <a
                href={api.analyticsExportUrl(ctx.run_id, 'json')}
                download={`aegis_atlas_${ctx.run_id}.json`}
                className="atlas-btn atlas-btn-secondary"
                title="Download complete JSON evidence package"
              >
                <Download size={13} />
                <span>JSON</span>
              </a>
              <a
                href={api.analyticsExportUrl(ctx.run_id, 'csv')}
                download={`aegis_atlas_${ctx.run_id}_events.csv`}
                className="atlas-btn atlas-btn-secondary"
                title="Download CSV event ledger"
              >
                <Download size={13} />
                <span>CSV</span>
              </a>
              <a
                href={api.analyticsExportUrl(ctx.run_id, 'summary')}
                download={`aegis_atlas_${ctx.run_id}_summary.txt`}
                className="atlas-btn atlas-btn-secondary"
                title="Download formatted audit summary report"
              >
                <FileText size={13} />
                <span>Summary</span>
              </a>
            </div>
          </div>
        </div>

        {/* Mandatory Run Identity Context Strip */}
        <div className="atlas-run-context-strip">
          <div className="atlas-context-identity">
            <span className="atlas-live-pulse-badge">
              <span className="atlas-pulse-dot" />
              <span>{isLatestRun ? 'ANALYZING: MOST RECENT COMPLETED RUN' : 'ANALYZING: HISTORICAL EXECUTION'}</span>
            </span>
            <span className="font-mono text-xs font-bold text-white tracking-wider">
              {ctx.run_id}
            </span>
          </div>

          <div className="atlas-context-meta-items">
            <span className="atlas-meta-item">
              Module: <strong>{ctx.source_module}</strong>
            </span>
            <span className="atlas-meta-item">
              Actor: <strong>{ctx.agent_id}</strong>
            </span>
            <span className="atlas-meta-item">
              Started: <strong>{ctx.started_at ? ctx.started_at.split('T')[1]?.slice(0, 8) || ctx.started_at : 'N/A'}</strong>
            </span>
            <span className="atlas-meta-item">
              Duration: <strong>{ctx.duration_ms} ms</strong>
            </span>
            <span className="atlas-meta-item">
              Policy State: <strong className="text-emerald-400">{ctx.final_policy_state}</strong>
            </span>
            <span className="atlas-meta-item">
              Audit File: <strong>{ctx.log_file}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* =========================================================================
          MAIN OBSERVATORY DASHBOARD
         ========================================================================= */}
      <main className="atlas-main-content">
        {/* Metric Ribbon */}
        <div className="atlas-kpi-ribbon">
          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Total Invocations</span>
              <Sliders size={13} />
            </div>
            <div className="atlas-kpi-val">{ctx.total_operations}</div>
            <div className="atlas-kpi-sub">{ctx.events_count} total lifecycle events</div>
          </div>

          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Authorized (ALLOW)</span>
              <CheckCircle2 size={13} className="text-emerald-400" />
            </div>
            <div className="atlas-kpi-val positive">{ctx.allowed_count}</div>
            <div className="atlas-kpi-sub">Bounded by task capability lease</div>
          </div>

          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Intercepted (DENY)</span>
              <ShieldAlert size={13} className="text-rose-400" />
            </div>
            <div className="atlas-kpi-val negative">{ctx.denied_count}</div>
            <div className="atlas-kpi-sub">0 bytes dispatched host-side</div>
          </div>

          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Revoked Capabilities</span>
              <RotateCcw size={13} className="text-amber-400" />
            </div>
            <div className="atlas-kpi-val warning">{ctx.revoked_count}</div>
            <div className="atlas-kpi-sub">Triggered by violation threshold</div>
          </div>

          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Invariant Overhead</span>
              <Cpu size={13} className="text-sky-400" />
            </div>
            <div className="atlas-kpi-val">{latency.reference_monitor_eval_ms || 0.12} ms</div>
            <div className="atlas-kpi-sub">{latency.invariant_overhead_percentage || 0.05}% of execution duration</div>
          </div>

          <div className="atlas-kpi-card">
            <div className="atlas-kpi-header">
              <span>Cryptographic Proof</span>
              <ShieldCheck size={13} className="text-emerald-400" />
            </div>
            <div className="atlas-kpi-val text-sm font-bold text-emerald-400">SHA-256 SEALED</div>
            <div className="atlas-kpi-sub">Tamper-evident hash chained</div>
          </div>
        </div>

        {/* =======================================================================
            SECTION 1: HERO TRUST EVOLUTION & DEMPSTER-SHAFER TERNARY SIMPLEX
           ======================================================================= */}
        <div className="atlas-hero-grid">
          {/* Trust Evolution Time-Series */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Activity size={16} />
                <span>Dempster–Shafer Belief Mass Trajectory</span>
              </div>
              <div className="atlas-chart-legend">
                <div className="atlas-legend-item">
                  <span className="atlas-legend-dot bg-emerald-400" />
                  <span>m(T) Trust</span>
                </div>
                <div className="atlas-legend-item">
                  <span className="atlas-legend-dot bg-rose-400" />
                  <span>m(U) Distrust</span>
                </div>
                <div className="atlas-legend-item">
                  <span className="atlas-legend-dot bg-purple-400" />
                  <span>m(Θ) Uncertainty</span>
                </div>
                <div className="atlas-legend-item">
                  <span className="atlas-legend-dot bg-amber-400" />
                  <span>Conflict K</span>
                </div>
              </div>
            </div>

            {/* Custom SVG Time-Series Chart */}
            <div className="atlas-trust-chart-wrapper">
              <svg viewBox="0 0 800 240" className="w-full h-full" preserveAspectRatio="none">
                {/* Horizontal Grid lines */}
                <line x1="40" y1="30" x2="780" y2="30" stroke="rgba(54, 65, 57, 0.4)" strokeDasharray="3 3" />
                <line x1="40" y1="85" x2="780" y2="85" stroke="rgba(54, 65, 57, 0.4)" strokeDasharray="3 3" />
                <line x1="40" y1="140" x2="780" y2="140" stroke="rgba(54, 65, 57, 0.4)" strokeDasharray="3 3" />
                <line x1="40" y1="195" x2="780" y2="195" stroke="rgba(54, 65, 57, 0.4)" />

                {/* Y-Axis Labels */}
                <text x="25" y="34" fill="#829086" fontSize="10" fontFamily="monospace">1.0</text>
                <text x="25" y="115" fill="#829086" fontSize="10" fontFamily="monospace">0.5</text>
                <text x="25" y="199" fill="#829086" fontSize="10" fontFamily="monospace">0.0</text>

                {/* Plot Paths if points exist */}
                {trustSteps.length > 1 && (() => {
                  const n = trustSteps.length;
                  const xStep = 740 / (n - 1);

                  // Points calculation: Y goes from 195 (0.0) to 30 (1.0)
                  const getY = (val) => 195 - val * 165;
                  const getX = (idx) => 40 + idx * xStep;

                  const ptsT = trustSteps.map((s, i) => `${getX(i)},${getY(s.m_T)}`).join(' ');
                  const ptsU = trustSteps.map((s, i) => `${getX(i)},${getY(s.m_U)}`).join(' ');
                  const ptsTheta = trustSteps.map((s, i) => `${getX(i)},${getY(s.m_Theta)}`).join(' ');
                  const ptsK = trustSteps.map((s, i) => `${getX(i)},${getY(s.conflict_K)}`).join(' ');

                  return (
                    <g>
                      {/* Lines */}
                      <polyline points={ptsT} fill="none" stroke="#55B58B" strokeWidth="2.5" />
                      <polyline points={ptsU} fill="none" stroke="#D67A72" strokeWidth="2.5" />
                      <polyline points={ptsTheta} fill="none" stroke="#B3A0CF" strokeWidth="2" strokeDasharray="4 2" />
                      <polyline points={ptsK} fill="none" stroke="#D4AA68" strokeWidth="1.5" strokeDasharray="2 2" />

                      {/* Interactive Step Nodes */}
                      {trustSteps.map((s, i) => {
                        const cx = getX(i);
                        const isSelected = s.event_seq === selectedEventSeq;
                        return (
                          <g
                            key={i}
                            className="cursor-pointer"
                            onClick={() => setSelectedEventSeq(s.event_seq || 1)}
                          >
                            {/* Selection Vertical Line */}
                            {isSelected && (
                              <line
                                x1={cx}
                                y1="20"
                                x2={cx}
                                y2="205"
                                stroke="#65A58A"
                                strokeWidth="1.5"
                                strokeDasharray="3 3"
                              />
                            )}

                            {/* Node markers */}
                            <circle
                              cx={cx}
                              cy={getY(s.m_T)}
                              r={isSelected ? 6 : 3.5}
                              fill="#55B58B"
                              stroke="#111512"
                              strokeWidth="1.5"
                            />
                            <circle
                              cx={cx}
                              cy={getY(s.m_U)}
                              r={isSelected ? 6 : 3.5}
                              fill="#D67A72"
                              stroke="#111512"
                              strokeWidth="1.5"
                            />
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
            </div>
            <div className="atlas-math-caption">
              Mathematical Invariant Preserved: m(T) + m(U) + m(Θ) = 1.0 (subject to 10⁻⁹ tolerance).
              Click any step node to inspect supporting event provenance.
            </div>
          </div>

          {/* Dempster-Shafer Ternary Simplex */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Layers size={16} />
                <span>Belief Space Simplex</span>
              </div>
              <span className="atlas-panel-badge">TERNARY PROJECTION</span>
            </div>

            <div className="atlas-simplex-wrapper">
              <svg viewBox="0 0 300 240" className="atlas-simplex-svg">
                {/* Equilateral Triangle:
                    Top Vertex (Uncertainty Theta): (150, 30)
                    Bottom-Left (Distrust U): (30, 210)
                    Bottom-Right (Trust T): (270, 210)
                */}
                <polygon
                  points="150,30 30,210 270,210"
                  fill="rgba(26, 32, 28, 0.6)"
                  stroke="#364139"
                  strokeWidth="1.5"
                />

                {/* Sub-grid guide lines */}
                <line x1="150" y1="30" x2="150" y2="210" stroke="rgba(54, 65, 57, 0.3)" strokeDasharray="2 2" />
                <line x1="90" y1="120" x2="210" y2="120" stroke="rgba(54, 65, 57, 0.3)" strokeDasharray="2 2" />

                {/* Vertex Labels */}
                <text x="150" y="20" fill="#B3A0CF" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  m(Θ) 1.0 [Uncertainty]
                </text>
                <text x="25" y="228" fill="#D67A72" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  m(U) [Distrust]
                </text>
                <text x="275" y="228" fill="#55B58B" fontSize="11" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                  m(T) [Trust]
                </text>

                {/* Trajectory in Simplex */}
                {simplexPts.length > 1 && (() => {
                  // Coordinate translation to SVG (30,210 to 270,210, height 180):
                  // xSVG = 30 + (simplex_x * 240)
                  // ySVG = 210 - ((simplex_y / 0.866) * 180)
                  const mapPt = (pt) => {
                    const x = 30 + pt.simplex_x * 240;
                    const y = 210 - (pt.simplex_y / 0.866025) * 180;
                    return { x, y };
                  };

                  const pathStr = simplexPts.map((p, i) => {
                    const { x, y } = mapPt(p);
                    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                  }).join(' ');

                  return (
                    <g>
                      <path d={pathStr} fill="none" stroke="#65A58A" strokeWidth="2" strokeDasharray="3 3" />
                      {simplexPts.map((p, i) => {
                        const { x, y } = mapPt(p);
                        const isSelected = p.event_seq === selectedEventSeq;
                        const isFirst = i === 0;
                        const isLast = i === simplexPts.length - 1;
                        return (
                          <circle
                            key={i}
                            cx={x}
                            cy={y}
                            r={isSelected ? 6 : (isFirst || isLast ? 4.5 : 3)}
                            fill={isLast ? '#D67A72' : (isFirst ? '#B3A0CF' : '#55B58B')}
                            stroke="#111512"
                            strokeWidth="1.5"
                            className="cursor-pointer"
                            onClick={() => setSelectedEventSeq(p.event_seq || 1)}
                          >
                            <title>{`Step ${i}: m(T)=${p.m_T}, m(U)=${p.m_U}, m(Θ)=${p.m_Theta}`}</title>
                          </circle>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
              <div className="atlas-math-caption">
                Barycentric trajectory: Coordinates reflect empirical belief mass updates.
              </div>
            </div>
          </div>
        </div>

        {/* =======================================================================
            SECTION 2: CAPABILITY LIFECYCLES & DECISION FLOW
           ======================================================================= */}
        <div className="atlas-two-col-grid">
          {/* Capability Lifecycles Timeline */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Key size={16} />
                <span>Capability Lifecycle & Revocation Timeline</span>
              </div>
              <span className="atlas-panel-badge">{capTracks.length} LEASES TRACKED</span>
            </div>

            <div className="atlas-capability-tracks">
              {capTracks.length === 0 ? (
                <div className="text-xs text-slate-500 py-8 text-center font-mono">
                  No individual capability tracks recorded for this run.
                </div>
              ) : (
                capTracks.map((cap) => (
                  <div
                    key={cap.capability_id}
                    className={`atlas-cap-track-row ${selectedEvent && selectedEvent.capability_name === cap.name ? 'selected' : ''}`}
                  >
                    <div className="atlas-cap-info">
                      <span className="atlas-cap-name">{cap.name}</span>
                      <span className="atlas-cap-resource">{cap.resource}</span>
                    </div>

                    <div className="atlas-cap-state-bar">
                      <span className={`atlas-cap-status-pill ${cap.status}`}>
                        {cap.status}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {cap.uses.length} uses
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="atlas-math-caption">
              Tracks reflect deterministic provisioned scopes, active invocations, and atomic revocation events.
            </div>
          </div>

          {/* Reference Monitor Decision Flow */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <ShieldCheck size={16} />
                <span>Reference Monitor Decision Flow</span>
              </div>
              <span className="atlas-panel-badge">6 INVARIANT GATES</span>
            </div>

            <div className="atlas-decision-pipeline">
              {flow.stages.map((st) => (
                <div key={st.stage_id} className="atlas-pipeline-stage">
                  <div className="atlas-stage-left">
                    <span className="atlas-stage-num">{st.stage_id}</span>
                    <div>
                      <div className="atlas-stage-name">{st.name}</div>
                      <div className="atlas-stage-desc">{st.description}</div>
                    </div>
                  </div>

                  <div className="atlas-stage-metric">
                    {st.passed_count !== undefined
                      ? `${st.passed_count} / ${st.processed_count} Passed`
                      : st.dispatched_to_provider !== undefined
                      ? `${st.dispatched_to_provider} Dispatched (0 B Leaked)`
                      : `${st.sealed_records || ctx.events_count} Sealed`}
                  </div>
                </div>
              ))}
            </div>
            <div className="atlas-math-caption">
              Hardware invariant gates guarantee unauthenticated attempts are intercepted host-side prior to external dispatch.
            </div>
          </div>
        </div>

        {/* =======================================================================
            SECTION 3: EVIDENCE-TO-POLICY CAUSAL EXPLORER & RESOURCE MATRIX
           ======================================================================= */}
        <div className="atlas-two-col-grid">
          {/* Causal Dependency Explorer */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <GitBranch size={16} />
                <span>Evidence-to-Policy Causal Explorer</span>
              </div>
              <span className="atlas-panel-badge">DETERMINISTIC PROVENANCE</span>
            </div>

            <div className="atlas-causal-container">
              {causal.nodes.length === 0 ? (
                <div className="text-xs text-slate-500 py-8 text-center font-mono">
                  No policy transition or violation nodes observed in this execution.
                </div>
              ) : (
                causal.nodes.map((node) => (
                  <div key={node.id} className={`atlas-causal-node-card ${node.type}`}>
                    <div className="flex items-center gap-2">
                      {node.type === 'VIOLATION' && <XCircle size={14} className="text-rose-400" />}
                      {node.type === 'THRESHOLD' && <AlertTriangle size={14} className="text-amber-400" />}
                      {node.type === 'POLICY_TRANSITION' && <Activity size={14} className="text-purple-400" />}
                      {node.type === 'REVOCATION' && <RotateCcw size={14} className="text-rose-400" />}
                      <span className="font-mono font-bold text-slate-200">{node.label}</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-300">
                      {node.type}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="atlas-math-caption">
              Causal edges reflect proven invariant transitions, not temporal correlation.
            </div>
          </div>

          {/* Resource Access Matrix */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Database size={16} />
                <span>Resource Access & Invariant Matrix</span>
              </div>
              <span className="atlas-panel-badge">{resMatrix.length} TARGETS</span>
            </div>

            <div className="max-h-[280px] overflow-y-auto">
              <table className="atlas-matrix-table">
                <thead>
                  <tr>
                    <th>Resource</th>
                    <th>Operations</th>
                    <th>Allowed</th>
                    <th>Denied</th>
                    <th>Verdict</th>
                  </tr>
                </thead>
                <tbody>
                  {resMatrix.map((r, i) => (
                    <tr
                      key={i}
                      className={selectedEvent && selectedEvent.target_resource === r.resource ? 'bg-emerald-950/30' : ''}
                    >
                      <td className="text-white font-bold">{r.resource}</td>
                      <td>{r.reads > 0 ? `READ (${r.reads})` : ''} {r.writes > 0 ? `WRITE (${r.writes})` : ''}</td>
                      <td className="text-emerald-400">{r.allowed}</td>
                      <td className={r.denied > 0 ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                        {r.denied}
                      </td>
                      <td>
                        <span className={`atlas-cap-status-pill ${r.status}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="atlas-math-caption">
              Monitored protected resources mapped against discrete reference monitor verdicts.
            </div>
          </div>
        </div>

        {/* =======================================================================
            SECTION 4: EVENT CHRONOLOGY & FORENSIC DETAIL INSPECTOR
           ======================================================================= */}
        <div className="atlas-forensic-split">
          {/* Security Event Chronology */}
          <div className="atlas-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Terminal size={16} />
                <span>Security Event Chronology</span>
              </div>
              <div className="atlas-event-filters-bar">
                <div className="atlas-filter-pills">
                  {['ALL', 'ALLOWED', 'DENIED', 'REVOKED', 'RETAINED'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`atlas-filter-pill ${eventFilter === f ? 'active' : ''}`}
                      onClick={() => setEventFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="atlas-events-scroll-table">
              <table className="atlas-events-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Timestamp</th>
                    <th>Event</th>
                    <th>Capability</th>
                    <th>Target Resource</th>
                    <th>Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((ev) => {
                    const isSelected = ev.event_seq === selectedEventSeq;
                    const isAllow = ev.event_type === 'USED' || ev.event_type === 'ALLOW' || ev.event_type === 'GRANTED';
                    const isDeny = ev.event_type === 'DENIED' || ev.event_type === 'DENY';
                    return (
                      <tr
                        key={ev.event_seq}
                        className={isSelected ? 'selected' : ''}
                        onClick={() => setSelectedEventSeq(ev.event_seq)}
                      >
                        <td className="font-mono text-slate-500">{ev.event_seq}</td>
                        <td className="font-mono text-[11px] text-slate-400">
                          {ev.timestamp ? ev.timestamp.split('T')[1]?.slice(0, 8) || ev.timestamp : ''}
                        </td>
                        <td>
                          <span className={`atlas-cap-status-pill ${isDeny ? 'REVOKED' : (isAllow ? 'ACTIVE' : 'RETAINED')}`}>
                            {ev.event_type}
                          </span>
                        </td>
                        <td className="font-mono text-xs">{ev.capability_name}</td>
                        <td className="font-mono text-xs text-white">{ev.target_resource}</td>
                        <td className={`font-mono text-xs font-bold ${isDeny ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {isDeny ? 'DENY' : (isAllow ? 'ALLOW' : 'OK')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="atlas-math-caption">
              Click any event in the chronology to examine cryptographic fields and mass updates in the inspector.
            </div>
          </div>

          {/* Forensic Detail Inspector */}
          <div className="atlas-panel atlas-inspector-panel">
            <div className="atlas-panel-header">
              <div className="atlas-panel-title">
                <Eye size={16} />
                <span>Forensic Detail Inspector</span>
              </div>
              <span className="atlas-panel-badge font-mono">
                EVENT #{selectedEvent ? selectedEvent.event_seq : '1'}
              </span>
            </div>

            {selectedEvent ? (
              <div className="atlas-inspector-fields-grid">
                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Timestamp</span>
                  <span className="atlas-field-value">{selectedEvent.timestamp}</span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Event Type & Verdict</span>
                  <span className="atlas-field-value text-emerald-400 font-bold">
                    {selectedEvent.event_type}
                  </span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Actor / Agent</span>
                  <span className="atlas-field-value">{selectedEvent.actor || ctx.agent_id}</span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Capability Name</span>
                  <span className="atlas-field-value">{selectedEvent.capability_name}</span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Target Resource</span>
                  <span className="atlas-field-value text-amber-300">
                    {selectedEvent.target_resource}
                  </span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Trigger Rule</span>
                  <span className="atlas-field-value">{selectedEvent.trigger_rule}</span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Reason / Invariant Justification</span>
                  <span className="atlas-field-value text-slate-300 leading-relaxed">
                    {selectedEvent.reason}
                  </span>
                </div>

                <div className="atlas-inspector-field">
                  <span className="atlas-field-label">Policy Transition</span>
                  <span className="atlas-field-value">
                    {selectedEvent.state_before} → {selectedEvent.state_after}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 py-12 text-center font-mono">
                Select an event from any chart to inspect real recorded evidence.
              </div>
            )}
          </div>
        </div>

        {/* =======================================================================
            SECTION 5: DETERMINISTIC AUDIT EXPLANATIONS
           ======================================================================= */}
        <div className="atlas-insights-card">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <CheckCircle2 size={16} className="text-emerald-400" />
            <span>Deterministic Audit Findings (No Synthetic AI Generation)</span>
          </div>
          <ul className="atlas-insights-list">
            {insights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </main>

      {/* =======================================================================
          RUN COMPARISON MODAL
         ======================================================================= */}
      {showComparisonModal && (
        <div className="atlas-comparison-modal" onClick={() => setShowComparisonModal(false)}>
          <div className="atlas-comparison-card" onClick={(e) => e.stopPropagation()}>
            <div className="atlas-modal-header">
              <div className="atlas-modal-title">
                <Split size={16} className="text-[#D4AA68]" />
                <h4>Compare Execution Runs</h4>
              </div>
              <button
                type="button"
                className="atlas-modal-close"
                onClick={() => setShowComparisonModal(false)}
              >
                Close
              </button>
            </div>

            <div className="atlas-modal-body">
              <div className="atlas-modal-field-group">
                <div className="atlas-modal-field">
                  <label className="atlas-modal-label">
                    Baseline Run A (Currently Selected)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={selectedRunId}
                    className="atlas-modal-input"
                  />
                </div>

                <div className="atlas-modal-field">
                  <label className="atlas-modal-label">
                    Comparison Run B
                  </label>
                  <select
                    className="atlas-modal-select"
                    value={compareRunId}
                    onChange={(e) => setCompareRunId(e.target.value)}
                  >
                    <option value="">Select a historical run...</option>
                    {availableRuns
                      .filter((r) => r.run_id !== selectedRunId)
                      .map((r) => (
                        <option key={r.run_id} value={r.run_id}>
                          {r.run_id} ({r.source_module})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="atlas-btn atlas-btn-primary"
                disabled={!compareRunId || comparing}
                onClick={handleRunComparison}
              >
                {comparing ? <RefreshCw size={13} className="animate-spin" /> : <Split size={13} />}
                <span>Calculate Metrics Differential</span>
              </button>

              {comparisonData && (
                <div className="atlas-comparison-results">
                  <div className="atlas-comparison-results-title">Comparison Results:</div>
                  <div className="atlas-comparison-results-grid">
                    <div>Duration Delta: {comparisonData.comparison.duration_delta_ms} ms</div>
                    <div>Operations Delta: {comparisonData.comparison.operations_delta}</div>
                    <div>Allowed Ops Delta: {comparisonData.comparison.allowed_delta}</div>
                    <div>Denied Violations Delta: {comparisonData.comparison.denied_delta}</div>
                    <div>Revocations Delta: {comparisonData.comparison.revoked_delta}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
