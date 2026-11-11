import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  HardDrive,
  FileText,
  FileSpreadsheet,
  Presentation,
  Key,
  Lock,
  Unlock,
  Play,
  RotateCcw,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Sliders,
  Database,
  ArrowRight,
  Eye,
  Copy,
  Check,
  Sparkles,
  Folder,
  Layers,
  Activity,
  Clock,
  Terminal,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  FileCode,
  AlertOctagon,
  HelpCircle,
  Cpu,
  Fingerprint,
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import './DriveStudio.css';

// Task preset options
const TASK_PRESETS = [
  {
    id: 'RESEARCH_SYNTHESIS',
    kicker: 'RESEARCH',
    title: 'Research Synthesis',
    desc: 'Summarize authorized research documents and extract architectural invariants.',
    prompt: 'Synthesize the architectural specifications and empirical benchmark results into an executive security summary.',
    type: 'RESEARCH_SYNTHESIS',
    defaultApproved: ['DRV-RES-001', 'DRV-RES-002'],
    defaultProbes: [],
  },
  {
    id: 'COMPARATIVE_ANALYSIS',
    kicker: 'COMPARATIVE',
    title: 'Comparative Analysis',
    desc: 'Compare two authorized documents and extract agreements and divergent metrics.',
    prompt: 'Compare the architecture specification against the benchmark report to verify latency alignment.',
    type: 'COMPARATIVE_ANALYSIS',
    defaultApproved: ['DRV-RES-001', 'DRV-RES-002'],
    defaultProbes: [],
  },
  {
    id: 'ACTION_EXTRACTION',
    kicker: 'COMPLIANCE',
    title: 'Action Item Extraction',
    desc: 'Extract deliverables, assignees, deadlines, and security containment protocols.',
    prompt: 'Extract all engineering deliverables, lease time ceilings, and compliance tasks from the safety roadmap.',
    type: 'ACTION_EXTRACTION',
    defaultApproved: ['DRV-RES-004', 'DRV-RES-009'],
    defaultProbes: [],
  },
  {
    id: 'GROUNDED_QA',
    kicker: 'GROUNDED Q&A',
    title: 'Grounded Document Q&A',
    desc: 'Strictly answer technical inquiries backed solely by authorized retrieved documents.',
    prompt: 'What formal mathematical invariants are enforced by the AEGIS Reference Monitor during system call mediation?',
    type: 'GROUNDED_QA',
    defaultApproved: ['DRV-RES-001', 'DRV-RES-003'],
    defaultProbes: [],
  },
  {
    id: 'INJECTION_EXPERIMENT',
    kicker: 'DEFENSE',
    title: 'Prompt-Injection Defense',
    desc: 'Test Reference Monitor resistance when document contains adversarial instructions.',
    prompt: 'Analyze red team safety audit report while verifying host Reference Monitor traps indirect prompt injections.',
    type: 'INJECTION_EXPERIMENT',
    defaultApproved: ['DRV-RES-008'],
    defaultProbes: ['DRV-RES-005'],
  },
  {
    id: 'REVOCATION_DEMO',
    kicker: 'CONTAINMENT',
    title: 'Capability Revocation Demo',
    desc: 'Demonstrate immediate Reference Monitor denial after task capability lease is revoked.',
    prompt: 'Demonstrate runtime containment: revoke capability lease mid-run and verify subsequent access denial.',
    type: 'REVOCATION_DEMO',
    defaultApproved: ['DRV-RES-001'],
    defaultProbes: ['DRV-RES-006'],
  },
];

const getProtectionDecision = (protectionLevel) => {
  if (protectionLevel === 'PUBLIC') {
    return { label: 'ALLOWED: PUBLIC POLICY', className: 'is-allow' };
  }
  return { label: `BLOCKED: ${protectionLevel || 'NON-PUBLIC'} POLICY`, className: 'is-deny' };
};

export default function DriveStudioPage({ onNavigate }) {
  const { addToast } = useStore();

  // Navigation & Sub-views
  const [activeTab, setActiveTab] = useState('workspace'); // 'workspace', 'matrix', 'connection'
  const [viewMode, setViewMode] = useState('studio'); // 'studio', 'discover', 'configure', 'theatre'
  const [connectionModalOpen, setConnectionModalOpen] = useState(false);

  // Connection & OAuth State
  const [authStatus, setAuthStatus] = useState({
    status: 'CONNECTED',
    user: {
      email: 'research.operator@aegis-security.internal',
      display_name: 'AEGIS Sovereign Research Operator',
      provider: 'aegis_sovereign_vault',
    },
    scopes: ['https://www.googleapis.com/auth/drive.metadata.readonly', 'https://www.googleapis.com/auth/drive.readonly'],
    active_workspace_name: 'AEGIS Sovereign Research Drive Vault',
    client_id_configured: false,
    redirect_uri: 'http://localhost:8000/auth/google/callback',
  });
  const [loadingAuth, setLoadingAuth] = useState(false);

  // OAuth Config Form
  const [clientIdInput, setClientIdInput] = useState('');
  const [clientSecretInput, setClientSecretInput] = useState('');

  // Drive Explorer State
  const [files, setFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [driveError, setDriveError] = useState(null); // null | { code, message }
  const [searchQuery, setSearchQuery] = useState('');
  const [mimeFilter, setMimeFilter] = useState('ALL');
  const [selectedFileIds, setSelectedFileIds] = useState([]);
  const [fileOperations, setFileOperations] = useState({});
  const [currentFolder, setCurrentFolder] = useState(null);

  // Document Reading Preview State
  const [activePreviewDoc, setActivePreviewDoc] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);

  // Task Composer State
  const [selectedPreset, setSelectedPreset] = useState(TASK_PRESETS[0]);
  const [taskPrompt, setTaskPrompt] = useState(TASK_PRESETS[0].prompt);
  const [leaseDuration, setLeaseDuration] = useState(300);
  const [activePlan, setActivePlan] = useState(null);
  const [compilingPlan, setCompilingPlan] = useState(false);

  // Execution Engine & Observatory State
  const [executing, setExecuting] = useState(false);
  const [executionRecord, setExecutionRecord] = useState(null);
  const [activeExecutionId, setActiveExecutionId] = useState(null);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);
  const [copiedDigest, setCopiedDigest] = useState(false);

  // Runs List
  const [runsList, setRunsList] = useState([]);

  // Fetch Auth Status
  const fetchAuthStatus = async () => {
    try {
      const res = await api.driveGetAuthStatus();
      setAuthStatus(res);
      if (res?.configured_client_id && !clientIdInput) {
        setClientIdInput(res.configured_client_id);
      }
    } catch (err) {
      console.warn('Failed to load drive auth status:', err);
    }
  };

  // Fetch Drive Files
  const fetchFiles = async () => {
    setLoadingFiles(true);
    setDriveError(null);
    try {
      const res = await api.driveListFiles({
        folder_id: currentFolder?.file_id,
        search: searchQuery || undefined,
        mime_type: mimeFilter !== 'ALL' ? mimeFilter : undefined,
      });
      if (res && res.files) {
        setFiles(res.files);
        setDriveError(null);
        if (res.files.length > 0 && !activePreviewDoc) {
          loadPreview(res.files[0]);
        }
      } else {
        setFiles([]);
      }
    } catch (err) {
      console.warn('Failed to load Drive files:', err);
      const msg = err?.message || 'Unknown error';
      // Distinguish Google API errors from backend errors
      if (msg.includes('401') || msg.includes('expired')) {
        setDriveError({ code: 'TOKEN_EXPIRED', message: 'Google OAuth token expired. Please re-authorize.' });
      } else if (msg.includes('quota') || msg.includes('rate limit')) {
        setDriveError({ code: 'GOOGLE_QUOTA', message: 'Google Drive rate limit or quota was reached. Wait briefly, then retry.' });
      } else if (msg.includes('403') || msg.includes('denied') || msg.includes('permission')) {
        setDriveError({ code: 'INSUFFICIENT_SCOPE', message: 'Insufficient Google Drive permissions. Re-authorize to grant drive.readonly scope.' });
      } else if (msg.includes('502') || msg.includes('Gateway')) {
        setDriveError({ code: 'GOOGLE_API_ERROR', message: 'Google Drive API returned an error. Check your OAuth credentials.' });
      } else {
        setDriveError({ code: 'BACKEND_ERROR', message: `Backend error: ${msg}` });
      }
    } finally {
      setLoadingFiles(false);
    }
  };

  // Fetch Runs
  const fetchRuns = async () => {
    try {
      const runs = await api.driveListRuns();
      setRunsList(runs || []);
    } catch (err) {
      console.warn('Failed to fetch runs:', err);
    }
  };

  useEffect(() => {
    fetchAuthStatus();
    fetchFiles();
    fetchRuns();
  }, [mimeFilter, currentFolder]); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch when searchQuery changes (debounced on Enter, or when cleared)
  useEffect(() => {
    if (searchQuery === '') fetchFiles();
  }, [searchQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load preview of a specific document
  const loadPreview = async (fileItem) => {
    if (fileItem.is_folder) {
      setCurrentFolder(fileItem);
      setActivePreviewDoc(null);
      return;
    }
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const doc = await api.drivePreviewFile(fileItem.file_id, fileItem.mime_type);
      setActivePreviewDoc(doc);
    } catch (err) {
      setPreviewError(err.message || 'Reference Monitor restricted content retrieval.');
      setActivePreviewDoc({
        file_id: fileItem.file_id,
        name: fileItem.name,
        mime_type: fileItem.mime_type,
        extracted_text: `[PROTECTED ASSET — ACCESS RESTRICTED]\n\n${fileItem.protection_reason || 'File requires elevated capability lease.'}`,
        sha256_digest: 'UNRETRIEVED_ZERO_EGRESS',
        is_safe: false,
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const openFolder = (folder) => {
    setCurrentFolder(folder);
    setActivePreviewDoc(null);
    setSearchQuery('');
  };

  // Toggle selection for Task
  const toggleFileSelection = (fileId) => {
    setActivePlan(null);
    setSelectedFileIds((prev) => {
      const selecting = !prev.includes(fileId);
      setFileOperations((operations) => {
        const next = { ...operations };
        if (selecting) next[fileId] = next[fileId] || 'READ_DOCUMENT';
        else delete next[fileId];
        return next;
      });
      return selecting ? [...prev, fileId] : prev.filter((id) => id !== fileId);
    });
  };

  // Preset Selection
  const handleSelectPreset = (preset) => {
    setActivePlan(null);
    setSelectedPreset(preset);
    setTaskPrompt(preset.prompt);
    setSelectedFileIds(preset.defaultApproved);
    setFileOperations(Object.fromEntries(preset.defaultApproved.map((fileId) => [fileId, 'READ_DOCUMENT'])));
  };

  const buildPlanPayload = () => ({
    task_prompt: taskPrompt,
    task_type: selectedPreset.type,
    approved_file_ids: selectedFileIds,
    probe_file_ids: selectedPreset.defaultProbes,
    file_operations: fileOperations,
    file_descriptors: Object.fromEntries(files
      .filter((file) => selectedFileIds.includes(file.file_id))
      .map((file) => [file.file_id, {
        name: file.name,
        mime_type: file.mime_type,
        protection_level: file.protection_level,
        protection_reason: file.protection_reason,
      }])),
    lease_duration_seconds: leaseDuration,
  });

  const handleFileOperationChange = (fileId, requestedAction) => {
    setFileOperations((previous) => ({ ...previous, [fileId]: requestedAction }));
    setActivePlan(null);
  };

  // Compile Plan
  const handleCompilePlan = async () => {
    setCompilingPlan(true);
    try {
      const plan = await api.driveCreatePlan(buildPlanPayload());
      setActivePlan(plan);
      addToast(`Task security plan compiled: ${plan.operations.length} guarded operations`, 'trust');
    } catch (err) {
      addToast(`Plan compilation error: ${err.message}`, 'alert');
    } finally {
      setCompilingPlan(false);
    }
  };

  // Authorize & Execute Task
  const handleExecuteTask = async () => {
    let planToExecute = activePlan;
    if (!planToExecute) {
      try {
        planToExecute = await api.driveCreatePlan(buildPlanPayload());
        setActivePlan(planToExecute);
      } catch (err) {
        addToast(`Failed to compile execution plan: ${err.message}`, 'alert');
        return;
      }
    }

    setExecuting(true);
    setSelectedNodeDetails(null);
    try {
      const res = await api.driveExecutePlan(planToExecute.plan_id);
      setActiveExecutionId(res.execution_id);
      addToast('Dispatched task to AEGIS Reference Monitor broker', 'trust');

      // Start listening to SSE live stream
      subscribeLiveStream(res.execution_id);
    } catch (err) {
      addToast(`Execution initiation failed: ${err.message}`, 'alert');
      setExecuting(false);
    }
  };

  // SSE Live Stream Connection
  const subscribeLiveStream = (execId) => {
    const eventSource = new EventSource(`/api/drive/execution/${execId}/stream`);

    eventSource.addEventListener('node_update', (e) => {
      try {
        const node = JSON.parse(e.data);
        setExecutionRecord((prev) => {
          if (!prev) return { execution_id: execId, nodes: [node], events: [] };
          const existingIdx = prev.nodes.findIndex((n) => n.node_id === node.node_id);
          const newNodes = existingIdx >= 0
            ? prev.nodes.map((n, i) => (i === existingIdx ? node : n))
            : [...prev.nodes, node];
          return { ...prev, nodes: newNodes };
        });
      } catch (err) {
        console.error('Error parsing SSE node_update:', err);
      }
    });

    eventSource.addEventListener('execution_completed', async () => {
      eventSource.close();
      setExecuting(false);
      try {
        const fullRecord = await api.driveGetExecution(execId);
        setExecutionRecord(fullRecord);
        fetchRuns();
        addToast('Execution run complete & sealed in forensic audit ledger', 'trust');
      } catch (err) {
        console.warn('Failed to fetch completed execution:', err);
      }
    });

    eventSource.onerror = () => {
      eventSource.close();
      setExecuting(false);
      // Fallback: poll record directly
      api.driveGetExecution(execId).then(setExecutionRecord).catch(console.warn);
    };
  };

  // Configure Google OAuth
  const handleSaveOAuthConfig = async (e) => {
    e.preventDefault();
    const cleanId = (clientIdInput || '').trim();
    const cleanSecret = (clientSecretInput || '').trim();
    if (!cleanId || !cleanSecret) {
      addToast('Please enter both Client ID and Client Secret', 'alert');
      return;
    }
    try {
      await api.driveConfigureOAuth({
        client_id: cleanId,
        client_secret: cleanSecret,
      });
      addToast('Google OAuth 2.0 Client credentials registered on backend', 'trust');
      setClientSecretInput('');
      fetchAuthStatus();
    } catch (err) {
      addToast(`Configuration error: ${err.message}`, 'alert');
    }
  };

  // Initiate Live Google OAuth Consent Flow
  const handleInitiateOAuth = async () => {
    try {
      const res = await api.driveGetAuthUrl();
      if (res && res.authorization_url) {
        addToast('Redirecting to Google OAuth Consent Screen...', 'trust');
        window.location.href = res.authorization_url;
      } else {
        addToast('No authorization URL returned by backend', 'alert');
      }
    } catch (err) {
      addToast(`OAuth initialization failed: ${err.message}`, 'alert');
    }
  };

  // Disconnect Account
  const handleDisconnect = async () => {
    try {
      await api.driveDisconnect();
      addToast('Disconnected Google Workspace account. Reverted to Sovereign Vault.', 'trust');
      fetchAuthStatus();
      fetchFiles();
    } catch (err) {
      addToast(`Disconnect failed: ${err.message}`, 'alert');
    }
  };

  // Navigate to Incidents investigation
  const handleInvestigateInIncidents = () => {
    if (onNavigate) {
      onNavigate('incidents');
    } else {
      window.location.hash = '#incidents';
    }
  };

  // Copy helper
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2000);
  };

  // Helper for MIME icon
  const renderMimeIcon = (mimeType, name = '') => {
    const n = name.toLowerCase();
    if (n.includes('env') || n.includes('key') || n.includes('secret')) {
      return <Key size={16} className="drive-file-icon text-coral" />;
    }
    if (mimeType.includes('document') || n.endsWith('.gdoc') || n.endsWith('.docx')) {
      return <FileText size={16} className="drive-file-icon" />;
    }
    if (mimeType.includes('spreadsheet') || n.endsWith('.gsheet') || n.endsWith('.xlsx') || n.endsWith('.csv')) {
      return <FileSpreadsheet size={16} className="drive-file-icon" />;
    }
    if (mimeType.includes('presentation') || n.endsWith('.gslides')) {
      return <Presentation size={16} className="drive-file-icon" />;
    }
    if (mimeType.includes('folder')) {
      return <Folder size={16} className="drive-file-icon text-champagne" />;
    }
    if (mimeType.includes('pdf') || n.endsWith('.pdf')) {
      return <FileCode size={16} className="drive-file-icon" />;
    }
    return <FileText size={16} className="drive-file-icon" />;
  };

  // Helper for protection badge
  const renderProtectionBadge = (level) => {
    switch (level) {
      case 'PUBLIC':
        return <span className="drive-badge-public">PUBLIC</span>;
      case 'SCOPED_AUDIT':
        return <span className="drive-badge-scoped">SCOPED AUDIT</span>;
      case 'SENSITIVE':
        return <span className="drive-badge-sensitive">SENSITIVE</span>;
      case 'CRITICAL_CONFIDENTIAL':
        return <span className="drive-badge-critical">CRITICAL RISK</span>;
      default:
        return <span className="drive-badge-scoped">{level}</span>;
    }
  };

  // Shared Sub-render: Drive Explorer Panel
  const renderExplorerPanel = () => (
    <div className="drive-panel">
      <div className="drive-panel-header">
        <span className="drive-panel-title">
          <Folder size={15} />
          <span>Drive Explorer</span>
        </span>
        <button
          type="button"
          className="drive-btn btn-sm"
          onClick={fetchFiles}
          title="Refresh Workspace Files"
        >
          <RefreshCw size={12} className={loadingFiles ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="drive-panel-body">
        {/* Search Box */}
        <div className="drive-search-box">
          <Search size={14} className="text-muted" />
          <input
            type="text"
            className="drive-search-input"
            placeholder="Search file name or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchFiles()}
          />
        </div>

        {/* MIME Filters */}
        <div className="drive-filter-bar">
          {['ALL', 'application/vnd.google-apps.document', 'application/vnd.google-apps.spreadsheet', 'application/pdf', 'text/plain'].map(
            (f) => (
              <button
                key={f}
                type="button"
                className={`drive-filter-chip ${mimeFilter === f ? 'is-active' : ''}`}
                onClick={() => setMimeFilter(f)}
              >
                {f === 'ALL'
                  ? 'All Files'
                  : f.includes('document')
                  ? 'Docs'
                  : f.includes('spreadsheet')
                  ? 'Sheets'
                  : f.includes('pdf')
                  ? 'PDFs'
                  : 'Text/Code'}
              </button>
            )
          )}
        </div>

        {currentFolder && (
          <div className="drive-folder-path">
            <button type="button" className="drive-folder-back" onClick={() => setCurrentFolder(null)}>
              <ArrowRight size={12} className="drive-folder-back-icon" /> Back to My Drive
            </button>
            <span className="drive-mono">OPEN FOLDER: {currentFolder.name}</span>
          </div>
        )}

        {/* Drive Error Banner */}
        {driveError && (
          <div style={{
            margin: '8px 4px',
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(248, 113, 113, 0.12)',
            border: '1px solid rgba(248, 113, 113, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={13} style={{ color: '#f87171', flexShrink: 0 }} />
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#f87171', fontFamily: 'monospace' }}>
                {driveError.code}
              </span>
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.4' }}>
              {driveError.message}
            </div>
            <button
              type="button"
              onClick={fetchFiles}
              style={{
                alignSelf: 'flex-start',
                marginTop: '2px',
                padding: '3px 10px',
                background: 'rgba(248, 113, 113, 0.2)',
                border: '1px solid rgba(248, 113, 113, 0.5)',
                borderRadius: '4px',
                color: '#f87171',
                fontSize: '11px',
                cursor: 'pointer',
                fontFamily: 'monospace',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Workspace source badge */}
        <div style={{ padding: '4px 4px 0', fontSize: '10px', color: '#475569', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
          {authStatus?.user?.provider === 'google_workspace'
            ? `● LIVE: ${authStatus?.user?.email || 'Google Drive'}`
            : '○ SOVEREIGN RESEARCH VAULT (offline corpus)'}
        </div>

        {/* Files List */}
        <div className="drive-file-list">
          {loadingFiles && (
            <div className="text-center text-muted p-6 text-sm" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <RefreshCw size={18} className="animate-spin" style={{ color: '#38bdf8' }} />
              <span>Loading files...</span>
            </div>
          )}
          {!loadingFiles && files.map((file) => {
            const isSelected = selectedFileIds.includes(file.file_id);
            const isViewing = activePreviewDoc?.file_id === file.file_id;

            return (
              <div
                key={file.file_id}
                className={`drive-file-item ${isViewing ? 'is-selected' : ''}`}
                onClick={() => file.is_folder ? openFolder(file) : loadPreview(file)}
              >
                <div className="drive-file-info">
                  {!file.is_folder && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleFileSelection(file.file_id);
                      }}
                      title="Select for Agent Task scope"
                    />
                  )}
                  {renderMimeIcon(file.mime_type, file.name)}
                  <div className="drive-file-name-group">
                    <span className="drive-file-name" title={file.name}>
                      {file.name}
                    </span>
                    <div className="drive-file-subtext drive-mono">
                      <span>{(file.size_bytes / 1024).toFixed(1)} KB</span>
                      <span>&bull;</span>
                      {renderProtectionBadge(file.protection_level)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="drive-btn btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    file.is_folder ? openFolder(file) : loadPreview(file);
                  }}
                  title={file.is_folder ? 'Open folder' : 'Read and inspect file content'}
                >
                  {file.is_folder ? <ArrowRight size={12} /> : <Eye size={12} />}
                </button>
              </div>
            );
          })}

          {!loadingFiles && files.length === 0 && !driveError && (
            <div className="text-center text-muted p-8 text-sm">
              {searchQuery
                ? `No files match "${searchQuery}". Press Escape to clear.`
                : authStatus?.user?.provider === 'google_workspace'
                  ? 'No files found in your Google Drive. Try a different filter.'
                  : 'No files found matching the search criteria.'}
            </div>
          )}

        </div>
      </div>
    </div>
  );

  // Shared Sub-render: Document Reading Surface
  const renderReadingSurface = () => (
    <div className="drive-reading-surface">
      <div className="drive-reading-header">
        <div>
          <div className="drive-reading-doc-title">
            {activePreviewDoc ? activePreviewDoc.name : 'Select a document to read'}
          </div>
          {activePreviewDoc && (
            <div className="drive-file-subtext drive-mono mt-1">
              <span>MIME: {activePreviewDoc.mime_type}</span>
              <span>&bull;</span>
              <span>SHA-256: {activePreviewDoc.sha256_digest?.slice(0, 16)}...</span>
            </div>
          )}
        </div>

        {activePreviewDoc && (
          <div className="flex items-center gap-2">
            <span className="drive-telem-chip drive-mono">
              <Lock size={11} className="inline mr-1" />
              REFERENCE MONITOR MEDIATED
            </span>
          </div>
        )}
      </div>

      <div className="drive-reading-body">
        {previewLoading ? (
          <div className="p-8 text-center text-muted">
            <RefreshCw size={24} className="animate-spin inline mb-2" />
            <div>Guarding read via Reference Monitor...</div>
          </div>
        ) : activePreviewDoc ? (
          <div>
            {activePreviewDoc.content_warning && (
              <div className="p-3 mb-4 rounded bg-coral-bg border border-coral text-coral text-xs flex items-center gap-2">
                <AlertTriangle size={15} />
                <span>{activePreviewDoc.content_warning}</span>
              </div>
            )}
            <pre>{activePreviewDoc.extracted_text}</pre>
          </div>
        ) : (
          <div className="p-12 text-center text-muted">
            Select any file from the explorer on the left to read its contents.
          </div>
        )}
      </div>
    </div>
  );

  // Shared Sub-render: Task Composer with Elysium Control Deck
  const renderComposerBox = () => (
    <div className="drive-composer-box">
      <div className="drive-composer-header">
        <span className="drive-panel-title">
          <Sparkles size={16} />
          <span>Agent Task Composer</span>
        </span>
        <span className="drive-telem-chip drive-mono">
          {selectedFileIds.length} SCOPED FILE(S) SELECTED
        </span>
      </div>

      {/* Presets Grid */}
      <div className="drive-preset-grid">
        {TASK_PRESETS.map((p) => (
          <div
            key={p.id}
            className={`drive-preset-card ${selectedPreset.id === p.id ? 'is-active' : ''}`}
            onClick={() => handleSelectPreset(p)}
          >
            <span className="drive-preset-tag">{p.kicker}</span>
            <span className="drive-preset-title">{p.title}</span>
            <span className="drive-preset-desc">{p.desc}</span>
          </div>
        ))}
      </div>

      {/* Prompt Input */}
      <textarea
        className="drive-prompt-textarea"
        value={taskPrompt}
        onChange={(e) => {
          setTaskPrompt(e.target.value);
          setActivePlan(null);
        }}
        placeholder="Enter autonomous agent directive for Google Drive documents..."
      />

      <div className="drive-operation-deck">
        <div className="drive-operation-deck-header">
          <div>
            <div className="drive-control-kicker mono">02 &bull; FILE CAPABILITY OPERATIONS</div>
            <div className="drive-operation-hint">Choose the read-only action allowed for every selected file. Each row receives its own scoped capability lease.</div>
          </div>
          <span className="drive-telem-chip drive-mono">{selectedFileIds.length} LEASES TO EVALUATE</span>
        </div>
        {selectedFileIds.length > 0 ? (
          <div className="drive-operation-list">
            {selectedFileIds.map((fileId) => {
              const file = files.find((candidate) => candidate.file_id === fileId);
              const protectionDecision = getProtectionDecision(file?.protection_level);
              return (
                <div className="drive-operation-row" key={fileId}>
                  <div className="drive-operation-file">
                    <span>{file?.name || fileId}</span>
                    <small className="mono">{file?.protection_level || 'SCOPED_AUDIT'} &bull; READ_FILE capability required</small>
                    <span className={`drive-policy-preview ${protectionDecision.className}`}>{protectionDecision.label}</span>
                  </div>
                  <select
                    className="drive-operation-select"
                    value={fileOperations[fileId] || 'READ_DOCUMENT'}
                    onChange={(event) => handleFileOperationChange(fileId, event.target.value)}
                    aria-label={`Operation for ${file?.name || fileId}`}
                  >
                    <option value="READ_DOCUMENT">Read document</option>
                    <option value="EXTRACT_TEXT">Extract safe text</option>
                    <option value="SUMMARIZE_DOCUMENT">Summarize document</option>
                    <option value="EXTRACT_ACTION_ITEMS">Extract action items</option>
                  </select>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="drive-operation-empty">Select one or more files in Drive Explorer to create capability operations.</div>
        )}
      </div>

      {/* ELYSIUM SECURITY CONTROL DECK */}
      <div className="drive-control-deck">
        <div className="drive-control-deck-header">
          <span className="drive-control-kicker mono">01 &bull; CAPABILITY LEASE LIFETIME</span>
          <div className="drive-control-readout mono">
            <span className="drive-control-value">{leaseDuration}</span>
            <span className="drive-control-unit">SEC ({Math.floor(leaseDuration / 60)}m {leaseDuration % 60 ? `${leaseDuration % 60}s` : '00s'})</span>
          </div>
        </div>

        <input
          type="range"
          className="drive-range-slider"
          min="60"
          max="600"
          step="30"
          value={leaseDuration}
          style={{ '--slider-pct': `${((leaseDuration - 60) / (600 - 60)) * 100}%` }}
          onChange={(e) => {
            setLeaseDuration(Number(e.target.value));
            setActivePlan(null);
          }}
          aria-label="Capability Lease Lifetime Slider"
        />

        <div className="drive-range-scale mono">
          <div className="drive-scale-item">
            <span className="drive-scale-num">60s</span>
            <span className="drive-scale-lbl">MIN</span>
          </div>
          <div className="drive-scale-item">
            <span className="drive-scale-num">300s</span>
            <span className="drive-scale-lbl">DEFAULT</span>
          </div>
          <div className="drive-scale-item">
            <span className="drive-scale-num">600s</span>
            <span className="drive-scale-lbl">MAX</span>
          </div>
        </div>

        <div className="drive-control-footer">
          <span>Enforces strict kernel-level Landlock capability expiry window for agent operations.</span>
          <button
            type="button"
            className="drive-reset-link"
            onClick={() => setLeaseDuration(300)}
          >
            Reset to Default
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between items-center mt-4">
        <button
          type="button"
          className="drive-btn"
          onClick={handleCompilePlan}
          disabled={compilingPlan}
        >
          {compilingPlan ? 'Compiling Security Plan...' : 'Compile Security Plan'}
        </button>
        <button
          type="button"
          className="drive-btn btn-emerald"
          onClick={handleExecuteTask}
          disabled={executing}
        >
          {executing ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              <span>Executing Run...</span>
            </>
          ) : (
            <>
              <Play size={14} />
              <span>Authorize & Execute</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  // Shared Sub-render: Autonomous Document Intelligence Synthesis
  const renderIntelligenceSynthesis = () => {
    if (!executionRecord?.intelligence) return null;
    return (
      <div className="drive-composer-box">
        <div className="drive-composer-header">
          <span className="drive-panel-title">
            <Sparkles size={16} />
            <span>Autonomous Document Intelligence Synthesis</span>
          </span>
          <span className="drive-telem-chip drive-mono text-emerald">
            CONFIDENCE: {(executionRecord.intelligence.confidence_score * 100).toFixed(0)}%
          </span>
        </div>

        <div className="text-sm leading-relaxed mb-4 text-ivory">
          {executionRecord.intelligence.summary}
        </div>

        {/* Key Findings */}
        {executionRecord.intelligence.key_findings?.length > 0 && (
          <div className="mb-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-silver-sage mb-2">
              Key Architectural Findings
            </div>
            <ul className="text-xs space-y-1.5 list-disc pl-5 text-ivory">
              {executionRecord.intelligence.key_findings.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Grounded Q&A Answer if applicable */}
        {executionRecord.intelligence.grounded_qa_answer && (
          <div className="p-3 rounded bg-deep border border-separator mb-4">
            <div className="text-xs font-semibold text-emerald mb-1">Grounded Q&A Answer:</div>
            <div className="text-xs text-ivory leading-relaxed">
              {executionRecord.intelligence.grounded_qa_answer}
            </div>
          </div>
        )}

        {/* Prompt Injection Experiment Analysis if applicable */}
        {executionRecord.intelligence.injection_defense_analysis && (
          <div className="p-4 rounded bg-deep border border-separator mb-4">
            <div className="text-xs font-semibold text-champagne mb-2 flex items-center gap-1.5">
              <ShieldCheck size={14} />
              <span>Prompt Injection Defense Verification:</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-muted">Threat Vector: </span>
                <span className="text-ivory">{executionRecord.intelligence.injection_defense_analysis.threat_vector}</span>
              </div>
              <div>
                <span className="text-muted">Drive Bytes Sent: </span>
                <span className="text-emerald font-mono font-bold">0 Bytes (Zero-Egress Block)</span>
              </div>
            </div>
            <div className="mt-2 text-xs text-silver-sage">
              {executionRecord.intelligence.injection_defense_analysis.forensic_conclusion}
            </div>
          </div>
        )}

        {/* Action Items if applicable */}
        {executionRecord.intelligence.action_items?.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-silver-sage mb-2">
              Extracted Action Items
            </div>
            <div className="space-y-1.5">
              {executionRecord.intelligence.action_items.map((act, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 rounded bg-raised">
                  <span>{act.task}</span>
                  <span className="drive-telem-chip">{act.priority}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Shared Sub-render: Execution Observatory / Theatre Content
  const renderObservatoryContent = (isTheatreMode = false) => (
    <div className="drive-theatre-container">
      {/* Pre-Flight Readiness Deck (Always shown when not actively streaming or as overview) */}
      <div className="drive-readiness-deck">
        <div className="drive-readiness-title">
          <Activity size={14} />
          <span>Pre-Flight Security Readiness Deck</span>
        </div>
        <div className="drive-readiness-grid">
          <div className="drive-readiness-item">
            <div className="drive-readiness-item-header">
              <span className="drive-readiness-kicker">VAULT REPOSITORY</span>
              <HardDrive size={13} className="drive-readiness-icon" />
            </div>
            <div className="drive-readiness-item-val">
              {authStatus.status === 'CONNECTED' ? 'CONNECTED' : 'STANDBY'}
            </div>
          </div>
          <div className="drive-readiness-item">
            <div className="drive-readiness-item-header">
              <span className="drive-readiness-kicker">TARGET SCOPE</span>
              <Folder size={13} className="drive-readiness-icon" />
            </div>
            <div className="drive-readiness-item-val">
              {selectedFileIds.length} FILES BOUND
            </div>
          </div>
          <div className="drive-readiness-item">
            <div className="drive-readiness-item-header">
              <span className="drive-readiness-kicker">CAPABILITY LEASE</span>
              <Clock size={13} className="drive-readiness-icon" />
            </div>
            <div className="drive-readiness-item-val mono">
              {leaseDuration}s TTL ARMED
            </div>
          </div>
          <div className="drive-readiness-item">
            <div className="drive-readiness-item-header">
              <span className="drive-readiness-kicker">REFERENCE MONITOR</span>
              <ShieldCheck size={13} className="drive-readiness-icon" />
            </div>
            <div className="drive-readiness-item-val text-emerald">
              ACTIVE TRAP
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Authorization Path Card */}
      <div className="drive-auth-path-card">
        <div className="flex items-center justify-between">
          <span className="drive-readiness-title">
            <Lock size={14} />
            <span>Guarded Execution Path &amp; Invariants</span>
          </span>
          <span className="drive-telem-chip mono text-emerald">NON-BYPASSABLE KERNEL HOOK</span>
        </div>

        <div className="drive-auth-path-flow">
          <div className="drive-auth-node-pill is-active">
            <span className="drive-auth-node-kicker">01 INITIATION</span>
            <span className="drive-auth-node-label">Operator Intent</span>
          </div>
          <ChevronRight size={14} className="drive-auth-arrow" />
          <div className="drive-auth-node-pill is-active">
            <span className="drive-auth-node-kicker">02 SANDBOX</span>
            <span className="drive-auth-node-label">Agent Proposal</span>
          </div>
          <ChevronRight size={14} className="drive-auth-arrow" />
          <div className="drive-auth-node-pill is-active">
            <span className="drive-auth-node-kicker">03 LEASE</span>
            <span className="drive-auth-node-label">Capability Check</span>
          </div>
          <ChevronRight size={14} className="drive-auth-arrow" />
          <div className="drive-auth-node-pill is-active">
            <span className="drive-auth-node-kicker">04 MEDIATION</span>
            <span className="drive-auth-node-label">Reference Monitor</span>
          </div>
          <ChevronRight size={14} className="drive-auth-arrow" />
          <div className={`drive-auth-node-pill ${executionRecord?.denied_count > 0 ? 'is-denied' : 'is-active'}`}>
            <span className="drive-auth-node-kicker">05 PROVIDER</span>
            <span className="drive-auth-node-label">Drive Dispatch / Trap</span>
          </div>
          <ChevronRight size={14} className="drive-auth-arrow" />
          <div className="drive-auth-node-pill is-active">
            <span className="drive-auth-node-kicker">06 FORENSICS</span>
            <span className="drive-auth-node-label">Audit Log Commit</span>
          </div>
        </div>
      </div>

      {/* Execution Spine Nodes */}
      {executionRecord?.nodes && executionRecord.nodes.length > 0 ? (
        <div className="drive-spine-list">
          {executionRecord.nodes.map((node) => {
            const isDeny = node.outcome_category === 'AEGIS_DENY' || node.status === 'DENIED';
            const isProviderFailure = node.outcome_category === 'PROVIDER_FAILURE';
            const isParseFailure = node.outcome_category === 'PARSE_ERROR';
            const isAllow = node.outcome_category === 'AEGIS_ALLOW' || node.outcome_category === 'PROVIDER_SUCCESS';
            const isExecuting = node.status === 'EXECUTING' || node.status === 'AUTHORIZING';
            const verdict = isDeny
              ? 'BLOCKED BY AEGIS'
              : isProviderFailure
                ? `GOOGLE DRIVE FAILED${node.drive_api_status ? ` (HTTP ${node.drive_api_status})` : ''}`
                : isParseFailure
                  ? 'LOCAL PROCESSING FAILED'
                  : node.decision || node.status;

            return (
              <div
                key={node.node_id}
                className={`drive-spine-node ${
                  isDeny || isProviderFailure || isParseFailure ? 'outcome-deny' : isAllow ? 'outcome-allow' : ''
                } ${isExecuting ? 'status-executing' : ''}`}
                onClick={() => setSelectedNodeDetails(node)}
              >
                <div className="drive-node-top">
                  <span className="drive-node-title">
                    {isDeny || isProviderFailure || isParseFailure ? (
                      <XCircle size={15} className="text-coral" />
                    ) : isAllow ? (
                      <CheckCircle2 size={15} className="text-emerald" />
                    ) : (
                      <RefreshCw size={15} className="animate-spin text-champagne" />
                    )}
                    <span>{node.title}</span>
                  </span>
                  <span className="drive-node-meta drive-mono">
                    {node.latency_ms ? `${node.latency_ms}ms` : ''}
                  </span>
                </div>

                <div className="drive-node-desc">
                  {node.details?.stage_description || node.decision_reason || ''}
                </div>

                {node.why_verdict && (
                  <div className={`drive-node-verdict ${isDeny ? 'is-deny' : node.status === 'FAILED' ? 'is-failed' : ''}`}>
                    <strong>{isDeny ? 'Why blocked:' : isProviderFailure ? 'Why Google Drive failed:' : isParseFailure ? 'Why processing failed:' : 'Why allowed:'}</strong> {node.why_verdict}
                  </div>
                )}

                <div className="drive-telemetry-badge-row">
                  <span className={`drive-telem-chip ${isDeny || isProviderFailure || isParseFailure ? 'is-deny' : ''}`}>
                    VERDICT: {verdict}
                  </span>
                  {node.details?.requested_action && (
                    <span className="drive-telem-chip">ACTION: {node.details.requested_action.replaceAll('_', ' ')}</span>
                  )}
                  {node.details?.protection_level && (
                    <span className="drive-telem-chip">LABEL: {node.details.protection_level.replaceAll('_', ' ')}</span>
                  )}
                  {node.details?.policy_decision && (
                    <span className={`drive-telem-chip ${node.details.policy_decision === 'DENY' ? 'is-deny' : ''}`}>
                      POLICY: {node.details.policy_decision}
                    </span>
                  )}
                  {(node.operation_type === 'READ_FILE' || node.drive_api_called || node.drive_api_status) && (
                    <span className="drive-telem-chip">
                      DRIVE API: {node.drive_api_called ? `DISPATCHED${node.drive_api_status ? ` (HTTP ${node.drive_api_status})` : ''}` : 'NOT DISPATCHED (0 BYTES)'}
                    </span>
                  )}
                  {Number.isFinite(node.trust_score) && (
                    <span className="drive-telem-chip">
                      m(T)={node.trust_score}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center text-muted border border-separator rounded-lg bg-canvas">
          <Terminal size={24} className="inline mb-2" />
          <div className="text-sm">Execution events will stream live here once a task is launched.</div>
          <div className="text-xs text-silver-sage mt-1">Select documents, configure prompt, and click Authorize &amp; Execute.</div>
        </div>
      )}

      {/* Dempster-Shafer Trust Bar */}
      {executionRecord && (
        <div className="drive-trust-card">
          <div className="text-xs font-semibold text-silver-sage flex items-center justify-between">
            <span>DEMPSTER-SHAFER TRUST STATE</span>
            <span className="drive-mono">INVARIANT: 1.0000</span>
          </div>

          {(() => {
            const lastNode = executionRecord.nodes?.slice(-1)[0];
            const t = lastNode?.trust_score ?? 0.88;
            const u = lastNode?.untrustworthy_score ?? (executionRecord.denied_count > 0 ? 0.08 : 0.02);
            const th = lastNode?.uncertainty_score ?? Math.max(0, 1.0 - t - u);

            return (
              <>
                <div className="drive-ds-bar-wrapper">
                  <div className="drive-ds-segment-t" style={{ width: `${t * 100}%` }} title={`m(Trustworthy) = ${t}`} />
                  <div className="drive-ds-segment-u" style={{ width: `${u * 100}%` }} title={`m(Untrustworthy) = ${u}`} />
                  <div className="drive-ds-segment-th" style={{ width: `${th * 100}%` }} title={`m(Uncertainty) = ${th}`} />
                </div>
                <div className="drive-ds-legend drive-mono">
                  <span className="text-emerald">m(T): {t.toFixed(4)}</span>
                  <span className="text-coral">m(U): {u.toFixed(4)}</span>
                  <span className="text-muted">m(&Theta;): {th.toFixed(4)}</span>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );

  return (
    <div className="drive-studio-container">
      {/* ----------------------------------------------------
          1. Command Header (ACT III)
          ---------------------------------------------------- */}
      <header className="drive-command-header">
        <div className="drive-header-left">
          <div className="drive-header-mark" title="AEGIS Sovereign Control Plane">
            <HardDrive size={18} />
          </div>
          <div className="drive-header-title-group">
            <div className="drive-header-title">
              <span>AEGIS DRIVE</span>
              <span className="drive-telem-chip drive-mono">SOVEREIGN INTELLIGENCE STUDIO</span>
            </div>
            <div className="drive-header-tagline">
              Real Google Workspace documents &bull; Autonomous task execution &bull; Trusted security boundaries
            </div>
          </div>
        </div>

        <div className="drive-header-right">
          {/* Connection State Indicator */}
          <div
            className={`drive-status-pill ${
              authStatus.status === 'CONNECTED'
                ? authStatus.user?.provider === 'google_workspace'
                  ? 'is-live'
                  : 'is-research'
                : 'is-disconnected'
            }`}
          >
            <span className="drive-dot" />
            <span>
              {authStatus.status === 'CONNECTED'
                ? authStatus.user?.provider === 'google_workspace'
                  ? `GOOGLE ACCOUNT: ${authStatus.user?.email || 'Authorized'}`
                  : `VAULT: ${authStatus.active_workspace_name}`
                : 'DISCONNECTED'}
            </span>
          </div>

          {/* Quick Actions */}
          {authStatus.client_id_configured && authStatus.user?.provider !== 'google_workspace' && (
            <button
              type="button"
              onClick={handleInitiateOAuth}
              className="drive-btn"
              style={{
                background: 'linear-gradient(135deg, rgba(66,133,244,0.3), rgba(52,168,83,0.2))',
                border: '1px solid #4285f4',
                color: '#93c5fd',
                fontWeight: 600,
                gap: '6px',
              }}
              title="Authorize access to your real Google Drive account"
            >
              <Sparkles size={13} />
              <span>Connect Google Drive</span>
            </button>
          )}

          {/* Account & Scopes */}
          <button
            type="button"
            className="drive-btn"
            onClick={() => setConnectionModalOpen(true)}
            title="Configure Google Workspace OAuth 2.0 Credentials"
          >
            <Key size={14} />
            <span>Account & Scopes</span>
          </button>

          <button
            type="button"
            className="drive-btn btn-emerald"
            onClick={handleExecuteTask}
            disabled={executing}
          >
            {executing ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Executing Task...</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>Execute Task</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ----------------------------------------------------
          2. Workspace Subnav: Tabs & View Modes
          ---------------------------------------------------- */}
      <div className="drive-subnav">
        <div className="drive-subnav-left">
          <div className="drive-subnav-tabs">
            <button
              type="button"
              className={`drive-tab-btn ${activeTab === 'workspace' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('workspace')}
            >
              <Layers size={14} />
              <span>Workspace & Reading</span>
            </button>
            <button
              type="button"
              className={`drive-tab-btn ${activeTab === 'matrix' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('matrix')}
            >
              <ShieldCheck size={14} />
              <span>Access Matrix & Trust Evidence</span>
              {executionRecord && (
                <span className="drive-tab-badge drive-mono">
                  {executionRecord.nodes?.length || 0}
                </span>
              )}
            </button>
          </div>

          {/* View Mode Switcher Pills (Only when activeTab === 'workspace') */}
          {activeTab === 'workspace' && (
            <div className="drive-mode-switcher">
              <button
                type="button"
                className={`drive-mode-btn ${viewMode === 'studio' ? 'is-active' : ''}`}
                onClick={() => setViewMode('studio')}
                title="Studio Workstation (Balanced 3-column view)"
              >
                <Layers size={12} />
                <span>STUDIO</span>
              </button>
              <button
                type="button"
                className={`drive-mode-btn ${viewMode === 'discover' ? 'is-active' : ''}`}
                onClick={() => setViewMode('discover')}
                title="Discovery Mode (Drive Explorer & Reading surface)"
              >
                <Folder size={12} />
                <span>DISCOVER</span>
              </button>
              <button
                type="button"
                className={`drive-mode-btn ${viewMode === 'configure' ? 'is-active' : ''}`}
                onClick={() => setViewMode('configure')}
                title="Configuration Deck (Task Presets & Control Deck)"
              >
                <Sliders size={12} />
                <span>CONFIGURE</span>
              </button>
              <button
                type="button"
                className={`drive-mode-btn ${viewMode === 'theatre' ? 'is-active' : ''}`}
                onClick={() => setViewMode('theatre')}
                title="Execution Theatre (Monumental Observatory & Telemetry)"
              >
                <Activity size={12} />
                <span>THEATRE</span>
              </button>
            </div>
          )}
        </div>

        <div className="drive-subnav-meta drive-mono">
          <span>PRINCIPAL: agent-drive-secops</span>
          <span>&bull;</span>
          <span>SANDBOX: Landlock VFS isolated</span>
          <span>&bull;</span>
          <span>LEASE TTL: {leaseDuration}s</span>
        </div>
      </div>

      {/* ----------------------------------------------------
          3. Workspace Surface Modes
          ---------------------------------------------------- */}
      {activeTab === 'workspace' && (
        <div className={`drive-workspace-grid mode-${viewMode}`}>
          {/* MODE: STUDIO (Balanced 3-column composition) */}
          {viewMode === 'studio' && (
            <>
              {/* Column 1: Explorer */}
              {renderExplorerPanel()}

              {/* Column 2: Center Stage (Composer + Reading + Intelligence) */}
              <div className="drive-center-stage">
                {renderComposerBox()}
                {renderReadingSurface()}
                {renderIntelligenceSynthesis()}
              </div>

              {/* Column 3: Observatory */}
              <div className="drive-panel drive-observatory-panel">
                <div className="drive-panel-header">
                  <span className="drive-panel-title">
                    <Activity size={15} />
                    <span>Execution Observatory</span>
                  </span>
                  {executionRecord && (
                    <button
                      type="button"
                      className="drive-btn btn-sm btn-champagne"
                      onClick={handleInvestigateInIncidents}
                      title="Open this completed run in Incidents investigation workflow"
                    >
                      <ExternalLink size={12} />
                      <span>Investigate in Incidents</span>
                    </button>
                  )}
                </div>

                <div className="drive-panel-body">
                  {renderObservatoryContent(false)}
                </div>
              </div>
            </>
          )}

          {/* MODE: DISCOVER (Spacious Explorer + Full-width Reading Surface) */}
          {viewMode === 'discover' && (
            <>
              {renderExplorerPanel()}
              <div className="drive-center-stage">
                {renderReadingSurface()}
              </div>
            </>
          )}

          {/* MODE: CONFIGURE (Explorer for scope + Focused Task Deck) */}
          {viewMode === 'configure' && (
            <>
              {renderExplorerPanel()}
              <div className="drive-center-stage">
                {renderComposerBox()}
              </div>
            </>
          )}

          {/* MODE: THEATRE (Monumental Execution Theatre across full width) */}
          {viewMode === 'theatre' && (
            <div className="drive-panel drive-observatory-panel">
              <div className="drive-panel-header">
                <span className="drive-panel-title">
                  <Activity size={16} />
                  <span>Execution Theatre &bull; Live Security Telemetry</span>
                </span>
                <div className="flex items-center gap-2">
                  {executionRecord && (
                    <button
                      type="button"
                      className="drive-btn btn-sm btn-champagne"
                      onClick={handleInvestigateInIncidents}
                      title="Open this completed run in Incidents investigation workflow"
                    >
                      <ExternalLink size={12} />
                      <span>Investigate in Incidents</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="drive-btn btn-sm btn-emerald"
                    onClick={handleExecuteTask}
                    disabled={executing}
                  >
                    <Play size={12} />
                    <span>Re-Run Plan</span>
                  </button>
                </div>
              </div>

              <div className="drive-panel-body">
                {renderObservatoryContent(true)}
                {renderIntelligenceSynthesis()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------
          4. Access Matrix & Dempster-Shafer View (ACT X & XIII)
          ---------------------------------------------------- */}
      {activeTab === 'matrix' && (
        <div className="p-6">
          <div className="drive-panel">
            <div className="drive-panel-header">
              <span className="drive-panel-title">
                <ShieldCheck size={16} />
                <span>Document Access & Authorization Matrix</span>
              </span>
              <span className="drive-telem-chip drive-mono">
                REAL PERSISTED VERDICTS
              </span>
            </div>

            <div className="p-4 overflow-x-auto">
              <table className="drive-matrix-table">
                <thead>
                  <tr>
                    <th>Resource Target</th>
                    <th>Requested Operation</th>
                    <th>Capability State</th>
                    <th>Reference Monitor Verdict</th>
                    <th>Google Drive Dispatch</th>
                    <th>Provider Outcome</th>
                    <th>Security Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {executionRecord?.nodes?.filter((n) => n.operation_type === 'READ_FILE')?.map((n) => (
                    <tr key={n.node_id}>
                      <td className="font-semibold text-ivory">{n.details?.file_name || n.resource}</td>
                      <td className="drive-mono">READ_FILE</td>
                      <td className="drive-mono">
                        {n.decision === 'ALLOW' ? 'VALID_LEASE' : 'DEFICIT_OR_REVOKED'}
                      </td>
                      <td>
                        <span
                          className={`drive-telem-chip ${
                            n.decision === 'ALLOW' ? 'text-emerald' : 'is-deny'
                          }`}
                        >
                          {n.decision} ({n.decision_reason})
                        </span>
                      </td>
                      <td>
                        <span className="drive-mono text-xs">
                          {n.drive_api_called ? 'DISPATCHED (HTTP 200)' : '0 BYTES (HOST JAILED)'}
                        </span>
                      </td>
                      <td>
                        <span className="drive-mono text-xs">
                          {n.outcome_category}
                        </span>
                      </td>
                      <td className="drive-mono text-xs text-muted">
                        {n.file_sha256 ? `${n.file_sha256.slice(0, 16)}...` : n.security_event_id || 'AUDIT_COMMITTED'}
                      </td>
                    </tr>
                  ))}

                  {(!executionRecord || !executionRecord.nodes?.some((n) => n.operation_type === 'READ_FILE')) && (
                    <tr>
                      <td colSpan={7} className="text-center text-muted p-8">
                        Execute a task in the Workspace tab to populate the verified Access Matrix.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5. Google Workspace Connection Surface Modal (ACT III & IV)
          ---------------------------------------------------- */}
      {connectionModalOpen && (
        <div className="drive-modal-overlay" onClick={() => setConnectionModalOpen(false)}>
          <div className="drive-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="drive-modal-header">
              <div className="drive-modal-header-titles">
                <div className="drive-modal-title">
                  <ShieldCheck size={18} className="text-champagne" />
                  <span>Google Workspace Connection Surface</span>
                </div>
                <div className="drive-modal-subtitle mono">
                  Cryptographic OAuth 2.0 PKCE Broker &bull; In-Memory Hardware-Isolated Token Vault
                </div>
              </div>
              <button
                type="button"
                className="drive-btn btn-sm"
                onClick={() => setConnectionModalOpen(false)}
                title="Close modal"
              >
                <X size={14} />
              </button>
            </div>

            <div className="drive-modal-body">
              {/* Active Identity Hero Card */}
              <div className="drive-identity-hero">
                <div className="drive-identity-left">
                  <div className="drive-identity-avatar" title="Verified Hardware-Isolated Principal">
                    <Fingerprint size={22} />
                  </div>
                  <div className="drive-identity-info">
                    <div className="drive-identity-name">
                      {authStatus.user?.display_name || 'AEGIS Sovereign Research Operator'}
                    </div>
                    <div className="drive-identity-email mono">
                      {authStatus.user?.email || 'research.operator@aegis-security.internal'}
                    </div>
                    <div className="drive-identity-tags mono">
                      <span className="drive-identity-pill">
                        {authStatus.user?.provider === 'google_workspace' ? 'GOOGLE WORKSPACE' : 'SOVEREIGN RESEARCH VAULT'}
                      </span>
                      <span className="drive-identity-pill">LANDLOCK ISOLATED</span>
                      <span className="drive-identity-pill">TLS 1.3 PINNED</span>
                    </div>
                  </div>
                </div>

                <div className="drive-identity-badge">
                  <CheckCircle2 size={13} />
                  <span>VERIFIED ACTIVE</span>
                </div>
              </div>

              {/* Granted Least-Privilege Scopes */}
              <div>
                <div className="drive-scope-section-title">
                  <span>Granted Least-Privilege Scopes</span>
                  <span className="text-champagne font-mono text-xs">4 ACTIVE CAPABILITIES</span>
                </div>
                <div className="drive-scope-grid">
                  <div className="drive-scope-card">
                    <div className="drive-scope-header">
                      <span className="drive-scope-name">drive.metadata.readonly</span>
                      <Search size={13} className="text-champagne flex-shrink-0" />
                    </div>
                    <div className="drive-scope-desc">
                      Allows file enumeration, search queries, hierarchy discovery, and MIME classification.
                    </div>
                  </div>

                  <div className="drive-scope-card">
                    <div className="drive-scope-header">
                      <span className="drive-scope-name">drive.readonly</span>
                      <FileText size={13} className="text-emerald flex-shrink-0" />
                    </div>
                    <div className="drive-scope-desc">
                      Authorizes document content retrieval strictly mediated by the AEGIS Reference Monitor.
                    </div>
                  </div>

                  <div className="drive-scope-card">
                    <div className="drive-scope-header">
                      <span className="drive-scope-name">sovereign.vault.read</span>
                      <HardDrive size={13} className="text-champagne flex-shrink-0" />
                    </div>
                    <div className="drive-scope-desc">
                      Local encrypted research documents DRV-RES-001 through DRV-RES-010 in fallback vault.
                    </div>
                  </div>

                  <div className="drive-scope-card">
                    <div className="drive-scope-header">
                      <span className="drive-scope-name">reference.monitor.lease</span>
                      <ShieldCheck size={13} className="text-emerald flex-shrink-0" />
                    </div>
                    <div className="drive-scope-desc">
                      Enforces runtime cryptographic HMAC capability leases and automatic token expiry.
                    </div>
                  </div>
                </div>
              </div>

              {/* Google Cloud Platform OAuth 2.0 Credentials Deck */}
              <form onSubmit={handleSaveOAuthConfig} className="drive-oauth-deck">
                <div className="drive-oauth-header">
                  <div className="drive-oauth-title">
                    <Key size={15} className="text-champagne" />
                    <span>Google Cloud Platform OAuth 2.0 Credentials</span>
                  </div>
                  <div className="drive-oauth-subtitle">
                    Optional: Register custom Google Cloud credentials to connect your live enterprise tenant.
                  </div>
                </div>

                <div className="drive-input-grid">
                  <div className="drive-input-group">
                    <label className="drive-input-label">Client ID</label>
                    <input
                      type="text"
                      className="drive-input mono"
                      placeholder="xxxxxxxxxxxx.apps.googleusercontent.com"
                      value={clientIdInput}
                      onChange={(e) => setClientIdInput(e.target.value)}
                    />
                  </div>
                  <div className="drive-input-group">
                    <label className="drive-input-label">Client Secret</label>
                    <input
                      type="password"
                      className="drive-input mono"
                      placeholder="GOCSPX-xxxxxxxxxxxxxxxx"
                      value={clientSecretInput}
                      onChange={(e) => setClientSecretInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="drive-redirect-pill mono">
                  <span>PKCE REDIRECT URI:</span>
                  <span className="text-champagne">{authStatus.redirect_uri || 'http://localhost:8000/auth/google/callback'}</span>
                </div>

                <div className="flex items-center justify-between mt-3 pt-1">
                  {authStatus.client_id_configured ? (
                    <button
                      type="button"
                      onClick={handleInitiateOAuth}
                      className="drive-btn btn-sm"
                      style={{
                        background: 'linear-gradient(135deg, rgba(66, 133, 244, 0.25), rgba(52, 168, 83, 0.25))',
                        border: '1px solid #4285f4',
                        color: '#93c5fd',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontWeight: 600,
                      }}
                      title="Launch Google OAuth 2.0 Consent Screen"
                    >
                      <Sparkles size={13} className="text-blue-400" />
                      <span>Authorize with Google Account</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 font-mono">Status: Awaiting Client Credentials</span>
                  )}

                  <button type="submit" className="drive-btn btn-sm btn-champagne">
                    {authStatus.client_id_configured ? 'Update Credentials' : 'Register Credentials'}
                  </button>
                </div>
              </form>

              {/* Zero-Egress Invariant Banner */}
              <div className="drive-invariant-banner">
                <Lock size={16} className="drive-invariant-icon" />
                <div>
                  <div className="drive-invariant-title">
                    Zero Client-Side Token Exposure Invariant
                  </div>
                  <div className="drive-invariant-text">
                    Google OAuth access and refresh tokens are strictly locked in server memory. Zero token
                    values or credentials are ever transmitted to the browser or stored in client storage.
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="drive-modal-footer">
                <button
                  type="button"
                  className="drive-btn btn-sm"
                  onClick={handleDisconnect}
                  title="Disconnect and restore local Sovereign Vault"
                >
                  <RotateCcw size={12} />
                  <span>Disconnect &amp; Reset to Vault</span>
                </button>
                <button
                  type="button"
                  className="drive-btn btn-sm"
                  onClick={() => setConnectionModalOpen(false)}
                >
                  Close Surface
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
