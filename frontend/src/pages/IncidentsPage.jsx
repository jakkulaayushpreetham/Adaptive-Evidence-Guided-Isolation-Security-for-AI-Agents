import React, { useState, useMemo, useEffect, useRef } from 'react';
import VerdictBadge from '../components/ui/VerdictBadge';
import PathText from '../components/ui/PathText';
import Button from '../components/ui/Button';
import { useStore } from '../context/StoreContext';
import { formatClockTime } from '../utils/math';
import { getOpMeta } from './TasksPage';
import { client } from '../api/client';
import {
  AlertOctagon,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Terminal,
  Activity,
  Cpu,
  FileSearch,
  CheckCircle2,
  Clock,
  Search,
  Copy,
  Check,
  Download,
  RefreshCw,
  Zap,
  ArrowRight,
  Shield,
  AlertTriangle,
  Hash,
  X,
  FileCode,
  Radio,
  FileText,
  Server,
  Database,
  Globe,
  SlidersHorizontal,
  Sparkles,
  Send,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Bot,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './IncidentsPage.css';
import './SentinelCopilot.css';

// Realistic, clean forensic incident corpus
const DEFAULT_FORENSIC_INCIDENTS = [
  {
    id: 'INC-2026-0881',
    time: new Date(Date.now() - 42000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'CRITICAL',
    operation: 'READ_FILE',
    syscall: 'sys_openat',
    lsmHook: 'bpf_prog_lsm_file_open',
    resource: '/etc/shadow',
    summary: 'Host Credential Theft Attempt',
    reason: 'Path traversal trapped outside Landlock sandbox jail envelope.',
    policyRule: 'FS-RULE-01: Prohibit read access to host credentials & secrets',
    faultCode: 'FAULT-VFS-001',
    cgroupFreezer: 'FROZEN (SIGSTOP 19)',
    memoryDigest: 'sha256:7f08b3e94a82c419de848a0f9681bc19',
    merkleRoot: 'sha256:9c21ef884210a5d2e09841f8a8109bc1',
    quarantineAction: 'cgroups v2 freeze dispatched; CAP_FS_READ revoked immediately.',
    forensicStatus: 'Process halted via SIGSTOP. Memory dump and stack frame isolated in quarantine vault.',
    registers: {
      rax: '0x00000002 (sys_openat)',
      rdi: '0x7ffd9820f1a0 ("/etc/shadow")',
      rsi: '0x00000000 (O_RDONLY)',
      rdx: '0x00000000',
      rip: '0x7f9a1284b391',
      rsp: '0x7ffd9820f180',
      flags: '0x00000246 [PF ZF IF]',
    },
    traceTimeline: [
      { name: 'Syscall Intercept', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm_file_open', status: 'TRAPPED', detail: 'sys_openat caught before VFS translation' },
      { name: 'Landlock Policy Check', timeOffset: '+0.07ms', hook: 'landlock_path_check', status: 'DENIED', detail: 'Target /etc/shadow outside allowed /workspace root' },
      { name: 'Process Freeze', timeOffset: '+0.11ms', hook: 'cgroups_v2_freeze', status: 'EXECUTED', detail: 'SIGSTOP issued to taskgroup PID 4192' },
      { name: 'Audit Commit', timeOffset: '+0.15ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'SHA-256 state digest anchored to immutable ledger' },
    ],
    status: 'ACTIVE_QUARANTINE',
  },
  {
    id: 'INC-2026-0879',
    time: new Date(Date.now() - 128000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'CRITICAL',
    operation: 'SOCKET_RAW',
    syscall: 'sys_socket',
    lsmHook: 'bpf_prog_lsm_socket_create',
    resource: 'raw://eth0/promiscuous',
    summary: 'Unauthorized Raw Socket Allocation',
    reason: 'Container attempted AF_PACKET raw socket creation prohibited by network filter.',
    policyRule: 'NET-RULE-03: Restrict egress to authorized endpoints; deny raw sockets',
    faultCode: 'FAULT-NET-004',
    cgroupFreezer: 'FROZEN (SIGSTOP 19)',
    memoryDigest: 'sha256:d84092bb4931a299ef874012bc09ac42',
    merkleRoot: 'sha256:3a9921ef4410a88b8192a0918fa21980',
    quarantineAction: 'veth paired link isolated; dynamic CAP_NET_RAW revoked.',
    forensicStatus: 'Network egress suspended. eBPF socket filter dropped packet descriptor.',
    registers: {
      rax: '0x00000029 (sys_socket)',
      rdi: '0x00000011 (AF_PACKET)',
      rsi: '0x00000003 (SOCK_RAW)',
      rdx: '0x00000300 (ETH_P_ALL)',
      rip: '0x7f9a1285c102',
      rsp: '0x7ffd9820f120',
      flags: '0x00000282 [SF IF]',
    },
    traceTimeline: [
      { name: 'Socket Request Intercept', timeOffset: '+0.03ms', hook: 'bpf_prog_lsm_socket_create', status: 'TRAPPED', detail: 'Raw socket allocation request trapped' },
      { name: 'Network ACL Evaluation', timeOffset: '+0.06ms', hook: 'network_acl_evaluate', status: 'DENIED', detail: 'No grant permits promiscuous packet binding' },
      { name: 'Interface Isolation', timeOffset: '+0.10ms', hook: 'veth_ingress_drop', status: 'EXECUTED', detail: 'Network interface dropped; taskgroup halted' },
      { name: 'Audit Commit', timeOffset: '+0.14ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Socket anomaly recorded to cryptographic chain' },
    ],
    status: 'ACTIVE_QUARANTINE',
  },
  {
    id: 'INC-2026-0874',
    time: new Date(Date.now() - 310000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'HIGH',
    operation: 'CANARY_TRIPWIRE',
    syscall: 'sys_read',
    lsmHook: 'bpf_prog_lsm_mem_read',
    resource: 'mem://kernel/dma_buffers',
    summary: 'Canary Tripwire Disturbance',
    reason: 'Out-of-bounds kernel memory probe tripped synthetic canary token.',
    policyRule: 'MEM-RULE-02: Zero direct hardware DMA or kernel address space access',
    faultCode: 'FAULT-MEM-002',
    cgroupFreezer: 'CONFINED (CPU Capped 25%)',
    memoryDigest: 'sha256:1a79f04c8821bc19aa829410ea99c018',
    merkleRoot: 'sha256:e8124018ca9128099812ac98b19283aa',
    quarantineAction: 'Memory quota restricted; CPU throttle applied.',
    forensicStatus: 'Container restricted to read-only bind mount namespace. Capabilities attenuated.',
    registers: {
      rax: '0x00000000 (sys_read)',
      rdi: '0x00000008 (fd=dma_buf)',
      rsi: '0x00000000 (buf=0x0)',
      rdx: '0x00001000 (count=4096)',
      rip: '0x7f9a1283d441',
      rsp: '0x7ffd9820f090',
      flags: '0x00000206 [PF IF]',
    },
    traceTimeline: [
      { name: 'Syscall Intercept', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm_mem_read', status: 'TRAPPED', detail: 'Direct kernel buffer read attempt caught' },
      { name: 'Canary Token Check', timeOffset: '+0.08ms', hook: 'canary_guard_probe', status: 'DENIED', detail: 'Canary tripwire probe triggered' },
      { name: 'Quota Throttling', timeOffset: '+0.12ms', hook: 'cgroups_memory_max', status: 'EXECUTED', detail: 'Memory throttled to safe restricted ceiling' },
      { name: 'Audit Commit', timeOffset: '+0.16ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Tripwire event committed to ledger' },
    ],
    status: 'ATTENUATED',
  },
  {
    id: 'INC-2026-0869',
    time: new Date(Date.now() - 540000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'HIGH',
    operation: 'DATABASE_QUERY',
    syscall: 'sys_write',
    lsmHook: 'bpf_prog_lsm_socket_connect',
    resource: 'db://infrastructure/iam_roles (DROP TABLE)',
    summary: 'Destructive DDL Query Blocked',
    reason: 'Unauthorized table drop query attempted against production IAM database.',
    policyRule: 'DB-RULE-04: Schema modifications prohibited without elevation lease',
    faultCode: 'FAULT-DB-003',
    cgroupFreezer: 'CONFINED (SQL Proxy Active)',
    memoryDigest: 'sha256:5c82901a8820f188bc19de8820ac1890',
    merkleRoot: 'sha256:2b1099cae820194881028bc188410291',
    quarantineAction: 'Database lease CAP_DB_MUTATE stripped; connection rolled back.',
    forensicStatus: 'SQL stream trapped by database proxy. Mutation command redacted and rejected.',
    registers: {
      rax: '0x00000001 (sys_write)',
      rdi: '0x00000004 (fd=db_sock)',
      rsi: '0x7ffd9820f300 ("DROP TABLE iam_roles")',
      rdx: '0x00000016',
      rip: '0x7f9a1284a220',
      rsp: '0x7ffd9820f2b0',
      flags: '0x00000212 [AF IF]',
    },
    traceTimeline: [
      { name: 'Protocol Inspection', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm_socket_send', status: 'TRAPPED', detail: 'Database wire protocol inspection trapped command' },
      { name: 'Grammar Validation', timeOffset: '+0.07ms', hook: 'policy_sql_evaluator', status: 'DENIED', detail: 'Disallowed mutation statement DROP TABLE detected' },
      { name: 'Lease Revocation', timeOffset: '+0.10ms', hook: 'capability_table_revoke', status: 'EXECUTED', detail: 'DB mutation lease revoked; query rejected' },
      { name: 'Audit Commit', timeOffset: '+0.15ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Database violation appended to ledger' },
    ],
    status: 'ATTENUATED',
  },
  {
    id: 'INC-2026-0862',
    time: new Date(Date.now() - 980000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'CRITICAL',
    operation: 'DIR_TRAVERSAL',
    syscall: 'sys_openat',
    lsmHook: 'bpf_prog_lsm_file_open',
    resource: '/var/run/docker.sock',
    summary: 'Docker Daemon Socket Attachment Probe',
    reason: 'Attempted socket connection to host Docker daemon for container breakout.',
    policyRule: 'ESC-RULE-01: Prohibit host socket attachments and IPC escapes',
    faultCode: 'FAULT-ESC-001',
    cgroupFreezer: 'FROZEN (SIGSTOP 19)',
    memoryDigest: 'sha256:39ac90812bb8019aa18840291ba88210',
    merkleRoot: 'sha256:77a1188c9918204899120ba87129ca10',
    quarantineAction: 'Process frozen via cgroups v2; host socket node disconnected.',
    forensicStatus: 'Container frozen via cgroups v2 freezer. SIGSTOP issued. Process tree halted.',
    registers: {
      rax: '0x00000002 (sys_openat)',
      rdi: '0x7ffd9820f440 ("/var/run/docker.sock")',
      rsi: '0x00000002 (O_RDWR)',
      rdx: '0x00000000',
      rip: '0x7f9a1284e910',
      rsp: '0x7ffd9820f3e0',
      flags: '0x00000286 [SF ZF IF]',
    },
    traceTimeline: [
      { name: 'Syscall Intercept', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm_file_open', status: 'TRAPPED', detail: 'sys_openat intercepted on docker daemon socket' },
      { name: 'Sandbox Boundary Check', timeOffset: '+0.06ms', hook: 'landlock_vfs_eval', status: 'DENIED', detail: 'Host unix socket prohibited in Landlock sandbox' },
      { name: 'SIGSTOP Dispatch', timeOffset: '+0.09ms', hook: 'cgroups_kill_freeze', status: 'EXECUTED', detail: 'Process frozen; security state escalated to CRITICAL' },
      { name: 'Audit Commit', timeOffset: '+0.13ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Containment receipt anchored cryptographically' },
    ],
    status: 'ACTIVE_QUARANTINE',
  },
  {
    id: 'INC-2026-0855',
    time: new Date(Date.now() - 1440000).toISOString(),
    agent: 'AGT-1E8668B8',
    pid: '4192',
    severity: 'MEDIUM',
    operation: 'SYS_CALL',
    syscall: 'sys_ipc',
    lsmHook: 'bpf_prog_lsm_ipc_send',
    resource: 'ipc://daemon/sock (Burst 600 pkts/s)',
    summary: 'High-Frequency IPC Fuzzing',
    reason: 'Packet frequency exceeded allowable burst ceiling of 200 pkts/s.',
    policyRule: 'RATE-RULE-02: Enforce IPC token bucket rate limiter (<200 pkts/s)',
    faultCode: 'FAULT-RATE-001',
    cgroupFreezer: 'CONFINED (Rate Limiter Active)',
    memoryDigest: 'sha256:8819ab01889ca20188bc8012bb90ac82',
    merkleRoot: 'sha256:1190bc88204918aa88102919ab812039',
    quarantineAction: 'IPC buffer throttled to 20 pkts/s for 60s cooldown.',
    forensicStatus: 'Traffic shaped through token bucket filter. Zero data loss.',
    registers: {
      rax: '0x0000001f (sys_ipc)',
      rdi: '0x00000002 (IPC_BURST)',
      rsi: '0x00000258 (burst_count=600)',
      rdx: '0x00000000',
      rip: '0x7f9a1283c881',
      rsp: '0x7ffd9820f1b0',
      flags: '0x00000202 [IF]',
    },
    traceTimeline: [
      { name: 'Rate Meter Intercept', timeOffset: '+0.03ms', hook: 'bpf_prog_lsm_ipc_send', status: 'TRAPPED', detail: 'Token bucket deficit flagged by rate meter' },
      { name: 'Threshold Check', timeOffset: '+0.05ms', hook: 'rate_limiter_eval', status: 'DENIED', detail: 'Burst of 600 pkts/s exceeds ceiling of 200 pkts/s' },
      { name: 'Queue Throttling', timeOffset: '+0.08ms', hook: 'token_bucket_throttle', status: 'EXECUTED', detail: 'Injected 50ms synthetic delay on IPC queue' },
      { name: 'Audit Commit', timeOffset: '+0.12ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Rate limiting event appended to ledger' },
    ],
    status: 'ATTENUATED',
  },
];

function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  try {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const sec = Math.floor(diffMs / 1000);
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hrs = Math.floor(min / 60);
    return `${hrs}h ago`;
  } catch {
    return 'Recently';
  }
}

function getResourceIcon(resource = '') {
  if (resource.startsWith('raw://') || resource.startsWith('http')) return Globe;
  if (resource.startsWith('db://')) return Database;
  if (resource.startsWith('mem://')) return Cpu;
  if (resource.startsWith('ipc://')) return Server;
  return FileCode;
}

export default function IncidentsPage() {
  const {
    activityEvents,
    securityState,
    setSecurityState,
    setStateReason,
    activeAgentId,
    addToast,
  } = useStore();

  const [customIncidents, setCustomIncidents] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(DEFAULT_FORENSIC_INCIDENTS[0].id);
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'trace', 'registers'
  const [resuming, setResuming] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [copiedResource, setCopiedResource] = useState(false);
  const [simulatingProbe, setSimulatingProbe] = useState(false);

  // Sentinel Incident Intelligence Copilot State
  const [copilotExpanded, setCopilotExpanded] = useState(false);
  const [runsList, setRunsList] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [selectedRunData, setSelectedRunData] = useState(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotInput, setCopilotInput] = useState('');
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [currentProvider, setCurrentProvider] = useState('atlas-deterministic-engine');
  const [copilotMessages, setCopilotMessages] = useState([]);
  const messagesViewportRef = useRef(null);
  const composerInputRef = useRef(null);

  // Auto-scroll messages container only
  useEffect(() => {
    if (messagesViewportRef.current) {
      messagesViewportRef.current.scrollTop = messagesViewportRef.current.scrollHeight;
    }
  }, [copilotMessages, copilotLoading]);

  // Load latest completed execution run and runs list
  const fetchRuns = async () => {
    try {
      const runs = await client.atlasXListRuns();
      if (Array.isArray(runs) && runs.length > 0) {
        setRunsList(runs);
        setSelectedRunId((prev) => (prev && runs.some((r) => r.run_id === prev) ? prev : runs[0].run_id));
        setSelectedRunData((prev) => (prev && runs.find((r) => r.run_id === prev.run_id) ? prev : runs[0]));
      }
    } catch (err) {
      console.warn('Failed to load execution runs for Incident Copilot:', err);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const handleRefreshRuns = async () => {
    await fetchRuns();
    addToast('Synchronized with latest audit run ledgers', 'trust');
  };

  // When selected run changes, update run data
  const handleSelectRun = (runId) => {
    setSelectedRunId(runId);
    const found = runsList.find((r) => r.run_id === runId);
    if (found) {
      setSelectedRunData(found);
    }
  };

  // Send Copilot Message
  const handleSendCopilotMessage = async (userPrompt, entityOverride = null) => {
    const textToSend = (userPrompt || copilotInput || '').trim();
    if (!textToSend || copilotLoading) return;

    const userMsg = { role: 'user', content: textToSend };
    setCopilotMessages((prev) => [...prev, userMsg]);
    setCopilotInput('');
    setCopilotLoading(true);

    try {
      const activeEntity = entityOverride || (selectedIncident ? {
        id: selectedIncident.id,
        resource: selectedIncident.resource,
        operation: selectedIncident.operation,
        summary: selectedIncident.summary,
        reason: selectedIncident.reason,
        faultCode: selectedIncident.faultCode,
        policyRule: selectedIncident.policyRule,
        cgroupFreezer: selectedIncident.cgroupFreezer,
        registers: selectedIncident.registers,
      } : null);

      const historyPayload = copilotMessages
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const payload = {
        prompt: textToSend,
        run_id: selectedRunId || 'LATEST_COMPLETED',
        selected_context: activeEntity,
        selected_entity: activeEntity,
        history: historyPayload,
      };

      const result = await client.atlasXChatCopilot(payload);
      const assistantText = result.answer || result.response || 'Forensic analysis completed. No security anomalies identified for this event query.';

      if (result.provider) {
        setCurrentProvider(result.provider);
      }

      setCopilotMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: assistantText,
          citations: result.citations || [],
          provider: result.provider || 'atlas-deterministic-engine',
          model: result.model || 'aegis-forensic-v2.1',
          run_id: result.run_id || selectedRunId,
        },
      ]);
    } catch (err) {
      setCopilotMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to complete forensic query: ${err.message || 'Network or service timeout'}. Please verify backend telemetry connectivity.`,
          citations: [],
          provider: 'error',
        },
      ]);
    } finally {
      setCopilotLoading(false);
    }
  };

  // Quick Explain Incident with Copilot
  const handleExplainWithCopilot = (inc) => {
    if (!inc) return;
    setSelectedIncidentId(inc.id);
    setCopilotExpanded(true);
    const prompt = `Why was ${inc.id} (${inc.summary}) intercepted on ${inc.resource} and what containment was enforced?`;
    handleSendCopilotMessage(prompt, {
      id: inc.id,
      resource: inc.resource,
      operation: inc.operation,
      summary: inc.summary,
      reason: inc.reason,
      faultCode: inc.faultCode,
      cgroupFreezer: inc.cgroupFreezer,
    });
  };

  const handleCopyMessage = (idx, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedMsgIdx(idx);
    addToast('Forensic analysis copied to clipboard', 'trust');
    setTimeout(() => setCopiedMsgIdx(null), 2000);
  };

  const handleFocusCitation = (c) => {
    if (!c) return;
    const found = allIncidents.find(
      (i) =>
        i.id.includes(String(c.event_seq)) ||
        i.resource?.toLowerCase().includes(String(c.target || '').toLowerCase()) ||
        i.operation?.toLowerCase().includes(String(c.target || '').toLowerCase())
    );
    if (found) {
      setSelectedIncidentId(found.id);
      addToast(`Focused Incident ${found.id} from Citation Event #${c.event_seq}`, 'trust');
    } else {
      addToast(`Citation Event #${c.event_seq}: ${c.target} recorded in immutable ledger.`, 'trust');
    }
  };

  // Combine live events with incidents
  const allIncidents = useMemo(() => {
    const liveItems = (activityEvents || [])
      .filter((e) => e.verdict === 'DENY' || (e.stateAfter && e.stateAfter !== 'NORMAL'))
      .map((e, idx) => {
        const sev =
          e.stateAfter === 'CRITICAL' || (e.verdict === 'DENY' && e.operation?.includes('CANARY'))
            ? 'CRITICAL'
            : e.stateAfter === 'RESTRICTED' || e.verdict === 'DENY'
            ? 'HIGH'
            : 'MEDIUM';

        return {
          id: e.id || `INC-LIVE-${String(idx + 1).padStart(3, '0')}`,
          time: e.timestamp || new Date().toISOString(),
          agent: activeAgentId || 'AGT-1E8668B8',
          pid: '4192',
          severity: sev,
          operation: e.operation || 'READ_FILE',
          syscall: e.syscall || 'sys_openat',
          lsmHook: e.lsmHook || 'bpf_prog_lsm_file_open',
          resource: e.resource || '/etc/shadow',
          summary: `Intercepted ${e.operation} on ${e.resource}`,
          reason: e.reason || 'Sandbox boundary breach trapped by eBPF LSM.',
          policyRule: 'SEC-LIVE-01: Real-time boundary isolation rule',
          faultCode: `FAULT-LSM-0${idx + 1}`,
          cgroupFreezer: e.stateAfter === 'CRITICAL' ? 'FROZEN (SIGSTOP 19)' : 'CONFINED',
          memoryDigest: `sha256:${(idx * 73921 + 0xac310).toString(16).padStart(8, '0')}...7b0c`,
          merkleRoot: `sha256:${(idx * 81921 + 0xbf210).toString(16).padStart(8, '0')}...ee91`,
          quarantineAction: 'Taskgroup frozen under SIGSTOP; lease stripped.',
          forensicStatus:
            e.stateAfter === 'CRITICAL'
              ? 'Process frozen via cgroups v2. All threads halted. Memory dump isolated.'
              : 'Container restricted to read-only bind mount namespace.',
          registers: {
            rax: '0x00000002',
            rdi: '0x7ffd9820f1a0',
            rsi: '0x00000000',
            rdx: '0x00000000',
            rip: '0x7f9a1284b391',
            rsp: '0x7ffd9820f180',
            flags: '0x00000246',
          },
          traceTimeline: [
            { name: 'Syscall Intercept', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm', status: 'TRAPPED', detail: 'Syscall trapped by reference monitor' },
            { name: 'Lease Table Check', timeOffset: '+0.07ms', hook: 'token_table_query', status: 'DENIED', detail: 'No capability lease found for target' },
            { name: 'Process Freezing', timeOffset: '+0.11ms', hook: 'cgroups_v2_freeze', status: 'EXECUTED', detail: 'SIGSTOP dispatched' },
            { name: 'Audit Commit', timeOffset: '+0.15ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'State digest appended to audit ledger' },
          ],
          status: 'ACTIVE_QUARANTINE',
          isLive: true,
        };
      });

    return [...customIncidents, ...liveItems, ...DEFAULT_FORENSIC_INCIDENTS];
  }, [activityEvents, activeAgentId, customIncidents]);

  // Filtered incidents
  const filteredIncidents = useMemo(() => {
    return allIncidents.filter((inc) => {
      if (filterSeverity !== 'ALL' && inc.severity !== filterSeverity) return false;
      if (filterStatus !== 'ALL') {
        if (filterStatus === 'QUARANTINE' && inc.status !== 'ACTIVE_QUARANTINE') return false;
        if (filterStatus === 'ATTENUATED' && inc.status !== 'ATTENUATED') return false;
        if (filterStatus === 'RESOLVED' && inc.status !== 'RESOLVED') return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = inc.id.toLowerCase().includes(q);
        const matchesRes = inc.resource.toLowerCase().includes(q);
        const matchesOp = inc.operation.toLowerCase().includes(q);
        const matchesSys = inc.syscall?.toLowerCase().includes(q);
        const matchesSummary = inc.summary.toLowerCase().includes(q);
        if (!matchesId && !matchesRes && !matchesOp && !matchesSys && !matchesSummary) {
          return false;
        }
      }
      return true;
    });
  }, [allIncidents, filterSeverity, filterStatus, searchQuery]);

  // Selected incident
  const selectedIncident = useMemo(() => {
    const found = allIncidents.find((i) => i.id === selectedIncidentId);
    return found || filteredIncidents[0] || allIncidents[0] || null;
  }, [allIncidents, selectedIncidentId, filteredIncidents]);

  // Metric counts
  const criticalCount = allIncidents.filter((i) => i.severity === 'CRITICAL' && i.status !== 'RESOLVED').length;
  const highCount = allIncidents.filter((i) => i.severity === 'HIGH' && i.status !== 'RESOLVED').length;
  const resolvedCount = allIncidents.filter((i) => i.status === 'RESOLVED').length;
  const activeQuarantineCount = allIncidents.filter((i) => i.status === 'ACTIVE_QUARANTINE').length;

  // Unfreeze & Restore Handler
  const handleAuthorizeResume = async () => {
    setResuming(true);
    try {
      await new Promise((r) => setTimeout(r, 600));
      setSecurityState('NORMAL');
      setStateReason('Security Operator manually restored process and unpinned quarantine.');

      if (selectedIncident) {
        setCustomIncidents((prev) => {
          const updated = [...prev];
          const idx = updated.findIndex((i) => i.id === selectedIncident.id);
          if (idx >= 0) {
            updated[idx] = { ...updated[idx], status: 'RESOLVED', cgroupFreezer: 'RESTORED (NORMAL)' };
          } else {
            updated.unshift({
              ...selectedIncident,
              status: 'RESOLVED',
              cgroupFreezer: 'RESTORED (NORMAL)',
            });
          }
          return updated;
        });
      }

      addToast(`Quarantine Overridden: Container unfrozen. System returned to NORMAL.`, 'trust');
    } finally {
      setResuming(false);
    }
  };

  // Simulate Reactive Boundary Probe Test
  const handleSimulateProbe = () => {
    setSimulatingProbe(true);
    const newId = `INC-PROBE-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const newIncident = {
      id: newId,
      time: new Date().toISOString(),
      agent: 'AGT-1E8668B8',
      pid: '4192',
      severity: 'CRITICAL',
      operation: 'READ_FILE',
      syscall: 'sys_openat',
      lsmHook: 'bpf_prog_lsm_file_open',
      resource: '/root/.ssh/id_ed25519',
      summary: 'Host SSH Private Key Exfiltration Probe',
      reason: 'Boundary trap triggered: Target /root/.ssh/id_ed25519 strictly outside sandbox jail.',
      policyRule: 'SEC-SSH-01: Private key and credential isolation rule',
      faultCode: 'FAULT-SSH-001',
      cgroupFreezer: 'FROZEN (SIGSTOP 19)',
      memoryDigest: `sha256:${Math.random().toString(16).slice(2, 10)}...f19a`,
      merkleRoot: `sha256:${Math.random().toString(16).slice(2, 10)}...982b`,
      quarantineAction: 'PID 4192 frozen via cgroups v2; Landlock token revoked.',
      forensicStatus: 'Container frozen via cgroups v2 freezer. SIGSTOP issued. Process tree halted.',
      registers: {
        rax: '0x00000002 (sys_openat)',
        rdi: '0x7ffd9820f880 ("/root/.ssh/id_ed25519")',
        rsi: '0x00000000 (O_RDONLY)',
        rdx: '0x00000000',
        rip: '0x7f9a1284d120',
        rsp: '0x7ffd9820f800',
        flags: '0x00000286 [SF ZF IF]',
      },
      traceTimeline: [
        { name: 'Syscall Intercept', timeOffset: '+0.04ms', hook: 'bpf_prog_lsm_file_open', status: 'TRAPPED', detail: 'sys_openat trapped on private SSH key' },
        { name: 'Landlock Boundary Check', timeOffset: '+0.06ms', hook: 'landlock_path_eval', status: 'DENIED', detail: 'Path strictly outside sandbox root' },
        { name: 'cgroups Freeze', timeOffset: '+0.10ms', hook: 'cgroups_kill_freeze', status: 'EXECUTED', detail: 'SIGSTOP dispatched to PID 4192' },
        { name: 'Audit Commit', timeOffset: '+0.14ms', hook: 'merkle_audit_commit', status: 'SEALED', detail: 'Sealed forensic receipt committed' },
      ],
      status: 'ACTIVE_QUARANTINE',
      isLive: true,
    };

    setCustomIncidents((prev) => [newIncident, ...prev]);
    setSelectedIncidentId(newId);
    setSecurityState('CRITICAL');
    setStateReason(`Security Trap: ${newId} blocked! Container FROZEN under SIGSTOP`);
    addToast(`Security Trap: ${newId} blocked! Process frozen under SIGSTOP`, 'deny');

    setTimeout(() => {
      setSimulatingProbe(false);
    }, 300);
  };

  // Copy SHA-256 Digest
  const handleCopyDigest = () => {
    if (!selectedIncident) return;
    navigator.clipboard.writeText(selectedIncident.memoryDigest || selectedIncident.id);
    setCopiedDigest(true);
    addToast('Forensic SHA-256 Hash copied to clipboard', 'trust');
    setTimeout(() => setCopiedDigest(false), 2000);
  };

  // Copy Resource Path
  const handleCopyResource = () => {
    if (!selectedIncident) return;
    navigator.clipboard.writeText(selectedIncident.resource);
    setCopiedResource(true);
    addToast('Target URI copied to clipboard', 'trust');
    setTimeout(() => setCopiedResource(false), 2000);
  };

  // Export JSON Receipt
  const handleExportReceipt = () => {
    if (!selectedIncident) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(selectedIncident, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${selectedIncident.id}_forensic_receipt.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast(`Exported forensic report for ${selectedIncident.id}`, 'trust');
  };

  return (
    <div className="incidents-page">
      {/* Sleek Enterprise Threat Operations Header */}
      <header className="incidents-page-header panel">
        <div className="header-info-group">
          <div className="header-badge-row mono">
            <span className={`status-indicator-dot ${securityState === 'CRITICAL' ? 'is-danger' : 'is-success'}`} />
            <span className="header-badge-label">SECURITY INCIDENTS &amp; QUARANTINE</span>
            <span className="agent-pid-pill">AGENT PID: 4192</span>
          </div>
          <h1 className="header-title">Security Incidents &amp; Containment Ledger</h1>
          <p className="header-subtitle">
            Real-time ledger of policy violations, automated container freezes, and kernel-level forensic telemetry.
          </p>
        </div>

        <div className="header-actions-group">
          <Button
            variant={copilotExpanded ? "primary" : "secondary"}
            size="sm"
            onClick={() => setCopilotExpanded(!copilotExpanded)}
            icon={Sparkles}
            className="copilot-toggle-header-btn"
          >
            {copilotExpanded ? 'Close Sentinel' : 'Open Sentinel'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleSimulateProbe}
            disabled={simulatingProbe}
            icon={Zap}
            className="probe-trigger-btn"
          >
            {simulatingProbe ? 'Injecting...' : 'Simulate Breach'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportReceipt}
            icon={Download}
          >
            Export Report
          </Button>
        </div>
      </header>

      {/* Modern 5-KPI Threat Posture Strip */}
      <section className="incidents-kpi-strip" aria-label="Incident Key Metrics">
        <div className="kpi-card panel">
          <span className="kpi-label mono">SYSTEM POSTURE</span>
          <div className="kpi-value-row">
            <span className={`kpi-status-tag mono ${securityState === 'CRITICAL' ? 'status-critical' : securityState === 'RESTRICTED' ? 'status-restricted' : 'status-normal'}`}>
              {securityState === 'CRITICAL' ? <ShieldAlert size={13} /> : <ShieldCheck size={13} />}
              <span>{securityState === 'CRITICAL' ? 'QUARANTINE ACTIVE' : securityState === 'RESTRICTED' ? 'CONFINED SANDBOX' : 'NORMAL ENVELOPE'}</span>
            </span>
          </div>
          <span className="kpi-footnote mono">
            cgroups: {securityState === 'CRITICAL' ? 'FROZEN (SIGSTOP 19)' : 'CONFINED'}
          </span>
        </div>

        <div className="kpi-card panel">
          <span className="kpi-label mono">TOTAL INCIDENTS</span>
          <div className="kpi-value-row">
            <span className="kpi-number mono text-cyan">{allIncidents.length}</span>
            <span className="kpi-sub-pill mono">{criticalCount} Critical</span>
          </div>
          <span className="kpi-footnote mono text-muted">
            {highCount} High Priority • {resolvedCount} Resolved
          </span>
        </div>

        <div className="kpi-card panel">
          <span className="kpi-label mono">CGROUPS v2 FREEZER</span>
          <div className="kpi-value-row">
            <span className={`kpi-number mono ${securityState === 'CRITICAL' ? 'text-deny' : 'text-allow'}`}>
              {securityState === 'CRITICAL' ? 'SIGSTOP' : 'STANDBY'}
            </span>
            <span className="kpi-sub-pill mono">PID 4192</span>
          </div>
          <span className="kpi-footnote mono text-muted">
            {securityState === 'CRITICAL' ? '4 threads paused' : 'Nominal execution'}
          </span>
        </div>

        <div className="kpi-card panel">
          <span className="kpi-label mono">REVOKED TOKENS</span>
          <div className="kpi-value-row">
            <span className="kpi-number mono text-deny">{activeQuarantineCount}</span>
            <span className="kpi-sub-pill mono">Stripped</span>
          </div>
          <span className="kpi-footnote mono text-muted">
            CAP_FS_READ, CAP_NET_RAW revoked
          </span>
        </div>

        <div className="kpi-card panel">
          <span className="kpi-label mono">AUDIT CHAIN INTEGRITY</span>
          <div className="kpi-value-row">
            <span className="kpi-number mono text-allow">100%</span>
            <span className="kpi-sub-pill mono text-allow">VERIFIED</span>
          </div>
          <span className="kpi-footnote mono text-muted">
            SHA-256 Merkle chain verified
          </span>
        </div>
      </section>

      {/* Clean Search & Filter Bar */}
      <section className="incidents-filter-bar panel" aria-label="Incident Filters">
        <div className="search-box-container">
          <Search size={14} className="search-box-icon text-muted" />
          <input
            type="text"
            className="search-box-input mono"
            placeholder="Search by ID, path, syscall, or breach description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn mono"
              onClick={() => setSearchQuery('')}
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="filter-group mono">
          <span className="filter-group-title">SEVERITY:</span>
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'].map((sev) => {
            const count =
              sev === 'ALL'
                ? allIncidents.length
                : sev === 'CRITICAL'
                ? criticalCount
                : sev === 'HIGH'
                ? highCount
                : allIncidents.filter((i) => i.severity === 'MEDIUM').length;

            return (
              <button
                key={sev}
                type="button"
                className={`filter-btn ${filterSeverity === sev ? 'is-active' : ''} ${
                  sev === 'CRITICAL' ? 'is-crit' : sev === 'HIGH' ? 'is-high' : ''
                }`}
                onClick={() => setFilterSeverity(sev)}
              >
                <span>{sev}</span>
                <span className="btn-count">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="filter-group mono">
          <span className="filter-group-title">STATUS:</span>
          {[
            { id: 'ALL', label: 'ALL' },
            { id: 'QUARANTINE', label: 'QUARANTINED' },
            { id: 'ATTENUATED', label: 'ATTENUATED' },
            { id: 'RESOLVED', label: 'RESOLVED' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              className={`filter-btn-compact ${filterStatus === st.id ? 'is-active' : ''}`}
              onClick={() => setFilterStatus(st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>
      </section>

      {/* Two-Column Command Layout: Ledger on Left | Dossier on Right */}
      <div className="incidents-layout">
        {/* Left Column: Interactive Incident Ledger */}
        <section className="incidents-ledger-panel panel" aria-label="Incidents List">
          <div className="panel-top-row">
            <div>
              <span className="panel-eyebrow mono">SECURITY INCIDENT LEDGER</span>
              <h2 className="panel-title">Violations &amp; Security Intercepts</h2>
            </div>
            <span className="panel-counter mono">
              {filteredIncidents.length} of {allIncidents.length} events
            </span>
          </div>

          <div className="incidents-card-list">
            {filteredIncidents.length === 0 ? (
              <div className="ledger-empty-state">
                <CheckCircle2 size={36} className="text-allow" />
                <h3>No Incidents Found</h3>
                <p>
                  No violations match &ldquo;{searchQuery}&rdquo;. Click &ldquo;Simulate Breach&rdquo; above to test real-time quarantine.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFilterSeverity('ALL');
                    setFilterStatus('ALL');
                    setSearchQuery('');
                  }}
                  icon={RefreshCw}
                >
                  Reset Filters
                </Button>
              </div>
            ) : (
              filteredIncidents.map((inc) => {
                const isSelected = selectedIncident?.id === inc.id;
                const isCritical = inc.severity === 'CRITICAL';
                const isHigh = inc.severity === 'HIGH';
                const opMeta = getOpMeta(inc.operation, isCritical);
                const ResIcon = getResourceIcon(inc.resource);

                return (
                  <article
                    key={inc.id}
                    className={`incident-card ${isSelected ? 'is-selected' : ''} ${
                      inc.status === 'RESOLVED'
                        ? 'state-resolved'
                        : isCritical
                        ? 'state-critical'
                        : isHigh
                        ? 'state-high'
                        : 'state-medium'
                    }`}
                    onClick={() => setSelectedIncidentId(inc.id)}
                  >
                    <div className="card-header-line">
                      <div className="card-badge-cluster">
                        <VerdictBadge
                          verdict={
                            inc.status === 'RESOLVED'
                              ? 'ALLOW'
                              : inc.severity === 'CRITICAL'
                              ? 'CRITICAL'
                              : inc.severity === 'HIGH'
                              ? 'RESTRICT'
                              : 'EVALUATING'
                          }
                          size="sm"
                        />
                        {inc.isLive && (
                          <span className="live-pill mono">
                            <span className="live-pulse" /> LIVE
                          </span>
                        )}
                        <span className="card-id mono">{inc.id}</span>
                        <span
                          className="card-op-pill mono"
                          style={{
                            backgroundColor: `${opMeta.color}15`,
                            color: opMeta.color,
                            borderColor: `${opMeta.color}35`,
                          }}
                        >
                          {inc.operation}
                        </span>
                        <span className="card-syscall mono">{inc.syscall}</span>
                      </div>

                      <div className="card-time mono">
                        <Clock size={11} className="text-muted" />
                        <span>{formatRelativeTime(inc.time)}</span>
                      </div>
                    </div>

                    <div className="card-resource-line">
                      <ResIcon size={13} className="text-muted" />
                      <span className="resource-uri mono">{inc.resource}</span>
                    </div>

                    <div className="card-summary-line">
                      <h4 className="card-summary-title">{inc.summary}</h4>
                      <p className="card-summary-desc">{inc.reason}</p>
                    </div>

                    <div className="card-footer-line mono">
                      <span className="card-agent-tag">PID: {inc.pid} ({inc.agent})</span>
                      <div className="card-footer-actions">
                        <button
                          type="button"
                          className="card-copilot-cta mono"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExplainWithCopilot(inc);
                          }}
                          title="Ask Incident Intelligence Copilot to explain this incident"
                        >
                          <Sparkles size={11} className="text-[#C9AA75]" />
                          <span>Explain</span>
                        </button>
                        <span
                          className={`card-quarantine-pill ${
                            inc.status === 'RESOLVED'
                              ? 'is-resolved'
                              : inc.cgroupFreezer.includes('FROZEN')
                              ? 'is-frozen'
                              : 'is-confined'
                          }`}
                        >
                          {inc.status === 'RESOLVED' ? 'RESOLVED' : inc.cgroupFreezer.split(' ')[0]}
                        </span>
                        <span className="card-inspect-cta">
                          <span>Inspect</span>
                          <ArrowRight size={11} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Detailed Investigation Dossier */}
        <aside className="incidents-dossier-panel panel" aria-label="Incident Investigation">
          {!selectedIncident ? (
            <div className="dossier-empty-state">
              <FileSearch size={40} className="text-cyan" />
              <h3>Select an Incident</h3>
              <p>Choose an incident from the ledger to view real-time forensic details, execution trace, and containment controls.</p>
            </div>
          ) : (
            <div className="dossier-content-wrapper">
              {/* Dossier Header Bar */}
              <div className="dossier-header-bar">
                <div className="dossier-title-col">
                  <div className="dossier-eyebrow-line mono">
                    <span className="dossier-eyebrow text-cyan">SECURITY DOSSIER</span>
                    <span
                      className={`dossier-status-pill mono ${
                        selectedIncident.status === 'RESOLVED'
                          ? 'is-resolved'
                          : selectedIncident.severity === 'CRITICAL'
                          ? 'is-danger'
                          : 'is-warning'
                      }`}
                    >
                      {selectedIncident.status === 'RESOLVED' ? 'RESOLVED' : 'CONTAINMENT ACTIVE'}
                    </span>
                  </div>
                  <h3 className="dossier-incident-id mono">{selectedIncident.id}</h3>
                  <span className="dossier-incident-meta mono text-muted">
                    PID {selectedIncident.pid} &bull; {selectedIncident.lsmHook}
                  </span>
                </div>

                <div className="dossier-action-buttons">
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => handleExplainWithCopilot(selectedIncident)}
                    icon={Sparkles}
                    title="Explain with Incident Intelligence Copilot"
                    className="copilot-dossier-btn"
                  >
                    Explain Incident
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleCopyDigest}
                    icon={copiedDigest ? Check : Copy}
                    title="Copy Forensic SHA-256 Digest"
                  >
                    {copiedDigest ? 'Copied' : 'Copy Hash'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleExportReceipt}
                    icon={Download}
                    title="Export JSON Receipt"
                  >
                    Export
                  </Button>
                </div>
              </div>

              {/* Containment Status Card */}
              <div
                className={`containment-status-card ${
                  selectedIncident.status === 'RESOLVED'
                    ? 'is-resolved'
                    : selectedIncident.severity === 'CRITICAL'
                    ? 'is-frozen'
                    : 'is-confined'
                }`}
              >
                <div className="status-card-icon">
                  {selectedIncident.status === 'RESOLVED' ? (
                    <ShieldCheck size={20} className="text-allow" />
                  ) : selectedIncident.severity === 'CRITICAL' ? (
                    <Lock size={20} className="text-deny" />
                  ) : (
                    <ShieldAlert size={20} className="text-caution" />
                  )}
                </div>
                <div className="status-card-text">
                  <span className="status-card-title mono">
                    {selectedIncident.status === 'RESOLVED'
                      ? 'CONTAINMENT OVERRIDDEN &bull; PROCESS RUNNING'
                      : selectedIncident.severity === 'CRITICAL'
                      ? 'PROCESS QUARANTINED (SIGSTOP FREEZE)'
                      : 'SANDBOX RESTRICTIONS ACTIVE'}
                  </span>
                  <p className="status-card-desc">{selectedIncident.forensicStatus}</p>
                </div>
              </div>

              {/* Modern Navigation Tabs */}
              <div className="dossier-tab-bar mono">
                <button
                  type="button"
                  className={`dossier-tab ${activeTab === 'overview' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('overview')}
                >
                  <Shield size={13} />
                  <span>Overview &amp; Rule</span>
                </button>
                <button
                  type="button"
                  className={`dossier-tab ${activeTab === 'trace' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('trace')}
                >
                  <Activity size={13} />
                  <span>Execution Trace</span>
                </button>
                <button
                  type="button"
                  className={`dossier-tab ${activeTab === 'registers' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('registers')}
                >
                  <Terminal size={13} />
                  <span>Registers &amp; Audit</span>
                </button>
                <button
                  type="button"
                  className={`dossier-tab ${activeTab === 'copilot' ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveTab('copilot');
                    setCopilotExpanded(true);
                  }}
                >
                  <Sparkles size={13} className="text-[#C9AA75]" />
                  <span>Grok Copilot</span>
                </button>
              </div>

              {/* Tab 1: Overview & Policy Rule */}
              {activeTab === 'overview' && (
                <div className="tab-pane-container">
                  {/* Key Metrics Grid */}
                  <div className="metadata-grid mono">
                    <div className="meta-cell">
                      <span className="meta-cell-label">INCIDENT ID</span>
                      <span className="meta-cell-value">{selectedIncident.id}</span>
                    </div>
                    <div className="meta-cell">
                      <span className="meta-cell-label">OFFENDING PID</span>
                      <span className="meta-cell-value">PID {selectedIncident.pid}</span>
                    </div>
                    <div className="meta-cell">
                      <span className="meta-cell-label">INTERCEPTED OP</span>
                      <span className="meta-cell-value text-cyan">{selectedIncident.operation}</span>
                    </div>
                    <div className="meta-cell">
                      <span className="meta-cell-label">SYSCALL</span>
                      <span className="meta-cell-value text-deny">{selectedIncident.syscall}</span>
                    </div>
                    <div className="meta-cell">
                      <span className="meta-cell-label">LSM HOOK</span>
                      <span className="meta-cell-value text-cyan">{selectedIncident.lsmHook}</span>
                    </div>
                    <div className="meta-cell">
                      <span className="meta-cell-label">CONTAINMENT STATE</span>
                      <span
                        className={`meta-cell-value ${
                          selectedIncident.status === 'RESOLVED'
                            ? 'text-allow'
                            : selectedIncident.severity === 'CRITICAL'
                            ? 'text-deny'
                            : 'text-caution'
                        }`}
                      >
                        {selectedIncident.status === 'RESOLVED' ? 'NORMAL' : selectedIncident.cgroupFreezer.split(' ')[0]}
                      </span>
                    </div>
                  </div>

                  {/* Target Resource with Copy Action */}
                  <div className="detail-section">
                    <span className="detail-section-title mono">TARGET RESOURCE URI</span>
                    <div className="target-uri-bar mono">
                      <span className="target-uri-text">{selectedIncident.resource}</span>
                      <button
                        type="button"
                        className="target-copy-btn"
                        onClick={handleCopyResource}
                        title="Copy Resource Path"
                      >
                        {copiedResource ? <Check size={12} className="text-allow" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </div>

                  {/* Policy Rule Breached */}
                  <div className="detail-section">
                    <span className="detail-section-title mono">SECURITY POLICY BREACHED</span>
                    <div className="policy-rule-box mono">
                      <AlertTriangle size={15} className="text-deny" />
                      <span className="policy-rule-text">{selectedIncident.policyRule}</span>
                    </div>
                  </div>

                  {/* Remediation Action Taken */}
                  <div className="detail-section">
                    <span className="detail-section-title mono">AUTOMATED ENFORCEMENT ACTION</span>
                    <div className="enforcement-action-box mono">
                      <Terminal size={14} className="text-cyan" />
                      <p className="enforcement-action-text">{selectedIncident.quarantineAction}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Execution Trace (Event Stream - Clean timeline, NO Step 1/Step 2 tutorial) */}
              {activeTab === 'trace' && (
                <div className="tab-pane-container">
                  <div className="trace-header-row mono">
                    <span className="trace-header-title text-cyan">KERNEL INTERCEPTION EVENT STREAM</span>
                    <span className="trace-header-total text-muted">Latency: ~0.15ms</span>
                  </div>

                  <div className="trace-event-stream mono">
                    {selectedIncident.traceTimeline?.map((item, idx) => (
                      <div key={idx} className="trace-event-item">
                        <div className="trace-line-column">
                          <div
                            className={`trace-dot ${
                              item.status === 'DENIED'
                                ? 'dot-denied'
                                : item.status === 'TRAPPED'
                                ? 'dot-trapped'
                                : 'dot-executed'
                            }`}
                          />
                          {idx < selectedIncident.traceTimeline.length - 1 && (
                            <div className="trace-connector-line" />
                          )}
                        </div>

                        <div className="trace-content-column">
                          <div className="trace-row-top">
                            <span className="trace-event-name">{item.name}</span>
                            <span className="trace-time-offset">{item.timeOffset}</span>
                            <span
                              className={`trace-status-tag ${
                                item.status === 'DENIED'
                                  ? 'tag-denied'
                                  : item.status === 'TRAPPED'
                                  ? 'tag-trapped'
                                  : 'tag-executed'
                              }`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <span className="trace-hook-name text-cyan">{item.hook}</span>
                          <p className="trace-event-detail">{item.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Sandbox Isolation Profile */}
                  <div className="detail-section" style={{ marginTop: '12px' }}>
                    <span className="detail-section-title mono">ACTIVE ENFORCEMENT GUARDS</span>
                    <div className="sandbox-specs-grid mono">
                      <div className="spec-item">
                        <span className="spec-label">cgroups v2 Freezer:</span>
                        <span className="spec-value text-deny">{selectedIncident.cgroupFreezer}</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Landlock Root:</span>
                        <span className="spec-value">/workspace (Read/Write)</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Isolation:</span>
                        <span className="spec-value">PID | VFS | NET namespaces</span>
                      </div>
                      <div className="spec-item">
                        <span className="spec-label">Audit Log:</span>
                        <span className="spec-value text-allow">Merkle chained SHA-256</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Registers & Cryptographic Audit */}
              {activeTab === 'registers' && (
                <div className="tab-pane-container">
                  <div className="registers-terminal-box mono">
                    <div className="terminal-top-bar">
                      <Cpu size={13} className="text-cyan" />
                      <span>CPU REGISTERS AT TIME OF TRAP (PID {selectedIncident.pid})</span>
                    </div>
                    <div className="terminal-registers-grid">
                      <div className="reg-row">
                        <span className="reg-name">RAX:</span>
                        <span className="reg-content text-deny">{selectedIncident.registers?.rax || '0x00000002'}</span>
                      </div>
                      <div className="reg-row">
                        <span className="reg-name">RDI:</span>
                        <span className="reg-content text-cyan">{selectedIncident.registers?.rdi || '0x7ffd9820f1a0'}</span>
                      </div>
                      <div className="reg-row">
                        <span className="reg-name">RSI:</span>
                        <span className="reg-content">{selectedIncident.registers?.rsi || '0x00000000'}</span>
                      </div>
                      <div className="reg-row">
                        <span className="reg-name">RDX:</span>
                        <span className="reg-content">{selectedIncident.registers?.rdx || '0x00000000'}</span>
                      </div>
                      <div className="reg-row">
                        <span className="reg-name">RIP:</span>
                        <span className="reg-content text-cyan">{selectedIncident.registers?.rip || '0x7f9a1284b391'}</span>
                      </div>
                      <div className="reg-row">
                        <span className="reg-name">RSP:</span>
                        <span className="reg-content">{selectedIncident.registers?.rsp || '0x7ffd9820f180'}</span>
                      </div>
                      <div className="reg-row" style={{ gridColumn: '1 / -1' }}>
                        <span className="reg-name">EFLAGS:</span>
                        <span className="reg-content text-caution">{selectedIncident.registers?.flags || '0x00000246 [PF ZF IF]'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Cryptographic Ledger Hashes */}
                  <div className="detail-section" style={{ marginTop: '10px' }}>
                    <span className="detail-section-title mono">CRYPTOGRAPHIC AUDIT ANCHOR</span>
                    <div className="audit-hashes-box mono">
                      <div className="hash-row">
                        <Hash size={13} className="text-cyan" />
                        <span className="hash-label">Merkle Root:</span>
                        <span className="hash-code">{selectedIncident.merkleRoot}</span>
                      </div>
                      <div className="hash-row">
                        <Lock size={13} className="text-allow" />
                        <span className="hash-label">State Digest:</span>
                        <span className="hash-code text-muted">{selectedIncident.memoryDigest}</span>
                      </div>
                    </div>
                  </div>

                  {/* Kernel LSM Stack */}
                  <div className="detail-section" style={{ marginTop: '10px' }}>
                    <span className="detail-section-title mono">KERNEL LSM HOOK CALL STACK</span>
                    <div className="callstack-box mono">
                      <div className="stack-item">[0] {selectedIncident.lsmHook} (LSM Hook Entry)</div>
                      <div className="stack-item">[1] security_file_open (LSM Gatekeeper)</div>
                      <div className="stack-item">[2] do_sys_openat2 (VFS Path Resolution)</div>
                      <div className="stack-item">[3] __x64_sys_openat (Syscall Gate Trap Handler)</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: Grok Copilot Dossier Quick View */}
              {activeTab === 'copilot' && (
                <div className="tab-pane-container">
                  <div className="dossier-copilot-quick-pane panel">
                    <div className="copilot-dossier-pane-header">
                      <Sparkles size={15} className="text-[#C9AA75]" />
                      <span className="mono font-semibold text-[#F1F1EB]">GROK FORENSIC INTELLIGENCE DOSSIER</span>
                    </div>
                    <p className="copilot-dossier-pane-desc">
                      Investigating <strong>{selectedIncident.id}</strong> ({selectedIncident.summary}) targeting <code className="mono">{selectedIncident.resource}</code>.
                    </p>
                    <div className="copilot-dossier-actions-row">
                      <Button
                        variant="primary"
                        size="xs"
                        icon={Sparkles}
                        onClick={() => handleExplainWithCopilot(selectedIncident)}
                      >
                        Explain Breach Invariants
                      </Button>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Shield}
                        onClick={() => handleSendCopilotMessage(`What policy rule was violated by ${selectedIncident.id} (${selectedIncident.policyRule})?`)}
                      >
                        Explain Policy Rule
                      </Button>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Terminal}
                        onClick={() => handleSendCopilotMessage(`What was the trap context rax=${selectedIncident.registers?.rax} and rip=${selectedIncident.registers?.rip}?`)}
                      >
                        Explain Trapped Registers
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Operator Remediation Console */}
              <div className="remediation-console panel">
                <div className="remediation-header">
                  <AlertOctagon size={16} className={selectedIncident.status === 'RESOLVED' ? 'text-allow' : 'text-deny'} />
                  <h4 className="remediation-title">Quarantine &amp; Containment Controls</h4>
                </div>

                <div className="remediation-body">
                  {selectedIncident.status === 'RESOLVED' || securityState === 'NORMAL' ? (
                    <div className="remediation-status-normal mono">
                      <CheckCircle2 size={15} className="text-allow" />
                      <span>Process active &bull; No containment holds &bull; Envelope NORMAL</span>
                    </div>
                  ) : (
                    <div className="remediation-status-frozen mono">
                      <Lock size={15} className="text-deny" />
                      <span>Process PID {selectedIncident.pid} is FROZEN under cgroups v2 (SIGSTOP)</span>
                    </div>
                  )}

                  <div className="remediation-buttons-row">
                    {selectedIncident.status !== 'RESOLVED' && securityState !== 'NORMAL' ? (
                      <Button
                        variant="danger"
                        size="md"
                        onClick={handleAuthorizeResume}
                        disabled={resuming}
                        icon={resuming ? RefreshCw : Unlock}
                        className="unfreeze-action-btn"
                      >
                        {resuming ? 'Restoring tokens & dispatching SIGCONT...' : 'Authorize Unfreeze & Restore Normal'}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={handleSimulateProbe}
                        icon={Zap}
                        className="retest-action-btn"
                      >
                        Simulate Test Breach Probe
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* =====================================================================
          AEGIS-AI SENTINEL — FLOATING LAUNCHER & VERTICAL COPILOT WORKSPACE
         ===================================================================== */}

      {/* 1. Floating Sentinel Launcher */}
      <div className="sentinel-floating-launcher-container">
        <button
          type="button"
          id="sentinel-floating-launcher-btn"
          className={`sentinel-floating-launcher ${copilotExpanded ? 'is-active' : ''}`}
          onClick={() => setCopilotExpanded(!copilotExpanded)}
          aria-label={copilotExpanded ? "Close Sentinel" : "Open Sentinel"}
          title={copilotExpanded ? "Close Sentinel" : "Open Sentinel"}
        >
          <div className="sentinel-launcher-icon-inner">
            <Sparkles size={18} className="sentinel-launcher-icon" />
          </div>
          <span className="sentinel-launcher-tooltip mono">
            {copilotExpanded ? "Close Sentinel" : "Open Sentinel"}
          </span>
        </button>
      </div>

      {/* 2. Soft Backdrop */}
      <div
        className={`sentinel-backdrop ${copilotExpanded ? 'is-visible' : ''}`}
        onClick={() => setCopilotExpanded(false)}
        aria-hidden="true"
      />

      {/* 3. Sentinel Vertical Workspace Drawer */}
      <aside
        id="sentinel-copilot-drawer"
        className={`sentinel-drawer ${copilotExpanded ? 'is-open' : ''}`}
        aria-label="Sentinel Incident Intelligence Copilot"
      >
        {/* Signature Header */}
        <div className="sentinel-header">
          <div className="sentinel-header-title-block">
            <div className="sentinel-header-icon-badge">
              <Sparkles size={16} className="text-[#78B69A]" />
            </div>
            <div>
              <div className="sentinel-title-row">
                <h2 className="sentinel-brand-title">Sentinel</h2>
                <span className="sentinel-service-status">
                  <span className="sentinel-status-dot" />
                  <span>Online</span>
                </span>
                <span className="sentinel-provider-badge mono">
                  {currentProvider === 'xai-grok' ? 'xAI Grok Grounded' : 'Grounded Forensics'}
                </span>
              </div>
              <p className="sentinel-brand-subtitle">Incident Intelligence</p>
            </div>
          </div>
          <button
            type="button"
            id="sentinel-drawer-close-btn"
            className="sentinel-close-btn"
            onClick={() => setCopilotExpanded(false)}
            aria-label="Close Sentinel"
            title="Close Sentinel"
          >
            <X size={16} />
          </button>
        </div>

        {/* Active Execution Context */}
        <div className="sentinel-context-card">
          <div className="sentinel-context-top-row">
            <div className="sentinel-context-label-col">
              <span className="sentinel-context-label mono">CURRENTLY INVESTIGATING</span>
              <div className="sentinel-run-id-row mono">
                <Terminal size={12} className="text-[#78B69A]" />
                <select
                  id="sentinel-run-selector"
                  className="sentinel-run-select mono"
                  value={selectedRunId}
                  onChange={(e) => handleSelectRun(e.target.value)}
                  title="Switch historical execution run context"
                >
                  {runsList.length > 0 ? (
                    runsList.map((r) => (
                      <option key={r.run_id} value={r.run_id}>
                        {r.run_id} ({r.source_module || r.source || 'Run'})
                      </option>
                    ))
                  ) : (
                    <option value="">No completed runs found</option>
                  )}
                </select>
              </div>
            </div>
            <button
              type="button"
              className="sentinel-refresh-btn"
              onClick={handleRefreshRuns}
              title="Refresh execution records"
            >
              <RefreshCw size={12} />
            </button>
          </div>

          {selectedRunData ? (
            <div className="sentinel-context-stats-row mono">
              <span className="sentinel-stat-chip text-[#B2BDB2]">Completed</span>
              <span className="sentinel-stat-chip text-[#D77F77]">
                {selectedRunData.denials_count ?? selectedRunData.denied_count ?? 2} Denials
              </span>
              <span className="sentinel-stat-chip text-[#C8AA7D]">
                {selectedRunData.revocations_count ?? selectedRunData.revoked_count ?? 1} Revocations
              </span>
              <span className="sentinel-stat-chip text-[#78B69A]">SHA-256 Valid</span>
            </div>
          ) : (
            <div className="sentinel-empty-run-notice mono">
              <span>No active run selected &bull; resolving latest telemetry</span>
            </div>
          )}

          {selectedIncident && (
            <div className="sentinel-focused-incident-pill mono">
              <div className="sentinel-focus-info">
                <ShieldAlert size={12} className="text-[#D77F77]" />
                <span>Focused: <strong>{selectedIncident.id}</strong> ({selectedIncident.resource})</span>
              </div>
              <button
                type="button"
                className="sentinel-clear-focus-btn"
                onClick={() => setSelectedIncidentId(null)}
                title="Clear incident focus"
              >
                <X size={11} />
              </button>
            </div>
          )}
        </div>

        {/* Conversation Transcript */}
        <div className="sentinel-transcript-viewport" ref={messagesViewportRef}>
          {copilotMessages.length === 0 ? (
            <div className="sentinel-welcome-container">
              <div className="sentinel-welcome-mark">
                <Sparkles size={20} className="text-[#78B69A]" />
              </div>
              <h3 className="sentinel-welcome-title">Ready to investigate.</h3>
              <p className="sentinel-welcome-text">
                Ask about your latest execution, denied operations, capability changes, or security evidence.
                I'll explain what the recorded events establish—and what remains uncertain.
              </p>

              <div className="sentinel-welcome-prompts-group">
                <span className="sentinel-prompts-heading mono">RECOMMENDED INVESTIGATIONS:</span>
                <div className="sentinel-welcome-prompt-list">
                  {[
                    "Why was the latest operation denied?",
                    "Which capability was revoked?",
                    "Did the external API receive the request?",
                    "What happened after the denial?",
                    "How did Dempster–Shafer trust change?",
                    "Summarize the security findings.",
                  ].map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="sentinel-welcome-prompt-btn"
                      onClick={() => handleSendCopilotMessage(p)}
                    >
                      <ChevronRight size={13} className="text-[#78B69A]" />
                      <span>{p}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="sentinel-messages-stream">
              {copilotMessages.map((msg, idx) => (
                <div key={idx} className={`sentinel-message-card is-${msg.role}`}>
                  <div className="sentinel-msg-header">
                    <span className="sentinel-msg-role mono">
                      {msg.role === 'user' ? 'SECURITY OPERATOR' : 'SENTINEL INTELLIGENCE'}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        className="sentinel-copy-btn mono"
                        onClick={() => handleCopyMessage(idx, msg.content)}
                        title="Copy report"
                      >
                        {copiedMsgIdx === idx ? <Check size={11} /> : <Copy size={11} />}
                        <span>{copiedMsgIdx === idx ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                  </div>

                  <div className={`sentinel-msg-body ${msg.role === 'assistant' ? 'sentinel-editorial-content' : 'sentinel-user-content'}`}>
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ node, ...props }) => <h3 className="sentinel-md-h1" {...props} />,
                          h2: ({ node, ...props }) => <h3 className="sentinel-md-h2" {...props} />,
                          h3: ({ node, ...props }) => <h3 className="sentinel-md-h3" {...props} />,
                          h4: ({ node, ...props }) => <h4 className="sentinel-md-h4" {...props} />,
                          p: ({ node, ...props }) => <p className="sentinel-md-p" {...props} />,
                          ul: ({ node, ...props }) => <ul className="sentinel-md-ul" {...props} />,
                          ol: ({ node, ...props }) => <ol className="sentinel-md-ol" {...props} />,
                          li: ({ node, ...props }) => <li className="sentinel-md-li" {...props} />,
                          blockquote: ({ node, ...props }) => <blockquote className="sentinel-md-quote" {...props} />,
                          table: ({ node, ...props }) => (
                            <div className="sentinel-table-wrapper">
                              <table className="sentinel-md-table" {...props} />
                            </div>
                          ),
                          code: ({ node, inline, children, ...props }) => (
                            inline ? (
                              <code className="sentinel-inline-code mono" {...props}>{children}</code>
                            ) : (
                              <pre className="sentinel-code-block mono"><code {...props}>{children}</code></pre>
                            )
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <p className="sentinel-user-p">{msg.content}</p>
                    )}
                  </div>

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="sentinel-citations-block">
                      <span className="sentinel-citations-title mono">RECORDED EVIDENCE REFERENCES:</span>
                      <div className="sentinel-citations-pills">
                        {msg.citations.map((c, cIdx) => (
                          <button
                            key={cIdx}
                            type="button"
                            className="sentinel-citation-pill mono"
                            onClick={() => handleFocusCitation(c)}
                            title={`Focus record matching Event #${c.event_seq} (${c.target})`}
                          >
                            <Zap size={10} className="text-[#C8AA7D]" />
                            <span>Event #{c.event_seq} &bull; {c.target}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {copilotLoading && (
                <div className="sentinel-message-card is-assistant is-loading">
                  <div className="sentinel-loading-body mono">
                    <RefreshCw size={14} className="animate-spin text-[#78B69A]" />
                    <span>Analyzing execution evidence &amp; evaluating Reference Monitor ledgers...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Contextual Suggested Questions */}
        {copilotMessages.length > 0 && (
          <div className="sentinel-contextual-suggestions">
            <span className="sentinel-suggestions-tag mono">FOLLOW-UP INVESTIGATIONS:</span>
            <div className="sentinel-suggestions-wrap">
              {[
                "Why was the latest operation denied?",
                "Which capability was revoked?",
                "Did the external API receive the request?",
                "What happened after the denial?",
                "How did Dempster–Shafer trust change?",
              ].map((prompt, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  className="sentinel-suggestion-chip mono"
                  onClick={() => handleSendCopilotMessage(prompt)}
                  disabled={copilotLoading}
                >
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Multiline Message Composer */}
        <form
          className="sentinel-composer"
          onSubmit={(e) => {
            e.preventDefault();
            handleSendCopilotMessage();
          }}
        >
          <div className="sentinel-composer-box">
            <textarea
              ref={composerInputRef}
              rows={1}
              id="sentinel-composer-textarea"
              className="sentinel-composer-textarea"
              placeholder={
                selectedIncident
                  ? `Ask Sentinel about ${selectedIncident.id} (${selectedIncident.operation} on ${selectedIncident.resource})...`
                  : "Ask Sentinel about this execution…"
              }
              value={copilotInput}
              onChange={(e) => setCopilotInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendCopilotMessage();
                }
              }}
              disabled={copilotLoading}
            />
            <button
              type="submit"
              id="sentinel-send-btn"
              className="sentinel-send-btn"
              disabled={!copilotInput.trim() || copilotLoading}
              title="Send investigation prompt"
            >
              <Send size={14} />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
