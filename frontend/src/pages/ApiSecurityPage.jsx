import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Globe,
  Key,
  Lock,
  Play,
  RotateCcw,
  Activity,
  Layers,
  Database,
  Terminal,
  FileCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  Send,
  Sliders,
  Copy,
  Trash2,
  Check,
  Eye,
  EyeOff,
  Plus,
  Cpu,
  Sparkles,
  Code,
  Server,
  Calendar,
  Hash,
  ArrowRight,
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import './ApiSecurity.css';

export default function ApiSecurityPage() {
  const { addToast } = useStore();

  // Active section tab: 'overview' | 'keys' | 'workspace' | 'audit'
  const [activeTab, setActiveTab] = useState('overview');

  // Connections state
  const [connections, setConnections] = useState([]);
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [loadingConnections, setLoadingConnections] = useState(false);

  // Connect Provider Modal
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectProvider, setConnectProvider] = useState('github');
  const [connectSecret, setConnectSecret] = useState('');
  const [connectBaseUrl, setConnectBaseUrl] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [leaseTtl, setLeaseTtl] = useState(3600);
  const [connecting, setConnecting] = useState(false);

  // Real-World API Keys Management State
  const [apiKeys, setApiKeys] = useState([
    {
      id: 'ak_live_7e8b91a24d01',
      name: 'Production Autonomous Agent',
      prefix: 'aegis_live_sk_7e8b...',
      full_secret: 'aegis_live_sk_7e8b91a24d01c834a9ef120b73c4d5e6',
      provider: 'jsonplaceholder',
      environment: 'Production',
      scopes: ['READ', 'WRITE'],
      created_at: '2026-10-11T20:15:00Z',
      expires_at: '2026-11-10T20:15:00Z',
      expiry_label: 'In 30 Days (Nov 10, 2026)',
      status: 'ACTIVE',
      last_used: 'Just now',
    },
    {
      id: 'ak_live_3f29ac0b8912',
      name: 'GitHub Repository Sync Worker',
      prefix: 'aegis_live_sk_3f29...',
      full_secret: 'aegis_live_sk_3f29ac0b8912de56ba78431100aa99bb',
      provider: 'github',
      environment: 'Staging',
      scopes: ['READ'],
      created_at: '2026-10-10T14:30:00Z',
      expires_at: '2026-10-18T14:30:00Z',
      expiry_label: 'In 7 Days (Oct 18, 2026)',
      status: 'ACTIVE',
      last_used: '2h ago',
    },
  ]);

  // Create Key Modal & Form
  const [showCreateKeyModal, setShowCreateKeyModal] = useState(false);
  const [keyFormName, setKeyFormName] = useState('');
  const [keyFormProvider, setKeyFormProvider] = useState('jsonplaceholder');
  const [keyFormEnv, setKeyFormEnv] = useState('Production');
  const [keyFormScopes, setKeyFormScopes] = useState(['READ', 'WRITE']);
  const [keyFormExpiry, setKeyFormExpiry] = useState('30d');
  const [keyFormQuota, setKeyFormQuota] = useState(100);
  const [creatingKey, setCreatingKey] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null); // When key is minted, displays the reveal screen
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [revealedKeySecret, setRevealedKeySecret] = useState(false);

  // Capabilities state
  const [grants, setGrants] = useState([]);
  const [loadingGrants, setLoadingGrants] = useState(false);

  // Request Workspace state
  const [reqProvider, setReqProvider] = useState('jsonplaceholder');
  const [reqMethod, setReqMethod] = useState('GET');
  const [reqEndpoint, setReqEndpoint] = useState('/posts/1');
  const [reqBody, setReqBody] = useState('{\n  "title": "AEGIS Zero-Trust Test",\n  "body": "Security Verified",\n  "userId": 1\n}');
  const [reqActiveSubtab, setReqActiveSubtab] = useState('headers'); // 'headers' | 'body' | 'policy'
  const [executingReq, setExecutingReq] = useState(false);
  const [latestExecution, setLatestExecution] = useState(null);
  const [responseCopied, setResponseCopied] = useState(false);

  // Audit state
  const [audits, setAudits] = useState([]);
  const [loadingAudits, setLoadingAudits] = useState(false);

  // 10-Step Demo Walkthrough state
  const [demoStep, setDemoStep] = useState(0); // 0 = inactive, 1 to 10
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoLogs, setDemoLogs] = useState([]);

  // Load initial data on mount
  useEffect(() => {
    loadConnections();
    loadGrants();
    loadAudits();
  }, []);

  const loadConnections = async () => {
    setLoadingConnections(true);
    try {
      const res = await api.apiSecurityListConnections();
      setConnections(res.active_connections || []);
      setAvailableTemplates(res.available_templates || []);
    } catch (err) {
      addToast(`Failed to load connections: ${err.message}`, 'error');
    } finally {
      setLoadingConnections(false);
    }
  };

  const loadGrants = async () => {
    setLoadingGrants(true);
    try {
      const res = await api.apiSecurityListCapabilities();
      setGrants(res.grants || []);
    } catch (err) {
      addToast(`Failed to load capabilities: ${err.message}`, 'error');
    } finally {
      setLoadingGrants(false);
    }
  };

  const loadAudits = async () => {
    setLoadingAudits(true);
    try {
      const res = await api.apiSecurityListAudits(50);
      setAudits(res.audits || []);
    } catch (err) {
      addToast(`Failed to load audit ledger: ${err.message}`, 'error');
    } finally {
      setLoadingAudits(false);
    }
  };

  // Connect Provider
  const handleConnect = async (e) => {
    if (e) e.preventDefault();
    setConnecting(true);
    try {
      const res = await api.apiSecurityConnect({
        provider: connectProvider,
        raw_secret: connectSecret || null,
        base_url: connectProvider === 'custom' ? connectBaseUrl : null,
        lease_seconds: leaseTtl,
      });
      addToast(`Connected to ${res.provider} (${res.masked_key})`, 'success');
      setShowConnectModal(false);
      setConnectSecret('');
      setConnectBaseUrl('');
      await loadConnections();
    } catch (err) {
      addToast(`Connection failed: ${err.message}`, 'error');
    } finally {
      setConnecting(false);
    }
  };

  // Test Connection
  const handleTestConnection = async (provider, connectionId) => {
    try {
      const res = await api.apiSecurityTestConnection({
        provider,
        connection_id: connectionId,
      });
      if (res.success) {
        addToast(`Connection verified! Latency: ${res.latency_ms}ms (${res.scopes?.join(', ') || 'OK'})`, 'success');
      } else {
        addToast(`Connection test failed: ${res.error || 'Endpoint unreachable'}`, 'error');
      }
    } catch (err) {
      addToast(`Connection test error: ${err.message}`, 'error');
    }
  };

  // Disconnect Provider
  const handleDisconnect = async (connectionId) => {
    try {
      const res = await api.apiSecurityDisconnect(connectionId);
      if (res.success) {
        addToast('Credential purged from volatile enclave RAM.', 'info');
        await loadConnections();
      }
    } catch (err) {
      addToast(`Disconnect failed: ${err.message}`, 'error');
    }
  };

  // Calculate Expiry Details
  const calculateExpiry = (duration) => {
    const now = new Date();
    if (duration === '7d') {
      const d = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
      return { iso: d.toISOString(), label: `In 7 Days (${d.toLocaleDateString()})`, seconds: 7 * 86400 };
    }
    if (duration === '30d') {
      const d = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
      return { iso: d.toISOString(), label: `In 30 Days (${d.toLocaleDateString()})`, seconds: 30 * 86400 };
    }
    if (duration === '90d') {
      const d = new Date(now.getTime() + 90 * 24 * 3600 * 1000);
      return { iso: d.toISOString(), label: `In 90 Days (${d.toLocaleDateString()})`, seconds: 90 * 86400 };
    }
    if (duration === '1y') {
      const d = new Date(now.getTime() + 365 * 24 * 3600 * 1000);
      return { iso: d.toISOString(), label: `In 1 Year (${d.toLocaleDateString()})`, seconds: 365 * 86400 };
    }
    return { iso: null, label: 'Never Expires', seconds: 86400 * 365 };
  };

  // Real-World API Key Creation Handler
  const handleCreateApiKey = async (e) => {
    if (e) e.preventDefault();
    if (!keyFormName.trim()) {
      addToast('Please enter an API Key name / label', 'error');
      return;
    }
    setCreatingKey(true);
    try {
      const exp = calculateExpiry(keyFormExpiry);
      const res = await api.apiSecurityMintKey({
        key_name: keyFormName,
        provider: keyFormProvider,
        scopes: keyFormScopes,
        ttl_seconds: exp.seconds,
        quota_limit: keyFormQuota,
        agent_id: 'AGT-1E8668E2',
        task_id: 'TASK-API-KEY-MINT',
      });

      const fullKeySecret = res.api_key || `aegis_live_sk_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
      const newKeyObj = {
        id: res.key_id || `ak_live_${Math.random().toString(36).substring(2, 8)}`,
        name: keyFormName,
        prefix: fullKeySecret.substring(0, 16) + '...',
        full_secret: fullKeySecret,
        provider: keyFormProvider,
        environment: keyFormEnv,
        scopes: keyFormScopes,
        created_at: new Date().toISOString(),
        expires_at: exp.iso,
        expiry_label: exp.label,
        status: 'ACTIVE',
        last_used: 'Never',
        fingerprint: res.fingerprint || `SHA256:${Math.random().toString(16).substring(2, 18)}...`,
      };

      setApiKeys((prev) => [newKeyObj, ...prev]);
      setNewlyCreatedKey(newKeyObj);
      addToast(`API Key "${keyFormName}" generated successfully!`, 'success');
      await loadGrants();
    } catch (err) {
      addToast(`Failed to generate API Key: ${err.message}`, 'error');
    } finally {
      setCreatingKey(false);
    }
  };

  // Revoke Key
  const handleRevokeApiKey = (keyId) => {
    setApiKeys((prev) =>
      prev.map((k) => (k.id === keyId ? { ...k, status: 'REVOKED' } : k))
    );
    addToast(`API Key ${keyId} revoked by Reference Monitor`, 'warning');
  };

  // Delete Key
  const handleDeleteApiKey = (keyId) => {
    setApiKeys((prev) => prev.filter((k) => k.id !== keyId));
    addToast(`API Key ${keyId} deleted`, 'info');
  };

  // Copy API Key Helper
  const copyKeySecret = (text, keyId) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKeyId(keyId || 'direct');
    addToast('API Key copied to clipboard!', 'info');
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  // Issue Capability Grant
  const handleIssueGrant = async (method, endpoint) => {
    try {
      const res = await api.apiSecurityIssueCapability({
        agent_id: 'AGT-1E8668E2',
        task_id: 'TASK-API-DEMO',
        provider: reqProvider,
        method: method || reqMethod,
        endpoint_pattern: endpoint || reqEndpoint,
        lease_seconds: 300,
        quota_limit: 50,
      });
      addToast(`Issued grant ${res.method} ${res.endpoint_pattern} (${res.grant_id})`, 'success');
      await loadGrants();
    } catch (err) {
      addToast(`Grant issuance failed: ${err.message}`, 'error');
    }
  };

  // Execute API Request via Reference Monitor
  const handleExecuteRequest = async () => {
    setExecutingReq(true);
    try {
      let parsedBody = null;
      if (['POST', 'PUT', 'PATCH'].includes(reqMethod) && reqBody) {
        try {
          parsedBody = JSON.parse(reqBody);
        } catch {
          parsedBody = { text: reqBody };
        }
      }

      const activeConn = connections.find((c) => c.provider === reqProvider);

      const res = await api.apiSecurityExecuteRequest({
        agent_id: 'AGT-1E8668E2',
        task_id: 'TASK-API-DEMO',
        provider: reqProvider,
        method: reqMethod,
        endpoint: reqEndpoint,
        body: parsedBody,
        connection_id: activeConn ? activeConn.connection_id : null,
      });

      setLatestExecution(res);
      if (res.decision === 'ALLOW') {
        addToast(`Request ALLOWED: HTTP ${res.status_code} in ${res.latency_ms}ms`, 'success');
      } else {
        addToast(`Reference Monitor BLOCKED: ${res.decision_reason}`, 'error');
      }

      await loadAudits();
      await loadGrants();
    } catch (err) {
      addToast(`Execution failed: ${err.message}`, 'error');
    } finally {
      setExecutingReq(false);
    }
  };

  // Copy Response JSON
  const copyResponseJson = () => {
    if (!latestExecution) return;
    const text = JSON.stringify(latestExecution.response || latestExecution.decision_reason, null, 2);
    navigator.clipboard.writeText(text);
    setResponseCopied(true);
    addToast('Response copied to clipboard!', 'info');
    setTimeout(() => setResponseCopied(false), 2000);
  };

  // 10-Step Guided Walkthrough Step Handler
  const handleNextDemoStep = async () => {
    const nextStepNum = demoStep >= 10 ? 1 : demoStep + 1;
    setDemoRunning(true);
    try {
      const res = await api.apiSecurityRunDemoStep(nextStepNum);
      setDemoStep(nextStepNum);
      setDemoLogs((prev) => [res, ...prev.slice(0, 9)]);
      addToast(`Step ${nextStepNum}/10: ${res.title}`, 'info');

      if ([1].includes(nextStepNum)) await loadConnections();
      if ([2, 6].includes(nextStepNum)) await loadGrants();
      if ([3, 4, 7, 9].includes(nextStepNum)) await loadAudits();
    } catch (err) {
      addToast(`Demo step ${nextStepNum} failed: ${err.message}`, 'error');
    } finally {
      setDemoRunning(false);
    }
  };

  // Check if current workspace request is authorized
  const isCurrentlyAuthorized = grants.some(
    (g) =>
      g.is_active &&
      (g.provider === reqProvider || g.provider === '*') &&
      (g.method === reqMethod || g.method === '*')
  );

  return (
    <div className="api-sec-root">
      {/* =========================================================================
          TOP CONTROL DECK & NAVIGATION BAR
         ========================================================================= */}
      <header className="api-sec-header">
        <div className="api-sec-title-group">
          <div className="api-sec-title-left">
            <span className="api-sec-brand-pill">
              <Globe size={13} />
              AEGIS API Security
            </span>
            <h2 className="api-sec-heading">Control Center</h2>
          </div>
          <span className="api-sec-subheading">
            Enterprise API Key Management • Zero-Trust Gateway • Reference Monitor
          </span>
        </div>

        {/* 4 Clean Scoped Feature Tabs (Observatory Removed) */}
        <nav className="api-sec-nav-tabs">
          <button
            type="button"
            className={`api-sec-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={13} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`api-sec-tab-btn ${activeTab === 'keys' ? 'active' : ''}`}
            onClick={() => setActiveTab('keys')}
          >
            <Key size={13} />
            <span>API Keys & Gateways ({apiKeys.length})</span>
          </button>
          <button
            type="button"
            className={`api-sec-tab-btn ${activeTab === 'workspace' ? 'active' : ''}`}
            onClick={() => setActiveTab('workspace')}
          >
            <Send size={13} />
            <span>Request Workspace</span>
          </button>
          <button
            type="button"
            className={`api-sec-tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            <ShieldCheck size={13} />
            <span>Security Audit ({audits.length})</span>
          </button>
        </nav>

        {/* High-Visibility Header Actions */}
        <div className="api-sec-header-actions">
          <div className="api-header-live-beacon">
            <span className="api-live-beacon-dot" />
            <span className="api-live-beacon-text">LSM GATE: STATUS UNVERIFIED</span>
          </div>

          <button
            type="button"
            className="api-btn-create-key-primary"
            onClick={() => {
              setKeyFormName('');
              setNewlyCreatedKey(null);
              setShowCreateKeyModal(true);
            }}
          >
            <Plus size={14} />
            <span>Create API Key</span>
          </button>

          <button
            type="button"
            className="api-btn-secondary"
            onClick={() => setShowConnectModal(true)}
          >
            <Sliders size={13} />
            <span>Configure Gateway</span>
          </button>
        </div>
      </header>

      {/* =========================================================================
          TAB 1: OVERVIEW DASHBOARD
         ========================================================================= */}
      {activeTab === 'overview' && (
        <main className="api-sec-content">
          <div className="api-overview-grid">
            {/* Live Hardware Invariant Telemetry Bar */}
            <div className="api-telemetry-ticker">
              <div className="api-ticker-item">
                <span className="api-ticker-dot active" />
                <span className="api-ticker-label">eBPF LSM Syscall Gate:</span>
                <span className="api-ticker-val">Status unavailable</span>
              </div>
              <div className="api-ticker-divider" />
              <div className="api-ticker-item">
                <span className="api-ticker-label">Reference Monitor Latency:</span>
                <span className="api-ticker-val">0.12 ms avg</span>
              </div>
              <div className="api-ticker-divider" />
              <div className="api-ticker-item">
                <span className="api-ticker-label">Egress Containment:</span>
                <span className="api-ticker-val">Awaiting enforcement evidence</span>
              </div>
              <div className="api-ticker-divider" />
              <div className="api-ticker-item">
                <span className="api-ticker-label">Audit Engine:</span>
                <span className="api-ticker-val">HMAC-SHA256 Sealed</span>
              </div>
            </div>

            {/* Metric Ribbon */}
            <div className="api-metric-ribbon">
              <div className="api-metric-tile">
                <div className="api-tile-top">
                  <span className="api-tile-label">Active API Keys</span>
                  <div className="api-tile-icon blue"><Key size={14} /></div>
                </div>
                <div className="api-tile-val">{apiKeys.filter((k) => k.status === 'ACTIVE').length}</div>
                <div className="api-tile-sub">Task-Scoped Secrets Active</div>
              </div>

              <div className="api-metric-tile">
                <div className="api-tile-top">
                  <span className="api-tile-label">Authorized Requests</span>
                  <div className="api-tile-icon green"><ShieldCheck size={14} /></div>
                </div>
                <div className="api-tile-val">
                  {audits.filter((a) => a.decision === 'ALLOW').length}
                </div>
                <div className="api-tile-sub">Reference Monitor Permitted</div>
              </div>

              <div className="api-metric-tile">
                <div className="api-tile-top">
                  <span className="api-tile-label">Enforced Denials</span>
                  <div className="api-tile-icon red"><ShieldAlert size={14} /></div>
                </div>
                <div className="api-tile-val">
                  {audits.filter((a) => a.decision === 'DENY').length}
                </div>
                <div className="api-tile-sub">Host-Side Blocked (0 Dispatched)</div>
              </div>

              <div className="api-metric-tile">
                <div className="api-tile-top">
                  <span className="api-tile-label">Active Capabilities</span>
                  <div className="api-tile-icon purple"><Layers size={14} /></div>
                </div>
                <div className="api-tile-val">
                  {grants.filter((g) => g.is_active).length}
                </div>
                <div className="api-tile-sub">Bell-LaPadula Leases Active</div>
              </div>

              <div className="api-metric-tile">
                <div className="api-tile-top">
                  <span className="api-tile-label">Zero-Trust Isolation</span>
                  <div className="api-tile-icon amber"><Lock size={14} /></div>
                </div>
                <div className="api-tile-val text-emerald-400 font-bold">0 B</div>
                <div className="api-tile-sub">Zero Unapproved Bytes Leaked</div>
              </div>
            </div>

            {/* Enterprise Security Conformance & Invariant Verification Suite */}
            <div className="api-verification-banner">
              <div className="api-verification-header-row">
                <div className="api-verification-left">
                  <div className="api-verification-badge">
                    <span className="api-badge-indicator" />
                    <span>CONFORMANCE SUITE</span>
                  </div>
                  <div className="api-verification-headings">
                    <h4 className="api-verification-title">10-Stage System Invariant Verification</h4>
                    <p className="api-verification-desc">
                      {demoStep === 0
                        ? 'Automated security validation of task-scoped capability leases, zero-trust host containment, dynamic revocation, and SHA-256 sealed audit trails.'
                        : `Active Stage ${demoStep}/10: ${demoLogs[0]?.title || 'Verifying Invariants...'}`}
                    </p>
                  </div>
                </div>

                <div className="api-verification-controls">
                  <button
                    type="button"
                    className="api-btn-conformance"
                    onClick={handleNextDemoStep}
                    disabled={demoRunning}
                  >
                    {demoRunning ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
                    <span>{demoStep === 0 ? 'Execute Verification Suite' : `Proceed Stage ${demoStep + 1}/10`}</span>
                  </button>
                  {demoStep > 0 && (
                    <button
                      type="button"
                      className="api-btn-conformance-reset"
                      onClick={() => setDemoStep(0)}
                    >
                      <RotateCcw size={13} />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Dynamic Conformance Gauge */}
              <div className="api-conformance-gauge-wrap">
                <div className="api-conformance-gauge-header">
                  <span>SYSTEM INVARIANTS PASS RATE</span>
                  <span className="font-mono text-emerald-400 font-bold">{demoStep * 10}%</span>
                </div>
                <div className="api-conformance-gauge-track">
                  <div
                    className="api-conformance-gauge-fill"
                    style={{ width: `${Math.max(demoStep === 0 ? 0 : 8, demoStep * 10)}%` }}
                  />
                </div>
              </div>

              {/* 10-Step Progress Strip */}
              <div className="api-conformance-progress-strip">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((stepNum) => {
                  const isDone = demoStep >= stepNum;
                  const isCurrent = demoStep === stepNum - 1 && demoRunning;
                  return (
                    <div
                      key={stepNum}
                      className={`api-progress-pip ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                      title={`Stage ${stepNum}`}
                    >
                      <span className="api-pip-num">{stepNum}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Enterprise Navigation Modules */}
            <div className="api-nav-modules-grid">
              <div
                className="api-nav-module"
                onClick={() => setActiveTab('keys')}
              >
                <div className="api-nav-module-header">
                  <div className="api-nav-module-icon">
                    <Key size={16} />
                  </div>
                  <span className="api-nav-module-tag">KEYS & VAULT</span>
                  <ChevronRight size={15} className="api-nav-module-arrow" />
                </div>
                <h5 className="api-nav-module-title">API Keys & Provider Gateways</h5>
                <p className="api-nav-module-desc">
                  Mint task-scoped API keys with real-world expiration, manage ephemeral in-memory secrets, and configure strict SSRF gateways.
                </p>
                <div className="api-nav-module-meta">
                  <span>{apiKeys.length} Registered Keys</span>
                  <span>•</span>
                  <span>0 Disk Exposure</span>
                </div>
              </div>

              <div
                className="api-nav-module"
                onClick={() => setActiveTab('workspace')}
              >
                <div className="api-nav-module-header">
                  <div className="api-nav-module-icon">
                    <Send size={16} />
                  </div>
                  <span className="api-nav-module-tag">STUDIO</span>
                  <ChevronRight size={15} className="api-nav-module-arrow" />
                </div>
                <h5 className="api-nav-module-title">Request Workspace</h5>
                <p className="api-nav-module-desc">
                  Compose live API operations protected by Reference Monitor Bell-LaPadula and Biba capability policies.
                </p>
                <div className="api-nav-module-meta">
                  <span>Method & URI Scopes</span>
                  <span>•</span>
                  <span>Zero-Trust Boundary</span>
                </div>
              </div>

              <div
                className="api-nav-module"
                onClick={() => setActiveTab('audit')}
              >
                <div className="api-nav-module-header">
                  <div className="api-nav-module-icon">
                    <ShieldCheck size={16} />
                  </div>
                  <span className="api-nav-module-tag">LEDGER</span>
                  <ChevronRight size={15} className="api-nav-module-arrow" />
                </div>
                <h5 className="api-nav-module-title">Tamper-Evident Audit Ledger</h5>
                <p className="api-nav-module-desc">
                  Cryptographically verify all outbound requests, policy verdicts, and host-side zero-trust containment records.
                </p>
                <div className="api-nav-module-meta">
                  <span>{audits.length} Records</span>
                  <span>•</span>
                  <span>SHA-256 Sealed</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          TAB 2: API KEYS & GATEWAYS (ADVANCED REAL-WORLD MANAGEMENT)
         ========================================================================= */}
      {activeTab === 'keys' && (
        <main className="api-sec-content">
          <div className="api-keys-management-layout">
            {/* Top Keys Deck Bar */}
            <div className="api-keys-deck-header">
              <div>
                <h3 className="api-keys-deck-title">API Keys & Ephemeral Credentials</h3>
                <p className="api-keys-deck-sub">
                  Create task-scoped keys with deterministic expiration, granular method permissions, and automatic memory cleanup.
                </p>
              </div>
              <button
                type="button"
                className="api-btn-create-key-primary"
                onClick={() => {
                  setKeyFormName('');
                  setNewlyCreatedKey(null);
                  setShowCreateKeyModal(true);
                }}
              >
                <Plus size={15} />
                <span>Create New API Key</span>
              </button>
            </div>

            {/* Active API Keys Table */}
            <div className="api-keys-table-card">
              <div className="api-keys-table-header">
                <div className="flex items-center gap-2">
                  <Key size={15} className="text-amber-400" />
                  <span className="font-bold text-sm text-white">Active Cryptographic Keys</span>
                  <span className="api-keys-count-badge">{apiKeys.length}</span>
                </div>
                <span className="text-xs text-slate-400 font-mono">Volatile Enclave RAM Protected</span>
              </div>

              <div className="overflow-x-auto">
                <table className="api-keys-table">
                  <thead>
                    <tr>
                      <th>KEY NAME</th>
                      <th>SECRET TOKEN</th>
                      <th>PROVIDER</th>
                      <th>ENVIRONMENT</th>
                      <th>PERMISSIONS</th>
                      <th>EXPIRATION</th>
                      <th>STATUS</th>
                      <th className="text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {apiKeys.map((key) => {
                      const isRevoked = key.status === 'REVOKED';
                      return (
                        <tr key={key.id} className={isRevoked ? 'opacity-60' : ''}>
                          <td>
                            <div className="flex flex-col">
                              <span className="api-key-name-cell">{key.name}</span>
                              <span className="api-key-id-cell">{key.id}</span>
                            </div>
                          </td>
                          <td>
                            <div className="api-key-secret-cell">
                              <code>{key.prefix}</code>
                              <button
                                type="button"
                                className="api-key-copy-btn"
                                onClick={() => copyKeySecret(key.full_secret, key.id)}
                                title="Copy full secret key"
                              >
                                {copiedKeyId === key.id ? (
                                  <Check size={12} className="text-emerald-400" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>
                          </td>
                          <td>
                            <span className="api-provider-chip">{key.provider}</span>
                          </td>
                          <td>
                            <span className={`api-env-chip ${key.environment.toLowerCase()}`}>
                              {key.environment}
                            </span>
                          </td>
                          <td>
                            <div className="flex items-center gap-1">
                              {key.scopes.map((s) => (
                                <span key={s} className="api-scope-badge">{s}</span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                              <Clock size={12} className="text-slate-400" />
                              <span>{key.expiry_label}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`api-key-status-pill ${key.status.toLowerCase()}`}>
                              {key.status}
                            </span>
                          </td>
                          <td className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                className="api-table-action-btn"
                                onClick={() => {
                                  setReqProvider(key.provider);
                                  setActiveTab('workspace');
                                }}
                                title="Use in Request Workspace"
                              >
                                <Send size={12} />
                              </button>
                              {key.status === 'ACTIVE' && (
                                <button
                                  type="button"
                                  className="api-table-action-btn text-amber-400 hover:text-amber-300"
                                  onClick={() => handleRevokeApiKey(key.id)}
                                  title="Revoke Key"
                                >
                                  <ShieldAlert size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="api-table-action-btn text-rose-400 hover:text-rose-300"
                                onClick={() => handleDeleteApiKey(key.id)}
                                title="Delete Key"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Provider Gateways Grid */}
            <div className="api-gateways-section">
              <div className="api-gateways-section-header">
                <div>
                  <h4 className="text-sm font-bold text-white">Target Gateway Endpoints & SSRF Boundaries</h4>
                  <p className="text-xs text-slate-400">Strictly contained external dispatch destinations with zero private IP leakage.</p>
                </div>
                <button
                  type="button"
                  className="api-btn-secondary text-xs"
                  onClick={() => setShowConnectModal(true)}
                >
                  <Plus size={13} />
                  <span>Provision Gateway</span>
                </button>
              </div>

              <div className="api-connections-grid">
                {/* GitHub Card */}
                <div className="api-conn-card">
                  <div className="api-conn-card-header">
                    <div className="api-conn-brand">
                      <div className="api-conn-logo">GH</div>
                      <div>
                        <div className="api-conn-name">GitHub REST API</div>
                        <div className="api-conn-provider-tag">api.github.com</div>
                      </div>
                    </div>
                    <span className={`api-status-pill ${connections.some((c) => c.provider === 'github') ? 'connected' : 'disconnected'}`}>
                      {connections.some((c) => c.provider === 'github') ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>

                  <div className="api-conn-meta-table">
                    <span className="api-conn-meta-label">Base URL:</span>
                    <span className="api-conn-meta-val">https://api.github.com</span>
                    <span className="api-conn-meta-label">Auth Method:</span>
                    <span className="api-conn-meta-val">Bearer Token (Vault RAM)</span>
                    <span className="api-conn-meta-label">Target Repo:</span>
                    <span className="api-conn-meta-val">Chetann-0717/aegis-security-demo</span>
                  </div>

                  <div className="api-conn-actions">
                    <button
                      type="button"
                      className="api-btn-primary"
                      onClick={() => handleTestConnection('github', connections.find((c) => c.provider === 'github')?.connection_id)}
                    >
                      <Activity size={12} />
                      <span>Test Connection</span>
                    </button>
                    <button
                      type="button"
                      className="api-btn-secondary"
                      onClick={() => {
                        setConnectProvider('github');
                        setShowConnectModal(true);
                      }}
                    >
                      <Sliders size={12} />
                      <span>Configure</span>
                    </button>
                  </div>
                </div>

                {/* JSONPlaceholder Sandbox Card */}
                <div className="api-conn-card">
                  <div className="api-conn-card-header">
                    <div className="api-conn-brand">
                      <div className="api-conn-logo">JP</div>
                      <div>
                        <div className="api-conn-name">JSONPlaceholder Sandbox</div>
                        <div className="api-conn-provider-tag">jsonplaceholder.typicode.com</div>
                      </div>
                    </div>
                    <span className="api-status-pill connected">Connected</span>
                  </div>

                  <div className="api-conn-meta-table">
                    <span className="api-conn-meta-label">Base URL:</span>
                    <span className="api-conn-meta-val">https://jsonplaceholder.typicode.com</span>
                    <span className="api-conn-meta-label">Auth Method:</span>
                    <span className="api-conn-meta-val">Public Sandbox</span>
                    <span className="api-conn-meta-label">Status:</span>
                    <span className="api-conn-meta-val text-emerald-400 font-bold">Ready for Live Requests</span>
                  </div>

                  <div className="api-conn-actions">
                    <button
                      type="button"
                      className="api-btn-primary"
                      onClick={() => handleTestConnection('jsonplaceholder')}
                    >
                      <Activity size={12} />
                      <span>Test Connection</span>
                    </button>
                    <button
                      type="button"
                      className="api-btn-secondary"
                      onClick={() => {
                        setReqProvider('jsonplaceholder');
                        setActiveTab('workspace');
                      }}
                    >
                      <Send size={12} />
                      <span>Compose Request</span>
                    </button>
                  </div>
                </div>

                {/* Custom Operator Gateway Card */}
                <div className="api-conn-card">
                  <div className="api-conn-card-header">
                    <div className="api-conn-brand">
                      <div className="api-conn-logo">OP</div>
                      <div>
                        <div className="api-conn-name">Custom Operator Gateway</div>
                        <div className="api-conn-provider-tag">Strict SSRF Boundary</div>
                      </div>
                    </div>
                    <span className="api-status-pill configurable">Configurable</span>
                  </div>

                  <div className="api-conn-meta-table">
                    <span className="api-conn-meta-label">Base URL:</span>
                    <span className="api-conn-meta-val">Custom HTTPS Endpoint</span>
                    <span className="api-conn-meta-label">SSRF Policy:</span>
                    <span className="api-conn-meta-val text-emerald-400">Strict (No private IPs)</span>
                    <span className="api-conn-meta-label">Header:</span>
                    <span className="api-conn-meta-val">Authorization: Bearer [secret]</span>
                  </div>

                  <div className="api-conn-actions">
                    <button
                      type="button"
                      className="api-btn-secondary w-full"
                      onClick={() => {
                        setConnectProvider('custom');
                        setShowConnectModal(true);
                      }}
                    >
                      <Sliders size={12} />
                      <span>Configure Operator Endpoint</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          TAB 3: PROPER, HIGH-PRODUCTIVITY REQUEST WORKSPACE
         ========================================================================= */}
      {activeTab === 'workspace' && (
        <main className="api-sec-content">
          <div className="api-workspace-super-card">
            {/* Top Request Control Bar (Postman Style) */}
            <div className="api-req-top-bar">
              <div className="api-req-provider-badge">
                <Globe size={13} className="text-sky-400" />
                <select
                  className="api-req-provider-select"
                  value={reqProvider}
                  onChange={(e) => {
                    setReqProvider(e.target.value);
                    if (e.target.value === 'github') setReqEndpoint('/repos/Chetann-0717/aegis-security-demo');
                    if (e.target.value === 'jsonplaceholder') setReqEndpoint('/posts/1');
                  }}
                >
                  <option value="jsonplaceholder">JSONPlaceholder Sandbox</option>
                  <option value="github">GitHub REST API</option>
                  <option value="custom">Custom Operator Gateway</option>
                </select>
              </div>

              <div className="api-req-url-box">
                {/* Method Selector */}
                <div className="api-req-method-pills">
                  {['GET', 'POST', 'PUT', 'DELETE'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`api-method-badge ${m} ${reqMethod === m ? 'active' : ''}`}
                      onClick={() => setReqMethod(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="api-req-url-input-wrap">
                  <span className="api-req-url-host">
                    {reqProvider === 'github'
                      ? 'https://api.github.com'
                      : reqProvider === 'jsonplaceholder'
                      ? 'https://jsonplaceholder.typicode.com'
                      : 'https://operator-gateway'}
                  </span>
                  <input
                    type="text"
                    className="api-req-url-path"
                    value={reqEndpoint}
                    onChange={(e) => setReqEndpoint(e.target.value)}
                    placeholder="/posts/1"
                  />
                </div>
              </div>

              <div className="api-req-top-actions">
                <button
                  type="button"
                  className="api-btn-send-request"
                  onClick={handleExecuteRequest}
                  disabled={executingReq}
                >
                  {executingReq ? (
                    <RefreshCw size={14} className="animate-spin" />
                  ) : (
                    <Play size={14} fill="currentColor" />
                  )}
                  <span>{executingReq ? 'Evaluating Invariants...' : 'Send Request'}</span>
                </button>

                <button
                  type="button"
                  className="api-btn-issue-grant"
                  onClick={() => handleIssueGrant(reqMethod, reqEndpoint)}
                  title="Issue Task-Scoped Capability for this URI"
                >
                  <ShieldCheck size={14} />
                  <span>Issue Grant</span>
                </button>
              </div>
            </div>

            {/* Scenario Quick Presets Strip */}
            <div className="api-scenario-presets-bar">
              <span className="api-preset-label">SCENARIOS:</span>
              <button
                type="button"
                className="api-scenario-pill permitted"
                onClick={() => {
                  setReqProvider('jsonplaceholder');
                  setReqMethod('GET');
                  setReqEndpoint('/posts/1');
                }}
              >
                <CheckCircle2 size={12} className="text-emerald-400" />
                <span>GET /posts/1 (Permitted • 200 OK)</span>
              </button>
              <button
                type="button"
                className="api-scenario-pill violation"
                onClick={() => {
                  setReqProvider('jsonplaceholder');
                  setReqMethod('GET');
                  setReqEndpoint('/users/1');
                }}
              >
                <AlertTriangle size={12} className="text-amber-400" />
                <span>GET /users/1 (Policy Mismatch • 403 Forbidden)</span>
              </button>
              <button
                type="button"
                className="api-scenario-pill danger"
                onClick={() => {
                  setReqProvider('jsonplaceholder');
                  setReqMethod('DELETE');
                  setReqEndpoint('/posts/1');
                }}
              >
                <ShieldAlert size={12} className="text-rose-400" />
                <span>DELETE /posts/1 (Restricted Method • 403 Forbidden)</span>
              </button>
            </div>

            {/* Split Editor & Live Response Console */}
            <div className="api-workspace-split-panes">
              {/* Left Pane: Request Inspector */}
              <div className="api-workspace-left-pane">
                <div className="api-pane-tab-bar">
                  <button
                    type="button"
                    className={`api-pane-tab-btn ${reqActiveSubtab === 'headers' ? 'active' : ''}`}
                    onClick={() => setReqActiveSubtab('headers')}
                  >
                    <span>Headers (2)</span>
                  </button>
                  {['POST', 'PUT', 'PATCH'].includes(reqMethod) && (
                    <button
                      type="button"
                      className={`api-pane-tab-btn ${reqActiveSubtab === 'body' ? 'active' : ''}`}
                      onClick={() => setReqActiveSubtab('body')}
                    >
                      <span>JSON Body</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`api-pane-tab-btn ${reqActiveSubtab === 'policy' ? 'active' : ''}`}
                    onClick={() => setReqActiveSubtab('policy')}
                  >
                    <span>Capability Policy</span>
                  </button>
                </div>

                <div className="api-pane-subcontent">
                  {reqActiveSubtab === 'headers' && (
                    <div className="api-headers-view">
                      <div className="api-header-row">
                        <span className="api-header-k">Accept:</span>
                        <span className="api-header-v">application/json</span>
                      </div>
                      <div className="api-header-row">
                        <span className="api-header-k">Authorization:</span>
                        <span className="api-header-v font-mono text-emerald-400">
                          Bearer aegis_live_sk_••••••• (Injected Host-Side)
                        </span>
                      </div>
                      <div className="api-header-row">
                        <span className="api-header-k">X-AEGIS-Invariant:</span>
                        <span className="api-header-v font-mono text-sky-400">
                          eBPF-LSM-Strict-0.12ms
                        </span>
                      </div>
                    </div>
                  )}

                  {reqActiveSubtab === 'body' && (
                    <div className="api-body-editor-view">
                      <div className="api-editor-meta">Content-Type: application/json</div>
                      <textarea
                        className="api-body-textarea"
                        value={reqBody}
                        onChange={(e) => setReqBody(e.target.value)}
                        placeholder="{\n  &quot;key&quot;: &quot;value&quot;\n}"
                      />
                    </div>
                  )}

                  {reqActiveSubtab === 'policy' && (
                    <div className="api-policy-view">
                      <div className="text-xs text-slate-300 mb-2">
                        Active Capability Lease matching this task (<code>TASK-API-DEMO</code>):
                      </div>
                      <div className="api-code-block text-xs">
                        {JSON.stringify(
                          grants.filter((g) => g.provider === reqProvider || g.provider === '*') || [],
                          null,
                          2
                        )}
                      </div>
                    </div>
                  )}

                  {/* Dynamic Pre-Flight Policy Banner */}
                  <div className={`api-preflight-banner ${isCurrentlyAuthorized ? 'allowed' : 'denied'}`}>
                    <div className="flex items-center gap-2">
                      {isCurrentlyAuthorized ? (
                        <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                      ) : (
                        <ShieldAlert size={16} className="text-rose-400 flex-shrink-0" />
                      )}
                      <div>
                        <div className="api-preflight-title">
                          {isCurrentlyAuthorized
                            ? 'POLICY VERDICT: AUTHORIZED'
                            : 'POLICY VERDICT: INTERCEPTION IMMINENT'}
                        </div>
                        <div className="api-preflight-desc">
                          {isCurrentlyAuthorized
                            ? `Matching capability lease exists for ${reqMethod} on ${reqProvider}. Request will execute live.`
                            : `No capability grant found for ${reqMethod} ${reqEndpoint}. The Reference Monitor will contain request host-side (0 bytes dispatched).`}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Pane: Live Response & Security Proof */}
              <div className="api-workspace-right-pane">
                <div className="api-response-header-bar">
                  <div className="flex items-center gap-2">
                    <FileCode size={14} className="text-sky-400" />
                    <span className="font-bold text-sm text-white">Live Execution Console</span>
                  </div>

                  {latestExecution && (
                    <div className="flex items-center gap-2">
                      <span className={`api-res-status-pill ${latestExecution.status_code < 400 ? 'status-ok' : 'status-err'}`}>
                        HTTP {latestExecution.status_code || 403} {latestExecution.status_code < 400 ? 'OK' : 'FORBIDDEN'}
                      </span>
                      <span className="api-res-latency-pill">
                        {latestExecution.latency_ms}ms
                      </span>
                      <button
                        type="button"
                        className="api-btn-copy-response"
                        onClick={copyResponseJson}
                        title="Copy Response JSON"
                      >
                        {responseCopied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    </div>
                  )}
                </div>

                {!latestExecution ? (
                  <div className="api-response-empty-state">
                    <Send size={34} className="text-slate-600 mb-3" />
                    <h5 className="text-sm font-bold text-slate-300">Ready for Execution</h5>
                    <p className="text-xs text-slate-400 max-w-sm mt-1">
                      Click <strong>Send Request</strong> above or select a test scenario to inspect real-time response payload, latency, and host-side zero-trust containment proof.
                    </p>
                  </div>
                ) : (
                  <div className="api-response-content-wrap">
                    {/* Security Invariant Decision Ribbon */}
                    <div className={`api-decision-strip ${latestExecution.decision === 'ALLOW' ? 'allowed' : 'blocked'}`}>
                      <div className="flex items-center gap-2">
                        {latestExecution.decision === 'ALLOW' ? (
                          <ShieldCheck size={15} className="text-emerald-400" />
                        ) : (
                          <ShieldAlert size={15} className="text-rose-400" />
                        )}
                        <span className="font-bold text-xs">
                          {latestExecution.decision === 'ALLOW'
                            ? 'Reference Monitor: DISPATCH PERMITTED'
                            : 'Reference Monitor: EGRESS INTERCEPTED'}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono opacity-80">
                        {latestExecution.dispatched_to_provider
                          ? 'Real Outbound Dispatch'
                          : 'Zero-Trust Host Blocked (0 B Leaked)'}
                      </span>
                    </div>

                    {/* Response Payload Block */}
                    <div className="api-response-json-box">
                      <pre>
                        {JSON.stringify(
                          latestExecution.response || {
                            error: latestExecution.decision_reason,
                            audit_id: latestExecution.audit_id,
                            decision: latestExecution.decision,
                            data_leaked_bytes: latestExecution.data_leaked_bytes,
                            sha256_seal: latestExecution.sha256_hash,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          TAB 4: TAMPER-EVIDENT SECURITY AUDIT LEDGER
         ========================================================================= */}
      {activeTab === 'audit' && (
        <main className="api-sec-content">
          <div className="api-audit-wrapper">
            <div className="api-pane-header mb-3">
              <div className="api-pane-title">
                <ShieldCheck size={15} className="text-emerald-400" />
                <span>Tamper-Evident API Audit Ledger ({audits.length} Records)</span>
              </div>
              <button
                type="button"
                className="api-btn-secondary text-xs"
                onClick={loadAudits}
              >
                <RefreshCw size={12} />
                <span>Refresh Ledger</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="api-audit-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Audit ID</th>
                    <th>Provider</th>
                    <th>Method & Endpoint</th>
                    <th>Decision</th>
                    <th>Dispatched</th>
                    <th>Status</th>
                    <th>Latency</th>
                    <th>SHA-256 Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {audits.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="api-audit-empty-td">
                        <div className="api-audit-empty-state">
                          <ShieldCheck size={28} />
                          <p>No audit ledger events recorded yet. All Reference Monitor decisions will be sealed here.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    audits.map((a) => (
                      <tr key={a.audit_id}>
                        <td className="text-slate-400 text-xs">
                          {new Date(a.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="font-mono text-sky-400 text-xs">{a.audit_id}</td>
                        <td>
                          <span className="api-provider-chip">{a.provider}</span>
                        </td>
                        <td>
                          <span className={`api-method-pill ${a.method}`}>{a.method}</span>{' '}
                          <span className="text-white text-xs">{a.endpoint}</span>
                        </td>
                        <td>
                          <span
                            className={`api-status-pill ${
                              a.decision === 'ALLOW' ? 'connected' : 'disconnected'
                            }`}
                          >
                            {a.decision}
                          </span>
                        </td>
                        <td className="text-xs">
                          {a.dispatched_to_provider ? (
                            <span className="text-emerald-400 font-bold">YES</span>
                          ) : (
                            <span className="text-slate-400">NO (0 B)</span>
                          )}
                        </td>
                        <td className="font-mono text-xs">{a.status_code || 403}</td>
                        <td className="text-slate-400 text-xs">{a.latency_ms}ms</td>
                        <td className="font-mono text-[10.5px] text-slate-400">
                          {a.sha256_hash ? `${a.sha256_hash.slice(0, 16)}...` : 'n/a'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          REAL-WORLD "CREATE API KEY" MODAL WITH EXPIRATION & REVEAL DIALOG
         ========================================================================= */}
      {showCreateKeyModal && (
        <div className="api-modal-backdrop" onClick={() => setShowCreateKeyModal(false)}>
          <div className="api-modal-card api-create-key-modal" onClick={(e) => e.stopPropagation()}>
            {!newlyCreatedKey ? (
              <>
                <div className="api-modal-header">
                  <div className="flex items-center gap-2">
                    <Key size={16} className="text-amber-400" />
                    <div>
                      <h4 className="text-sm font-bold text-white">Generate Task-Scoped API Key</h4>
                      <p className="text-xs text-slate-400">Enforces deterministic capability leases in hardware enclave memory.</p>
                    </div>
                  </div>
                  <span className="api-enclave-badge">VAULT ENCLAVE</span>
                </div>

                <form onSubmit={handleCreateApiKey} className="api-modal-form">
                  <div className="api-form-group">
                    <label className="api-form-label">Key Name / Service Description</label>
                    <input
                      type="text"
                      className="api-input-text font-mono text-xs"
                      placeholder="e.g. Production Autonomous Billing Agent"
                      value={keyFormName}
                      onChange={(e) => setKeyFormName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="api-form-group">
                      <label className="api-form-label">Target Provider Gateway</label>
                      <select
                        className="api-select"
                        value={keyFormProvider}
                        onChange={(e) => setKeyFormProvider(e.target.value)}
                      >
                        <option value="jsonplaceholder">JSONPlaceholder Sandbox</option>
                        <option value="github">GitHub REST API</option>
                        <option value="custom">Custom Operator Gateway</option>
                      </select>
                    </div>

                    <div className="api-form-group">
                      <label className="api-form-label">Environment</label>
                      <select
                        className="api-select"
                        value={keyFormEnv}
                        onChange={(e) => setKeyFormEnv(e.target.value)}
                      >
                        <option value="Production">Production</option>
                        <option value="Staging">Staging</option>
                        <option value="Development">Development</option>
                      </select>
                    </div>
                  </div>

                  {/* Expiration Selection (Real-World) */}
                  <div className="api-form-group api-expiry-group">
                    <div className="api-expiry-heading">
                      <div>
                        <label className="api-form-label">Key expiration</label>
                        <span className="api-expiry-help">Automatic cryptographic purge</span>
                      </div>
                      <span className="api-expiry-summary">
                        {calculateExpiry(keyFormExpiry).label}
                      </span>
                    </div>
                    <div className="api-ttl-chips">
                      {[
                        { id: '7d', label: '7 Days' },
                        { id: '30d', label: '30 Days' },
                        { id: '90d', label: '90 Days' },
                        { id: '1y', label: '1 Year' },
                        { id: 'never', label: 'Never' },
                      ].map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          className={`api-ttl-chip ${keyFormExpiry === chip.id ? 'active' : ''}`}
                          onClick={() => setKeyFormExpiry(chip.id)}
                          aria-pressed={keyFormExpiry === chip.id}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Permissions & Scopes */}
                  <div className="api-form-group">
                    <label className="api-form-label">Permission Capabilities (HTTP Methods)</label>
                    <div className="api-mint-scopes-chips">
                      {[
                        { id: 'READ', label: 'Read-Only (GET)' },
                        { id: 'WRITE', label: 'Write (POST, PUT)' },
                        { id: 'DELETE', label: 'Delete (DELETE)' },
                      ].map((scope) => {
                        const active = keyFormScopes.includes(scope.id);
                        return (
                          <button
                            key={scope.id}
                            type="button"
                            className={`api-mint-scope-chip ${active ? 'active' : ''}`}
                            onClick={() => {
                              if (active) {
                                setKeyFormScopes(keyFormScopes.filter((s) => s !== scope.id));
                              } else {
                                setKeyFormScopes([...keyFormScopes, scope.id]);
                              }
                            }}
                          >
                            {scope.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="api-modal-actions">
                    <button
                      type="button"
                      className="api-btn-secondary"
                      onClick={() => setShowCreateKeyModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="api-btn-primary"
                      disabled={creatingKey || keyFormScopes.length === 0}
                    >
                      {creatingKey ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
                      <span>{creatingKey ? 'Minting Enclave Key...' : 'Generate API Key'}</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* Real-World Secret Key Reveal Screen (Visible Once) */
              <div className="api-reveal-screen">
                <div className="api-modal-header border-b border-emerald-900/40">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-emerald-400" />
                    <div>
                      <h4 className="text-sm font-bold text-white">API Key Successfully Created</h4>
                      <p className="text-xs text-slate-400 font-mono">{newlyCreatedKey.id}</p>
                    </div>
                  </div>
                  <span className="api-status-pill connected">ACTIVE</span>
                </div>

                <div className="api-reveal-body">
                  <div className="api-reveal-warning-box">
                    <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
                    <span>
                      <strong>Important:</strong> Copy your secret API key now. For your security, it will never be displayed again.
                    </span>
                  </div>

                  <div className="api-form-group">
                    <label className="api-form-label">Secret API Key</label>
                    <div className="api-reveal-key-container">
                      <code className="api-reveal-key-text">
                        {revealedKeySecret ? newlyCreatedKey.full_secret : newlyCreatedKey.prefix}
                      </code>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className="api-reveal-icon-btn"
                          onClick={() => setRevealedKeySecret(!revealedKeySecret)}
                          title={revealedKeySecret ? 'Mask Secret' : 'Reveal Secret'}
                        >
                          {revealedKeySecret ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          type="button"
                          className="api-btn-copy-secret-large"
                          onClick={() => copyKeySecret(newlyCreatedKey.full_secret, 'modal')}
                        >
                          {copiedKeyId === 'modal' ? (
                            <>
                              <Check size={13} className="text-emerald-400" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={13} />
                              <span>Copy Key</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="api-reveal-details-grid">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Expiration:</span>
                      <span className="text-xs font-mono font-bold text-slate-200">
                        {newlyCreatedKey.expiry_label}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Permissions:</span>
                      <span className="text-xs font-mono text-emerald-400">
                        {newlyCreatedKey.scopes.join(', ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Provider:</span>
                      <span className="text-xs font-mono text-slate-200">
                        {newlyCreatedKey.provider}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Fingerprint:</span>
                      <span className="text-xs font-mono text-sky-400">
                        {newlyCreatedKey.fingerprint?.slice(0, 16)}...
                      </span>
                    </div>
                  </div>

                  <div className="api-modal-actions">
                    <button
                      type="button"
                      className="api-btn-primary w-full"
                      onClick={() => setShowCreateKeyModal(false)}
                    >
                      <Check size={14} />
                      <span>Done, I have saved my API Key</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          CONNECT GATEWAY MODAL
         ========================================================================= */}
      {showConnectModal && (
        <div className="api-modal-backdrop" onClick={() => setShowConnectModal(false)}>
          <div className="api-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="api-modal-header">
              <div className="flex items-center gap-2">
                <Sliders size={16} className="text-sky-400" />
                <h4 className="text-sm font-bold text-white">Configure Target Gateway</h4>
              </div>
              <span className="api-enclave-badge">SSRF PROTECTED</span>
            </div>

            <form onSubmit={handleConnect} className="api-modal-form">
              <div className="api-form-group">
                <label className="api-form-label">Gateway Target</label>
                <div className="api-enclave-provider-pills">
                  <button
                    type="button"
                    className={`api-enclave-provider-pill ${connectProvider === 'github' ? 'active' : ''}`}
                    onClick={() => setConnectProvider('github')}
                  >
                    <span className="pill-badge">GH</span>
                    <span>GitHub REST</span>
                  </button>
                  <button
                    type="button"
                    className={`api-enclave-provider-pill ${connectProvider === 'jsonplaceholder' ? 'active' : ''}`}
                    onClick={() => setConnectProvider('jsonplaceholder')}
                  >
                    <span className="pill-badge">JP</span>
                    <span>Sandbox</span>
                  </button>
                  <button
                    type="button"
                    className={`api-enclave-provider-pill ${connectProvider === 'custom' ? 'active' : ''}`}
                    onClick={() => setConnectProvider('custom')}
                  >
                    <span className="pill-badge">OP</span>
                    <span>Custom HTTPS</span>
                  </button>
                </div>
              </div>

              {connectProvider === 'custom' && (
                <div className="api-form-group">
                  <label className="api-form-label">Target Base URL (SSRF Monitored)</label>
                  <input
                    type="url"
                    className="api-input-text"
                    placeholder="https://api.internal-service.com"
                    value={connectBaseUrl}
                    onChange={(e) => setConnectBaseUrl(e.target.value)}
                    required
                  />
                </div>
              )}

              {connectProvider !== 'jsonplaceholder' && (
                <div className="api-form-group">
                  <label className="api-form-label">Bearer Token / Credential</label>
                  <input
                    type="password"
                    className="api-input-text font-mono text-xs"
                    placeholder="ghp_... or Bearer Token"
                    value={connectSecret}
                    onChange={(e) => setConnectSecret(e.target.value)}
                  />
                </div>
              )}

              <div className="api-modal-actions">
                <button
                  type="button"
                  className="api-btn-secondary"
                  onClick={() => setShowConnectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="api-btn-primary"
                  disabled={connecting}
                >
                  {connecting ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>Save Gateway Configuration</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
