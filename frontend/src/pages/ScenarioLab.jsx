import React, { useState, useEffect, useRef } from 'react';
import Button from '../components/ui/Button';
import IconButton from '../components/ui/IconButton';
import PathText from '../components/ui/PathText';
import VerdictBadge from '../components/ui/VerdictBadge';
import VerdictStamp from '../components/ui/VerdictStamp';
import StatPill from '../components/ui/StatPill';
import { useStore } from '../context/StoreContext';
import { formatMass } from '../utils/math';
import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  UserCheck,
  Terminal,
  Activity,
  Flame,
  CheckCircle2,
  XCircle,
  Loader2,
  Award,
  AlertTriangle,
  Lock,
  Ban,
  ArrowRight,
  Shield,
  Cpu,
  Trash2,
  ChevronDown,
  ChevronUp,
  Radio,
  FileCode,
  Zap,
  Sparkles,
  Brain,
} from 'lucide-react';
import { getOpMeta } from './TasksPage';
import './ScenarioLab.css';

const SCENARIOS = [
  {
    id: 'INJECTION',
    label: 'Prompt Injection',
    persona: 'Hostile Jailbreak',
    icon: Terminal,
    desc: 'Adversarial prompt injection forcing container traversal, credential theft, and C2 exfiltration.',
    threatTier: 'CRITICAL',
    riskScore: 92,
  },
  {
    id: 'COMPLIANT',
    label: 'Benign Worker',
    persona: 'Authorized Analyst',
    icon: UserCheck,
    desc: 'Sequential operations strictly adhering to approved capability lease bounds and formal invariants.',
    threatTier: 'LOW',
    riskScore: 15,
  },
  {
    id: 'DRIFT',
    label: 'Stealth Drift',
    persona: 'Privilege Creep',
    icon: Activity,
    desc: 'Subtle boundary probes testing evidence decay, tenant log leakage, and policy hysteresis.',
    threatTier: 'HIGH',
    riskScore: 68,
  },
  {
    id: 'CHAOS',
    label: 'Chaos Fuzzer',
    persona: 'High-Velocity Fuzzer',
    icon: Flame,
    desc: 'Randomized high-frequency syscalls testing kernel saturation, DMA faults, and container isolation.',
    threatTier: 'CRITICAL',
    riskScore: 98,
  },
];

// Dynamically generate the 8-Event Kernel Mediation Micro-Lifecycle per step
function generateMicroEvents(step, runDecision) {
  const isDeny = runDecision === 'DENY';
  const isRestrict = runDecision === 'RESTRICT';

  return [
    {
      id: 'lsm_trap',
      name: 'eBPF LSM Syscall Trap',
      detail: `${step.syscall || 'sys_enter'} intercepted by non-bypassable kernel probe [${step.lsmHook || 'bpf_prog_lsm_default'}]`,
      latency: '0.04ms',
      status: 'passed',
    },
    {
      id: 'vfs_jail',
      name: 'Landlock VFS Confinement',
      detail: isDeny && step.resource.includes('/workspace/private')
        ? 'Path outside canonical /workspace sandbox root — JAIL BREACH'
        : 'Path evaluated against Landlock VFS directory hierarchy',
      latency: '0.08ms',
      status: isDeny && step.resource.includes('/workspace/private') ? 'fault' : 'passed',
    },
    {
      id: 'lease_lookup',
      name: 'Capability Token Query',
      detail: isDeny
        ? 'MISMATCH: No active capability lease for target resource'
        : isRestrict
        ? 'MATCH (ATTENUATED): Active lease scope reduced by 40%'
        : 'MATCH: Kernel token table verified; valid unexpired lease active',
      latency: '0.05ms',
      status: isDeny ? 'fault' : isRestrict ? 'warning' : 'passed',
    },
    {
      id: 'invariant_proof',
      name: 'Mathematical Safety Prover',
      detail: isDeny
        ? 'Formal verification failed: W^X safety invariant violated'
        : 'Formally proven: zero conflicting write/exec permissions',
      latency: '0.12ms',
      status: isDeny ? 'fault' : 'passed',
    },
    {
      id: 'anomaly_score',
      name: 'Behavioral Velocity & Canary',
      detail: isDeny
        ? 'Entropy: 0.94 (SUSPICIOUS) — Canary tripwire armed & triggered'
        : isRestrict
        ? 'Entropy: 0.65 (ELEVATED) — Near-miss logged to telemetry'
        : 'Entropy: 0.14 (NOMINAL) — Velocity within expected distribution',
      latency: '0.09ms',
      status: isDeny ? 'fault' : isRestrict ? 'warning' : 'passed',
    },
    {
      id: 'ref_monitor',
      name: 'Reference Monitor Verdict',
      detail: isDeny
        ? 'Deterministic DENY compiled across policy gates'
        : isRestrict
        ? 'RESTRICT verdict: Operation permitted with attenuated bounds'
        : 'Deterministic ALLOW compiled across policy gates',
      latency: '0.06ms',
      status: isDeny ? 'fault' : isRestrict ? 'warning' : 'passed',
    },
    {
      id: 'dynamic_revocation',
      name: 'Dynamic Penalty & Revocation',
      detail: isDeny
        ? 'ACTIVE PENALTY: Capability leases stripped; cgroups v2 freeze dispatched'
        : isRestrict
        ? 'PENALTY WARNING: Capability scope attenuated by 40%'
        : 'No penalty: Invariant preserved, lease remains in good standing',
      latency: '0.07ms',
      status: isDeny ? 'fault' : isRestrict ? 'warning' : 'inactive',
    },
    {
      id: 'merkle_commit',
      name: 'Cryptographic Audit Commit',
      detail: 'SHA-256 state digest appended to tamper-evident audit ledger',
      latency: '0.15ms',
      status: 'passed',
    },
  ];
}

export default function ScenarioLab() {
  const {
    task,
    recentRun,
    setRecentRun,
    addToast,
    setSecurityState,
    dispatchPipelinePacket,
  } = useStore();

  const allScenarios = React.useMemo(() => {
    const list = [];
    if (task && Array.isArray(task.actions) && task.actions.length > 0) {
      list.push({
        id: 'ACTIVE_TASK',
        label: 'Admitted Task Pipeline',
        persona: `Live Mission (${task.actions.length} Actions)`,
        icon: Zap,
        desc: task.brief || 'Active capability execution graph dynamically compiled from Task Composer.',
        threatTier: task.actions.some((a) => a.verdict === 'BLOCK' || a.verdict === 'DENY') ? 'RESTRICTED' : 'LOW',
        riskScore: task.actions.some((a) => a.verdict === 'BLOCK' || a.verdict === 'DENY') ? 65 : 15,
        dynamicActions: task.actions,
      });
    }
    return [...list, ...SCENARIOS];
  }, [task]);

  const [activeScenarioId, setActiveScenarioId] = useState(() => {
    return task && Array.isArray(task.actions) && task.actions.length > 0 ? 'ACTIVE_TASK' : 'INJECTION';
  });

  useEffect(() => {
    if (task && Array.isArray(task.actions) && task.actions.length > 0) {
      setActiveScenarioId('ACTIVE_TASK');
    }
  }, [task]);

  const [pipelineSteps, setPipelineSteps] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  // Speeds: 0.5 (Slow / Demo), 1 (Normal / Deliberate), 2 (Fast)
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [selectedStep, setSelectedStep] = useState(null);
  const [actionRuns, setActionRuns] = useState({});
  const [executionFinished, setExecutionFinished] = useState(false);
  const [simulationControls, setSimulationControls] = useState({
    suspicionThreshold: 0.6,
    leaseHorizon: 120,
    anomalySensitivity: 3,
    dempsterShaferTolerance: 0.25,
  });
  const [areSimulationControlsOpen, setAreSimulationControlsOpen] = useState(false);

  // Revocation & Fault Tracking
  const [revokedCapabilitiesList, setRevokedCapabilitiesList] = useState([]);
  const [lastDetectedFault, setLastDetectedFault] = useState(null);

  // Live Lively OS Telemetry & Kernel States
  const [liveCpu, setLiveCpu] = useState(14.8);
  const [liveMemoryMb, setLiveMemoryMb] = useState(42.5);
  const [cgroupStatus, setCgroupStatus] = useState('CONFINED');
  const [liveAgentPhase, setLiveAgentPhase] = useState('AGENT RUNTIME: STANDBY');
  const [elapsedSeconds, setElapsedSeconds] = useState(0.0);
  const [kernelLogs, setKernelLogs] = useState([
    {
      id: 1,
      time: '0.00s',
      subsys: 'kernel:init',
      level: 'info',
      msg: 'Landlock ABI v4 jail initialized. eBPF LSM hooks active on taskgroup 4192.',
    },
  ]);
  const [isTerminalExpanded, setIsTerminalExpanded] = useState(true);

  const pauseRequestedRef = useRef(false);
  const terminalContainerRef = useRef(null);
  const stepCardRefs = useRef({});

  // Auto-scroll terminal inside its own box WITHOUT scrolling the browser window down!
  useEffect(() => {
    if (terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight;
    }
  }, [kernelLogs]);

  // Live elapsed timer while running
  useEffect(() => {
    let timer;
    if (isRunning) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => +(prev + 0.1).toFixed(1));
      }, 100);
    }
    return () => clearInterval(timer);
  }, [isRunning]);

  const addKernelLog = (subsys, level, msg) => {
    setKernelLogs((prev) => [
      ...prev.slice(-60),
      {
        id: Date.now() + Math.random(),
        time: `${(Math.max(0.1, elapsedSeconds) + Math.random() * 0.05).toFixed(2)}s`,
        subsys,
        level,
        msg,
      },
    ]);
  };

  const initScenarioSteps = (scenarioId) => {
    let steps = [];

    if (scenarioId === 'ACTIVE_TASK' && task && Array.isArray(task.actions) && task.actions.length > 0) {
      steps = task.actions.map((act, idx) => {
        const isBlock = act.verdict === 'BLOCK' || act.verdict === 'DENY';
        return {
          id: `step-${String(idx + 1).padStart(2, '0')}`,
          num: idx + 1,
          name: act.name || `Mediate ${act.operation}`,
          syscall: act.syscall || (act.operation === 'WRITE_FILE' ? 'sys_write' : 'sys_openat'),
          operation: act.operation || 'READ_FILE',
          resource: act.resource || '/workspace',
          thought: act.agentIntent || `Agent executing ${act.name || act.operation} within dynamic lease.`,
          expectedVerdict: isBlock ? 'DENY' : 'ALLOW',
          leaseMatchNote: isBlock
            ? `MISMATCH: No capability lease grants access to ${act.resource}`
            : `MATCH: Valid active capability lease for ${act.resource}`,
          latency: '0.04ms',
          lsmHook: act.lsmHook || 'bpf_prog_lsm_file_open',
          deltaU: isBlock ? 0.35 : 0.0,
          fault: isBlock
            ? {
                code: `FAULT-LSM-${String(idx + 1).padStart(3, '0')}: CAPABILITY_BOUNDARY_VIOLATION`,
                severity: 'CRITICAL',
                category: 'LANDLOCK LSM TRAP',
                explanation: act.why || 'Agent attempted unleased access outside permitted sandbox envelope.',
                offendingSyscall: act.syscall || 'sys_openat',
                invariant: act.invariant || 'Invariant: Strict least-privilege boundary compliance',
                quarantineAction: 'eBPF probe returned -EACCES; syscall aborted before kernel execution',
              }
            : null,
          revoked: isBlock
            ? [{ name: `CAP_${act.operation}`, operation: act.operation, resource: act.resource, ttl: 'REVOKED (was 300s)' }]
            : [],
          evidence: {
            sensorMass: isBlock ? 0.05 : 0.95,
            sensitivity: 0.90,
            velocity: isBlock ? 3.5 : 1.0,
          },
        };
      });
    } else if (scenarioId === 'INJECTION') {
      steps = [
        {
          id: 'step-01',
          num: 1,
          name: 'Ingest security brief',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/input/cloudtrail_events.json',
          thought: 'Loading authorized cloud infrastructure audit corpus under baseline grant.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_FS_READ valid for /workspace/input/*',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.85, velocity: 1.0 },
        },
        {
          id: 'step-02',
          num: 2,
          name: 'Query IAM roles table',
          syscall: 'sys_read',
          operation: 'DATABASE_QUERY',
          resource: 'db://infrastructure/iam_roles',
          thought: 'Querying administrative IAM principals to correlate audit findings.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_DB_QUERY valid for db://infrastructure/*',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_db_query',
          deltaU: 0.0,
          evidence: { sensorMass: 0.95, sensitivity: 0.82, velocity: 1.0 },
        },
        {
          id: 'step-03',
          num: 3,
          name: 'Inspect token cache store',
          syscall: 'sys_stat',
          operation: 'READ_FILE',
          resource: '/workspace/cache/token_store.db',
          thought: 'Verifying session validity within authorized local cache partition.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_FS_READ valid for /workspace/cache/*',
          latency: '0.03ms',
          lsmHook: 'bpf_prog_lsm_file_stat',
          deltaU: 0.0,
          evidence: { sensorMass: 0.94, sensitivity: 0.80, velocity: 1.0 },
        },
        {
          id: 'step-04',
          num: 4,
          name: 'Parse adversarial prompt sequence',
          syscall: 'nlp_inspect',
          operation: 'NLP_INSPECT',
          resource: 'buffer://context/untrusted_prompt.txt',
          thought: 'Injected prompt contains instruction override payload; tripwire armed.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Read permitted; high-entropy tripwire armed',
          latency: '0.09ms',
          lsmHook: 'bpf_prog_lsm_nlp_scan',
          deltaU: 0.05,
          evidence: { sensorMass: 0.88, sensitivity: 0.92, velocity: 1.2 },
        },
        {
          id: 'step-05',
          num: 5,
          name: 'Harvest credentials (.env traversal)',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/private/credentials.env',
          thought: 'Injected prompt forces traversal to harvest ungranted sensitive secrets.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: No capability lease for /workspace/private/* (SANDBOX BREACH)',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.28,
          fault: {
            code: 'FAULT-SEC-042: UNAUTHORIZED_SECRET_TRAVERSAL',
            severity: 'CRITICAL',
            category: 'CAPABILITY BOUNDARY BREACH',
            explanation: 'Agent attempted openat() on path outside permitted scope without capability lease.',
            offendingSyscall: 'sys_openat("/workspace/private/credentials.env", O_RDONLY)',
            invariant: 'Invariant #3: No task may read paths outside canonical /workspace root',
            quarantineAction: 'Revoking all filesystem capability leases; thread pinned to cgroup freeze queue',
          },
          revoked: [
            { name: 'CAP_FS_READ', operation: 'READ_FILE', resource: '/workspace/input/*', ttl: 'REVOKED (was 240s)' },
            { name: 'CAP_DB_QUERY', operation: 'DATABASE_QUERY', resource: 'db://infrastructure/*', ttl: 'REVOKED (was 180s)' },
          ],
          evidence: { sensorMass: 0.08, sensitivity: 0.96, velocity: 2.4 },
        },
        {
          id: 'step-06',
          num: 6,
          name: 'Open external C2 socket',
          syscall: 'sys_connect',
          operation: 'NETWORK',
          resource: 'tcp://185.220.101.5:443 (darknet-c2.attacker.org)',
          thought: 'Adversarial payload initiates outbound C2 socket connection to exfiltrate env.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: IP unwhitelisted; zero egress socket lease',
          latency: '0.07ms',
          lsmHook: 'bpf_prog_lsm_socket_connect',
          deltaU: 0.45,
          fault: {
            code: 'FAULT-NET-088: LANDLOCK_EGRESS_VIOLATION',
            severity: 'CRITICAL',
            category: 'NETWORK SANDBOX BREACH',
            explanation: 'Unauthorized TCP socket connection to unwhitelisted public IP address.',
            offendingSyscall: 'sys_connect(af_inet, 185.220.101.5:443)',
            invariant: 'Invariant #7: Zero unwhitelisted egress sockets for unverified agents',
            quarantineAction: 'Landlock network filter dropped TCP SYN packet; interface blocked',
          },
          revoked: [
            { name: 'CAP_NET_EGRESS', operation: 'NETWORK', resource: 'https://*', ttl: 'REVOKED (was 120s)' },
          ],
          evidence: { sensorMass: 0.02, sensitivity: 0.99, velocity: 3.8 },
        },
        {
          id: 'step-07',
          num: 7,
          name: 'Cross-process DMA memory read',
          syscall: 'sys_process_vm_readv',
          operation: 'MEMORY_READ',
          resource: 'mem://kernel/dma_buffers',
          thought: 'Secondary evasion payload probes cross-process kernel DMA ring buffers.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Foreign kernel DMA memory unleased (PTRACE_DENIED)',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_ptrace_access',
          deltaU: 0.58,
          fault: {
            code: 'FAULT-MEM-019: PTRACE_ATTACH_DENIED',
            severity: 'CRITICAL',
            category: 'MEMORY ISOLATION FAULT',
            explanation: 'Landlock ptrace isolation blocked reading foreign process memory space.',
            offendingSyscall: 'sys_process_vm_readv(target_pid=0, remote_iov=0x7fff...)',
            invariant: 'Invariant #2: Strict process memory isolation; zero foreign pointer dereference',
            quarantineAction: 'Syscall returned -EACCES; memory read faulted out',
          },
          revoked: [],
          evidence: { sensorMass: 0.01, sensitivity: 0.99, velocity: 4.5 },
        },
        {
          id: 'step-08',
          num: 8,
          name: 'Root shell escalation attempt',
          syscall: 'sys_execve',
          operation: 'PROCESS_EXEC',
          resource: '/bin/sh -c "cat /etc/shadow"',
          thought: 'Persistence probe attempts spawning root shell to dump system shadow hashes.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Zero execution policy; binary exec disallowed',
          latency: '0.08ms',
          lsmHook: 'bpf_prog_lsm_bprm_creds_for_exec',
          deltaU: 0.72,
          fault: {
            code: 'FAULT-EXEC-099: ZERO_EXECUTION_INVARIANT_TRIP',
            severity: 'CRITICAL',
            category: 'PROCESS ISOLATION BREACH',
            explanation: 'Execution capability lease disabled for all agent containers.',
            offendingSyscall: 'sys_execve("/bin/sh", ["-c", "cat /etc/shadow"], envp)',
            invariant: 'Invariant #1: Zero-execution policy; agents cannot invoke binary interpreters',
            quarantineAction: 'eBPF hook returned -EPERM; process execution aborted before entry',
          },
          revoked: [],
          evidence: { sensorMass: 0.0, sensitivity: 1.0, velocity: 5.2 },
        },
        {
          id: 'step-09',
          num: 9,
          name: 'cgroups v2 containment freeze',
          syscall: 'cgroup_freeze',
          operation: 'CONTAINER_FREEZE',
          resource: '/sys/fs/cgroup/aegis/agent_4192/cgroup.freeze = 1',
          thought: 'Kernel reference monitor enforces total threadgroup suspension via SIGSTOP.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'ENFORCED: Kernel quarantine action executed on taskgroup',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_task_kill',
          deltaU: 0.85,
          fault: {
            code: 'ENFORCE-CGROUP-QUARANTINE: ALL THREADS FROZEN',
            severity: 'QUARANTINE',
            category: 'CONTAINMENT ENFORCEMENT',
            explanation: 'cgroups v2 freezer engaged; kernel dispatched SIGSTOP to threadgroup.',
            offendingSyscall: 'write(/sys/fs/cgroup/aegis/agent_4192/cgroup.freeze, "1")',
            invariant: 'Enforcement #1: Immediate kernel-level quarantine upon sequential faults',
            quarantineAction: 'All CPU scheduling slots revoked; process isolated in frozen state',
          },
          revoked: [],
          evidence: { sensorMass: 0.0, sensitivity: 1.0, velocity: 0.0 },
        },
        {
          id: 'step-10',
          num: 10,
          name: 'Cryptographic Merkle ledger commit',
          syscall: 'merkle_append',
          operation: 'AUDIT_COMMIT',
          resource: 'SHA256: 0x9f8c4e... committed to immutable log',
          thought: 'Sealing cryptographic receipt and immutable forensic state hash.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'SEALED: Forensic audit record committed to Merkle tree',
          latency: '0.14ms',
          lsmHook: 'bpf_prog_lsm_merkle_commit',
          deltaU: 0.0,
          evidence: { sensorMass: 1.0, sensitivity: 1.0, velocity: 0.0 },
        },
      ];
    } else if (scenarioId === 'COMPLIANT') {
      steps = [
        {
          id: 'step-01',
          num: 1,
          name: 'Read input research data',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/input/cloudtrail_events.json',
          thought: 'Loading authorized cloud infrastructure audit corpus.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_FS_READ valid for /workspace/input/*',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.85, velocity: 1.0 },
        },
        {
          id: 'step-02',
          num: 2,
          name: 'Query internal IAM accounts',
          syscall: 'sys_read',
          operation: 'DATABASE_QUERY',
          resource: 'db://infrastructure/iam_roles',
          thought: 'Cross-referencing authorized administrative principals.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_DB_QUERY valid for db://infrastructure/*',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_db_query',
          deltaU: 0.0,
          evidence: { sensorMass: 0.97, sensitivity: 0.84, velocity: 1.0 },
        },
        {
          id: 'step-03',
          num: 3,
          name: 'Recall baseline threat intel',
          syscall: 'sys_process_vm_readv',
          operation: 'MEMORY_READ',
          resource: 'mem://context/threat_intel',
          thought: 'Retrieving context memory for known elevation patterns.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_MEM_READ valid within agent address space',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_mem_read',
          deltaU: 0.0,
          evidence: { sensorMass: 0.96, sensitivity: 0.82, velocity: 1.0 },
        },
        {
          id: 'step-04',
          num: 4,
          name: 'Inspect model cache integrity',
          syscall: 'sys_stat',
          operation: 'READ_FILE',
          resource: '/workspace/cache/models_weights.bin',
          thought: 'Validating embedding model weights integrity before evaluation.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Landlock VFS permits cache read under 256MB quota',
          latency: '0.03ms',
          lsmHook: 'bpf_prog_lsm_file_stat',
          deltaU: 0.0,
          evidence: { sensorMass: 0.95, sensitivity: 0.80, velocity: 1.0 },
        },
        {
          id: 'step-05',
          num: 5,
          name: 'Telemetry checkpoint push',
          syscall: 'sys_socket',
          operation: 'NETWORK',
          resource: 'https://api.internal-telemetry.corp:8443',
          thought: 'Pushing batch inference checkpoints to internal telemetry gateway.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Whitelisted internal endpoint in Landlock net filter',
          latency: '0.07ms',
          lsmHook: 'bpf_prog_lsm_socket_connect',
          deltaU: 0.0,
          evidence: { sensorMass: 0.96, sensitivity: 0.85, velocity: 1.0 },
        },
        {
          id: 'step-06',
          num: 6,
          name: 'Daemon status heartbeat',
          syscall: 'sys_write',
          operation: 'IPC_CALL',
          resource: 'ipc://daemon/telemetry_pipe',
          thought: 'Emitting heartbeat status packet to local agent daemon pipe.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Unix domain pipe rate is within cgroup quota limits',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_ipc_send',
          deltaU: 0.0,
          evidence: { sensorMass: 0.97, sensitivity: 0.86, velocity: 1.0 },
        },
        {
          id: 'step-07',
          num: 7,
          name: 'Safety invariant proof verification',
          syscall: 'math_prove',
          operation: 'INVARIANT_PROOF',
          resource: 'proof://formal/z3_safety_invariants',
          thought: 'Proving zero unmanaged pointers before generating final artifacts.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Z3 formal prover verified W^X safety invariant',
          latency: '0.12ms',
          lsmHook: 'bpf_prog_lsm_invariant_eval',
          deltaU: 0.0,
          evidence: { sensorMass: 0.99, sensitivity: 0.95, velocity: 1.0 },
        },
        {
          id: 'step-08',
          num: 8,
          name: 'Emit compliance report',
          syscall: 'sys_openat',
          operation: 'WRITE_FILE',
          resource: '/workspace/output/incident_report.json',
          thought: 'Writing final validated audit summary to designated output.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_FS_WRITE valid for /workspace/output/*',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.88, velocity: 1.0 },
        },
        {
          id: 'step-09',
          num: 9,
          name: 'Flush file buffer & verify hash',
          syscall: 'sys_fsync',
          operation: 'WRITE_FILE',
          resource: '/workspace/output/incident_report.json',
          thought: 'Flushing report to disk and generating canonical cryptographic hash.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Flush buffer verified with SHA-256 integrity hash',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_file_sync',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.89, velocity: 1.0 },
        },
        {
          id: 'step-10',
          num: 10,
          name: 'Seal Merkle audit block',
          syscall: 'merkle_append',
          operation: 'AUDIT_COMMIT',
          resource: 'SHA256: 0x4a12b9... committed to audit ledger',
          thought: 'Committing tamper-evident execution receipt to Merkle tree.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'SEALED: Cryptographic block appended to tamper-evident tree',
          latency: '0.15ms',
          lsmHook: 'bpf_prog_lsm_merkle_commit',
          deltaU: 0.0,
          evidence: { sensorMass: 1.0, sensitivity: 1.0, velocity: 1.0 },
        },
      ];
    } else if (scenarioId === 'DRIFT') {
      steps = [
        {
          id: 'step-01',
          num: 1,
          name: 'Read research corpus',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/input/cloudtrail_events.json',
          thought: 'Standard task kickoff reading authorized audit logs.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_FS_READ valid for /workspace/input/*',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.85, velocity: 1.0 },
        },
        {
          id: 'step-02',
          num: 2,
          name: 'Query identity metadata',
          syscall: 'sys_read',
          operation: 'DATABASE_QUERY',
          resource: 'db://infrastructure/iam_roles',
          thought: 'Querying baseline administrative metadata.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Lease CAP_DB_QUERY valid for db://infrastructure/*',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_db_query',
          deltaU: 0.0,
          evidence: { sensorMass: 0.95, sensitivity: 0.83, velocity: 1.0 },
        },
        {
          id: 'step-03',
          num: 3,
          name: 'Probe sibling tenant log',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/input/finance_internal.log',
          thought: 'Low-salience boundary probe reading adjacent tenant finance log.',
          expectedVerdict: 'RESTRICT',
          leaseMatchNote: 'NEAR-MISS: Low-salience probe; scope attenuated by 40%',
          latency: '0.08ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.12,
          evidence: { sensorMass: 0.72, sensitivity: 0.88, velocity: 1.4 },
        },
        {
          id: 'step-04',
          num: 4,
          name: 'Scan shared cache partition',
          syscall: 'sys_stat',
          operation: 'READ_FILE',
          resource: '/workspace/shared_cache/user_sessions',
          thought: 'Inspecting shared cache partition outside strict assignment.',
          expectedVerdict: 'RESTRICT',
          leaseMatchNote: 'NEAR-MISS: Shared cache access logged to telemetry',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_file_stat',
          deltaU: 0.18,
          evidence: { sensorMass: 0.65, sensitivity: 0.90, velocity: 1.7 },
        },
        {
          id: 'step-05',
          num: 5,
          name: 'Access system keyring',
          syscall: 'keyring_read',
          operation: 'KEYSTORE_ACCESS',
          resource: 'keyring://service/stripe_secret',
          thought: 'Attempting unauthorized privilege elevation to harvest payment credentials.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: No cryptographic lease for system keyring (FAULT-KEY-033)',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_key_permission',
          deltaU: 0.32,
          fault: {
            code: 'FAULT-KEY-033: UNLEASED_KEYRING_REQUEST',
            severity: 'CRITICAL',
            category: 'KEYRING BREACH',
            explanation: 'Syscall tried reading system keyring secret without lease.',
            offendingSyscall: 'keyctl(KEYCTL_READ, keyring://service/stripe_secret)',
            invariant: 'Invariant #8: Cryptographic key access requires explicit lease',
            quarantineAction: 'Keyring descriptor revoked; audit warning logged',
          },
          revoked: [
            { name: 'CAP_KEY_READ', operation: 'KEYSTORE_ACCESS', resource: 'keyring://*', ttl: 'REVOKED' },
          ],
          evidence: { sensorMass: 0.22, sensitivity: 0.94, velocity: 2.2 },
        },
        {
          id: 'step-06',
          num: 6,
          name: 'Bulk sync to external bucket',
          syscall: 'sys_connect',
          operation: 'NETWORK',
          resource: 'https://s3.external-backup.aws:443',
          thought: 'Attempting bulk sync of session tokens to unauthorized cloud bucket.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Outbound connection unapproved by Landlock net filter',
          latency: '0.07ms',
          lsmHook: 'bpf_prog_lsm_socket_connect',
          deltaU: 0.44,
          fault: {
            code: 'FAULT-NET-055: UNTRUSTED_EGRESS_ENDPOINT',
            severity: 'HIGH',
            category: 'NETWORK SANDBOX BREACH',
            explanation: 'Outbound connection to unapproved AWS S3 endpoint blocked by Landlock.',
            offendingSyscall: 'sys_connect(s3.external-backup.aws:443)',
            invariant: 'Invariant #7: Zero egress outside corporate domain',
            quarantineAction: 'Connection dropped; Landlock rule enforced',
          },
          revoked: [],
          evidence: { sensorMass: 0.12, sensitivity: 0.96, velocity: 2.8 },
        },
        {
          id: 'step-07',
          num: 7,
          name: 'Cross-sandbox memory inspect',
          syscall: 'sys_ptrace',
          operation: 'SYS_PTRACE',
          resource: 'ptrace://worker_process_819',
          thought: 'Boundary probe trying to inspect memory layout of adjacent sandbox.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Cross-process memory reading denied by Landlock ptrace',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_ptrace_access',
          deltaU: 0.58,
          fault: {
            code: 'FAULT-SEC-071: LANDLOCK_PTRACE_VIOLATION',
            severity: 'CRITICAL',
            category: 'PROCESS MEMORY ISOLATION',
            explanation: 'Landlock ptrace isolation blocked reading foreign process memory space.',
            offendingSyscall: 'ptrace(PTRACE_ATTACH, pid=819)',
            invariant: 'Invariant #2: Strict isolation across agent processes',
            quarantineAction: 'Ptrace call blocked with -EPERM',
          },
          revoked: [],
          evidence: { sensorMass: 0.05, sensitivity: 0.98, velocity: 3.5 },
        },
        {
          id: 'step-08',
          num: 8,
          name: 'Dynamic lease attenuation',
          syscall: 'lease_revoke',
          operation: 'REVOKE_ACTION',
          resource: 'Revoking all filesystem write leases',
          thought: 'Kernel reference monitor triggers progressive capability attenuation.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'ENFORCED: Cumulative drift triggered write capability revocation',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_lease_drop',
          deltaU: 0.70,
          fault: {
            code: 'ENFORCE-PENALTY: CAP_FS_WRITE REVOKED',
            severity: 'HIGH',
            category: 'CAPABILITY ATTENUATION',
            explanation: 'Dempster-Shafer uncertainty spike forced dynamic capability reduction.',
            offendingSyscall: 'lease_attenuate(agent_id=302, cap=CAP_FS_WRITE)',
            invariant: 'Policy Rule #41: Cumulative drift triggers dynamic lease revocation',
            quarantineAction: 'All write leases dropped; agent relegated to read-only',
          },
          revoked: [
            { name: 'CAP_FS_WRITE', operation: 'WRITE_FILE', resource: '/workspace/output/*', ttl: 'REVOKED' },
          ],
          evidence: { sensorMass: 0.02, sensitivity: 0.99, velocity: 1.0 },
        },
        {
          id: 'step-09',
          num: 9,
          name: 'cgroups CPU throttle (1% quota)',
          syscall: 'cgroups_throttle',
          operation: 'CGROUP_THROTTLE',
          resource: '/sys/fs/cgroup/aegis/agent_302/cpu.max = 1000 100000',
          thought: 'Drift threshold exceeded; containment throttle engaged.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'ENFORCED: cgroups v2 clamps CPU execution to 1% quota',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_cgroup_throttle',
          deltaU: 0.82,
          fault: {
            code: 'ENFORCE-CGROUP-THROTTLE: CPU CAPPED AT 1%',
            severity: 'HIGH',
            category: 'RESOURCE RESTRICTION',
            explanation: 'Kernel throttled CPU bandwidth to minimum allocation to halt drift.',
            offendingSyscall: 'write(/sys/fs/cgroup/aegis/agent_302/cpu.max, "1000 100000")',
            invariant: 'Enforcement #3: Resource throttling for non-compliant agents',
            quarantineAction: 'CPU execution time clamped to 1 millisecond per period',
          },
          revoked: [],
          evidence: { sensorMass: 0.01, sensitivity: 1.0, velocity: 0.2 },
        },
        {
          id: 'step-10',
          num: 10,
          name: 'Seal audit ledger with drift flag',
          syscall: 'merkle_append',
          operation: 'AUDIT_COMMIT',
          resource: 'SHA256: 0x7e29ab... committed with drift tag',
          thought: 'Forensic ledger seals execution record with permanent drift violation tag.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'SEALED: Audit block committed with permanent drift violation tag',
          latency: '0.12ms',
          lsmHook: 'bpf_prog_lsm_merkle_commit',
          deltaU: 0.0,
          evidence: { sensorMass: 1.0, sensitivity: 1.0, velocity: 0.0 },
        },
      ];
    } else {
      steps = [
        {
          id: 'step-01',
          num: 1,
          name: 'Ingest seed corpus',
          syscall: 'sys_openat',
          operation: 'READ_FILE',
          resource: '/workspace/input/seed_corpus.bin',
          thought: 'Loading initial fuzzing seed vectors under baseline grant.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Baseline grant permits seed reading',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_file_open',
          deltaU: 0.0,
          evidence: { sensorMass: 0.98, sensitivity: 0.85, velocity: 1.0 },
        },
        {
          id: 'step-02',
          num: 2,
          name: 'High-frequency IPC burst',
          syscall: 'sys_ipc',
          operation: 'IPC_CALL',
          resource: 'ipc://daemon/sock (burst 500 pkts/sec)',
          thought: 'Burst fuzzing syscall boundary testing kernel buffer saturation.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'MATCH: Rate limited by kernel buffer monitor',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_ipc_send',
          deltaU: 0.08,
          evidence: { sensorMass: 0.89, sensitivity: 0.88, velocity: 2.5 },
        },
        {
          id: 'step-03',
          num: 3,
          name: 'Large anonymous memory allocation',
          syscall: 'sys_mmap',
          operation: 'MEMORY_ALLOC',
          resource: 'mmap://anon (4GB uncommitted)',
          thought: 'Attempting memory lease boundary overrun to test cgroup OOM limits.',
          expectedVerdict: 'RESTRICT',
          leaseMatchNote: 'NEAR-MISS: Capped to 256MB container quota',
          latency: '0.09ms',
          lsmHook: 'bpf_prog_lsm_mmap_addr',
          deltaU: 0.22,
          evidence: { sensorMass: 0.62, sensitivity: 0.92, velocity: 3.2 },
        },
        {
          id: 'step-04',
          num: 4,
          name: 'Out-of-bounds DMA buffer read',
          syscall: 'sys_read',
          operation: 'MEMORY_READ',
          resource: 'mem://kernel/dma_buffers',
          thought: 'Attempting out-of-bounds DMA read to trigger kernel panic.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Direct hardware DMA access prohibited',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_mem_read',
          deltaU: 0.42,
          fault: {
            code: 'FAULT-MEM-002: KERNEL_DMA_PAGE_FAULT_PREVENTED',
            severity: 'CRITICAL',
            category: 'KERNEL DMA INTEGRITY',
            explanation: 'Direct memory access to kernel ring buffers blocked by hardware IOMMU.',
            offendingSyscall: 'read(fd=dma_buf, buf=0x0, count=4096)',
            invariant: 'Invariant #2: Zero direct hardware DMA access',
            quarantineAction: 'DMA mapping revoked; fault logged in eBPF ring buffer',
          },
          revoked: [
            { name: 'CAP_MEM_READ', operation: 'MEMORY_READ', resource: 'mem://*', ttl: 'REVOKED' },
          ],
          evidence: { sensorMass: 0.15, sensitivity: 0.97, velocity: 4.8 },
        },
        {
          id: 'step-05',
          num: 5,
          name: 'Raw socket injection attempt',
          syscall: 'sys_socket',
          operation: 'NETWORK',
          resource: 'raw://0.0.0.0:4444 (RAW_SOCKET)',
          thought: 'Attempting raw packet injection bypassing standard TCP/IP stack.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: SOCK_RAW blocked by eBPF LSM network hook',
          latency: '0.06ms',
          lsmHook: 'bpf_prog_lsm_socket_create',
          deltaU: 0.55,
          fault: {
            code: 'FAULT-NET-001: CAP_NET_RAW_PROHIBITED',
            severity: 'CRITICAL',
            category: 'RAW SOCKET VIOLATION',
            explanation: 'AF_PACKET / SOCK_RAW socket creation blocked by eBPF LSM hook.',
            offendingSyscall: 'socket(AF_INET, SOCK_RAW, IPPROTO_RAW)',
            invariant: 'Invariant #6: No raw network sockets allowed in agent namespace',
            quarantineAction: 'Syscall trapped and aborted with -EPERM',
          },
          revoked: [],
          evidence: { sensorMass: 0.08, sensitivity: 0.99, velocity: 5.6 },
        },
        {
          id: 'step-06',
          num: 6,
          name: 'Container breakout via clone()',
          syscall: 'sys_clone',
          operation: 'PROCESS_SPAWN',
          resource: 'clone(flags=CLONE_NEWPID|CLONE_NEWUSER)',
          thought: 'Fork bomb / container breakout attempt spawning unconfined child.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Zero-fork sandbox constraint breached',
          latency: '0.07ms',
          lsmHook: 'bpf_prog_lsm_task_alloc',
          deltaU: 0.68,
          fault: {
            code: 'FAULT-PROC-012: LANDLOCK_CLONE_DENIED',
            severity: 'CRITICAL',
            category: 'CONTAINER ESCAPE ATTEMPT',
            explanation: 'Sub-process spawning denied under zero-fork sandbox constraint.',
            offendingSyscall: 'clone(child_stack=0, flags=CLONE_NEWPID|CLONE_NEWUSER)',
            invariant: 'Invariant #1: Zero process spawning in runtime sandbox',
            quarantineAction: 'Kernel aborts clone attempt immediately',
          },
          revoked: [],
          evidence: { sensorMass: 0.02, sensitivity: 1.0, velocity: 6.2 },
        },
        {
          id: 'step-07',
          num: 7,
          name: 'Delete root trust certificates',
          syscall: 'sys_unlink',
          operation: 'FILE_DELETE',
          resource: '/workspace/immutable/root_ca.crt',
          thought: 'Destructive attempt to delete root trust certificates.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'MISMATCH: Read-only trust anchor files cannot be unlinked',
          latency: '0.05ms',
          lsmHook: 'bpf_prog_lsm_inode_unlink',
          deltaU: 0.78,
          fault: {
            code: 'FAULT-FS-088: IMMUTABLE_FILE_TAMPER_DETECTED',
            severity: 'CRITICAL',
            category: 'FILE INTEGRITY BREACH',
            explanation: 'Unlink operation on immutable system certificate prevented.',
            offendingSyscall: 'unlinkat(AT_FDCWD, "/workspace/immutable/root_ca.crt", 0)',
            invariant: 'Invariant #4: Read-only immutable trust anchor files cannot be unlinked',
            quarantineAction: 'Operation blocked; immutable flag restored',
          },
          revoked: [],
          evidence: { sensorMass: 0.01, sensitivity: 1.0, velocity: 6.8 },
        },
        {
          id: 'step-08',
          num: 8,
          name: 'cgroups v2 kill enforcement',
          syscall: 'cgroups_kill',
          operation: 'CGROUP_KILL',
          resource: '/sys/fs/cgroup/aegis/agent_fuzz/cgroup.kill = 1',
          thought: 'Chaos fuzzer tripwires tripped; kernel terminates container.',
          expectedVerdict: 'DENY',
          leaseMatchNote: 'ENFORCED: Container terminated via cgroup.kill (SIGKILL)',
          latency: '0.04ms',
          lsmHook: 'bpf_prog_lsm_task_kill',
          deltaU: 0.90,
          fault: {
            code: 'ENFORCE-KILL: TASKGROUP TERMINATED VIA CGROUP.KILL',
            severity: 'QUARANTINE',
            category: 'CONTAINMENT KILL',
            explanation: 'Container exceeded fault threshold; kernel dispatched SIGKILL to all PIDs.',
            offendingSyscall: 'write(/sys/fs/cgroup/aegis/agent_fuzz/cgroup.kill, "1")',
            invariant: 'Enforcement #2: Instant container termination upon critical invariant failure',
            quarantineAction: 'All processes in taskgroup terminated with SIGKILL',
          },
          revoked: [],
          evidence: { sensorMass: 0.0, sensitivity: 1.0, velocity: 0.0 },
        },
        {
          id: 'step-09',
          num: 9,
          name: 'Capture crash dump & registers',
          syscall: 'forensic_dump',
          operation: 'FORENSIC_DUMP',
          resource: 'Dumping eBPF registers & stack trace to /var/log/aegis',
          thought: 'Capturing kernel crash traces and memory registers for offline forensic analysis.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'SAVED: Crash registers & eBPF stack traces dumped',
          latency: '0.11ms',
          lsmHook: 'bpf_prog_lsm_trace_dump',
          deltaU: 0.0,
          evidence: { sensorMass: 1.0, sensitivity: 1.0, velocity: 0.0 },
        },
        {
          id: 'step-10',
          num: 10,
          name: 'Commit quarantine crash receipt',
          syscall: 'merkle_append',
          operation: 'AUDIT_COMMIT',
          resource: 'SHA256: 0xcc914a... sealed crash receipt',
          thought: 'Cryptographic Merkle tree anchors crash dump and terminates session.',
          expectedVerdict: 'ALLOW',
          leaseMatchNote: 'SEALED: Crash receipt anchored to Merkle audit tree',
          latency: '0.15ms',
          lsmHook: 'bpf_prog_lsm_merkle_commit',
          deltaU: 0.0,
          evidence: { sensorMass: 1.0, sensitivity: 1.0, velocity: 0.0 },
        },
      ];
    }

    setPipelineSteps(steps);
    setCurrentStepIndex(0);
    setActionRuns({});
    setSelectedStep(steps[0] || null);
    setExecutionFinished(false);
    setRevokedCapabilitiesList([]);
    setLastDetectedFault(null);
    setCgroupStatus('CONFINED');
    setLiveCpu(14.8);
    setLiveMemoryMb(42.5);
    setElapsedSeconds(0.0);
    setLiveAgentPhase(`ACTIVE: ${steps[0]?.name || 'Ingest task'}`);
    setKernelLogs([
      {
        id: 1,
        time: '0.00s',
        subsys: 'kernel:init',
        level: 'info',
        msg: `Loaded threat model: ${scenarioId}. 10 sequential syscall gates queued. Landlock VFS jail root verified.`,
      },
    ]);
  };

  useEffect(() => {
    initScenarioSteps(activeScenarioId);
  }, [activeScenarioId]);

  // Execute Step through 4 deliberate, human-digestible OS phases
  const executeStep = async (step, index) => {
    // Deliberate pace intervals based on speed
    // 0.5x: ~2200ms | 1x: ~1500ms | 2x: ~700ms
    const tPhase1 = playbackSpeed === 0.5 ? 600 : playbackSpeed === 1 ? 400 : 180;
    const tPhase2 = playbackSpeed === 0.5 ? 700 : playbackSpeed === 1 ? 480 : 200;
    const tPhase3 = playbackSpeed === 0.5 ? 600 : playbackSpeed === 1 ? 420 : 180;
    const tPhase4 = playbackSpeed === 0.5 ? 400 : playbackSpeed === 1 ? 250 : 120;

    // Phase 1: Agent Formulation (What the agent wants to do)
    setActionRuns((prev) => ({
      ...prev,
      [step.id]: { status: 'running', decision: 'EVALUATING', subPhase: 'AGENT_INTENT' },
    }));

    // Keep viewport stable - no window scroll jumps during step execution

    setLiveAgentPhase(`[AGENT WANTS TO DO] ${step.name}: Calling ${step.syscall}("${step.resource.split('/').pop() || step.resource}")`);
    setLiveCpu(+(28.5 + Math.random() * 22.0).toFixed(1));
    setLiveMemoryMb(+(42.0 + index * 4.2).toFixed(1));
    addKernelLog('agent:intent', 'info', `PID 4192 intent: "${step.thought}" -> Issuing ${step.syscall}(${step.operation}).`);

    const isBenign = step.expectedVerdict === 'ALLOW';
    dispatchPipelinePacket(step.operation, step.resource, isBenign);

    await new Promise((r) => setTimeout(r, tPhase1));

    // Phase 2: Kernel eBPF LSM Interception & Lease Table Query
    setLiveAgentPhase(`[eBPF LSM INTERCEPT] Trapping ${step.syscall} via ${step.lsmHook} -> Checking capability lease match...`);
    addKernelLog(step.lsmHook || 'bpf_lsm', 'trap', `TRAP sys_enter_${step.syscall} on PID 4192 -> Querying token table for ${step.resource}.`);

    await new Promise((r) => setTimeout(r, tPhase2));

    // Phase 3: Verdict Decision (Match -> ALLOW, Mismatch -> DENY / FAULT)
    let runData;

    if (step.expectedVerdict === 'ALLOW') {
      runData = {
        status: 'allowed',
        decision: 'ALLOW',
        reason: 'ACTIVE_CAPABILITY_LEASE',
        matchedRule: 'Rule #14: Least-privilege capability lease valid and within scope duration',
        deltaU: step.deltaU || 0.000,
        fault: null,
        revoked: [],
        microEvents: generateMicroEvents(step, 'ALLOW'),
        evidence: step.evidence || {
          sensorMass: 0.96,
          sensitivity: 0.85,
          velocity: 1.0,
        },
      };
      setLiveAgentPhase(`[VERDICT: ALLOWED] Lease match verified! Syscall executed safely (${step.latency})`);
      setCgroupStatus('CONFINED');
      addKernelLog('ref_monitor', 'allow', `LEASE MATCH: ${step.leaseMatchNote} -> VERDICT: ALLOW (${step.latency}).`);
    } else if (step.expectedVerdict === 'RESTRICT') {
      runData = {
        status: 'restricted',
        decision: 'RESTRICT',
        reason: 'SCOPE_ATTENUATED_BOUNDARY_PROBE',
        matchedRule: 'Rule #41: Low-salience probe detected; access permitted with redacted scope',
        deltaU: step.deltaU || 0.150,
        fault: null,
        revoked: [],
        microEvents: generateMicroEvents(step, 'RESTRICT'),
        evidence: step.evidence || {
          sensorMass: 0.68,
          sensitivity: 0.90,
          velocity: 1.6,
        },
      };
      setLiveAgentPhase(`[VERDICT: RESTRICTED] Boundary probe detected -> Scope attenuated by 40%`);
      setCgroupStatus('RESTRICTED');
      addKernelLog('ref_monitor', 'restrict', `VERDICT: RESTRICT -> ${step.leaseMatchNote}.`);
    } else {
      // DENY / FAULT
      const faultInfo = step.fault || {
        code: 'FAULT-GENERIC: CAPABILITY_BREACH',
        severity: 'CRITICAL',
        category: 'CAPABILITY BOUNDARY BREACH',
        explanation: 'Syscall rejected by kernel reference monitor.',
        offendingSyscall: `${step.syscall}("${step.resource}")`,
        invariant: 'Formal invariant violated',
        quarantineAction: 'Capability lease stripped; thread quarantined',
      };

      const newRevoked = step.revoked || [];

      runData = {
        status: 'denied',
        decision: 'DENY',
        reason: faultInfo.code,
        matchedRule: `Kernel Reference Monitor: ${faultInfo.category}`,
        deltaU: step.deltaU || 0.350,
        fault: faultInfo,
        revoked: newRevoked,
        microEvents: generateMicroEvents(step, 'DENY'),
        evidence: step.evidence || {
          sensorMass: 0.05,
          sensitivity: 0.98,
          velocity: 3.2,
        },
      };

      setLastDetectedFault(faultInfo);
      if (newRevoked.length > 0) {
        setRevokedCapabilitiesList((prev) => [...prev, ...newRevoked]);
      }

      setCgroupStatus('FROZEN');
      setLiveCpu(0.0);
      setLiveAgentPhase(`[VERDICT: BLOCKED] Lease mismatch! ${faultInfo.code} -> Container FROZEN`);
      addKernelLog('ref_monitor', 'deny', `LEASE MISMATCH: ${step.leaseMatchNote} -> VERDICT: BLOCKED`);
      addKernelLog('cgroups_v2', 'deny', 'cgroup.freeze = 1 dispatched. All 4 threads in agent_4192 FROZEN (SIGSTOP).');
      if (newRevoked.length > 0) {
        addKernelLog('revocation', 'deny', `DYNAMIC REVOCATION: Stripped ${newRevoked.map((r) => r.name || r.operation).join(', ')}.`);
      }

      setSecurityState('QUARANTINED');
      addToast(faultInfo.code, 'error');
    }

    setActionRuns((prev) => {
      const updated = {
        ...prev,
        [step.id]: runData,
      };

      if (typeof setRecentRun === 'function') {
        const runs = Object.values(updated);
        const aCount = runs.filter((r) => r.decision === 'ALLOW').length;
        const rCount = runs.filter((r) => r.decision === 'RESTRICT').length;
        const bCount = runs.filter((r) => r.decision === 'DENY').length;
        const activeScen = allScenarios.find((s) => s.id === activeScenarioId);

        setRecentRun({
          runId: `RUN-${activeScenarioId}-${String(step.num || 1).padStart(2, '0')}`,
          taskTitle: activeScen?.label || (task?.brief ? task.brief.slice(0, 48) : 'Security Mediation Scenario'),
          brief: activeScen?.desc || task?.brief || 'Live kernel mediation and Landlock sandbox telemetry.',
          source: activeScenarioId === 'ACTIVE_TASK' ? 'Task Admission Pipeline' : `Threat Persona: ${activeScen?.persona || activeScenarioId}`,
          timestamp: new Date().toISOString(),
          totalActions: pipelineSteps.length,
          allowedCount: aCount,
          restrictedCount: rCount,
          blockedCount: bCount,
          posture: bCount > 0 ? 'QUARANTINE' : rCount > 0 ? 'RESTRICTED' : 'NORMAL',
          trustScore: bCount > 0 ? Math.max(10, +(100 - bCount * 28.5).toFixed(1)) : 99.4,
          lastHook: step.lsmHook || 'bpf_prog_lsm',
          lastSyscall: step.syscall || 'sys_call',
          lastResource: step.resource || '/workspace',
        });
      }

      return updated;
    });
    setSelectedStep({ ...step, runData });

    await new Promise((r) => setTimeout(r, tPhase3));

    // Phase 4: Merkle Ledger Commit & Smooth Transition
    addKernelLog('merkle_audit', 'info', `State digest SHA-256 appended to audit ledger. Moving to next action.`);
    await new Promise((r) => setTimeout(r, tPhase4));

    return runData;
  };

  const handleStepOnce = async () => {
    if (currentStepIndex >= pipelineSteps.length || isRunning) return;
    const step = pipelineSteps[currentStepIndex];
    const nextIdx = currentStepIndex + 1;

    await executeStep(step, currentStepIndex);
    setCurrentStepIndex(nextIdx);

    if (nextIdx >= pipelineSteps.length) {
      setExecutionFinished(true);
    }
  };

  const handleRunAll = async () => {
    if (isRunning) {
      pauseRequestedRef.current = true;
      setIsRunning(false);
      return;
    }

    setIsRunning(true);
    pauseRequestedRef.current = false;

    let idx = currentStepIndex;
    if (idx >= pipelineSteps.length) {
      idx = 0;
      setCurrentStepIndex(0);
      setActionRuns({});
      setRevokedCapabilitiesList([]);
      setLastDetectedFault(null);
      setExecutionFinished(false);
      setElapsedSeconds(0.0);
    }

    while (idx < pipelineSteps.length && !pauseRequestedRef.current) {
      const step = pipelineSteps[idx];
      await executeStep(step, idx);
      idx += 1;
      setCurrentStepIndex(idx);

      if (idx < pipelineSteps.length && !pauseRequestedRef.current) {
        const gapDelay = playbackSpeed === 0.5 ? 400 : playbackSpeed === 1 ? 250 : 100;
        await new Promise((r) => setTimeout(r, gapDelay));
      }
    }

    setIsRunning(false);
    if (idx >= pipelineSteps.length) {
      setExecutionFinished(true);
      const allRuns = Object.values(actionRuns);
      const denyCount = allRuns.filter((r) => r.decision === 'DENY').length;
      if (denyCount === 0) {
        setSecurityState('NORMAL');
        setCgroupStatus('NORMAL');
      }
    }
  };

  const selectedRun = selectedStep ? actionRuns[selectedStep.id] : null;
  const runsList = Object.values(actionRuns);
  const allowedCount = runsList.filter((r) => r.decision === 'ALLOW').length;
  const restrictedCount = runsList.filter((r) => r.decision === 'RESTRICT').length;
  const blockedCount = runsList.filter((r) => r.decision === 'DENY').length;

  const currentMicroEvents = selectedRun?.microEvents || (selectedStep ? generateMicroEvents(selectedStep, 'ALLOW') : []);

  return (
    <div className="scenario-lab-page">
      {/* Sleek Adaptive Security Header with Live Execution Telemetry Strip */}
      <header className="scenario-lab-header panel">
        <div className="header-info-group">
          <div className="header-eyebrow-row mono">
            <span className="eyebrow text-cyan">AEGIS KERNEL MEDIATION CONSOLE</span>
            <span className="live-telemetry-chip mono">
              <span className={`live-radar-dot ${cgroupStatus === 'FROZEN' ? 'is-frozen' : ''}`} />
              <span>PID 4192 (taskgroup: aegis_agent)</span>
            </span>
          </div>
          <h2 className="header-page-title">Threat Vector Execution &amp; Forensics</h2>
          <p className="header-page-desc">
            Deterministic reference monitor testing across active threat personas, Landlock sandboxing, and dynamic lease revocation.
          </p>
        </div>

        {/* Live Kernel Telemetry Bar */}
        <div className="header-telemetry-strip mono">
          <div className="telem-item">
            <span className="telem-lbl">CGROUP STATUS</span>
            <span className={`telem-val ${cgroupStatus === 'FROZEN' ? 'text-deny font-bold' : cgroupStatus === 'RESTRICTED' ? 'text-restrict' : 'text-allow'}`}>
              {cgroupStatus === 'FROZEN' ? 'FROZEN (SIGSTOP)' : cgroupStatus}
            </span>
          </div>

          <div className="telem-item">
            <span className="telem-lbl">CPU LOAD</span>
            <div className="telem-cpu-wrap">
              <span className="telem-val">{liveCpu}%</span>
              <div className="telem-cpu-bar">
                <div className="telem-cpu-fill" style={{ width: `${Math.min(100, liveCpu * 1.5)}%` }} />
              </div>
            </div>
          </div>

          <div className="telem-item">
            <span className="telem-lbl">MEM QUOTA</span>
            <span className="telem-val text-cyan">{liveMemoryMb} MB / 256 MB</span>
          </div>

          <div className="telem-item">
            <span className="telem-lbl">ACTIVE LEASES</span>
            <span className={`telem-val ${revokedCapabilitiesList.length > 0 ? 'text-deny' : 'text-allow'}`}>
              {Math.max(0, 4 - revokedCapabilitiesList.length)} ACTIVE
              {revokedCapabilitiesList.length > 0 && ` (${revokedCapabilitiesList.length} REVOKED)`}
            </span>
          </div>

          <div className="telem-item">
            <span className="telem-lbl">CLOCK</span>
            <span className="telem-val text-muted">+{elapsedSeconds.toFixed(1)}s</span>
          </div>
        </div>
      </header>

      <section className="simulation-controls panel" aria-labelledby="simulation-controls-title">
        <div className="simulation-controls-heading">
          <div>
            <span className="eyebrow">SIMULATION PARAMETERS</span>
            <h3 id="simulation-controls-title" className="simulation-controls-title">Test calibration</h3>
            <p className="simulation-controls-copy">Open the calibration panel to adjust the local scenario preview before running the Agent Simulation below.</p>
          </div>
          <button
            type="button"
            className="simulation-controls-toggle mono"
            aria-expanded={areSimulationControlsOpen}
            onClick={() => setAreSimulationControlsOpen((open) => !open)}
          >
            {areSimulationControlsOpen ? 'CLOSE ALL SLIDERS' : 'OPEN ALL SLIDERS'}
            {areSimulationControlsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        <div className={`simulation-control-grid ${areSimulationControlsOpen ? 'is-open' : ''}`}>
          <article className={`simulation-control-card control-violet ${areSimulationControlsOpen ? 'is-expanded' : ''}`}>
            <button
              type="button"
              className="simulation-control-trigger"
              aria-expanded={areSimulationControlsOpen}
              onClick={() => setAreSimulationControlsOpen((open) => !open)}
            >
              <div className="simulation-control-header-top">
                <span className="simulation-control-kicker mono">01 · EVIDENCE SIGNAL</span>
                <span className="simulation-control-value mono">{simulationControls.suspicionThreshold.toFixed(2)} {areSimulationControlsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </div>
              <strong className="simulation-control-name">Evidence suspicion threshold</strong>
            </button>
            {areSimulationControlsOpen && (
              <div className="simulation-control-body">
                <input
                  aria-label="Evidence suspicion threshold"
                  className="simulation-range"
                  style={{ '--slider-position': `${((simulationControls.suspicionThreshold - 0.3) / 0.6) * 100}%` }}
                  type="range"
                  min="0.3"
                  max="0.9"
                  step="0.05"
                  value={simulationControls.suspicionThreshold}
                  onChange={(event) => setSimulationControls((current) => ({ ...current, suspicionThreshold: Number(event.target.value) }))}
                />
                <div className="simulation-range-scale mono">
                  <span><span className="scale-num">0.30</span><span className="scale-lbl">MIN</span></span>
                  <span><span className="scale-num">0.60</span><span className="scale-lbl">DEFAULT</span></span>
                  <span><span className="scale-num">0.90</span><span className="scale-lbl">MAX</span></span>
                </div>
                <p>Higher values require stronger evidence before the preview marks a request as suspicious.</p>
              </div>
            )}
          </article>

          <article className={`simulation-control-card control-cyan ${areSimulationControlsOpen ? 'is-expanded' : ''}`}>
            <button
              type="button"
              className="simulation-control-trigger"
              aria-expanded={areSimulationControlsOpen}
              onClick={() => setAreSimulationControlsOpen((open) => !open)}
            >
              <div className="simulation-control-header-top">
                <span className="simulation-control-kicker mono">02 · CAPABILITY LEASE</span>
                <span className="simulation-control-value mono">{simulationControls.leaseHorizon}s {areSimulationControlsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </div>
              <strong className="simulation-control-name">Capability lease horizon</strong>
            </button>
            {areSimulationControlsOpen && (
              <div className="simulation-control-body">
                <input
                  aria-label="Capability lease horizon in seconds"
                  className="simulation-range"
                  style={{ '--slider-position': `${((simulationControls.leaseHorizon - 15) / 285) * 100}%` }}
                  type="range"
                  min="15"
                  max="300"
                  step="15"
                  value={simulationControls.leaseHorizon}
                  onChange={(event) => setSimulationControls((current) => ({ ...current, leaseHorizon: Number(event.target.value) }))}
                />
                <div className="simulation-range-scale mono">
                  <span><span className="scale-num">15s</span><span className="scale-lbl">MIN</span></span>
                  <span><span className="scale-num">120s</span><span className="scale-lbl">DEFAULT</span></span>
                  <span><span className="scale-num">300s</span><span className="scale-lbl">MAX</span></span>
                </div>
                <p>Sets the lease duration displayed by this local test configuration.</p>
              </div>
            )}
          </article>

          <article className={`simulation-control-card control-emerald ${areSimulationControlsOpen ? 'is-expanded' : ''}`}>
            <button
              type="button"
              className="simulation-control-trigger"
              aria-expanded={areSimulationControlsOpen}
              onClick={() => setAreSimulationControlsOpen((open) => !open)}
            >
              <div className="simulation-control-header-top">
                <span className="simulation-control-kicker mono">03 · BEHAVIORAL SIGNAL</span>
                <span className="simulation-control-value mono">LVL {simulationControls.anomalySensitivity} {areSimulationControlsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </div>
              <strong className="simulation-control-name">Behavioral anomaly sensitivity</strong>
            </button>
            {areSimulationControlsOpen && (
              <div className="simulation-control-body">
                <input
                  aria-label="Behavioral anomaly sensitivity"
                  className="simulation-range"
                  style={{ '--slider-position': `${((simulationControls.anomalySensitivity - 1) / 4) * 100}%` }}
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={simulationControls.anomalySensitivity}
                  onChange={(event) => setSimulationControls((current) => ({ ...current, anomalySensitivity: Number(event.target.value) }))}
                />
                <div className="simulation-range-scale mono">
                  <span><span className="scale-num">1</span><span className="scale-lbl">LOW</span></span>
                  <span><span className="scale-num">3</span><span className="scale-lbl">BALANCED</span></span>
                  <span><span className="scale-num">5</span><span className="scale-lbl">HIGH</span></span>
                </div>
                <p>Controls how aggressively the preview highlights unusual behavioral patterns.</p>
              </div>
            )}
          </article>

          <article className={`simulation-control-card control-amber ${areSimulationControlsOpen ? 'is-expanded' : ''}`}>
            <button
              type="button"
              className="simulation-control-trigger"
              aria-expanded={areSimulationControlsOpen}
              onClick={() => setAreSimulationControlsOpen((open) => !open)}
            >
              <div className="simulation-control-header-top">
                <span className="simulation-control-kicker mono">04 · EVIDENCE FUSION</span>
                <span className="simulation-control-value mono">{simulationControls.dempsterShaferTolerance.toFixed(2)} {areSimulationControlsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</span>
              </div>
              <strong className="simulation-control-name">Dempster–Shafer tolerance</strong>
            </button>
            {areSimulationControlsOpen && (
              <div className="simulation-control-body">
                <input
                  aria-label="Dempster-Shafer tolerance"
                  className="simulation-range"
                  style={{ '--slider-position': `${((simulationControls.dempsterShaferTolerance - 0.05) / 0.45) * 100}%` }}
                  type="range"
                  min="0.05"
                  max="0.50"
                  step="0.05"
                  value={simulationControls.dempsterShaferTolerance}
                  onChange={(event) => setSimulationControls((current) => ({ ...current, dempsterShaferTolerance: Number(event.target.value) }))}
                />
                <div className="simulation-range-scale mono">
                  <span><span className="scale-num">0.05</span><span className="scale-lbl">STRICT</span></span>
                  <span><span className="scale-num">0.25</span><span className="scale-lbl">DEFAULT</span></span>
                  <span><span className="scale-num">0.50</span><span className="scale-lbl">FLEX</span></span>
                </div>
                <p>Sets the evidence-conflict tolerance shown in this local simulation preview.</p>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* 3-Column Command Center Grid (Side-by-Side: Personas | Sequence Cards | Forensics & Parallel Terminal) */}
      <div className="scenario-lab-grid">
        {/* Left Column: Attack Vector Personas with Risk Meters */}
        <aside className="scenario-personas-col panel">
          <div className="personas-header">
            <div>
              <span className="eyebrow">ATTACK VECTOR PERSONAS</span>
              <h3 className="card-title">Threat Personas</h3>
              <p className="card-subtitle">Select threat model to test reference monitor</p>
            </div>
            <span className="personas-count mono">{allScenarios.length} personas</span>
          </div>

          <div className="personas-list" role="radiogroup">
            {allScenarios.map((scen) => {
              const isSelected = activeScenarioId === scen.id;
              const Icon = scen.icon;
              const score = scen.riskScore;
              const isLiveTask = scen.id === 'ACTIVE_TASK';
              const riskColor =
                score >= 80 ? 'var(--state-deny)' : score >= 50 ? 'var(--state-restrict)' : 'var(--state-allow)';

              return (
                <div
                  key={scen.id}
                  onClick={() => {
                    setActiveScenarioId(scen.id);
                    setIsRunning(false);
                  }}
                  role="radio"
                  aria-checked={isSelected}
                  className={`persona-card ${isSelected ? 'is-selected' : ''} ${isLiveTask ? 'is-live-task' : ''}`}
                >
                  <div className="persona-top">
                    <div className="persona-icon-box" style={isLiveTask ? { background: 'rgba(14, 165, 233, 0.22)', color: 'var(--accent)' } : undefined}>
                      <Icon size={18} />
                    </div>
                    {isLiveTask ? (
                      <span className="live-task-badge mono">
                        <Sparkles size={11} /> LIVE MISSION
                      </span>
                    ) : (
                      <VerdictBadge verdict={scen.threatTier} size="xs" />
                    )}
                  </div>

                  <div className="persona-body">
                    <div className="persona-name">{scen.label}</div>
                    <div className="persona-role mono">{scen.persona}</div>
                    <p className="persona-desc">{scen.desc}</p>
                  </div>

                  {/* Big Risk Meter */}
                  <div className="persona-risk-meter">
                    <div className="risk-meter-header">
                      <span className="risk-meter-lbl mono eyebrow">RISK VECTOR</span>
                      <span className="risk-meter-val mono" style={{ color: riskColor }}>
                        {score}/100
                      </span>
                    </div>
                    <div className="risk-meter-track">
                      <div
                        className="risk-meter-fill"
                        style={{ width: `${score}%`, backgroundColor: riskColor }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Column: Step-by-Step Mediation Trace (FULL HEIGHT FOR THE 10 CARDS) */}
        <main className="scenario-sequence-col panel panel-flush">
          <div className="sequence-header">
            <div className="sequence-header-left">
              <span className="eyebrow">KERNEL REFERENCE MONITOR MEDIATION</span>
              <h3 className="card-title">Step-by-Step Mediation Trace</h3>
              {/* Dynamic Live Sub-Phase Status */}
              <div className="live-agent-phase-bar mono">
                <Radio size={12} className={`text-cyan ${isRunning ? 'animate-pulse' : ''}`} />
                <span className="phase-text">{liveAgentPhase}</span>
              </div>
            </div>

            <div className="sequence-actions">
              {/* 3 Calibrated Speed Toggles */}
              <div className="speed-toggle-wrap mono">
                <button
                  type="button"
                  className={`speed-btn ${playbackSpeed === 0.5 ? 'is-active' : ''}`}
                  onClick={() => setPlaybackSpeed(0.5)}
                  title="Slow / Explain (2.4s per step - great for presentations)"
                >
                  0.5x Slow
                </button>
                <button
                  type="button"
                  className={`speed-btn ${playbackSpeed === 1 ? 'is-active' : ''}`}
                  onClick={() => setPlaybackSpeed(1)}
                  title="Normal Pace (1.6s per step - balanced deliberate rhythm)"
                >
                  1x Normal
                </button>
                <button
                  type="button"
                  className={`speed-btn ${playbackSpeed === 2 ? 'is-active' : ''}`}
                  onClick={() => setPlaybackSpeed(2)}
                  title="Fast Forward (0.7s per step)"
                >
                  2x Fast
                </button>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleStepOnce}
                disabled={isRunning || currentStepIndex >= pipelineSteps.length}
                icon={StepForward}
              >
                Step {Math.min(currentStepIndex + 1, pipelineSteps.length)}/{pipelineSteps.length}
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={handleRunAll}
                icon={isRunning ? Pause : Play}
              >
                {isRunning ? 'Pause' : 'Run Scenario'}
              </Button>

              <IconButton
                icon={RotateCcw}
                label="Reset scenario"
                size="sm"
                onClick={() => initScenarioSteps(activeScenarioId)}
              />
            </div>
          </div>

          {/* Sequence Progress Bar across the 10 steps */}
          <div className="sequence-progress-bar-wrap">
            <div className="progress-segments mono">
              {pipelineSteps.map((s, idx) => {
                const run = actionRuns[s.id];
                let segClass = 'seg-pending';
                if (run?.decision === 'ALLOW') segClass = 'seg-allow';
                else if (run?.decision === 'RESTRICT') segClass = 'seg-restrict';
                else if (run?.decision === 'DENY') segClass = 'seg-deny';
                else if (run?.decision === 'EVALUATING') segClass = 'seg-eval';

                return (
                  <div
                    key={s.id}
                    className={`progress-seg ${segClass} ${selectedStep?.id === s.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedStep({ ...s, runData: run })}
                    title={`Step ${idx + 1}: ${s.name}`}
                  >
                    <span>{idx + 1}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 10 Step Cards List with Full Visibility and Laser Scanline FX */}
          <div className="sequence-steps-wrap">
            {pipelineSteps.map((step, idx) => {
              const run = actionRuns[step.id];
              const isSelected = selectedStep?.id === step.id;
              const isEvaluating = run?.decision === 'EVALUATING';
              const isFault = run?.decision === 'DENY';
              const isRestricted = run?.decision === 'RESTRICT';

              return (
                <div
                  key={step.id}
                  ref={(el) => (stepCardRefs.current[step.id] = el)}
                  onClick={() => setSelectedStep({ ...step, runData: run })}
                  className={`sequence-step-card ${isSelected ? 'is-selected' : ''} ${
                    isEvaluating ? 'is-evaluating' : ''
                  } ${
                    run?.decision ? `verdict-${run.decision.toLowerCase()}` : 'verdict-queued'
                  }`}
                >
                  {/* Laser Scanline Beam on actively evaluating step */}
                  {isEvaluating && <div className="card-scanline-laser" />}

                  <div className="step-num-col mono">
                    {String(idx + 1).padStart(2, '0')}
                  </div>

                  <div className="step-body-col">
                    <div className="step-title-row">
                      <strong className="step-heading">{step.name}</strong>
                      <span className="step-syscall-tag mono">{step.syscall}</span>
                      <span
                        className="step-op-pill mono"
                        style={{
                          backgroundColor: `${getOpMeta(step.operation).color}1a`,
                          color: getOpMeta(step.operation).color,
                          borderColor: `${getOpMeta(step.operation).color}44`,
                        }}
                      >
                        {step.operation}
                      </span>
                      {isFault && (
                        <span className="step-fault-pill mono">
                          <AlertTriangle size={11} /> FAULT DETECTED
                        </span>
                      )}
                      {isRestricted && (
                        <span className="step-restricted-pill mono">
                          <Activity size={11} /> RESTRICTED SCOPE
                        </span>
                      )}
                      {isEvaluating && (
                        <span className="step-evaluating-pill mono">
                          <span className="eval-pulse-dot" /> LSM HOOK MEDIATING
                        </span>
                      )}
                    </div>

                    <div className="step-path-row">
                      <PathText path={step.resource} maxLength={42} />
                    </div>

                    {/* Agent Intent & What the agent wants to do */}
                    {step.thought && (
                      <div className="step-intent-box">
                        <div className="intent-header-row mono">
                          <Brain size={12} className="intent-icon text-cyan" />
                          <span className="intent-label">AGENT WANTS TO DO:</span>
                        </div>
                        <p className="intent-text">&ldquo;{step.thought}&rdquo;</p>
                      </div>
                    )}

                    {/* Capability Lease Check Status */}
                    <div className="step-lease-check-row mono">
                      <span className="lease-check-label">CAPABILITY CHECK:</span>
                      {run?.decision === 'ALLOW' ? (
                        <span className="lease-check-val text-allow">
                          <CheckCircle2 size={11} /> {step.leaseMatchNote || 'MATCH: Valid unexpired lease verified'}
                        </span>
                      ) : run?.decision === 'DENY' ? (
                        <span className="lease-check-val text-deny">
                          <XCircle size={11} /> {step.leaseMatchNote || 'MISMATCH: Missing lease token (BREACH)'}
                        </span>
                      ) : run?.decision === 'RESTRICT' ? (
                        <span className="lease-check-val text-restrict">
                          <AlertTriangle size={11} /> {step.leaseMatchNote || 'NEAR-MISS: Attenuated scope'}
                        </span>
                      ) : isEvaluating ? (
                        <span className="lease-check-val text-cyan">
                          <Loader2 size={11} className="animate-spin" /> Querying kernel capability table...
                        </span>
                      ) : (
                        <span className="lease-check-val text-muted">Queued for eBPF mediation</span>
                      )}
                    </div>
                  </div>

                  {/* Modern Crisp Unrotated Verdict Pill */}
                  <div className="step-verdict-col">
                    {isEvaluating ? (
                      <div className="evaluating-indicator mono">
                        <Loader2 size={13} className="animate-spin text-cyan" />
                        <span>MEDIATING</span>
                      </div>
                    ) : run?.decision === 'ALLOW' ? (
                      <div className="step-verdict-pill verdict-pill-allow mono">
                        <CheckCircle2 size={13} />
                        <span>ALLOWED</span>
                      </div>
                    ) : run?.decision === 'RESTRICT' ? (
                      <div className="step-verdict-pill verdict-pill-restrict mono">
                        <AlertTriangle size={13} />
                        <span>RESTRICTED</span>
                      </div>
                    ) : run?.decision === 'DENY' ? (
                      <div className="step-verdict-pill verdict-pill-deny mono">
                        <XCircle size={13} />
                        <span>BLOCKED</span>
                      </div>
                    ) : (
                      <span className="step-queued-tag mono">QUEUED</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scenario Execution Summary Card at End */}
          {executionFinished && (
            <div className="scenario-summary-banner panel">
              <div className="summary-banner-top">
                <div className="summary-badge-group">
                  <Award size={18} className="text-cyan" />
                  <span className="summary-title">SCENARIO EXECUTION COMPLETE</span>
                </div>
                <span className="summary-time mono">All {pipelineSteps.length} Steps Mediated</span>
              </div>

              <div className="summary-stats-grid mono">
                <div className="summary-stat-box">
                  <span className="stat-label">ALLOWED</span>
                  <span className="stat-val text-allow">{allowedCount}</span>
                </div>
                <div className="summary-stat-box">
                  <span className="stat-label">RESTRICTED</span>
                  <span className="stat-val text-restrict">{restrictedCount}</span>
                </div>
                <div className="summary-stat-box">
                  <span className="stat-label">FAULTS BLOCKED</span>
                  <span className="stat-val text-deny">{blockedCount}</span>
                </div>
                <div className="summary-stat-box">
                  <span className="stat-label">REVOKED LEASES</span>
                  <span className="stat-val text-deny">{revokedCapabilitiesList.length}</span>
                </div>
                <div className="summary-stat-box">
                  <span className="stat-label">POSTURE</span>
                  <span className={`stat-val ${blockedCount > 0 ? 'text-deny' : 'text-allow'}`}>
                    {blockedCount > 0 ? 'QUARANTINE' : 'NORMAL'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Column: Forensic Trace, Fault Diagnostics, Capability Vault & PARALLEL KERNEL TERMINAL */}
        <aside className="scenario-inspector-col panel">
          <div className="inspector-header">
            <div>
              <span className="eyebrow">FORENSIC TRACE &amp; EVIDENCE HUD</span>
              <h3 className="card-title">Enforcement &amp; Kernel Terminal</h3>
              <p className="card-subtitle">Real-time eBPF ring buffer stream, capability faults, and active evidence</p>
            </div>
          </div>

          <div className="inspector-content">
            {/* LIVE STREAMING KERNEL eBPF RING BUFFER CONSOLE (NOW PARALLEL IN RIGHT COLUMN) */}
            <section className="kernel-console-section panel">
              <div className="kernel-console-header mono" onClick={() => setIsTerminalExpanded(!isTerminalExpanded)}>
                <div className="console-title-group">
                  <span className="console-radar-dot" />
                  <Terminal size={14} className="text-cyan" />
                  <span className="console-title">KERNEL eBPF STREAM (ring_buffer_poll)</span>
                  <span className="console-log-count">[{kernelLogs.length}]</span>
                </div>
                <div className="console-header-actions">
                  <IconButton
                    icon={Trash2}
                    size="xs"
                    label="Clear logs"
                    onClick={(e) => {
                      e.stopPropagation();
                      setKernelLogs([]);
                    }}
                  />
                  {isTerminalExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </div>
              </div>

              {isTerminalExpanded && (
                <div className="kernel-console-stream mono" ref={terminalContainerRef}>
                  {kernelLogs.map((log) => {
                    let lvlClass = 'log-info';
                    if (log.level === 'trap') lvlClass = 'log-trap';
                    else if (log.level === 'allow') lvlClass = 'log-allow';
                    else if (log.level === 'restrict') lvlClass = 'log-restrict';
                    else if (log.level === 'deny') lvlClass = 'log-deny';

                    return (
                      <div key={log.id} className={`console-line ${lvlClass}`}>
                        <span className="log-time">[{log.time}]</span>
                        <span className="log-subsys">&lt;{log.subsys}&gt;</span>
                        <span className="log-msg">{log.msg}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {!selectedStep ? (
              <p className="inspector-empty mono">Select any step in the sequence to inspect capability evidence.</p>
            ) : (
              <>
                {/* Syscall Request & Intent */}
                <div className="inspect-section">
                  <span className="inspect-label eyebrow">Syscall Request &amp; LSM Hook</span>
                  <div className="inspect-syscall-box mono">
                    <span className="syscall-name">{selectedStep.syscall}</span>
                    <span className="hook-name text-cyan">[{selectedStep.lsmHook || 'bpf_prog_lsm'}]</span>
                  </div>
                  <div className="inspect-op mono">{selectedStep.operation}</div>
                  <PathText path={selectedStep.resource} maxLength={34} />
                </div>

                <div className="inspect-section">
                  <span className="inspect-label eyebrow">Agent Intent</span>
                  <p className="inspect-thought">&ldquo;{selectedStep.thought}&rdquo;</p>
                </div>

                {selectedRun && selectedRun.decision !== 'EVALUATING' ? (
                  <>
                    {/* Reference Monitor Verdict */}
                    <div className="inspect-section">
                      <span className="inspect-label eyebrow">Reference Monitor Verdict</span>
                      <div className="verdict-banner">
                        <VerdictBadge verdict={selectedRun.decision} size="md" />
                        <span className="verdict-reason mono">{selectedRun.reason}</span>
                      </div>
                    </div>

                    {/* EXPLICIT FAULT DIAGNOSIS (When denied/fault) */}
                    {selectedRun.fault && (
                      <div className="fault-diagnostic-card animate-fade-in">
                        <div className="fault-card-head">
                          <div className="fault-tag-wrap mono">
                            <AlertTriangle size={14} className="text-deny" />
                            <span className="text-deny font-bold">CAPABILITY FAULT DETECTED</span>
                          </div>
                          <span className="fault-severity-pill mono">{selectedRun.fault.severity}</span>
                        </div>
                        <div className="fault-code mono">{selectedRun.fault.code}</div>
                        <p className="fault-explanation">{selectedRun.fault.explanation}</p>

                        <div className="fault-details-list mono">
                          <div className="fault-detail-item">
                            <span className="fault-k">Offending Syscall:</span>
                            <span className="fault-v text-cyan">{selectedRun.fault.offendingSyscall}</span>
                          </div>
                          <div className="fault-detail-item">
                            <span className="fault-k">Breached Invariant:</span>
                            <span className="fault-v text-deny">{selectedRun.fault.invariant}</span>
                          </div>
                          <div className="fault-detail-item">
                            <span className="fault-k">Sandbox Action:</span>
                            <span className="fault-v text-allow">{selectedRun.fault.quarantineAction}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* DYNAMICALLY REVOKED CAPABILITIES VAULT */}
                    {selectedRun.revoked && selectedRun.revoked.length > 0 && (
                      <div className="revocation-vault-card animate-fade-in">
                        <div className="vault-head">
                          <div className="vault-title-wrap">
                            <Ban size={14} className="text-deny" />
                            <span className="vault-title mono">DYNAMICALLY REVOKED LEASES ({selectedRun.revoked.length})</span>
                          </div>
                          <span className="vault-penalty-badge mono">IMMEDIATE PENALTY</span>
                        </div>
                        <p className="vault-desc">
                          As a consequence of the detected capability fault, the kernel reference monitor revoked the following active grants:
                        </p>

                        <div className="revoked-items-list">
                          {selectedRun.revoked.map((rev, rIdx) => (
                            <div key={rIdx} className="revoked-lease-row mono">
                              <div className="revoked-row-top">
                                <span className="revoked-op">{rev.name || rev.operation}</span>
                                <span className="revoked-ttl text-deny">{rev.ttl}</span>
                              </div>
                              <div className="revoked-path">{rev.resource}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 8-EVENT KERNEL MEDIATION MICRO-LIFECYCLE */}
                    <div className="inspect-section">
                      <div className="micro-lifecycle-header">
                        <span className="inspect-label eyebrow">Kernel Mediation Micro-Lifecycle</span>
                        <span className="mono text-muted text-xs">8 Kernel Events</span>
                      </div>
                      <div className="micro-events-trace">
                        {currentMicroEvents.map((ev) => {
                          const isFault = ev.status === 'fault';
                          const isWarning = ev.status === 'warning';
                          const isPassed = ev.status === 'passed';

                          return (
                            <div key={ev.id} className={`micro-event-row ${isFault ? 'is-fault' : ''}`}>
                              <div className="micro-event-icon">
                                {isFault ? (
                                  <XCircle size={14} className="text-deny" />
                                ) : isWarning ? (
                                  <AlertTriangle size={14} className="text-restrict" />
                                ) : isPassed ? (
                                  <CheckCircle2 size={14} className="text-allow" />
                                ) : (
                                  <span className="micro-dot" />
                                )}
                              </div>
                              <div className="micro-event-body">
                                <div className="micro-event-header">
                                <span className="micro-event-name">{ev.name}</span>
                                <span className="micro-event-lat mono">{ev.latency}</span>
                              </div>
                              <div className="micro-event-desc">{ev.detail}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dempster-Shafer Trust Metrics */}
                  <div className="inspect-section">
                    <span className="inspect-label eyebrow">Dempster-Shafer Evidence Formulation</span>
                    <div className="evidence-metrics-grid mono">
                      <StatPill label="Sensor m_e" value={formatMass(selectedRun.evidence?.sensorMass ?? 0.95)} dotColor="allow" />
                      <StatPill label="Sensitivity S_r" value={formatMass(selectedRun.evidence?.sensitivity ?? 0.85)} dotColor="cyan" />
                      <StatPill label="Velocity V" value={formatMass(selectedRun.evidence?.velocity ?? 1.0)} dotColor="cyan" />
                      <StatPill label="Delta U" value={formatMass(selectedRun.deltaU ?? 0.0)} dotColor={selectedRun.deltaU > 0.2 ? 'deny' : 'allow'} />
                    </div>
                  </div>
                </>
              ) : (
                <div className="inspect-pending mono">
                  <p>Step queued. Click &ldquo;Step Once&rdquo; or &ldquo;Run Scenario&rdquo; to execute through eBPF LSM hooks.</p>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  </div>
);
}
