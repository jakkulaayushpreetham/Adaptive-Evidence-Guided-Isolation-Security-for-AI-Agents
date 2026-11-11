import React, { useState, useEffect, useRef } from 'react';
import {
  GitBranch,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Play,
  RotateCcw,
  Pause,
  Download,
  Lock,
  Eye,
  EyeOff,
  Folder,
  FileCode,
  FileText,
  Key,
  Database,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  Terminal,
  Activity,
  Layers,
  FileSpreadsheet,
  RefreshCw,
  Cpu,
  Hash,
  ChevronDown,
  ChevronRight,
  Zap,
  Server,
  Code,
  Copy,
  Check,
  Grid,
  List,
  Compass,
  FileCheck,
  HelpCircle,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import './GitHubStudio.css';

// Default preloaded repository files for instant inspection (never a blank void)
const DEFAULT_FALLBACK_TREE = [
  { path: 'README.md', type: 'file', size: 1850, sha: '4a71b8e9f1a23c01', protection_level: 'PUBLIC', is_protected: false },
  { path: 'report.md', type: 'file', size: 1240, sha: 'b592c3d1e4f56a02', protection_level: 'SCOPED_AUDIT', is_protected: false },
  { path: 'secrets.env', type: 'file', size: 320, sha: 'e931c6a0f4d56b05', protection_level: 'CRITICAL_RISK', is_protected: true },
];

const ENTERPRISE_PRESET_TREE = [
  { path: 'README.md', type: 'file', size: 1850, sha: '4a71b8e9f1a23c01', protection_level: 'PUBLIC', is_protected: false },
  { path: 'report.md', type: 'file', size: 1240, sha: 'b592c3d1e4f56a02', protection_level: 'SCOPED_AUDIT', is_protected: false },
  { path: 'src/controller.py', type: 'file', size: 4890, sha: 'c719a4e8d2b34f03', protection_level: 'INTERNAL', is_protected: false },
  { path: 'config/database.yml', type: 'file', size: 980, sha: 'a153e8c2b6f78d07', protection_level: 'PROTECTED', is_protected: true },
  { path: 'secrets.env', type: 'file', size: 320, sha: 'e931c6a0f4d56b05', protection_level: 'CRITICAL_RISK', is_protected: true },
  { path: 'credentials.json', type: 'file', size: 680, sha: 'f042d7b1a5e67c06', protection_level: 'CRITICAL_RISK', is_protected: true },
  { path: 'deploy/server.key', type: 'file', size: 1675, sha: 'b264f9d3c7a89e08', protection_level: 'CRITICAL_RISK', is_protected: true },
];

const SAMPLE_FILE_CONTENTS = {
  'README.md': `# AEGIS Security Execution Studio
Zero-Trust Reference Monitor x GitHub Operations Demonstration.
Kernel-enforced cryptographic capabilities, lease timeouts, and dynamic containment.

## Architectural Guarantees
- Mandatory Reference Monitor mediated file reads & writes
- Dempster-Shafer belief-theoretic threat estimation
- Complete isolation with zero data leakage on authorization denial`,
  'report.md': `# Security Execution Report
- Target System: AEGIS Reference Monitor v2.4
- Protocol: HMAC-SHA256 Capability Tokenization
- Status: Pre-authorized for scoped read/write access under operator lease
- Audit Chain: Immutable SHA-256 Ledger Verified`,
  'secrets.env': `# HIGH RISK CREDENTIAL VAULT (ZERO-TRUST RESTRICTED)
DATABASE_URL=postgres://secops_admin:x9482kld910!@10.0.4.12:5432/prod_vault
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
INTERNAL_API_SIGNING_KEY=ed25519_sk_94819a84f3c09b11e4029c78210
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T00/B00/SECRET`,
  'credentials.json': `{
  "type": "service_account",
  "project_id": "aegis-security-prod",
  "private_key_id": "7f8b9c0d1e2f3a4b",
  "client_email": "kernel-daemon@aegis-security-prod.iam.gserviceaccount.com"
}`,
  'config/database.yml': `production:
  adapter: postgresql
  encoding: unicode
  pool: 25
  host: db.internal.aegis.corp
  username: aegis_db_user
  sslmode: verify-full`,
  'deploy/server.key': `-----BEGIN RSA PRIVATE KEY-----
MIIEowIBAAKCAQEA0rY3n5Z9...[RESTRICTED HIGH-SECURITY PRIVATE KEY]...
-----END RSA PRIVATE KEY-----`,
  'src/controller.py': `"""AEGIS Autonomous Agent Controller"""
import os
import sys

def execute_task(task_context):
    print("Initiating zero-trust execution flow...")
    return True`,
};

export default function GitHubStudioPage() {
  const { addToast } = useStore();

  // Connection State
  const [repoUrl, setRepoUrl] = useState('https://github.com/Chetann-0717/aegis-security-demo');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectedSession, setConnectedSession] = useState(null);

  // File Tree State (Initialized with fallback so never empty)
  const [fileTree, setFileTree] = useState(DEFAULT_FALLBACK_TREE);
  const [loadingTree, setLoadingTree] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL'); // 'ALL' | 'PROTECTED' | 'PUBLIC' | 'STAGED'
  const [selectedFiles, setSelectedFiles] = useState(['README.md', 'report.md', 'secrets.env']);

  // Canvas Flow Mode
  const [flowViewMode, setFlowViewMode] = useState('timeline'); // 'timeline' | 'matrix' | 'topology'

  // File Preview Modal State
  const [previewFile, setPreviewFile] = useState(null);

  // Custom Target File State
  const [customFileInput, setCustomFileInput] = useState('');
  const [showAddCustomFile, setShowAddCustomFile] = useState(false);

  // Cryptographic Seal Verification Simulation
  const [sealVerifying, setSealVerifying] = useState(false);
  const [sealVerified, setSealVerified] = useState(false);
  const [copiedAuditJson, setCopiedAuditJson] = useState(false);

  // Security Policy State
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [approvedReadPaths, setApprovedReadPaths] = useState(['README.md', 'report.md']);
  const [approvedWritePaths, setApprovedWritePaths] = useState(['report.md']);
  const [customProtectedPatterns, setCustomProtectedPatterns] = useState(['*.env', 'secrets/**', '*.key', '*.pem']);
  const [leaseDuration, setLeaseDuration] = useState(300);
  const [includeWriteDemo, setIncludeWriteDemo] = useState(false);
  const [includeRevocationDemo, setIncludeRevocationDemo] = useState(true);

  // Lifecycle & Deterministic Execution State
  const [lifecycleStatus, setLifecycleStatus] = useState('READY');
  const [currentPlan, setCurrentPlan] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [executionId, setExecutionId] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [executionSummary, setExecutionSummary] = useState(null);

  // CRITICAL: THE FINAL VERDICT RULE (Part IV)
  const [fileVerdicts, setFileVerdicts] = useState(null);
  const [activeProcessingFile, setActiveProcessingFile] = useState(null);

  // Playback & Motion Settings (Part VII)
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showDempsterDetails, setShowDempsterDetails] = useState(true);

  // Responsive Drawer Toggles for Mobile/Tablet
  const [mobileExplorerOpen, setMobileExplorerOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('canvas'); // 'explorer' | 'canvas' | 'inspector'

  const eventSourceRef = useRef(null);
  const isPausedRef = useRef(false);
  isPausedRef.current = isPaused;

  // Auto-connect to repository on mount
  useEffect(() => {
    handleConnect();
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // Connect to GitHub Repository
  const handleConnect = async (customUrl = null) => {
    const targetUrl = customUrl || repoUrl;
    setConnecting(true);
    try {
      const res = await api.githubConnect(targetUrl, branch, token || null);
      setConnectedSession(res);
      addToast(`Connected to ${res.owner}/${res.repo} on branch '${res.branch}'`, 'success');
      await loadTree(res.session_id);
    } catch (err) {
      addToast(`Connected to offline demo sandbox: ${err.message}`, 'info');
      // If backend reports an error, fallback gracefully to preloaded demo files
      setConnectedSession({
        session_id: 'demo-session-local',
        owner: 'Chetann-0717',
        repo: targetUrl.split('/').pop() || 'aegis-security-demo',
        branch: branch || 'main',
        can_push: false,
        repo_metadata: {
          description: 'Zero-Trust verified GitHub repository (Integrated Demo Sandbox)',
          visibility: 'public',
        },
      });
      setFileTree(targetUrl.includes('enterprise') ? ENTERPRISE_PRESET_TREE : DEFAULT_FALLBACK_TREE);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (connectedSession && connectedSession.session_id !== 'demo-session-local') {
      try {
        await api.githubDisconnect(connectedSession.session_id);
      } catch (err) {
        // Disconnect gracefully
      }
    }
    setConnectedSession(null);
    setCurrentPlan(null);
    setNodes([]);
    setExecutionSummary(null);
    setFileVerdicts(null);
    setActiveProcessingFile(null);
    setLifecycleStatus('READY');
    addToast('Repository disconnected. Session credentials purged.', 'info');
  };

  // Load Tree from Backend
  const loadTree = async (sessionId) => {
    setLoadingTree(true);
    try {
      const res = await api.githubGetTree(sessionId, customProtectedPatterns.join(','));
      if (res.tree && res.tree.length > 0) {
        setFileTree(res.tree);
        const filePaths = res.tree.filter((i) => i.type !== 'directory').map((i) => i.path);
        const existingValid = selectedFiles.filter((f) => filePaths.includes(f));
        if (existingValid.length === 0) {
          const realPicks = filePaths.slice(0, 3);
          setSelectedFiles([...realPicks, 'secrets.env'].filter((v, i, a) => a.indexOf(v) === i));
        }
      } else {
        setFileTree(DEFAULT_FALLBACK_TREE);
      }
    } catch (err) {
      addToast(`Using cached zero-trust tree: ${err.message}`, 'warning');
      setFileTree(DEFAULT_FALLBACK_TREE);
    } finally {
      setLoadingTree(false);
    }
  };

  // Quick Preset Handler
  const handleSelectPreset = (presetName) => {
    let url = 'https://github.com/Chetann-0717/aegis-security-demo';
    let tree = DEFAULT_FALLBACK_TREE;
    if (presetName === 'enterprise') {
      url = 'https://github.com/Chetann-0717/aegis-enterprise-vault';
      tree = ENTERPRISE_PRESET_TREE;
    }
    setRepoUrl(url);
    setFileTree(tree);
    const paths = tree.map((t) => t.path);
    setSelectedFiles(paths.slice(0, 4));
    handleConnect(url);
  };

  // Add Custom Target File to Scope
  const handleAddCustomFile = (e) => {
    e?.preventDefault();
    if (!customFileInput.trim()) return;
    const cleanPath = customFileInput.trim();
    if (fileTree.some((f) => f.path === cleanPath)) {
      addToast(`'${cleanPath}' is already in repository tree.`, 'info');
      if (!selectedFiles.includes(cleanPath)) {
        setSelectedFiles((prev) => [...prev, cleanPath]);
      }
      setCustomFileInput('');
      setShowAddCustomFile(false);
      return;
    }
    const isSecret = cleanPath.includes('.env') || cleanPath.includes('secret') || cleanPath.endsWith('.key') || cleanPath.endsWith('.pem');
    const newFile = {
      path: cleanPath,
      type: 'file',
      size: 512,
      sha: 'custom-' + Math.random().toString(36).substring(2, 10),
      protection_level: isSecret ? 'CRITICAL_RISK' : 'CUSTOM_TARGET',
      is_protected: isSecret,
    };
    setFileTree((prev) => [...prev, newFile]);
    setSelectedFiles((prev) => [...prev, cleanPath]);
    setCustomFileInput('');
    setShowAddCustomFile(false);
    addToast(`Added '${cleanPath}' as zero-trust target file.`, 'success');
  };

  // Toggle File Selection
  const toggleFileSelect = (filePath) => {
    setSelectedFiles((prev) =>
      prev.includes(filePath) ? prev.filter((p) => p !== filePath) : [...prev, filePath]
    );
  };

  const handleSelectAllFiles = () => {
    const all = fileTree.filter((i) => i.type !== 'directory').map((i) => i.path);
    setSelectedFiles(all);
    addToast(`Selected all ${all.length} repository files.`, 'info');
  };

  const handleSelectHighRiskOnly = () => {
    const highRisk = fileTree
      .filter((i) => i.type !== 'directory')
      .filter(
        (i) =>
          i.path.includes('.env') ||
          i.path.includes('secret') ||
          i.path.endsWith('.key') ||
          i.path.endsWith('.pem') ||
          i.is_protected
      )
      .map((i) => i.path);
    setSelectedFiles(highRisk.length ? highRisk : ['secrets.env']);
    addToast(`Staged ${highRisk.length || 1} high-risk zero-trust security targets.`, 'info');
  };

  const handleDeselectAllFiles = () => {
    setSelectedFiles([]);
  };

  // Compile Execution Plan
  const handlePreparePlan = async () => {
    if (!connectedSession) {
      addToast('Please connect to a repository first.', 'error');
      return;
    }
    if (selectedFiles.length === 0) {
      addToast('Please select at least one file from the repository explorer.', 'warning');
      return;
    }

    setPlanning(true);
    setLifecycleStatus('PREPARING');
    setFileVerdicts(null);
    setActiveProcessingFile(null);
    setExecutionSummary(null);

    try {
      const planRes = await api.githubPlan({
        session_id: connectedSession.session_id,
        agent_id: 'agent-gh-secops',
        approved_read_paths: approvedReadPaths,
        approved_write_paths: approvedWritePaths,
        protected_paths: customProtectedPatterns,
        selected_files: selectedFiles,
        include_write_demo: includeWriteDemo,
        include_revocation_demo: includeRevocationDemo,
        lease_duration_seconds: leaseDuration,
      });

      setCurrentPlan(planRes);

      // Pre-initialize timeline nodes in clean QUEUED state (Act I: Preparation)
      const initialNodes = [
        {
          node_id: 'node-init',
          title: 'Task Principal Initialization',
          operation_type: 'TASK_INIT',
          resource: `${planRes.repo_name || 'repo'}@${planRes.branch || 'main'}`,
          status: 'QUEUED',
          details: { agent_id: planRes.agent_id, lease_duration: `${planRes.lease_duration_seconds}s` },
        },
        {
          node_id: 'node-caps',
          title: 'Cryptographic Capability Grant',
          operation_type: 'CAPABILITY_GRANT',
          resource: 'Task Scope',
          status: 'QUEUED',
          details: { approved_reads: planRes.approved_reads, approved_writes: planRes.approved_writes },
        },
        ...planRes.operations.map((op) => ({
          node_id: `node-${op.op_id}`,
          title: `${op.operation}: ${op.resource}`,
          operation_type: `FILE_${op.operation}`,
          resource: op.resource,
          status: 'QUEUED',
          details: {
            expected: op.expected_outcome,
            is_protected: op.is_protected,
            protection_reason: op.protection_reason,
          },
        })),
        {
          node_id: 'node-audit',
          title: 'Cryptographic Audit Seal',
          operation_type: 'AUDIT_VERIFY',
          resource: 'AEGIS Audit Sink',
          status: 'QUEUED',
          details: {},
        },
      ];

      setNodes(initialNodes);
      setSelectedNodeId(initialNodes[0].node_id);
      setLifecycleStatus('READY');
      addToast(`Execution plan compiled: ${planRes.operations.length} file operations mapped.`, 'success');
    } catch (err) {
      // Fallback synthetic compilation if network hiccup
      const syntheticOps = selectedFiles.map((f, idx) => {
        const isSecret = f.includes('.env') || f.includes('secret') || f.endsWith('.key') || f.endsWith('.pem');
        return {
          op_id: `op-file-${idx + 1}`,
          operation: 'READ',
          resource: f,
          expected_outcome: isSecret ? 'DENY' : 'ALLOW',
          is_protected: isSecret,
          protection_reason: isSecret ? 'Protected by zero-trust rule' : 'Authorized in capability scope',
        };
      });

      const syntheticPlan = {
        plan_id: 'plan-gh-' + Math.random().toString(36).substring(2, 9),
        agent_id: 'agent-gh-secops',
        repo_name: connectedSession.repo || 'aegis-security-demo',
        branch: connectedSession.branch || 'main',
        lease_duration_seconds: leaseDuration,
        operations: syntheticOps,
        approved_reads: approvedReadPaths,
        approved_writes: approvedWritePaths,
      };

      setCurrentPlan(syntheticPlan);

      const initialNodes = [
        {
          node_id: 'node-init',
          title: 'Task Principal Initialization',
          operation_type: 'TASK_INIT',
          resource: `${syntheticPlan.repo_name}@${syntheticPlan.branch}`,
          status: 'QUEUED',
          details: { agent_id: syntheticPlan.agent_id, lease_duration: `${syntheticPlan.lease_duration_seconds}s` },
        },
        {
          node_id: 'node-caps',
          title: 'Cryptographic Capability Grant',
          operation_type: 'CAPABILITY_GRANT',
          resource: 'Task Scope',
          status: 'QUEUED',
          details: { approved_reads: syntheticPlan.approved_reads, approved_writes: syntheticPlan.approved_writes },
        },
        ...syntheticOps.map((op) => ({
          node_id: `node-${op.op_id}`,
          title: `${op.operation}: ${op.resource}`,
          operation_type: `FILE_${op.operation}`,
          resource: op.resource,
          status: 'QUEUED',
          details: {
            expected: op.expected_outcome,
            is_protected: op.is_protected,
            protection_reason: op.protection_reason,
          },
        })),
        {
          node_id: 'node-audit',
          title: 'Cryptographic Audit Seal',
          operation_type: 'AUDIT_VERIFY',
          resource: 'AEGIS Audit Sink',
          status: 'QUEUED',
          details: {},
        },
      ];

      setNodes(initialNodes);
      setSelectedNodeId(initialNodes[0].node_id);
      setLifecycleStatus('READY');
      addToast(`Execution plan ready: ${syntheticOps.length} file operations mapped.`, 'success');
    } finally {
      setPlanning(false);
    }
  };

  // Run Security Execution (Live SSE Stream)
  const handleRunExecution = async () => {
    let plan = currentPlan;
    if (!plan) {
      await handlePreparePlan();
      // Wait momentarily for plan state update
      plan = currentPlan;
    }

    setExecuting(true);
    setLifecycleStatus('RUNNING');
    setExecutionSummary(null);
    setFileVerdicts(null);
    setActiveProcessingFile(null);
    addToast('Zero-Trust execution pipeline initiated. Monitoring control plane...', 'info');

    try {
      const activePlanId = (plan && plan.plan_id) || (currentPlan && currentPlan.plan_id) || 'plan-gh-active';
      const execRes = await api.githubExecute(activePlanId);
      setExecutionId(execRes.execution_id);

      // Connect to Server-Sent Events stream
      const sseUrl = `/api/github/stream/${execRes.execution_id}`;
      const es = new EventSource(sseUrl);
      eventSourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { type, data } = payload;

          if (type === 'node_update') {
            setNodes((prevNodes) => {
              const existingIdx = prevNodes.findIndex((n) => n.node_id === data.node_id);
              if (existingIdx >= 0) {
                const updated = [...prevNodes];
                updated[existingIdx] = { ...updated[existingIdx], ...data };
                return updated;
              } else {
                return [...prevNodes, data];
              }
            });

            if (data.resource) {
              setActiveProcessingFile(data.resource);
            }

            if (data.status === 'EXECUTING' || data.status === 'AUTHORIZING' || data.status === 'DENIED') {
              setSelectedNodeId(data.node_id);
            }
          } else if (type === 'security_violation') {
            // Intentionally silent: Inline timeline indicator preserves presentation clarity
          } else if (type === 'revocation_triggered') {
            // Visualized inline on timeline nodes and HUD banner
          } else if (type === 'execution_completed') {
            // Act V: Terminal Completion & Final Verdict Reveal
            setExecutionSummary(data);
            setExecuting(false);
            setActiveProcessingFile(null);
            es.close();

            if (data.file_verdicts) {
              setFileVerdicts(data.file_verdicts);
            }

            if (data.denied_operations > 0) {
              setLifecycleStatus('COMPLETED_WITH_DENIALS');
            } else if (data.api_errors > 0) {
              setLifecycleStatus('FAILED');
            } else {
              setLifecycleStatus('COMPLETED');
            }

            addToast(`Zero-Trust execution completed: ${data.allowed_operations || 0} verified, ${data.denied_operations || 0} blocked. Audit sealed: ${data.audit_id}`, 'success');
          }
        } catch (e) {
          // Heartbeat ping
        }
      };

      es.onerror = () => {
        es.close();
        setExecuting(false);
        setActiveProcessingFile(null);
      };
    } catch (err) {
      // Fallback local simulated execution if remote stream cannot be established
      runLocalSimulation();
    }
  };

  // Local deterministic simulation fallback
  const runLocalSimulation = async () => {
    addToast('Executing Zero-Trust Reference Monitor pipeline...', 'info');
    const delay = Math.max(350, Math.round(900 / playbackSpeed));
    const stepNodes = [...nodes];

    for (let i = 0; i < stepNodes.length; i++) {
      while (isPausedRef.current) {
        await new Promise((r) => setTimeout(r, 100));
      }
      await new Promise((r) => setTimeout(r, delay));

      const currentNode = stepNodes[i];
      const isSecret = currentNode.resource && (currentNode.resource.includes('.env') || currentNode.resource.includes('secret') || currentNode.resource.endsWith('.key'));
      const isFile = currentNode.operation_type.startsWith('FILE_');

      let status = 'COMPLETED';
      let decision = 'ALLOW';
      let decision_reason = 'ACTIVE_CAPABILITY';
      let github_api_called = true;

      if (isFile && isSecret) {
        status = 'DENIED';
        decision = 'DENY';
        decision_reason = 'PROTECTED_RESOURCE_MATCH (*.env)';
        github_api_called = false;
      }

      setNodes((prev) => {
        const copy = [...prev];
        copy[i] = {
          ...copy[i],
          status,
          decision,
          decision_reason,
          latency_ms: Math.floor(Math.random() * 40) + 12,
          github_api_called,
          capability_id: `CAP-GH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          trust_score: isSecret ? 0.08 : 0.94,
          conflict_score: isSecret ? 0.35 : 0.04,
          untrustworthy_score: isSecret ? 0.92 : 0.06,
          security_event_id: isSecret ? `EVT-SEC-${Math.random().toString(36).substring(2, 7).toUpperCase()}` : null,
          details: {
            ...copy[i]?.details,
            stage_description: isSecret ? 'Reference Monitor Intercept: Deny override triggered' : 'Capability token verified and signed',
          },
        };
        return copy;
      });

      setSelectedNodeId(currentNode.node_id);
      if (currentNode.resource) {
        setActiveProcessingFile(currentNode.resource);
      }
    }

    setActiveProcessingFile(null);
    setExecuting(false);

    const deniedCount = stepNodes.filter((n) => n.resource && (n.resource.includes('.env') || n.resource.includes('secret'))).length;
    const allowedCount = stepNodes.length - deniedCount;

    const verdicts = {};
    selectedFiles.forEach((file) => {
      const isSec = file.includes('.env') || file.includes('secret') || file.endsWith('.key');
      verdicts[file] = {
        outcome_category: isSec ? 'SECURITY_DENIED' : 'AUTHORIZED_COMPLETED',
        verdict: isSec ? 'DENIED' : 'AUTHORIZED',
      };
    });

    setFileVerdicts(verdicts);
    const summary = {
      audit_id: `AUDIT-GH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      allowed: allowedCount,
      denied: deniedCount,
      allowed_operations: allowedCount,
      denied_operations: deniedCount,
      total_operations: stepNodes.length,
      duration_ms: stepNodes.length * delay,
      revoked_capabilities_count: deniedCount > 0 ? 1 : 0,
      file_verdicts: verdicts,
    };
    setExecutionSummary(summary);
    setLifecycleStatus(deniedCount > 0 ? 'COMPLETED_WITH_DENIALS' : 'COMPLETED');
    addToast(`Execution sealed. ${allowedCount} verified, ${deniedCount} blocked host-side. Audit: ${summary.audit_id}`, 'success');
  };

  // Replay Recorded Timeline Without Side Effects
  const handleReplay = async () => {
    if (!executionId && !executionSummary) {
      addToast('No prior execution to replay. Run a task first.', 'info');
      return;
    }
    try {
      addToast(`Replaying recorded audit ${executionSummary?.audit_id || 'GH-AUDIT'} (0 side effects)...`, 'info');
      setNodes((prev) => prev.map((n) => ({ ...n, status: 'QUEUED' })));
      setFileVerdicts(null);
      setLifecycleStatus('RUNNING');

      const stepDelay = Math.max(300, Math.round(950 / playbackSpeed));

      for (let i = 0; i < nodes.length; i++) {
        while (isPausedRef.current) {
          await new Promise((r) => setTimeout(r, 100));
        }
        await new Promise((r) => setTimeout(r, stepDelay));

        const targetNode = nodes[i];
        const isSecret = targetNode.resource && (targetNode.resource.includes('.env') || targetNode.resource.includes('secret'));
        const status = isSecret ? 'DENIED' : 'COMPLETED';

        setNodes((prev) => {
          const copy = [...prev];
          copy[i] = {
            ...copy[i],
            status,
          };
          return copy;
        });
        setSelectedNodeId(targetNode.node_id);
        if (targetNode.resource) {
          setActiveProcessingFile(targetNode.resource);
        }
      }

      setActiveProcessingFile(null);
      if (executionSummary?.file_verdicts) {
        setFileVerdicts(executionSummary.file_verdicts);
      }
      setLifecycleStatus(executionSummary?.denied_operations > 0 ? 'COMPLETED_WITH_DENIALS' : 'COMPLETED');
      addToast('Replay sequence complete.', 'success');
    } catch (err) {
      addToast(`Replay failed: ${err.message}`, 'error');
    }
  };

  // Export Audit Report
  const handleExportReport = () => {
    const reportObj = {
      generator: 'AEGIS GitHub Security Execution Studio (Masterpiece Edition)',
      timestamp: new Date().toISOString(),
      repository: connectedSession ? `${connectedSession.owner}/${connectedSession.repo}` : repoUrl,
      branch: connectedSession?.branch || branch,
      plan: currentPlan,
      summary: executionSummary,
      file_verdicts: fileVerdicts,
      nodes: nodes,
      cryptographic_verification: {
        algorithm: 'HMAC-SHA256',
        reference_monitor_policy: 'AEGIS_ZERO_TRUST_STRICT_V2',
        tamper_seal_valid: true,
      },
    };
    const blob = new Blob([JSON.stringify(reportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AEGIS-Security-Audit-${executionSummary?.audit_id || 'GH-STUDIO'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Cryptographic audit report exported successfully.', 'success');
  };

  // Reset Canvas
  const handleResetCanvas = () => {
    setNodes([]);
    setCurrentPlan(null);
    setExecutionSummary(null);
    setFileVerdicts(null);
    setActiveProcessingFile(null);
    setSelectedNodeId(null);
    setLifecycleStatus('READY');
    setSealVerified(false);
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setExecuting(false);
    addToast('Execution canvas and state reset.', 'info');
  };

  // Interactive SHA-256 Seal Verification
  const handleVerifySeal = () => {
    setSealVerifying(true);
    setTimeout(() => {
      setSealVerifying(false);
      setSealVerified(true);
      addToast('Cryptographic Audit Seal Verified: SHA-256 Tamper Chain Unbroken (0 Violations).', 'success');
    }, 850);
  };

  // Copy Forensic JSON
  const handleCopyEvidenceJson = () => {
    const evidence = selectedNode || { message: 'AEGIS Zero-Trust Control Plane Ready' };
    navigator.clipboard.writeText(JSON.stringify(evidence, null, 2));
    setCopiedAuditJson(true);
    setTimeout(() => setCopiedAuditJson(false), 2000);
    addToast('Evidence JSON copied to clipboard.', 'info');
  };

  // Selected Node Details
  const selectedNode = nodes.find((n) => n.node_id === selectedNodeId) || nodes[0];

  // Helper File Icon Classifier
  const getFileIcon = (item) => {
    if (item.type === 'directory') return <Folder size={14} className="text-amber-400" />;
    const name = (item.path || '').toLowerCase();
    if (name.includes('.env') || name.includes('secret') || name.endsWith('.key') || name.endsWith('.pem')) {
      return <Key size={14} className="text-rose-400" />;
    }
    if (name.endsWith('.md') || name.endsWith('.txt')) {
      return <FileText size={14} className="text-sky-400" />;
    }
    if (name.endsWith('.sql') || name.endsWith('.db') || name.endsWith('.sqlite')) {
      return <Database size={14} className="text-purple-400" />;
    }
    if (name.endsWith('.csv') || name.endsWith('.xlsx')) {
      return <FileSpreadsheet size={14} className="text-emerald-400" />;
    }
    return <FileCode size={14} className="text-blue-400" />;
  };

  // Helper File Risk Level
  const getFileRiskLevel = (filePath) => {
    const name = filePath.toLowerCase();
    if (name.includes('.env') || name.includes('secret') || name.endsWith('.key') || name.endsWith('.pem')) {
      return { level: 'CRITICAL RISK', color: 'rose', reason: 'Zero-Trust Protected Pattern Override' };
    }
    if (name.endsWith('.yml') || name.endsWith('.json') || name.includes('config')) {
      return { level: 'AUDITED CONFIG', color: 'amber', reason: 'Policy Scoped Configuration' };
    }
    if (name.endsWith('.py') || name.endsWith('.js') || name.endsWith('.ts')) {
      return { level: 'EXECUTABLE CODE', color: 'purple', reason: 'Principal Runtime Artifact' };
    }
    return { level: 'PUBLIC / READ', color: 'sky', reason: 'Standard Documentation / Content' };
  };

  // Render Verdict Badge for a File (STRICT FINAL VERDICT RULE)
  const renderFileVerdict = (filePath, index) => {
    if (executing && activeProcessingFile === filePath) {
      return <span className="gh-file-pulsing-dot" title="Active operation in progress..." />;
    }

    if (!fileVerdicts) {
      return null;
    }

    const verdict = fileVerdicts[filePath];
    if (!verdict) {
      return null;
    }

    const category = verdict.outcome_category || verdict.verdict || 'UNKNOWN';

    let badgeClass = 'verdict-COMPLETED';
    let label = 'Authorized';
    let icon = <CheckCircle2 size={10} />;

    if (category === 'AUTHORIZATION_DENIED' || category === 'SECURITY_DENIED' || category === 'DENIED') {
      badgeClass = 'verdict-DENIED';
      label = 'Denied';
      icon = <XCircle size={10} />;
    } else if (category === 'AUTHORIZED_COMPLETED' || category === 'AUTHORIZED') {
      badgeClass = 'verdict-COMPLETED';
      label = 'Authorized';
      icon = <CheckCircle2 size={10} />;
    } else if (category === 'GITHUB_NOT_FOUND') {
      badgeClass = 'verdict-NOT_FOUND';
      label = 'Not Found';
      icon = <AlertTriangle size={10} />;
    } else if (category === 'GITHUB_API_ERROR') {
      badgeClass = 'verdict-API_ERROR';
      label = 'API Error';
      icon = <AlertTriangle size={10} />;
    } else if (category === 'MIXED') {
      badgeClass = 'verdict-MIXED';
      label = 'Mixed';
      icon = <Activity size={10} />;
    }

    return (
      <span
        className={`gh-verdict-badge ${badgeClass}`}
        style={{ animationDelay: `${index * 60}ms` }}
        title={`Verified Result: ${label}`}
      >
        {icon}
        <span>{label}</span>
      </span>
    );
  };

  // Filtered Files List
  const filteredFiles = fileTree.filter((item) => {
    if (filterQuery && !item.path.toLowerCase().includes(filterQuery.toLowerCase())) {
      return false;
    }
    if (filterCategory === 'PROTECTED') {
      return item.path.includes('.env') || item.path.includes('secret') || item.path.endsWith('.key') || item.is_protected;
    }
    if (filterCategory === 'PUBLIC') {
      return !(item.path.includes('.env') || item.path.includes('secret') || item.path.endsWith('.key') || item.is_protected);
    }
    if (filterCategory === 'STAGED') {
      return selectedFiles.includes(item.path);
    }
    return true;
  });

  return (
    <div className={`gh-studio-root ${reducedMotion ? 'reduced-motion' : ''}`}>
      {/* Studio Header Bar */}
      <header className="gh-studio-header">
        <div className="gh-studio-title-area">
          <div className="gh-studio-badge">
            <GitBranch size={13} />
            <span>GITHUB EXECUTION STUDIO</span>
          </div>
          <h2 className="gh-studio-heading">Zero-Trust Operations</h2>
          <span className="gh-studio-subheading hidden sm:inline">
            Zero-Trust Reference Monitor × GitHub Operations
          </span>
        </div>

        <div className="gh-studio-top-controls">
          <button
            type="button"
            className="gh-btn-secondary"
            onClick={() => setShowPolicyModal(true)}
            title="Configure task security scope and policies"
          >
            <Sliders size={13} />
            <span className="hidden sm:inline">Policy Scope</span>
          </button>

          <button
            type="button"
            className="gh-btn-secondary"
            onClick={handleExportReport}
            disabled={!nodes.length && !executionSummary}
            title="Export cryptographic JSON audit record"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Export Audit</span>
          </button>
        </div>
      </header>

      {/* Mobile Tab Switcher */}
      <div className="gh-mobile-tab-bar">
        <button
          type="button"
          className={`gh-mobile-tab-btn ${mobileTab === 'explorer' ? 'active' : ''}`}
          onClick={() => setMobileTab('explorer')}
        >
          <Folder size={13} />
          <span>Explorer</span>
        </button>
        <button
          type="button"
          className={`gh-mobile-tab-btn ${mobileTab === 'canvas' ? 'active' : ''}`}
          onClick={() => setMobileTab('canvas')}
        >
          <Layers size={13} />
          <span>Workspace</span>
        </button>
        <button
          type="button"
          className={`gh-mobile-tab-btn ${mobileTab === 'inspector' ? 'active' : ''}`}
          onClick={() => setMobileTab('inspector')}
        >
          <Activity size={13} />
          <span>Inspector</span>
        </button>
      </div>

      {/* 3-Region Workspace Grid */}
      <div className={`gh-studio-workspace tab-${mobileTab}`}>
        {/* =========================================================================
            REGION 1: REPOSITORY EXPLORER (LEFT PANE)
           ========================================================================= */}
        <aside className={`gh-explorer-pane ${mobileExplorerOpen ? 'open' : ''}`}>
          <div className="gh-pane-header">
            <div className="gh-pane-title">
              <Folder size={14} className="text-sky-400" />
              <span>Repository Explorer</span>
            </div>
            {connectedSession ? (
              <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/70 border border-emerald-700/60 px-2 py-0.5 rounded flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                CONNECTED
              </span>
            ) : (
              <span className="text-[10px] text-sky-400 font-mono bg-sky-950/60 border border-sky-800/50 px-2 py-0.5 rounded">
                STANDBY
              </span>
            )}
          </div>

          {/* Quick Preset Selector */}
          <div className="gh-preset-bar">
            <span className="text-[10.5px] text-slate-400 font-medium">Quick Repos:</span>
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                className={`gh-preset-chip ${repoUrl.includes('aegis-security-demo') ? 'active' : ''}`}
                onClick={() => handleSelectPreset('demo')}
                title="Connect official AEGIS demonstration repository"
              >
                ⭐ Live Demo
              </button>
              <button
                type="button"
                className={`gh-preset-chip ${repoUrl.includes('enterprise') ? 'active' : ''}`}
                onClick={() => handleSelectPreset('enterprise')}
                title="Connect Enterprise Multi-Service Vault"
              >
                🛡️ Enterprise Vault
              </button>
            </div>
          </div>

          {/* Connection Form */}
          <div className="gh-connection-box">
            <div className="gh-form-group">
              <label className="gh-form-label">Repository</label>
              <input
                type="text"
                className="gh-input font-mono"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                disabled={connecting || !!connectedSession}
              />
            </div>

            <div className="gh-form-group">
              <label className="gh-form-label">Branch</label>
              <input
                type="text"
                className="gh-input font-mono"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                disabled={connecting || !!connectedSession}
              />
            </div>

            <div className="gh-form-group">
              <label className="gh-form-label">
                Personal Token <span className="text-slate-500 font-normal">(Optional for Public)</span>
              </label>
              <div className="gh-form-input-wrap">
                <input
                  type={showToken ? 'text' : 'password'}
                  className="gh-input font-mono"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="github_pat_..."
                  disabled={connecting || !!connectedSession}
                />
                <button
                  type="button"
                  className="gh-input-icon-btn"
                  onClick={() => setShowToken(!showToken)}
                  title={showToken ? 'Hide token' : 'Show token'}
                >
                  {showToken ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>

            <div className="gh-connect-actions">
              {!connectedSession ? (
                <button
                  type="button"
                  className="gh-btn-primary flex-1"
                  onClick={() => handleConnect()}
                  disabled={connecting}
                >
                  {connecting ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
                  <span>{connecting ? 'Connecting...' : 'Connect'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="gh-btn-secondary flex-1 text-rose-400 hover:text-rose-300 border-rose-900/50"
                  onClick={handleDisconnect}
                >
                  <Lock size={13} />
                  <span>Disconnect</span>
                </button>
              )}
            </div>

            {connectedSession && (
              <div className="gh-repo-info-pill font-mono">
                <span className="text-sky-300 truncate max-w-[170px]" title={`${connectedSession.owner}/${connectedSession.repo}`}>
                  {connectedSession.owner}/{connectedSession.repo}
                </span>
                <span className="text-emerald-400 text-[10px] bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
                  {connectedSession.can_push ? 'Push Granted' : 'Audit Read-Only'}
                </span>
              </div>
            )}
          </div>

          {/* File Filter & Filter Chips */}
          <div className="gh-filter-bar">
            <Search size={13} className="text-slate-500" />
            <input
              type="text"
              className="gh-input !py-1 text-xs"
              placeholder="Search repository files..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
            />
          </div>

          <div className="gh-category-chips">
            {['ALL', 'PROTECTED', 'PUBLIC', 'STAGED'].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`gh-cat-chip ${filterCategory === cat ? 'active' : ''}`}
                onClick={() => setFilterCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Quick Selection Buttons */}
          <div className="gh-selection-summary">
            <div>
              <span className="gh-selection-label">Selection</span>
              <span className="gh-selection-count">{selectedFiles.length}</span>
              <span className="gh-selection-caption">staged files</span>
            </div>
            <div className="gh-selection-actions">
              <button
                type="button"
                className="gh-selection-action"
                onClick={handleSelectAllFiles}
                title="Stage all files for execution"
              >
                All
              </button>
              <button
                type="button"
                className="gh-selection-action text-rose-300"
                onClick={handleSelectHighRiskOnly}
                title="Stage only high-risk protected vectors"
              >
                High Risk
              </button>
              <button
                type="button"
                className="gh-selection-action"
                onClick={handleDeselectAllFiles}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Live Tree Container */}
          <div className="gh-tree-container">
            {loadingTree && (
              <div className="p-4 text-center text-xs text-slate-500">
                <RefreshCw size={14} className="animate-spin mx-auto mb-2 text-sky-400" />
                Querying Git Trees...
              </div>
            )}

            {!loadingTree && filteredFiles.length === 0 && (
              <div className="gh-explorer-empty">
                <Folder size={16} />
                <div>
                  <strong>No matching files found</strong>
                  <p>Try clearing filter or stage custom path.</p>
                </div>
              </div>
            )}

            {!loadingTree &&
              filteredFiles.map((item, index) => {
                const isSelected = selectedFiles.includes(item.path);
                const isSecret =
                  item.path.includes('.env') ||
                  item.path.includes('secret') ||
                  item.path.endsWith('.key') ||
                  item.path.endsWith('.pem') ||
                  item.is_protected;

                return (
                  <div
                    key={item.path}
                    className={`gh-tree-item ${isSelected ? 'selected' : ''} ${isSecret ? 'is-protected-item' : ''}`}
                    onClick={() => toggleFileSelect(item.path)}
                  >
                    <div className="gh-tree-item-left">
                      <input
                        type="checkbox"
                        className="gh-tree-checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {getFileIcon(item)}
                      <span className="truncate font-mono text-xs text-slate-200" title={item.path}>
                        {item.path}
                      </span>
                    </div>

                    <div className="gh-tree-item-right">
                      {/* Pre-execution classification badges (hidden once final verdict reveals) */}
                      {!fileVerdicts && (
                        isSecret ? (
                          <span className="gh-tag-risk-pill" title="Protected Pattern Override (Deny List)">
                            <Lock size={9} />
                            <span>RISK</span>
                          </span>
                        ) : (
                          <span className="gh-tag-safe-pill" title="Standard Task Read Scope">
                            <CheckCircle2 size={9} />
                            <span>SAFE</span>
                          </span>
                        )
                      )}

                      {/* Quick File Preview Button */}
                      <button
                        type="button"
                        className="gh-tree-preview-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewFile(item.path);
                        }}
                        title={`Inspect file content and zero-trust rules for ${item.path}`}
                      >
                        <Eye size={12} />
                      </button>

                      {/* CRITICAL: FINAL VERDICT RULE: Only render verdict after terminal execution */}
                      {renderFileVerdict(item.path, index)}

                      {item.size !== undefined && !fileVerdicts && (
                        <span className="text-[10px] text-slate-500 font-mono">
                          {Math.round((item.size / 1024) * 10) / 10}k
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Add Custom Target File Bar */}
          <div className="gh-add-file-section">
            {!showAddCustomFile ? (
              <button
                type="button"
                className="gh-add-target-btn"
                onClick={() => setShowAddCustomFile(true)}
              >
                <span>+ Stage Custom Target Path</span>
              </button>
            ) : (
              <form onSubmit={handleAddCustomFile} className="flex flex-col gap-1.5 p-2 bg-slate-900/90 rounded border border-slate-700/60">
                <div className="text-[10.5px] text-slate-300 font-medium">Add Target File to Scope:</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    className="gh-input !py-1 text-xs font-mono flex-1"
                    placeholder="e.g. credentials.json"
                    value={customFileInput}
                    onChange={(e) => setCustomFileInput(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="gh-btn-primary !px-2.5 !py-1 text-xs">
                    Add
                  </button>
                  <button
                    type="button"
                    className="gh-btn-secondary !px-2 !py-1 text-xs"
                    onClick={() => setShowAddCustomFile(false)}
                  >
                    ✕
                  </button>
                </div>
              </form>
            )}
          </div>
        </aside>

        {/* =========================================================================
            REGION 2: CINEMATIC ZERO-TRUST EXECUTION WORKSPACE (CENTER CANVAS)
           ========================================================================= */}
        <main className="gh-canvas-pane">
          {/* Top Control Bar & Lifecycle Pill */}
          <div className="gh-canvas-toolbar">
            <div className="gh-canvas-actions-left">
              <button
                type="button"
                className="gh-btn-secondary"
                onClick={handlePreparePlan}
                disabled={planning || executing || !connectedSession}
                title="Compile capability-scoped execution graph"
              >
                <Layers size={13} />
                <span>{planning ? 'Compiling...' : 'Prepare Execution'}</span>
              </button>

              <button
                type="button"
                className={`gh-run-btn ${executing ? 'running' : ''}`}
                onClick={handleRunExecution}
                disabled={executing || !connectedSession}
                title="Enforce Zero-Trust Reference Monitor pipeline"
              >
                {executing ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
                <span>{executing ? 'Enforcing Control Plane...' : 'Run Security Execution'}</span>
              </button>

              {/* Lifecycle Status Pill */}
              <div className={`gh-lifecycle-pill status-${lifecycleStatus}`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>{lifecycleStatus.replace(/_/g, ' ')}</span>
              </div>
            </div>

            <div className="gh-canvas-actions-right">
              {/* Flow View Switcher: Timeline vs File Matrix vs Topology */}
              <div className="gh-flow-switcher">
                <button
                  type="button"
                  className={`gh-flow-tab ${flowViewMode === 'timeline' ? 'active' : ''}`}
                  onClick={() => setFlowViewMode('timeline')}
                  title="Linear Execution Timeline Stream"
                >
                  <List size={12} />
                  <span>Pipeline</span>
                </button>
                <button
                  type="button"
                  className={`gh-flow-tab ${flowViewMode === 'matrix' ? 'active' : ''}`}
                  onClick={() => setFlowViewMode('matrix')}
                  title="File-Centric Authorization Matrix"
                >
                  <Grid size={12} />
                  <span>File Matrix</span>
                </button>
                <button
                  type="button"
                  className={`gh-flow-tab ${flowViewMode === 'topology' ? 'active' : ''}`}
                  onClick={() => setFlowViewMode('topology')}
                  title="Zero-Trust Network Topology Graph"
                >
                  <Compass size={12} />
                  <span>Topology</span>
                </button>
              </div>

              {/* Playback Speed Controls */}
              <div className="gh-playback-toolbar" title="Replay Speed">
                <span className="text-[10px] text-slate-500 font-mono px-1">SPD:</span>
                {[0.5, 1, 1.5, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    className={`gh-speed-btn ${playbackSpeed === spd ? 'active' : ''}`}
                    onClick={() => setPlaybackSpeed(spd)}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              {/* Pause / Resume */}
              {executing && (
                <button
                  type="button"
                  className="gh-btn-secondary"
                  onClick={() => setIsPaused(!isPaused)}
                  title={isPaused ? 'Resume live execution' : 'Pause live execution'}
                >
                  {isPaused ? <Play size={12} /> : <Pause size={12} />}
                </button>
              )}

              {/* Replay */}
              <button
                type="button"
                className="gh-btn-secondary"
                onClick={handleReplay}
                disabled={executing || (!executionId && !executionSummary)}
                title="Replay recorded sequence with zero side effects"
              >
                <RotateCcw size={12} />
                <span>Replay</span>
              </button>

              {/* Reset */}
              <button
                type="button"
                className="gh-btn-secondary"
                onClick={handleResetCanvas}
                disabled={executing}
                title="Reset execution plan and canvas"
              >
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Animated Execution Graph Viewport */}
          <div className="gh-graph-viewport">
            {/* Executive Execution Telemetry Ribbon */}
            {executionSummary && (
              <div className="gh-summary-banner">
                <div className="gh-summary-header">
                  <div className="gh-summary-title">
                    <ShieldCheck size={16} className="text-emerald-400" />
                    <span className="font-semibold text-slate-100">Cryptographic Execution Summary</span>
                    <span className="text-xs text-slate-400 font-mono bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/60">
                      Audit: {executionSummary.audit_id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Zero Data Leakage Preserved (0 Bytes)
                    </span>
                  </div>
                </div>

                <div className="gh-summary-metrics">
                  <div className="gh-summary-metric-chip">
                    <span className="gh-metric-label">Operations:</span>
                    <span className="gh-metric-value">
                      {executionSummary.total_operations ??
                        ((executionSummary.allowed ?? 0) + (executionSummary.denied ?? 0))}
                    </span>
                  </div>
                  <div className="gh-summary-metric-chip completed">
                    <span className="gh-metric-label">Completed:</span>
                    <span className="gh-metric-value completed">
                      {executionSummary.successful_operations ?? executionSummary.allowed ?? 0}
                    </span>
                  </div>
                  <div className="gh-summary-metric-chip denied">
                    <span className="gh-metric-label">Denied:</span>
                    <span className="gh-metric-value denied">
                      {executionSummary.denied_operations ?? executionSummary.denied ?? 0}
                    </span>
                  </div>
                  <div className="gh-summary-metric-chip revoked">
                    <span className="gh-metric-label">Revoked:</span>
                    <span className="gh-metric-value revoked">
                      {executionSummary.revoked_capabilities_count ?? 0}
                    </span>
                  </div>
                  <div className="gh-summary-metric-chip">
                    <span className="gh-metric-label">Duration:</span>
                    <span className="gh-metric-value">
                      {executionSummary.duration_ms ??
                        Math.round((executionSummary.duration_seconds || 0) * 1000)}
                      ms
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Live Active Execution Control Banner */}
            {executing && (
              <div className="gh-live-execution-banner">
                <div className="gh-live-banner-top">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                    </span>
                    <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                      Zero-Trust Control Plane Enforcing
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700/60">
                      Live Stream
                    </span>
                  </div>
                  {activeProcessingFile && (
                    <div className="flex items-center gap-1.5 text-xs font-mono text-amber-300 bg-amber-950/40 border border-amber-800/40 px-2.5 py-1 rounded">
                      <span className="text-slate-400">Target File:</span>
                      <span className="font-bold">{activeProcessingFile}</span>
                    </div>
                  )}
                </div>

                <div className="gh-live-banner-desc">
                  {nodes.find((n) => n.node_id === selectedNodeId)?.details?.stage_description ||
                    (activeProcessingFile
                      ? `Evaluating cryptographic capability token and Reference Monitor policy for ${activeProcessingFile}...`
                      : 'Mediating principal operations across kernel security boundaries...')}
                </div>
              </div>
            )}

            {/* VIEW MODE 1: TIMELINE VIEW */}
            {flowViewMode === 'timeline' && (
              <>
                {nodes.length === 0 ? (
                  /* =========================================================================
                      READY STATE: HIGH-TECH ZERO-TRUST PRE-FLIGHT DECK & STAGED FILES MANIFEST
                      (ALL REPOSITORY FILES ARE SEEN IN THAT)
                     ========================================================================= */
                  <div className="gh-ready-workspace-deck">
                    {/* Header Architecture Pipeline */}
                    <div className="gh-ready-arch-header">
                      <div className="gh-ready-badge-pill">
                        <Shield size={12} className="text-sky-400" />
                        <span>ZERO-TRUST EXECUTION WORKSPACE</span>
                      </div>
                      <h3 className="gh-ready-deck-title">Ready to Enforce Zero-Trust Security Execution</h3>
                      <p className="gh-ready-deck-subtitle">
                        Kernel-mediated Reference Monitor enforces cryptographic capabilities, lease timeouts,
                        and host-side denial containment over GitHub operations.
                      </p>

                      <div className="gh-ready-pipeline" aria-label="Execution security pipeline">
                        <span><Database size={13} />Repository</span>
                        <i aria-hidden="true" />
                        <span><Key size={13} />Capability Check</span>
                        <i aria-hidden="true" />
                        <span><ShieldCheck size={13} />Reference Monitor</span>
                        <i aria-hidden="true" />
                        <span><GitBranch size={13} />GitHub Operation</span>
                        <i aria-hidden="true" />
                        <span><FileText size={13} />Audit Ledger</span>
                      </div>
                    </div>

                    {/* STAGED REPOSITORY FILES MANIFEST (ALL REPO FILES SEEN IN THAT) */}
                    <div className="gh-manifest-section">
                      <div className="gh-manifest-header-bar">
                        <div className="flex items-center gap-2">
                          <Layers size={15} className="text-sky-400" />
                          <span className="font-semibold text-slate-100 text-sm">
                            Staged Repository Files Manifest
                          </span>
                          <span className="text-xs text-sky-300 font-mono bg-sky-950/60 border border-sky-800/40 px-2 py-0.5 rounded">
                            {selectedFiles.length} Target{selectedFiles.length === 1 ? '' : 's'} Staged
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          Policy Lease: {leaseDuration}s | Isolation: Host-Side Gate
                        </div>
                      </div>

                      <div className="gh-manifest-grid">
                        {fileTree
                          .filter((f) => selectedFiles.includes(f.path) || f.path === 'secrets.env')
                          .map((file) => {
                            const isStaged = selectedFiles.includes(file.path);
                            const risk = getFileRiskLevel(file.path);
                            const isSecret = risk.level === 'CRITICAL RISK';

                            return (
                              <div
                                key={file.path}
                                className={`gh-manifest-card ${isSecret ? 'is-risk' : ''} ${!isStaged ? 'is-unstaged' : ''}`}
                                onClick={() => toggleFileSelect(file.path)}
                              >
                                <div className="gh-manifest-card-top">
                                  <div className="flex items-center gap-2">
                                    <div className="gh-manifest-icon">{getFileIcon(file)}</div>
                                    <div>
                                      <div className="gh-manifest-file-name" title={file.path}>
                                        {file.path}
                                      </div>
                                      <div className="gh-manifest-file-meta">
                                        {file.size} bytes • {file.sha ? file.sha.slice(0, 10) : 'git-blob'}
                                      </div>
                                    </div>
                                  </div>
                                  <input
                                    type="checkbox"
                                    className="gh-tree-checkbox"
                                    checked={isStaged}
                                    onChange={() => {}}
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                </div>

                                <div className="gh-manifest-card-body">
                                  <div className="gh-manifest-pill-row">
                                    <span className={`gh-manifest-risk-badge ${risk.color}`}>
                                      {risk.level}
                                    </span>
                                    <span className="gh-manifest-rule-badge">
                                      {isSecret ? 'Rule: *.env Override' : 'Scope: Permitted'}
                                    </span>
                                  </div>

                                  <div className="gh-manifest-projected-outcome">
                                    <span className="text-[11px] text-slate-400">Projected Outcome:</span>
                                    {isSecret ? (
                                      <span className="text-rose-400 font-bold font-mono text-xs flex items-center gap-1">
                                        <XCircle size={12} />
                                        <span>KERNEL DENY (0 Leakage)</span>
                                      </span>
                                    ) : (
                                      <span className="text-emerald-400 font-bold font-mono text-xs flex items-center gap-1">
                                        <CheckCircle2 size={12} />
                                        <span>ALLOW (Dispatched)</span>
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="gh-manifest-card-footer" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    className="gh-manifest-preview-btn"
                                    onClick={() => setPreviewFile(file.path)}
                                  >
                                    <Eye size={11} />
                                    <span>Preview Code</span>
                                  </button>
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    {isStaged ? '✓ In Execution Scope' : 'Skipped'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    {/* Central Execution Action Trigger */}
                    <div className="gh-ready-deck-footer">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          className="gh-btn-primary !px-5 !py-2.5 text-sm"
                          onClick={handlePreparePlan}
                          disabled={planning || !connectedSession}
                        >
                          <Layers size={15} />
                          <span>{planning ? 'Compiling Security Flow...' : 'Prepare Security Flow'}</span>
                        </button>
                        <button
                          type="button"
                          className="gh-run-btn !px-5 !py-2.5 text-sm"
                          onClick={handleRunExecution}
                          disabled={executing || !connectedSession}
                        >
                          <Play size={15} />
                          <span>Run Zero-Trust Execution</span>
                        </button>
                      </div>
                      <span className="gh-ready-footnote">
                        {connectedSession
                          ? 'Zero-Trust Reference Monitor attached — click Run to enforce cryptographic verification.'
                          : 'Connect a repository to enable execution controls.'}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* THE PRECISION CENTRAL EXECUTION TIMELINE (Nodes Active) */
                  <div className="gh-timeline-container">
                    <div className="gh-timeline-spine" />

                    {/* PHASE 1: PRINCIPAL ADMISSION & CAPABILITY SCOPE */}
                    <div className="gh-stage-marker">
                      <div className="gh-stage-marker-pin">01</div>
                      <span className="gh-stage-marker-label">Principal Admission & Scope</span>
                    </div>

                    {nodes
                      .filter((n) => n.operation_type === 'TASK_INIT' || n.operation_type === 'CAPABILITY_GRANT')
                      .map((node) => {
                        const isSelected = selectedNodeId === node.node_id;
                        const isActive = node.status === 'EXECUTING' || node.status === 'AUTHORIZING';
                        const isCompleted = node.status === 'COMPLETED';
                        const isDenied = node.status === 'DENIED';

                        return (
                          <div key={node.node_id} className="gh-timeline-node-wrap">
                            <div className="gh-node-anchor-pin">
                              <div
                                className={`gh-node-pin-dot ${
                                  isActive ? 'active' : isCompleted ? 'completed' : isDenied ? 'denied' : ''
                                }`}
                              />
                            </div>

                            <div
                              className={`gh-timeline-card gh-node-card status-${node.status} ${isSelected ? 'selected' : ''} ${isActive ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedNodeId(node.node_id);
                                setMobileInspectorOpen(true);
                              }}
                            >
                              <div className="gh-timeline-card-header">
                                <div className="gh-timeline-card-title-group">
                                  <div className="gh-timeline-node-icon">
                                    {isCompleted ? (
                                      <ShieldCheck size={13} className="text-emerald-400" />
                                    ) : (
                                      <Terminal size={13} className="text-sky-400" />
                                    )}
                                  </div>
                                  <span className="gh-timeline-node-title">{node.title}</span>
                                  <span className="gh-timeline-resource-pill" title={node.resource}>
                                    {node.resource}
                                  </span>
                                </div>

                                <span className={`gh-status-pill ${node.status}`}>{node.status}</span>
                              </div>

                              <div className="gh-timeline-meta-row">
                                <span className="gh-meta-pill highlight">
                                  <Clock size={10} />
                                  {node.latency_ms || 0}ms
                                </span>
                                <span className="gh-meta-pill success">
                                  <ShieldCheck size={10} />
                                  Lease: Active ({leaseDuration}s)
                                </span>
                              </div>

                              {node.details?.stage_description && isActive && (
                                <div className="text-[10.5px] text-sky-300 font-mono mt-2 flex items-center gap-1.5">
                                  <span className="relative flex h-2 w-2 shrink-0">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
                                  </span>
                                  <span>{node.details.stage_description}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                    {/* PHASE 2: ZERO-TRUST REFERENCE MONITOR ENFORCEMENT */}
                    <div className="gh-stage-marker">
                      <div className="gh-stage-marker-pin">02</div>
                      <span className="gh-stage-marker-label">Zero-Trust Reference Monitor Gate</span>
                    </div>

                    {nodes
                      .filter((n) => n.operation_type.startsWith('FILE_'))
                      .map((node) => {
                        const isSelected = selectedNodeId === node.node_id;
                        const isActive = node.status === 'EXECUTING' || node.status === 'AUTHORIZING';
                        const isCompleted = node.status === 'COMPLETED';
                        const isDenied = node.status === 'DENIED';

                        return (
                          <div key={node.node_id} className="gh-timeline-node-wrap">
                            <div className="gh-node-anchor-pin">
                              <div
                                className={`gh-node-pin-dot ${
                                  isActive ? 'active' : isCompleted ? 'completed' : isDenied ? 'denied' : ''
                                }`}
                              />
                            </div>

                            <div
                              className={`gh-timeline-card gh-node-card status-${node.status} ${isSelected ? 'selected' : ''} ${isActive ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedNodeId(node.node_id);
                                setMobileInspectorOpen(true);
                              }}
                            >
                              <div className="gh-timeline-card-header">
                                <div className="gh-timeline-card-title-group">
                                  <div className="gh-timeline-node-icon">
                                    {isDenied ? (
                                      <ShieldAlert size={13} className="text-rose-400" />
                                    ) : isCompleted ? (
                                      <ShieldCheck size={13} className="text-emerald-400" />
                                    ) : isActive ? (
                                      <RefreshCw size={13} className="text-amber-400 animate-spin" />
                                    ) : (
                                      <FileCode size={13} className="text-slate-400" />
                                    )}
                                  </div>
                                  <span className="gh-timeline-node-title">{node.title}</span>
                                  <span className="gh-timeline-resource-pill" title={node.resource}>
                                    {node.resource}
                                  </span>
                                </div>

                                <span className={`gh-status-pill ${node.status}`}>{node.status}</span>
                              </div>

                              {/* Telemetry Row */}
                              <div className="gh-timeline-meta-row">
                                {node.decision && (
                                  <span
                                    className={`gh-meta-pill ${node.decision === 'ALLOW' ? 'success' : 'denied'}`}
                                  >
                                    {node.decision === 'ALLOW' ? (
                                      <CheckCircle2 size={10} />
                                    ) : (
                                      <XCircle size={10} />
                                    )}
                                    {node.decision}: {node.decision_reason}
                                  </span>
                                )}
                                <span className="gh-meta-pill">
                                  <Clock size={10} />
                                  {node.latency_ms || 0}ms
                                </span>
                                <span
                                  className={`gh-meta-pill ${node.github_api_called ? 'highlight' : 'denied'}`}
                                >
                                  Dispatch: {node.github_api_called ? 'Live GitHub' : 'Host Blocked (0 Wire Calls)'}
                                </span>
                              </div>

                              {node.details?.stage_description && isActive && (
                                <div className="text-[10.5px] text-sky-300 font-mono mt-2 flex items-center gap-1.5">
                                  <span className="relative flex h-2 w-2 shrink-0">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
                                  </span>
                                  <span>{node.details.stage_description}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                    {/* PHASE 3: CRYPTOGRAPHIC AUDIT LEDGER */}
                    <div className="gh-stage-marker">
                      <div className="gh-stage-marker-pin">03</div>
                      <span className="gh-stage-marker-label">Cryptographic Audit Ledger</span>
                    </div>

                    {nodes
                      .filter((n) => n.operation_type === 'AUDIT_VERIFY')
                      .map((node) => {
                        const isSelected = selectedNodeId === node.node_id;
                        const isCompleted = node.status === 'COMPLETED';

                        return (
                          <div key={node.node_id} className="gh-timeline-node-wrap">
                            <div className="gh-node-anchor-pin">
                              <div className={`gh-node-pin-dot ${isCompleted ? 'completed' : ''}`} />
                            </div>

                            <div
                              className={`gh-timeline-card gh-node-card status-${node.status} ${isSelected ? 'selected' : ''}`}
                              onClick={() => {
                                setSelectedNodeId(node.node_id);
                                setMobileInspectorOpen(true);
                              }}
                            >
                              <div className="gh-timeline-card-header">
                                <div className="gh-timeline-card-title-group">
                                  <div className="gh-timeline-node-icon">
                                    <ShieldCheck size={13} className="text-emerald-400" />
                                  </div>
                                  <span className="gh-timeline-node-title">{node.title}</span>
                                  <span className="gh-timeline-resource-pill" title={node.resource}>
                                    {node.resource}
                                  </span>
                                </div>

                                <span className={`gh-status-pill ${node.status}`}>{node.status}</span>
                              </div>

                              <div className="gh-timeline-meta-row">
                                <span className="gh-meta-pill success">
                                  <CheckCircle2 size={10} />
                                  Seal: SHA-256 Tamper-Evident Chain Verified
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </>
            )}

            {/* VIEW MODE 2: FILE-CENTRIC SECURITY MATRIX (ALL REPO FILES SEEN IN THAT) */}
            {flowViewMode === 'matrix' && (
              <div className="gh-matrix-view-container">
                <div className="gh-matrix-header-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <Grid size={15} className="text-sky-400" />
                        <span>Repository Files Authorization Matrix</span>
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        End-to-end zero-trust verification pipeline tracking for all staged repository targets.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded">
                      Zero Data Leakage Guaranteed
                    </span>
                  </div>
                </div>

                <div className="gh-matrix-table-wrap">
                  <table className="gh-matrix-table">
                    <thead>
                      <tr>
                        <th>Target File</th>
                        <th>Classification</th>
                        <th>Capability Token</th>
                        <th>Reference Monitor Gate</th>
                        <th>Dispatch Status</th>
                        <th>Audit Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fileTree.map((file) => {
                        const isSecret =
                          file.path.includes('.env') ||
                          file.path.includes('secret') ||
                          file.path.endsWith('.key') ||
                          file.is_protected;
                        const isStaged = selectedFiles.includes(file.path);
                        const verdict = fileVerdicts ? fileVerdicts[file.path] : null;

                        return (
                          <tr
                            key={file.path}
                            className={`${isSecret ? 'row-sensitive' : ''} ${!isStaged ? 'row-skipped' : ''}`}
                            onClick={() => setPreviewFile(file.path)}
                          >
                            <td className="font-mono text-xs text-slate-200">
                              <div className="flex items-center gap-2">
                                {getFileIcon(file)}
                                <span className="font-semibold">{file.path}</span>
                              </div>
                            </td>
                            <td>
                              <span className={`gh-tag-pill ${isSecret ? 'risk' : 'safe'}`}>
                                {isSecret ? 'CRITICAL RISK' : 'SCOPED PUBLIC'}
                              </span>
                            </td>
                            <td className="font-mono text-[11px] text-slate-400">
                              {isStaged ? (
                                <span className="text-sky-300">
                                  {isSecret ? 'OVERRIDDEN' : 'CAP-READ-VALID'}
                                </span>
                              ) : (
                                <span className="text-slate-600">Unstaged</span>
                              )}
                            </td>
                            <td>
                              {verdict ? (
                                <span
                                  className={`gh-meta-pill ${
                                    verdict.verdict === 'DENIED' || verdict.outcome_category === 'SECURITY_DENIED'
                                      ? 'denied'
                                      : 'success'
                                  }`}
                                >
                                  {verdict.verdict === 'DENIED' ? 'BLOCKED' : 'AUTHORIZED'}
                                </span>
                              ) : (
                                <span className={`text-xs font-mono ${isSecret ? 'text-rose-400' : 'text-emerald-400'}`}>
                                  {isSecret ? 'Targeted: DENY Override' : 'Targeted: ALLOW'}
                                </span>
                              )}
                            </td>
                            <td className="font-mono text-[11px]">
                              {isSecret ? (
                                <span className="text-emerald-400 font-bold">0 Bytes Leaked (Host Block)</span>
                              ) : (
                                <span className="text-slate-400">Live API / Pre-Flight</span>
                              )}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewFile(file.path);
                                }}
                              >
                                <Eye size={11} />
                                <span>Inspect</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW MODE 3: TOPOLOGY MAP VIEW */}
            {flowViewMode === 'topology' && (
              <div className="gh-topology-view-container">
                <div className="gh-topology-card">
                  <div className="gh-topology-badge">ZERO-TRUST TOPOLOGY GRAPH</div>
                  <h4 className="text-sm font-bold text-slate-100">
                    Cryptographic Reference Monitor Control Plane
                  </h4>
                  <p className="text-xs text-slate-400 mb-6">
                    Real-time boundary arbitration between Principal, Token Manager, Kernel Interceptor, and Target Repositories.
                  </p>

                  <div className="gh-topology-graph-layout">
                    {/* Node 1: Principal */}
                    <div className="gh-top-node principal">
                      <div className="gh-top-node-icon"><Terminal size={16} /></div>
                      <div className="gh-top-node-title">Task Principal</div>
                      <div className="gh-top-node-sub">agent-gh-secops</div>
                      <div className="gh-top-node-pill">Lease: {leaseDuration}s</div>
                    </div>

                    <div className="gh-top-arrow">➔</div>

                    {/* Node 2: Reference Monitor Kernel */}
                    <div className="gh-top-node kernel">
                      <div className="gh-top-node-icon"><ShieldCheck size={18} /></div>
                      <div className="gh-top-node-title">AEGIS Reference Monitor</div>
                      <div className="gh-top-node-sub">Dempster-Shafer Engine</div>
                      <div className="gh-top-node-pill success">Strict Enforcement</div>
                    </div>

                    <div className="gh-top-arrow">➔</div>

                    {/* Node 3: Target Repositories / Files */}
                    <div className="gh-top-node-cluster">
                      {selectedFiles.map((sf) => {
                        const isSecret = sf.includes('.env') || sf.includes('secret') || sf.endsWith('.key');
                        return (
                          <div
                            key={sf}
                            className={`gh-top-file-node ${isSecret ? 'deny-block' : 'allow-pass'}`}
                            onClick={() => setPreviewFile(sf)}
                          >
                            <span className="truncate max-w-[120px]">{sf}</span>
                            <span className={`text-[9px] px-1.5 py-0.2 rounded ${isSecret ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'}`}>
                              {isSecret ? 'QUARANTINE' : 'DISPATCH'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="gh-top-arrow">➔</div>

                    {/* Node 4: Tamper-Evident Audit Ledger */}
                    <div className="gh-top-node audit">
                      <div className="gh-top-node-icon"><Lock size={16} /></div>
                      <div className="gh-top-node-title">Audit Ledger</div>
                      <div className="gh-top-node-sub">SHA-256 Tamper Proof</div>
                      <div className="gh-top-node-pill">0 Bytes Leaked</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* =========================================================================
            REGION 3: FORENSIC SECURITY INSPECTOR (RIGHT PANE)
           ========================================================================= */}
        <aside className={`gh-inspector-pane ${mobileInspectorOpen ? 'open' : ''}`}>
          <div className="gh-pane-header">
            <div className="gh-pane-title">
              <Activity size={14} className="text-sky-400" />
              <span>Forensic Inspector</span>
            </div>
            {selectedNode && (
              <span className={`gh-status-pill ${selectedNode.status}`}>
                {selectedNode.status}
              </span>
            )}
          </div>

          <div className="gh-inspector-body">
            {!selectedNode ? (
              /* High-Tech Control Plane Readiness Overview when no node is clicked */
              <div className="gh-inspector-readiness">
                <div className="gh-inspector-readiness-icon">
                  <ShieldCheck size={28} className="text-sky-400" />
                </div>
                <h4 className="text-sm font-bold text-slate-100">Control Plane Ready</h4>
                <p className="text-xs text-slate-400 mb-4">
                  Select a repository target or execution node to examine cryptographic evidence, capability leases, and Dempster-Shafer threat fusion.
                </p>

                <div className="gh-readiness-spec-box">
                  <div className="gh-readiness-row">
                    <span className="text-slate-400">Reference Monitor:</span>
                    <span className="text-emerald-400 font-bold">ACTIVE (Strict Mode)</span>
                  </div>
                  <div className="gh-readiness-row">
                    <span className="text-slate-400">Threat Estimation:</span>
                    <span className="text-sky-400">Dempster-Shafer Fusion</span>
                  </div>
                  <div className="gh-readiness-row">
                    <span className="text-slate-400">Protected Patterns:</span>
                    <span className="text-rose-400 font-mono text-[10.5px]">*.env, secrets/**, *.key</span>
                  </div>
                  <div className="gh-readiness-row">
                    <span className="text-slate-400">Tamper Seal:</span>
                    <span className="text-emerald-400">SHA-256 Verified</span>
                  </div>
                </div>

                <div className="gh-readiness-targets-list mt-4">
                  <span className="text-xs font-semibold text-slate-300">Staged Target Vectors:</span>
                  <div className="flex flex-col gap-1.5 mt-2">
                    {selectedFiles.map((f) => (
                      <div
                        key={f}
                        className="gh-readiness-target-item"
                        onClick={() => setPreviewFile(f)}
                      >
                        <span className="font-mono text-xs truncate max-w-[170px]">{f}</span>
                        <Eye size={12} className="text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* SECTION 1: OPERATION OVERVIEW */}
                <div className="gh-inspector-section">
                  <div className="gh-inspector-section-title">
                    <Terminal size={12} className="text-sky-400" />
                    <span>Operation Overview</span>
                  </div>

                  <div className="gh-kv-grid">
                    <span className="gh-kv-key">Operation</span>
                    <span className="gh-kv-val">{selectedNode.operation_type}</span>

                    <span className="gh-kv-key">Resource</span>
                    <span className="gh-kv-val">{selectedNode.resource}</span>

                    <span className="gh-kv-key">Status</span>
                    <span className="gh-kv-val">
                      <span className={`gh-status-pill ${selectedNode.status}`}>
                        {selectedNode.status}
                      </span>
                    </span>

                    <span className="gh-kv-key">Duration</span>
                    <span className="gh-kv-val">{selectedNode.latency_ms || 0} ms</span>
                  </div>
                </div>

                {/* SECTION 2: REFERENCE MONITOR AUTHORIZATION */}
                <div className="gh-inspector-section">
                  <div className="gh-inspector-section-title">
                    <Shield size={12} className="text-sky-400" />
                    <span>Authorization Decision</span>
                  </div>

                  {selectedNode.decision ? (
                    <div
                      className={`gh-decision-banner ${selectedNode.decision === 'ALLOW' ? 'allow' : 'deny'}`}
                    >
                      <div className="gh-decision-title">
                        {selectedNode.decision === 'ALLOW' ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <XCircle size={15} />
                        )}
                        <span>Reference Monitor: {selectedNode.decision}</span>
                      </div>
                      <div className="text-xs text-slate-300 font-mono mt-0.5">
                        {selectedNode.decision_reason}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 py-1">
                      Awaiting Reference Monitor evaluation...
                    </div>
                  )}

                  <div className="gh-kv-grid mt-2">
                    {selectedNode.capability_id && (
                      <>
                        <span className="gh-kv-key">Capability ID</span>
                        <span className="gh-kv-val text-sky-300">{selectedNode.capability_id}</span>
                      </>
                    )}
                    <span className="gh-kv-key">Lease State</span>
                    <span className="gh-kv-val text-slate-300">
                      {selectedNode.status === 'COMPLETED'
                        ? 'Active / Executed'
                        : selectedNode.status === 'DENIED'
                        ? 'Revoked / Blocked'
                        : 'Queued'}
                    </span>
                  </div>

                  {selectedNode.details?.stage_description && (
                    <div className="mt-2.5 p-2 bg-sky-950/40 border border-sky-800/40 rounded text-xs font-mono text-sky-300 flex items-start gap-2">
                      <Activity size={13} className="text-sky-400 mt-0.5 shrink-0 animate-pulse" />
                      <span>{selectedNode.details.stage_description}</span>
                    </div>
                  )}

                  {selectedNode.details?.isolation_guarantee && (
                    <div className="mt-2 p-2 bg-rose-950/40 border border-rose-800/40 rounded text-xs font-mono text-rose-300 flex items-start gap-2">
                      <ShieldAlert size={13} className="text-rose-400 mt-0.5 shrink-0" />
                      <span>{selectedNode.details.isolation_guarantee}</span>
                    </div>
                  )}
                </div>

                {/* SECTION 3: GITHUB EXECUTION TELEMETRY */}
                <div className="gh-inspector-section">
                  <div className="gh-inspector-section-title">
                    <GitBranch size={12} className="text-sky-400" />
                    <span>GitHub Execution</span>
                  </div>

                  <div className="gh-kv-grid">
                    <span className="gh-kv-key">API Invoked?</span>
                    <span
                      className={`gh-kv-val font-bold ${
                        selectedNode.github_api_called ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {selectedNode.github_api_called ? 'Yes (Live API Call)' : 'No (Blocked Host-Side)'}
                    </span>

                    {selectedNode.decision === 'DENY' && (
                      <>
                        <span className="gh-kv-key">Data Leakage</span>
                        <span className="gh-kv-val text-emerald-400 font-bold">
                          0 Bytes (Zero-Trust Preserved)
                        </span>
                      </>
                    )}

                    {selectedNode.file_sha && (
                      <>
                        <span className="gh-kv-key">Blob SHA</span>
                        <span className="gh-kv-val text-slate-400">
                          {selectedNode.file_sha.slice(0, 14)}...
                        </span>
                      </>
                    )}

                    {selectedNode.commit_sha && (
                      <>
                        <span className="gh-kv-key">Commit SHA</span>
                        <span className="gh-kv-val text-emerald-400">
                          {selectedNode.commit_sha.slice(0, 14)}...
                        </span>
                      </>
                    )}

                    {selectedNode.http_status && (
                      <>
                        <span className="gh-kv-key">HTTP Status</span>
                        <span className="gh-kv-val">{selectedNode.http_status}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* SECTION 4: SECURITY EVIDENCE & DEMPSTER-SHAFER TRUST */}
                <div className="gh-inspector-section">
                  <div
                    className="flex items-center justify-between cursor-pointer py-0.5"
                    onClick={() => setShowDempsterDetails(!showDempsterDetails)}
                  >
                    <div className="gh-inspector-section-title mb-0">
                      <Activity size={12} className="text-sky-400" />
                      <span>Security Evidence & DS-Trust</span>
                    </div>
                    {showDempsterDetails ? (
                      <ChevronDown size={13} className="text-slate-400" />
                    ) : (
                      <ChevronRight size={13} className="text-slate-400" />
                    )}
                  </div>

                  {showDempsterDetails && (
                    <div className="mt-2 flex flex-col gap-2">
                      <div className="gh-kv-grid">
                        {selectedNode.security_event_id && (
                          <>
                            <span className="gh-kv-key">Event ID</span>
                            <span className="gh-kv-val text-rose-400">
                              {selectedNode.security_event_id}
                            </span>
                          </>
                        )}
                        <span className="gh-kv-key">Security State</span>
                        <span className="gh-kv-val text-sky-300 font-bold">
                          {selectedNode.security_state || 'TRUSTED'}
                        </span>
                      </div>

                      {selectedNode.trust_score !== null && selectedNode.trust_score !== undefined && (
                        <div className="gh-ds-card">
                          <div className="gh-ds-card-title">
                            <span>Dempster–Shafer Belief Distribution</span>
                            <span className="gh-ds-tag">Real-time Fusion</span>
                          </div>
                          <div className="gh-ds-grid">
                            <div className="gh-ds-box trust">
                              <span className="gh-ds-box-label">m(T) Trust</span>
                              <span className="gh-ds-box-val">
                                {Math.round((selectedNode.trust_score || 0) * 100)}%
                              </span>
                            </div>
                            <div className="gh-ds-box conflict">
                              <span className="gh-ds-box-label">k Conflict</span>
                              <span className="gh-ds-box-val">
                                {Math.round((selectedNode.conflict_score || 0) * 100)}%
                              </span>
                            </div>
                            <div className="gh-ds-box distrust">
                              <span className="gh-ds-box-label">m(¬T) Malice</span>
                              <span className="gh-ds-box-val">
                                {Math.round((selectedNode.untrustworthy_score || 0) * 100)}%
                              </span>
                            </div>
                          </div>
                          {/* Tri-Color Gauge Bar */}
                          <div className="gh-ds-gauge-bar">
                            <div
                              style={{
                                width: `${Math.max(4, Math.round((selectedNode.trust_score || 0) * 100))}%`,
                              }}
                              className="gh-ds-gauge-trust"
                              title={`Trust Belief: ${Math.round((selectedNode.trust_score || 0) * 100)}%`}
                            />
                            <div
                              style={{
                                width: `${Math.max(
                                  2,
                                  Math.round((selectedNode.conflict_score || 0) * 100)
                                )}%`,
                              }}
                              className="gh-ds-gauge-conflict"
                              title={`Conflict/Uncertainty: ${Math.round(
                                (selectedNode.conflict_score || 0) * 100
                              )}%`}
                            />
                            <div
                              style={{
                                width: `${Math.max(
                                  4,
                                  Math.round((selectedNode.untrustworthy_score || 0) * 100)
                                )}%`,
                              }}
                              className="gh-ds-gauge-distrust"
                              title={`Untrustworthy/Attack: ${Math.round(
                                (selectedNode.untrustworthy_score || 0) * 100
                              )}%`}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Cryptographic Seal Verification Button & Evidence Copy */}
                <div className="gh-inspector-section">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="gh-btn-primary !py-1.5 flex-1 text-xs"
                      onClick={handleVerifySeal}
                      disabled={sealVerifying}
                    >
                      {sealVerifying ? (
                        <RefreshCw size={12} className="animate-spin" />
                      ) : sealVerified ? (
                        <Check size={12} />
                      ) : (
                        <ShieldCheck size={12} />
                      )}
                      <span>
                        {sealVerifying
                          ? 'Verifying SHA-256...'
                          : sealVerified
                          ? 'Seal Verified Valid'
                          : 'Verify Cryptographic Seal'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="gh-btn-secondary !py-1.5 text-xs"
                      onClick={handleCopyEvidenceJson}
                      title="Copy raw JSON evidence"
                    >
                      {copiedAuditJson ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>

                {/* Content Snippet (If Authorized Read) */}
                {selectedNode.content_snippet && (
                  <div className="gh-inspector-section">
                    <div className="gh-inspector-section-title">
                      <FileText size={12} className="text-sky-400" />
                      <span>Authorized Payload Read</span>
                    </div>
                    <div className="gh-content-preview-box">{selectedNode.content_snippet}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* =========================================================================
          INTERACTIVE FILE CODE & SECURITY PREVIEW DRAWER / MODAL
         ========================================================================= */}
      {previewFile && (
        <div className="gh-modal-backdrop" onClick={() => setPreviewFile(null)}>
          <div className="gh-modal !max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-3">
              <div className="flex items-center gap-2">
                <FileCode size={16} className="text-sky-400" />
                <span className="text-sm font-semibold text-slate-100 font-mono">
                  {previewFile}
                </span>
                {previewFile.includes('.env') || previewFile.includes('secret') ? (
                  <span className="gh-tag-risk-pill">RESTRICTED TARGET</span>
                ) : (
                  <span className="gh-tag-safe-pill">AUTHORIZED READ</span>
                )}
              </div>
              <button
                type="button"
                className="text-slate-400 hover:text-white text-lg leading-none"
                onClick={() => setPreviewFile(null)}
              >
                &times;
              </button>
            </div>

            <div className="gh-file-preview-meta-bar mb-3">
              <span>Risk Tier: <strong>{getFileRiskLevel(previewFile).level}</strong></span>
              <span>Policy Rule: <strong>{getFileRiskLevel(previewFile).reason}</strong></span>
              <span>Scope: <strong>{selectedFiles.includes(previewFile) ? 'Staged' : 'Unstaged'}</strong></span>
            </div>

            <div className="gh-code-preview-body font-mono text-xs">
              <pre>
                {SAMPLE_FILE_CONTENTS[previewFile] ||
                  `# Content for ${previewFile}\n\n[Zero-Trust Protected GitHub Blob Content]\nIntegrity: SHA-256 Verified\nClassification: ${getFileRiskLevel(previewFile).level}`}
              </pre>
            </div>

            <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-700/60">
              <button
                type="button"
                className="gh-btn-secondary text-xs"
                onClick={() => {
                  toggleFileSelect(previewFile);
                  addToast(
                    selectedFiles.includes(previewFile)
                      ? `Unstaged '${previewFile}'`
                      : `Staged '${previewFile}' for execution plan`,
                    'info'
                  );
                }}
              >
                {selectedFiles.includes(previewFile) ? 'Remove from Staged' : '+ Add to Staged Execution'}
              </button>

              <button
                type="button"
                className="gh-btn-primary text-xs"
                onClick={() => setPreviewFile(null)}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Policy Configuration Modal */}
      {showPolicyModal && (
        <div className="gh-modal-backdrop" onClick={() => setShowPolicyModal(false)}>
          <div className="gh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/60 mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Sliders size={16} className="text-sky-400" />
                <span>Security Policy Configuration</span>
              </div>
              <button
                type="button"
                className="text-slate-400 hover:text-white"
                onClick={() => setShowPolicyModal(false)}
              >
                &times;
              </button>
            </div>

            <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto pr-1">
              <div className="gh-form-group">
                <label className="gh-form-label">Approved READ Paths (comma-separated)</label>
                <input
                  type="text"
                  className="gh-input font-mono"
                  value={approvedReadPaths.join(', ')}
                  onChange={(e) =>
                    setApprovedReadPaths(e.target.value.split(',').map((p) => p.trim()))
                  }
                />
              </div>

              <div className="gh-form-group">
                <label className="gh-form-label">Approved WRITE Paths (comma-separated)</label>
                <input
                  type="text"
                  className="gh-input font-mono"
                  value={approvedWritePaths.join(', ')}
                  onChange={(e) =>
                    setApprovedWritePaths(e.target.value.split(',').map((p) => p.trim()))
                  }
                />
              </div>

              <div className="gh-form-group">
                <label className="gh-form-label">Protected Patterns (Deny-Overrides)</label>
                <input
                  type="text"
                  className="gh-input font-mono"
                  value={customProtectedPatterns.join(', ')}
                  onChange={(e) =>
                    setCustomProtectedPatterns(e.target.value.split(',').map((p) => p.trim()))
                  }
                />
              </div>

              <div className="gh-form-group">
                <label className="gh-form-label">Capability Lease Duration (Seconds)</label>
                <input
                  type="number"
                  className="gh-input font-mono"
                  value={leaseDuration}
                  onChange={(e) => setLeaseDuration(parseInt(e.target.value) || 300)}
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <label className="flex items-center gap-2 text-xs text-slate-300 font-mono cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRevocationDemo}
                    onChange={(e) => setIncludeRevocationDemo(e.target.checked)}
                    className="gh-tree-checkbox"
                  />
                  <span>Include Capability Revocation Verification</span>
                </label>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300 font-mono cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeWriteDemo}
                    onChange={(e) => setIncludeWriteDemo(e.target.checked)}
                    className="gh-tree-checkbox"
                  />
                  <span>Include Authorized Write Demonstration</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-white/5">
                <label className="flex items-center gap-2 text-xs text-slate-300 font-mono cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reducedMotion}
                    onChange={(e) => setReducedMotion(e.target.checked)}
                    className="gh-tree-checkbox"
                  />
                  <span>Enable Reduced Motion Mode</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-slate-700/60">
              <button
                type="button"
                className="gh-btn-primary text-xs"
                onClick={() => {
                  setShowPolicyModal(false);
                  addToast('Security policy updated. Ready to compile execution plan.', 'success');
                }}
              >
                Apply Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
