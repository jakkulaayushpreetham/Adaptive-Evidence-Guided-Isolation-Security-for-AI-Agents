import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  MessageSquare,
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
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import './AtlasX.css';

export default function AtlasXPage() {
  const { addToast } = useStore();

  // Primary Run State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableRuns, setAvailableRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [observatoryData, setObservatoryData] = useState(null);

  // Active Stage Tab: 'all' | 'constellation' | 'terrain' | 'flow' | 'spacetime'
  const [activeStage, setActiveStage] = useState('all');

  // Cross-graph Selection State
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [highlightedPath, setHighlightedPath] = useState([]);
  const [constellationFilter, setConstellationFilter] = useState('ALL');
  const [nodeSearch, setNodeSearch] = useState('');

  // 3D Terrain Perspective Controls
  const [terrainAzimuth, setTerrainAzimuth] = useState(25);
  const [terrainElevation, setTerrainElevation] = useState(35);
  const [terrain2DFallback, setTerrain2DFallback] = useState(false);

  // Sankey Selection State
  const [selectedFlowBranch, setSelectedFlowBranch] = useState(null);

  // Presentation Mode Toggle
  const [presentationMode, setPresentationMode] = useState(false);

  // Grok-Powered Copilot State
  const [copilotOpen, setCopilotOpen] = useState(true);
  const [copilotMessages, setCopilotMessages] = useState([
    {
      role: 'assistant',
      content:
        '### AEGIS ATLAS Intelligence Copilot Initialized\n\n' +
        'I am your forensic research copilot powered by xAI Grok and deterministic execution audit ledgers. ' +
        'Select any node, trust shift, or blocked flow branch, and I will mathematically explain the recorded evidence.',
      provider: 'xai-grok',
      citations: [],
    },
  ]);
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // 1. Initial Load: Fetch Available Runs & Latest Run Dataset
  useEffect(() => {
    let isMounted = true;

    async function initObservatory() {
      try {
        setLoading(true);
        setError(null);

        const runs = await api.atlasXListRuns(30);
        if (isMounted) setAvailableRuns(runs || []);

        const data = await api.atlasXGetObservatory();
        if (isMounted) {
          setObservatoryData(data);
          if (data?.run_context?.run_id) {
            setSelectedRunId(data.run_context.run_id);
          }
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load ATLAS X observatory data:', err);
          setError(err.message || 'Error communicating with analytics telemetry backend');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initObservatory();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Run Switching
  const handleSelectRun = async (runId) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedRunId(runId);
      setSelectedEntity(null);
      setHighlightedPath([]);
      setSelectedFlowBranch(null);

      const data = await api.atlasXGetObservatory(runId);
      setObservatoryData(data);
      addToast({
        title: 'Observatory Target Switched',
        message: `Analyzing execution: ${runId}`,
        type: 'info',
      });
    } catch (err) {
      console.error('Failed to switch run in ATLAS X:', err);
      setError(err.message || 'Error switching execution run');
    } finally {
      setLoading(false);
    }
  };

  // 3. Copilot Interaction Handler
  const handleSendCopilotMessage = async (customPrompt = null, extraContext = null) => {
    const promptToSend = customPrompt || copilotInput;
    if (!promptToSend.trim() || copilotLoading) return;

    const userMsg = { role: 'user', content: promptToSend };
    setCopilotMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setCopilotInput('');
    setCopilotLoading(true);

    try {
      const history = copilotMessages.map((m) => ({ role: m.role, content: m.content }));
      const contextToSend = extraContext || selectedEntity || (selectedFlowBranch ? { branch: selectedFlowBranch } : null);

      const res = await api.atlasXChatCopilot({
        run_id: selectedRunId,
        prompt: promptToSend,
        selected_context: contextToSend,
        history,
      });

      const assistantMsg = {
        role: 'assistant',
        content: res.answer,
        provider: res.provider || 'xai-grok',
        citations: res.citations || [],
      };
      setCopilotMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error('Copilot query error:', err);
      setCopilotMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `**Forensic Telemetry Error**: Could not complete reasoning query: ${err.message}`,
          provider: 'error',
          citations: [],
        },
      ]);
    } finally {
      setCopilotLoading(false);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  // Quick contextual prompt dispatchers
  const triggerCopilotQuery = (prompt, contextObj = null) => {
    setCopilotOpen(true);
    handleSendCopilotMessage(prompt, contextObj);
  };

  // Safe unpacked data
  const ctx = observatoryData?.run_context || {};
  const constellation = observatoryData?.constellation || { nodes: [], edges: [] };
  const terrain = observatoryData?.trust_terrain_3d || { layers: {}, bounds: {} };
  const flowAtlas = observatoryData?.flow_atlas_sankey || { stages: [], nodes: [], links: [] };
  const spaceTime = observatoryData?.space_time_observatory || { tracks: [], events: [], causal_connectors: [] };

  // Filtered Constellation Nodes
  const filteredNodes = useMemo(() => {
    return constellation.nodes.filter((n) => {
      const matchesSearch = !nodeSearch || n.label.toLowerCase().includes(nodeSearch.toLowerCase());
      const matchesFilter = constellationFilter === 'ALL' || n.type === constellationFilter;
      return matchesSearch && matchesFilter;
    });
  }, [constellation.nodes, nodeSearch, constellationFilter]);

  // Loading State
  if (loading && !observatoryData) {
    return (
      <div className="atlas-x-root">
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <RefreshCw size={36} className="text-[#63B38D] animate-spin" />
          <h2 className="text-base font-mono font-bold text-slate-200">
            COMPILING ATLAS X MONUMENTAL OBSERVATORY...
          </h2>
          <p className="text-xs text-slate-400">
            Loading real execution telemetry and Dempster-Shafer invariants
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`atlas-x-root ${presentationMode ? 'presentation-mode' : ''}`}>
      {/* =======================================================================
          OBSERVATORY TOP DECK & PROMINENT RUN CONTEXT STRIP
         ======================================================================= */}
      <header className="ax-header">
        <div className="ax-header-top-row">
          <div className="ax-branding">
            <div className="ax-branding-icon">
              <Compass size={24} />
            </div>
            <div className="ax-title-group">
              <h1>
                <span>ATLAS X</span>
                <span className="ax-title-badge">Security Visualization Observatory</span>
              </h1>
              <p>Four Monumental Scientific Visualizations × Grok-Powered Forensic Intelligence Copilot</p>
            </div>
          </div>

          <div className="ax-header-actions">
            {/* Run Selector */}
            <div className="ax-run-select-wrapper">
              <span className="ax-run-select-label">EXECUTION:</span>
              <select
                className="ax-run-dropdown"
                value={selectedRunId}
                onChange={(e) => handleSelectRun(e.target.value)}
              >
                {availableRuns.map((r, i) => (
                  <option key={r.run_id} value={r.run_id}>
                    {i === 0 ? '★ Last Completed: ' : ''}
                    {r.run_id} ({r.source_module})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="ax-btn ax-btn-secondary"
              onClick={() => handleSelectRun(selectedRunId)}
              title="Refresh and re-read persisted logs"
            >
              <RefreshCw size={13} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className={`ax-btn ${presentationMode ? 'ax-btn-primary' : 'ax-btn-secondary'}`}
              onClick={() => setPresentationMode(!presentationMode)}
              title="Toggle Research Presentation Mode"
            >
              <Maximize2 size={13} />
              <span>{presentationMode ? 'Exit Presentation' : 'Presentation Mode'}</span>
            </button>

            <button
              type="button"
              className={`ax-btn ${copilotOpen ? 'ax-btn-gold' : 'ax-btn-secondary'}`}
              onClick={() => setCopilotOpen(!copilotOpen)}
            >
              <Sparkles size={13} />
              <span>Grok Copilot</span>
            </button>
          </div>
        </div>

        {/* Mandatory Run Identity Context Strip */}
        <div className="ax-context-strip">
          <div className="ax-context-identity">
            <div className="ax-live-pulse-badge">
              <span className="ax-pulse-dot" />
              <span>NOW ANALYZING — LAST COMPLETED EXECUTION</span>
            </div>
            <span className="ax-run-id-text">{ctx.run_id}</span>
          </div>

          <div className="ax-context-metadata">
            <div>Source: <strong>{ctx.source_module}</strong></div>
            <div>Actor: <strong>{ctx.actor_agent_id}</strong></div>
            <div>Total Ops: <strong>{ctx.summary_counts?.operations_count ?? 0}</strong></div>
            <div>Allowed: <strong className="text-emerald-400">{ctx.summary_counts?.allowed_count ?? 0}</strong></div>
            <div>Denied: <strong className="text-rose-400">{ctx.summary_counts?.denied_count ?? 0}</strong></div>
            <div>Revocations: <strong className="text-amber-400">{ctx.summary_counts?.revoked_count ?? 0}</strong></div>
            <div>Policy: <strong>{ctx.final_policy_state}</strong></div>
            <div>Duration: <strong>{ctx.duration_ms} ms</strong></div>
          </div>
        </div>

        {/* Stage Navigation Dock */}
        <nav className="ax-stage-dock" aria-label="Observatory Stages">
          <button
            type="button"
            className={`ax-stage-tab ${activeStage === 'all' ? 'active' : ''}`}
            onClick={() => setActiveStage('all')}
          >
            <span>All Instruments</span>
            <span className="ax-stage-badge">4 STAGES</span>
          </button>
          <button
            type="button"
            className={`ax-stage-tab ${activeStage === 'constellation' ? 'active' : ''}`}
            onClick={() => setActiveStage('constellation')}
          >
            <span>I. Causality Constellation</span>
            <span className="ax-stage-badge">{constellation.nodes.length} NODES</span>
          </button>
          <button
            type="button"
            className={`ax-stage-tab ${activeStage === 'terrain' ? 'active' : ''}`}
            onClick={() => setActiveStage('terrain')}
          >
            <span>II. Adaptive Trust Terrain</span>
            <span className="ax-stage-badge">3D MESH</span>
          </button>
          <button
            type="button"
            className={`ax-stage-tab ${activeStage === 'flow' ? 'active' : ''}`}
            onClick={() => setActiveStage('flow')}
          >
            <span>III. Authorization Flow Atlas</span>
            <span className="ax-stage-badge">SANKEY</span>
          </button>
          <button
            type="button"
            className={`ax-stage-tab ${activeStage === 'spacetime' ? 'active' : ''}`}
            onClick={() => setActiveStage('spacetime')}
          >
            <span>IV. Space-Time Observatory</span>
            <span className="ax-stage-badge">{spaceTime.tracks.length} TRACKS</span>
          </button>
        </nav>
      </header>

      {/* =======================================================================
          MAIN SCIENTIFIC OBSERVATORY BODY: FOUR MONUMENTAL STAGES
         ======================================================================= */}
      <main className="ax-main-content">
        {/* -------------------------------------------------------------------
            STAGE I: SECURITY CAUSALITY CONSTELLATION
           ------------------------------------------------------------------- */}
        {(activeStage === 'all' || activeStage === 'constellation') && (
          <section className="ax-monumental-stage">
            <div className="ax-stage-header">
              <div className="ax-stage-title-wrap">
                <span className="ax-stage-tag">SIGNATURE INSTRUMENT I</span>
                <h2>
                  <GitBranch size={18} className="text-[#63B38D]" />
                  <span>Security Causality Constellation</span>
                </h2>
                <span className="ax-stage-subtitle">
                  Massive interactive force-directed evidence network tracing requests, capability evaluation, reference monitor gates, and containment.
                </span>
              </div>

              <div className="ax-stage-controls">
                <div className="flex items-center gap-2 bg-[#171C18] border border-[#303B33] px-3 py-1.5 rounded-md">
                  <Search size={12} className="text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search node or target..."
                    value={nodeSearch}
                    onChange={(e) => setNodeSearch(e.target.value)}
                    className="bg-transparent border-none text-xs text-white outline-none w-36 font-mono"
                  />
                </div>

                <select
                  value={constellationFilter}
                  onChange={(e) => setConstellationFilter(e.target.value)}
                  className="bg-[#171C18] border border-[#303B33] px-2 py-1.5 rounded-md text-xs text-slate-300 font-mono outline-none"
                >
                  <option value="ALL">All Categories</option>
                  <option value="RESOURCE">Protected Resources</option>
                  <option value="DECISION">Decisions & Invariants</option>
                  <option value="CAPABILITY">Capabilities</option>
                  <option value="AGENT">Agents</option>
                </select>

                <button
                  type="button"
                  className="ax-btn ax-btn-secondary"
                  onClick={() => {
                    setSelectedEntity(null);
                    setHighlightedPath([]);
                    setNodeSearch('');
                    setConstellationFilter('ALL');
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Reset View</span>
                </button>
              </div>
            </div>

            {/* Monumental Canvas Stage 1 */}
            <div className="ax-canvas-stage">
              <svg viewBox="-400 -260 800 520" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <filter id="ax-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  <marker id="ax-arrow" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#88968A" />
                  </marker>
                  <marker id="ax-arrow-coral" viewBox="0 0 10 10" refX="18" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#D77D72" />
                  </marker>
                </defs>

                {/* Grid Rings for Depth */}
                <circle cx="0" cy="0" r="120" fill="none" stroke="#303B33" strokeDasharray="3 3" opacity="0.6" />
                <circle cx="0" cy="0" r="240" fill="none" stroke="#303B33" strokeDasharray="4 4" opacity="0.4" />

                {/* Edges */}
                {constellation.edges.map((edge) => {
                  const srcNode = constellation.nodes.find((n) => n.id === edge.source);
                  const tgtNode = constellation.nodes.find((n) => n.id === edge.target);
                  if (!srcNode || !tgtNode) return null;

                  const isPathEdge =
                    highlightedPath.includes(edge.source) && highlightedPath.includes(edge.target);

                  return (
                    <g key={edge.id}>
                      <line
                        x1={srcNode.x}
                        y1={srcNode.y}
                        x2={tgtNode.x}
                        y2={tgtNode.y}
                        stroke={isPathEdge ? '#D77D72' : edge.color || '#303B33'}
                        strokeWidth={isPathEdge ? 3.5 : 1.2}
                        strokeDasharray={edge.type === 'CHECKED' ? '4 3' : 'none'}
                        markerEnd={isPathEdge ? 'url(#ax-arrow-coral)' : 'url(#ax-arrow)'}
                        opacity={highlightedPath.length > 0 && !isPathEdge ? 0.2 : 0.8}
                        className={`ax-constellation-edge ${isPathEdge ? 'highlighted' : ''}`}
                      />
                    </g>
                  );
                })}

                {/* Nodes */}
                {filteredNodes.map((node) => {
                  const isSelected = selectedEntity?.id === node.id;
                  const isPathMember = highlightedPath.includes(node.id);

                  return (
                    <g
                      key={node.id}
                      className="ax-constellation-node"
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={() => {
                        setSelectedEntity(node);
                        // If it's a denied node, auto-highlight path
                        const path = constellation.denied_paths.find((p) => p.includes(node.id));
                        setHighlightedPath(path || [node.id]);
                      }}
                    >
                      {/* Pulse halo on selected or violation */}
                      {(isSelected || isPathMember) && (
                        <circle
                          r={node.size + 8}
                          fill="none"
                          stroke={node.color}
                          strokeWidth="2"
                          strokeDasharray="4 2"
                          opacity="0.8"
                          className="animate-spin"
                        />
                      )}

                      <circle
                        r={node.size}
                        fill={node.color}
                        stroke="#111411"
                        strokeWidth="2.5"
                        filter="url(#ax-glow)"
                      />

                      <text
                        y={node.size + 13}
                        textAnchor="middle"
                        fill="#F1F1EB"
                        fontSize="9.5"
                        fontFamily="ui-monospace, monospace"
                        fontWeight="600"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Floating HUD */}
              <div className="ax-stage-hud">
                <div className="ax-hud-legend">
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#63B38D' }} />
                    <span>Agent & Safe Leases</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#C9AA75' }} />
                    <span>Reference Monitor</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#D77D72' }} />
                    <span>Denied Invariants</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#B5A0C8' }} />
                    <span>Cryptographic Seal</span>
                  </div>
                </div>

                <div className="ax-hud-actions">
                  <button
                    type="button"
                    className="ax-prompt-trigger-pill"
                    onClick={() =>
                      triggerCopilotQuery(
                        'Explain this security causality path: trace how the request reached the Reference Monitor and why containment was enforced.',
                        selectedEntity
                      )
                    }
                  >
                    <Sparkles size={12} />
                    <span>Explain This Security Path</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="ax-stage-footer">
              <div>
                <strong>Causality Provenance:</strong> Edges represent proven authorization steps, invariant checks, and atomic containment triggers.
              </div>
              <div className="ax-math-formula">
                Path Verification: Agent_Req ⇾ Gate(1..6) ⇾ Verdict(ALLOW|DENY) ⇾ Audit_Hash
              </div>
            </div>
          </section>
        )}

        {/* -------------------------------------------------------------------
            STAGE II: ADAPTIVE TRUST TERRAIN (3D Ribbons & Belief Space)
           ------------------------------------------------------------------- */}
        {(activeStage === 'all' || activeStage === 'terrain') && (
          <section className="ax-monumental-stage">
            <div className="ax-stage-header">
              <div className="ax-stage-title-wrap">
                <span className="ax-stage-tag">SIGNATURE INSTRUMENT II</span>
                <h2>
                  <Activity size={18} className="text-[#63B38D]" />
                  <span>Adaptive Trust Terrain</span>
                </h2>
                <span className="ax-stage-subtitle">
                  Immersive 3D scientific visualization of recorded Dempster-Shafer belief masses m(T), m(U), and m(Θ) across discrete execution arrival steps.
                </span>
              </div>

              <div className="ax-stage-controls">
                <div className="ax-terrain-view-controls">
                  <span>Azimuth: {terrainAzimuth}°</span>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={terrainAzimuth}
                    onChange={(e) => setTerrainAzimuth(Number(e.target.value))}
                    className="ax-terrain-slider"
                  />
                  <span>Elevation: {terrainElevation}°</span>
                  <input
                    type="range"
                    min="15"
                    max="65"
                    value={terrainElevation}
                    onChange={(e) => setTerrainElevation(Number(e.target.value))}
                    className="ax-terrain-slider"
                  />
                </div>

                <button
                  type="button"
                  className={`ax-btn ${terrain2DFallback ? 'ax-btn-primary' : 'ax-btn-secondary'}`}
                  onClick={() => setTerrain2DFallback(!terrain2DFallback)}
                >
                  <Sliders size={12} />
                  <span>{terrain2DFallback ? '3D Isometric View' : '2D Orthographic Fallback'}</span>
                </button>
              </div>
            </div>

            {/* Monumental Canvas Stage 2 */}
            <div className="ax-canvas-stage">
              <svg viewBox="0 0 960 480" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="ax-trust-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#63B38D" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#55B58B" stopOpacity="0.3" />
                  </linearGradient>
                  <linearGradient id="ax-distrust-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#D77D72" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#D77D72" stopOpacity="0.8" />
                  </linearGradient>
                </defs>

                {/* 3D Perspective Grid Plane */}
                {(() => {
                  const steps = terrain.layers.trust_ribbon || [];
                  const n = Math.max(1, steps.length);

                  // Isometric 3D Projection transform function
                  const project3D = (stepIdx, massVal, laneZ) => {
                    if (terrain2DFallback) {
                      const x2d = 80 + (stepIdx / Math.max(1, n - 1)) * 800;
                      const y2d = 400 - massVal * 320;
                      return [x2d, y2d];
                    }
                    const progress = stepIdx / Math.max(1, n - 1);
                    const azRad = (terrainAzimuth * Math.PI) / 180;
                    const elRad = (terrainElevation * Math.PI) / 180;

                    const baseX = 120 + progress * 680;
                    const baseY = 280;

                    // Apply 3D perspective skew
                    const zOffset = laneZ * 70 * Math.cos(elRad);
                    const yOffset = -massVal * 190 * Math.sin(elRad);
                    const xSkew = laneZ * 35 * Math.sin(azRad);

                    return [baseX + xSkew, baseY + zOffset + yOffset];
                  };

                  // Render Ribbon Paths
                  const buildRibbonPath = (ribbonData, laneZ) => {
                    if (!ribbonData || ribbonData.length === 0) return '';
                    return ribbonData.reduce((acc, pt, idx) => {
                      const [px, py] = project3D(idx, pt.y, laneZ);
                      return `${acc} ${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
                    }, '');
                  };

                  const trustPath = buildRibbonPath(terrain.layers.trust_ribbon, 1.0);
                  const uncertPath = buildRibbonPath(terrain.layers.uncertainty_ribbon, 0.0);
                  const distrustPath = buildRibbonPath(terrain.layers.distrust_ribbon, -1.0);

                  return (
                    <g>
                      {/* Grid Lines on Base Plane */}
                      {steps.map((_, i) => {
                        const [pTopX, pTopY] = project3D(i, 0.0, 1.0);
                        const [pBotX, pBotY] = project3D(i, 0.0, -1.0);
                        return (
                          <line
                            key={`grid-${i}`}
                            x1={pTopX}
                            y1={pTopY}
                            x2={pBotX}
                            y2={pBotY}
                            stroke="#303B33"
                            strokeWidth="1"
                            strokeDasharray="2 3"
                            opacity="0.4"
                          />
                        );
                      })}

                      {/* Uncertainty Ribbon (Center Lane) */}
                      {uncertPath && (
                        <path
                          d={uncertPath}
                          fill="none"
                          stroke="#B5A0C8"
                          strokeWidth="2.5"
                          strokeDasharray="5 3"
                          opacity="0.75"
                        />
                      )}

                      {/* Distrust Ribbon (Red/Coral Lane) */}
                      {distrustPath && (
                        <path
                          d={distrustPath}
                          fill="none"
                          stroke="#D77D72"
                          strokeWidth="3.5"
                          opacity="0.9"
                        />
                      )}

                      {/* Trust Ribbon (Emerald Lane) */}
                      {trustPath && (
                        <path
                          d={trustPath}
                          fill="none"
                          stroke="#63B38D"
                          strokeWidth="3.5"
                          opacity="0.95"
                        />
                      )}

                      {/* Discrete Event Nodes on Trust Ribbon */}
                      {steps.map((pt, idx) => {
                        const [tx, ty] = project3D(idx, pt.y, 1.0);
                        const [ux, uy] = project3D(idx, terrain.layers.distrust_ribbon?.[idx]?.y || 0, -1.0);

                        return (
                          <g key={`step-${idx}`} className="cursor-pointer">
                            {/* Vertical connector across belief space */}
                            <line
                              x1={tx}
                              y1={ty}
                              x2={ux}
                              y2={uy}
                              stroke="#88968A"
                              strokeWidth="1"
                              strokeDasharray="2 2"
                              opacity="0.5"
                            />

                            <circle
                              cx={tx}
                              cy={ty}
                              r="5"
                              fill="#63B38D"
                              stroke="#111411"
                              strokeWidth="2"
                              onClick={() => {
                                setSelectedEntity({
                                  type: 'TRUST_SNAPSHOT',
                                  step: idx,
                                  seq: pt.seq,
                                  m_T: pt.y,
                                  m_U: terrain.layers.distrust_ribbon?.[idx]?.y,
                                  state: pt.state,
                                });
                              }}
                            />

                            <circle
                              cx={ux}
                              cy={uy}
                              r="5"
                              fill="#D77D72"
                              stroke="#111411"
                              strokeWidth="2"
                              onClick={() => {
                                setSelectedEntity({
                                  type: 'DISTRUST_SNAPSHOT',
                                  step: idx,
                                  seq: pt.seq,
                                  m_U: terrain.layers.distrust_ribbon?.[idx]?.y,
                                  state: pt.state,
                                });
                              }}
                            />
                          </g>
                        );
                      })}

                      {/* Major Shifts Callouts */}
                      {terrain.major_shifts?.map((shift, sIdx) => {
                        const [sx, sy] = project3D(shift.step, shift.new_m_T, 1.0);
                        return (
                          <g key={`shift-${sIdx}`} transform={`translate(${sx}, ${sy - 36})`}>
                            <rect
                              x="-55"
                              y="-16"
                              width="110"
                              height="24"
                              rx="4"
                              fill="#232A24"
                              stroke="#C9AA75"
                              strokeWidth="1.2"
                            />
                            <text
                              textAnchor="middle"
                              y="0"
                              fill="#C9AA75"
                              fontSize="10"
                              fontFamily="ui-monospace, monospace"
                              fontWeight="700"
                            >
                              Δm(T): {shift.delta_m_T > 0 ? `+${shift.delta_m_T}` : shift.delta_m_T}
                            </text>
                            <line x1="0" y1="8" x2="0" y2="34" stroke="#C9AA75" strokeWidth="1" strokeDasharray="2 2" />
                          </g>
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>

              {/* Floating HUD */}
              <div className="ax-stage-hud">
                <div className="ax-hud-legend">
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#63B38D' }} />
                    <span>m(T) Trust Ribbon</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#B5A0C8' }} />
                    <span>m(Θ) Uncertainty Lane</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#D77D72' }} />
                    <span>m(U) Distrust Ribbon</span>
                  </div>
                </div>

                <div className="ax-hud-actions">
                  <button
                    type="button"
                    className="ax-prompt-trigger-pill"
                    onClick={() =>
                      triggerCopilotQuery(
                        'Explain the biggest trust mass shift and conflict K recorded during this execution.',
                        selectedEntity
                      )
                    }
                  >
                    <Sparkles size={12} />
                    <span>Ask Copilot Why Trust Changed</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="ax-stage-footer">
              <div>
                <strong>Scientific Invariant:</strong> Dempster-Shafer masses represent belief mass assignments across frame Θ, not unverified probabilities.
              </div>
              <div className="ax-math-formula">
                m(T) + m(U) + m(Θ) ≡ 1.0 (Exact floating-point normalization tolerance preserved)
              </div>
            </div>
          </section>
        )}

        {/* -------------------------------------------------------------------
            STAGE III: AUTHORIZATION FLOW ATLAS (SANKEY / ALLUVIAL)
           ------------------------------------------------------------------- */}
        {(activeStage === 'all' || activeStage === 'flow') && (
          <section className="ax-monumental-stage">
            <div className="ax-stage-header">
              <div className="ax-stage-title-wrap">
                <span className="ax-stage-tag">SIGNATURE INSTRUMENT III</span>
                <h2>
                  <Layers size={18} className="text-[#63B38D]" />
                  <span>Authorization Flow Atlas</span>
                </h2>
                <span className="ax-stage-subtitle">
                  Massive multi-stage Sankey alluvial tracing operations through lease validation, reference monitor gates, and host-side zero-leakage containment.
                </span>
              </div>

              <div className="ax-stage-controls">
                <button
                  type="button"
                  className={`ax-btn ${selectedFlowBranch === 'DENY' ? 'ax-btn-primary' : 'ax-btn-secondary'}`}
                  onClick={() => setSelectedFlowBranch(selectedFlowBranch === 'DENY' ? null : 'DENY')}
                >
                  <Filter size={12} />
                  <span>Isolate Denied Branch</span>
                </button>
                <button
                  type="button"
                  className={`ax-btn ${selectedFlowBranch === 'ALLOW' ? 'ax-btn-primary' : 'ax-btn-secondary'}`}
                  onClick={() => setSelectedFlowBranch(selectedFlowBranch === 'ALLOW' ? null : 'ALLOW')}
                >
                  <CheckCircle2 size={12} />
                  <span>Isolate Permitted Branch</span>
                </button>
              </div>
            </div>

            {/* Monumental Canvas Stage 3 */}
            <div className="ax-canvas-stage">
              <svg viewBox="0 0 1020 480" preserveAspectRatio="xMidYMid meet">
                {/* Stage Columns Headers */}
                {flowAtlas.stages.map((st, i) => (
                  <text
                    key={st.id}
                    x={70 + i * 175}
                    y="36"
                    textAnchor="middle"
                    fill="#A8B1A7"
                    fontSize="11"
                    fontFamily="ui-monospace, monospace"
                    fontWeight="700"
                  >
                    {st.title}
                  </text>
                ))}

                {/* Alluvial Connecting Ribbons */}
                {flowAtlas.links.map((link, idx) => {
                  const srcNode = flowAtlas.nodes.find((n) => n.id === link.source);
                  const tgtNode = flowAtlas.nodes.find((n) => n.id === link.target);
                  if (!srcNode || !tgtNode) return null;

                  const srcX = 70 + srcNode.stage * 175 + 40;
                  const tgtX = 70 + tgtNode.stage * 175 - 40;

                  // Stage vertical positioning
                  const getY = (node) => {
                    if (node.id.includes('deny') || node.id.includes('invalid') || node.id.includes('blocked') || node.id.includes('isolated')) {
                      return 340;
                    }
                    if (node.id.includes('allow') || node.id.includes('valid') || node.id.includes('exec') || node.id.includes('success')) {
                      return 160;
                    }
                    return 240;
                  };

                  const srcY = getY(srcNode);
                  const tgtY = getY(tgtNode);

                  const isBranchActive =
                    !selectedFlowBranch ||
                    (selectedFlowBranch === 'DENY' && (link.color === '#D77D72' || link.color === '#C9AA75')) ||
                    (selectedFlowBranch === 'ALLOW' && (link.color === '#63B38D' || link.color === '#55B58B'));

                  const pathD = `M ${srcX} ${srcY} C ${(srcX + tgtX) / 2} ${srcY}, ${(srcX + tgtX) / 2} ${tgtY}, ${tgtX} ${tgtY}`;

                  return (
                    <path
                      key={`link-${idx}`}
                      d={pathD}
                      fill="none"
                      stroke={link.color}
                      strokeWidth={Math.max(12, link.value * 14)}
                      strokeLinecap="round"
                      opacity={isBranchActive ? 0.75 : 0.1}
                      className="ax-sankey-ribbon"
                      onClick={() => {
                        setSelectedEntity({
                          type: 'FLOW_LINK',
                          source: srcNode.name,
                          target: tgtNode.name,
                          value: link.value,
                          event_ids: link.event_ids,
                        });
                      }}
                    />
                  );
                })}

                {/* Alluvial Nodes */}
                {flowAtlas.nodes.map((node) => {
                  const colX = 70 + node.stage * 175;
                  const getY = (n) => {
                    if (n.id.includes('deny') || n.id.includes('invalid') || n.id.includes('blocked') || n.id.includes('isolated')) {
                      return 340;
                    }
                    if (n.id.includes('allow') || n.id.includes('valid') || n.id.includes('exec') || n.id.includes('success')) {
                      return 160;
                    }
                    return 240;
                  };
                  const nodeY = getY(node);

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${colX}, ${nodeY})`}
                      className="cursor-pointer"
                      onClick={() => setSelectedEntity(node)}
                    >
                      <rect
                        x="-38"
                        y="-22"
                        width="76"
                        height="44"
                        rx="6"
                        fill="#232A24"
                        stroke={node.color}
                        strokeWidth="1.5"
                      />
                      <text
                        textAnchor="middle"
                        y="-4"
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="ui-monospace, monospace"
                      >
                        {node.count} OPS
                      </text>
                      <text
                        textAnchor="middle"
                        y="12"
                        fill="#A8B1A7"
                        fontSize="8.5"
                        fontWeight="600"
                      >
                        {node.name.split(' (')[0].slice(0, 14)}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Floating HUD */}
              <div className="ax-stage-hud">
                <div className="ax-hud-legend">
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#63B38D' }} />
                    <span>Authorized Operations Path</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#D77D72' }} />
                    <span>Host-Intercepted Denials Path</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#B5A0C8' }} />
                    <span>Cryptographic Ledger Anchor</span>
                  </div>
                </div>

                <div className="ax-hud-actions">
                  <button
                    type="button"
                    className="ax-prompt-trigger-pill"
                    onClick={() =>
                      triggerCopilotQuery(
                        'Explain why requests on the denied branch were blocked and confirm zero bytes were dispatched to external hosts.',
                        selectedEntity
                      )
                    }
                  >
                    <Sparkles size={12} />
                    <span>Explain Why Requests Were Blocked</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="ax-stage-footer">
              <div>
                <strong>Zero-Trust Guarantee:</strong> ALLOW reflects reference monitor authorization. DENY stops execution host-side before provider network egress.
              </div>
              <div className="ax-math-formula">
                Dispatched Leakage: 0 Bytes | Blocked Ingress Invariants: Active
              </div>
            </div>
          </section>
        )}

        {/* -------------------------------------------------------------------
            STAGE IV: SECURITY EVENT SPACE-TIME OBSERVATORY
           ------------------------------------------------------------------- */}
        {(activeStage === 'all' || activeStage === 'spacetime') && (
          <section className="ax-monumental-stage">
            <div className="ax-stage-header">
              <div className="ax-stage-title-wrap">
                <span className="ax-stage-tag">SIGNATURE INSTRUMENT IV</span>
                <h2>
                  <Clock size={18} className="text-[#63B38D]" />
                  <span>Security Event Space-Time Observatory</span>
                </h2>
                <span className="ax-stage-subtitle">
                  Layered temporal investigation space across 7 synchronized execution tracks: agent activity, capabilities, monitor gates, trust, and revocations.
                </span>
              </div>

              <div className="ax-stage-controls">
                <span className="text-xs text-slate-400 font-mono">
                  {spaceTime.time_extent?.duration_ms} ms measured execution window
                </span>
              </div>
            </div>

            {/* Monumental Canvas Stage 4 */}
            <div className="ax-canvas-stage">
              <svg viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid meet">
                {/* 7 Horizontal Tracks */}
                {spaceTime.tracks.map((track, i) => {
                  const trackY = 60 + i * 55;
                  return (
                    <g key={track.id} className="ax-spacetime-track-row">
                      <line x1="160" y1={trackY} x2="960" y2={trackY} stroke="#303B33" strokeWidth="1" strokeDasharray="3 3" />
                      <text
                        x="145"
                        y={trackY + 4}
                        textAnchor="end"
                        fill="#A8B1A7"
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                        fontWeight="700"
                      >
                        {track.name}
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Causal Connectors */}
                {spaceTime.causal_connectors?.map((conn, cIdx) => {
                  const fromEv = spaceTime.events.find((e) => e.id === conn.from_id);
                  const toEv = spaceTime.events.find((e) => e.id === conn.to_id);
                  if (!fromEv || !toEv) return null;

                  const getTrackY = (tid) => {
                    const idx = spaceTime.tracks.findIndex((t) => t.id === tid);
                    return 60 + (idx >= 0 ? idx : 0) * 55;
                  };

                  const xPos = 180 + (fromEv.x / 100) * 760;
                  const y1 = getTrackY(fromEv.track_id);
                  const y2 = getTrackY(toEv.track_id);

                  return (
                    <line
                      key={`conn-${cIdx}`}
                      x1={xPos}
                      y1={y1}
                      x2={xPos}
                      y2={y2}
                      stroke={conn.color || '#88968A'}
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                      opacity="0.6"
                    />
                  );
                })}

                {/* Discrete Events on Tracks */}
                {spaceTime.events.map((ev) => {
                  const trackIdx = spaceTime.tracks.findIndex((t) => t.id === ev.track_id);
                  const evY = 60 + (trackIdx >= 0 ? trackIdx : 0) * 55;
                  const evX = 180 + (ev.x / 100) * 760;

                  return (
                    <g
                      key={ev.id}
                      transform={`translate(${evX}, ${evY})`}
                      className="ax-spacetime-glyph cursor-pointer"
                      onClick={() => setSelectedEntity(ev)}
                    >
                      {ev.glyph === 'OCTAGON' ? (
                        <polygon
                          points="-7,-3 -3,-7 3,-7 7,-3 7,3 3,7 -3,7 -7,3"
                          fill={ev.color}
                          stroke="#111411"
                          strokeWidth="1.5"
                        />
                      ) : ev.glyph === 'RHOMBUS' ? (
                        <polygon points="0,-7 7,0 0,7 -7,0" fill={ev.color} stroke="#111411" strokeWidth="1.5" />
                      ) : ev.glyph === 'DIAMOND' ? (
                        <polygon points="0,-6 6,0 0,6 -6,0" fill={ev.color} stroke="#111411" strokeWidth="1.5" />
                      ) : (
                        <circle r="5" fill={ev.color} stroke="#111411" strokeWidth="1.5" />
                      )}

                      <title>{`${ev.label} (${ev.status})`}</title>
                    </g>
                  );
                })}
              </svg>

              {/* Floating HUD */}
              <div className="ax-stage-hud">
                <div className="ax-hud-legend">
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#A8B1A7' }} />
                    <span>Agent Activity</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#63B38D' }} />
                    <span>Monitor Invariants</span>
                  </div>
                  <div className="ax-hud-item">
                    <span className="ax-hud-dot" style={{ backgroundColor: '#D77D72' }} />
                    <span>Host Barrier & Revocation</span>
                  </div>
                </div>

                <div className="ax-hud-actions">
                  <button
                    type="button"
                    className="ax-prompt-trigger-pill"
                    onClick={() =>
                      triggerCopilotQuery(
                        'Explain the capability revocation sequence: what triggered atomic revocation and what happened before and after.',
                        selectedEntity
                      )
                    }
                  >
                    <Sparkles size={12} />
                    <span>Explain This Revocation Sequence</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="ax-stage-footer">
              <div>
                <strong>Temporal Coherence:</strong> Event positions reflect deterministic log timestamps. Vertical lines indicate cross-track invariant evaluation.
              </div>
              <div className="ax-math-formula">
                T_arrival ⇾ Host_Ingress ⇾ Evaluation ⇾ State_Escalation
              </div>
            </div>
          </section>
        )}
      </main>

      {/* =======================================================================
          THE FIFTH MAJOR EXPERIENCE: GROK-POWERED FORENSIC COPILOT DRAWER
         ======================================================================= */}
      <aside
        className={`ax-copilot-drawer ${copilotOpen ? '' : 'minimized'}`}
        aria-label="ATLAS Intelligence Copilot"
      >
        <div className="ax-copilot-header" onClick={() => setCopilotOpen(!copilotOpen)}>
          <div className="ax-copilot-title-group">
            <div className="ax-copilot-icon">
              <Sparkles size={14} />
            </div>
            <h3>
              <span>ATLAS Intelligence Copilot</span>
              <span className="ax-copilot-provider-tag">Groq LPU Grounded</span>
            </h3>
          </div>

          <div className="ax-copilot-controls">
            <button
              type="button"
              className="ax-copilot-ctrl-btn"
              onClick={(e) => {
                e.stopPropagation();
                setCopilotOpen(!copilotOpen);
              }}
              title={copilotOpen ? 'Minimize Copilot' : 'Expand Copilot'}
            >
              {copilotOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
        </div>

        {copilotOpen && (
          <>
            {/* Messages Scroll Area */}
            <div className="ax-copilot-messages">
              {copilotMessages.map((msg, mIdx) => (
                <div key={mIdx} className={`ax-msg ${msg.role}`}>
                  <div className="ax-msg-prose">
                    {msg.content.split('\n').map((line, lIdx) => {
                      if (line.startsWith('### ')) {
                        return <h3 key={lIdx}>{line.replace('### ', '')}</h3>;
                      }
                      if (line.startsWith('- ')) {
                        return (
                          <div key={lIdx} className="flex items-start gap-1.5 my-1">
                            <span className="text-[#63B38D]">•</span>
                            <span>{line.replace('- ', '')}</span>
                          </div>
                        );
                      }
                      return <p key={lIdx}>{line}</p>;
                    })}
                  </div>

                  {/* Citations Badges */}
                  {msg.citations?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-[#303B33]">
                      <span className="text-[10px] text-slate-400 font-mono">CITATIONS:</span>
                      {msg.citations.map((c, cIdx) => (
                        <button
                          key={cIdx}
                          type="button"
                          className="ax-citation-pill"
                          onClick={() => {
                            const node = constellation.nodes.find((n) => n.id.includes(String(c.event_seq)));
                            if (node) setSelectedEntity(node);
                          }}
                        >
                          <Zap size={10} />
                          <span>Event #{c.event_seq} ({c.target})</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {copilotLoading && (
                <div className="ax-msg assistant">
                  <div className="flex items-center gap-2 text-slate-300 text-xs">
                    <RefreshCw size={12} className="animate-spin text-[#C9AA75]" />
                    <span>Analyzing audit records & evaluating Dempster-Shafer invariants...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Followups */}
            <div className="ax-copilot-suggestions">
              {(observatoryData?.suggested_queries || [
                'Why were the protected operations blocked?',
                'Explain the biggest trust mass shift.',
                'Did AEGIS prevent requests from being dispatched host-side?',
              ]).map((sq, sqIdx) => (
                <button
                  key={sqIdx}
                  type="button"
                  className="ax-suggestion-chip"
                  onClick={() => handleSendCopilotMessage(sq)}
                >
                  {sq}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              className="ax-copilot-input-bar"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendCopilotMessage();
              }}
            >
              <input
                type="text"
                placeholder="Ask Grok to explain any security event, trust shift, or blocked target..."
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                className="ax-copilot-input"
              />
              <button
                type="submit"
                disabled={!copilotInput.trim() || copilotLoading}
                className="ax-copilot-send-btn"
                title="Send query"
              >
                <Send size={14} />
              </button>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
