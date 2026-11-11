// =========================================================================
// AEGIS-AI AGENT SIMULATION ENGINE
// Operating System Kernel-Level Reference Monitor & Simulation Engine
// 18 Lifecycle Stages • 8 Threat Personas • 3 Kernel Outcomes • Deterministic PRNG
// =========================================================================

// Mulberry32 deterministic PRNG
export function createPRNG(seed) {
  let s = Math.abs(seed) || 123456789;
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 18-Stage Agent Lifecycle across 5 Phases
export const LIFECYCLE_STAGES = [
  // PHASE A: PROVISION
  {
    id: 1,
    phase: 'A',
    phaseName: 'PROVISION',
    code: '01',
    name: 'Agent Spawn',
    shortDesc: 'Container created, PID namespace, seccomp profile loaded',
    techTag: 'seccomp-bpf',
    baseLatencyMs: 0.12,
  },
  {
    id: 2,
    phase: 'A',
    phaseName: 'PROVISION',
    code: '02',
    name: 'Identity Attestation',
    shortDesc: 'Workload identity signed, TPM/measured-boot hash verified',
    techTag: 'TPM 2.0 Sign',
    baseLatencyMs: 0.38,
  },
  {
    id: 3,
    phase: 'A',
    phaseName: 'PROVISION',
    code: '03',
    name: 'Capability Lease Grant',
    shortDesc: 'Scoped leases issued (path globs, network CIDRs, TTL, max ops)',
    techTag: 'Cap Leases',
    baseLatencyMs: 0.22,
  },
  {
    id: 4,
    phase: 'A',
    phaseName: 'PROVISION',
    code: '04',
    name: 'Sandbox Hardening',
    shortDesc: 'Cgroups v2 limits, read-only rootfs, no-new-privs set',
    techTag: 'cgroups v2',
    baseLatencyMs: 0.16,
  },

  // PHASE B: OPERATE
  {
    id: 5,
    phase: 'B',
    phaseName: 'OPERATE',
    code: '05',
    name: 'Context Ingestion',
    shortDesc: 'Task brief loaded, content scanned for injected prompt tokens',
    techTag: 'Prompt AST',
    baseLatencyMs: 0.45,
  },
  {
    id: 6,
    phase: 'B',
    phaseName: 'OPERATE',
    code: '06',
    name: 'Planning & Tool Selection',
    shortDesc: 'Agent produces execution plan; tool AST checked against lease scope',
    techTag: 'Tool Scope',
    baseLatencyMs: 0.52,
  },
  {
    id: 7,
    phase: 'B',
    phaseName: 'OPERATE',
    code: '07',
    name: 'Syscall Request',
    shortDesc: 'open/read/write/connect/execve/mmap requests emitted by worker',
    techTag: 'sys_openat',
    baseLatencyMs: 0.08,
  },
  {
    id: 8,
    phase: 'B',
    phaseName: 'OPERATE',
    code: '08',
    name: 'eBPF LSM Interception',
    shortDesc: 'Kernel probe traps syscall before hardware dispatch',
    techTag: 'bpf_lsm_hook',
    baseLatencyMs: 0.04,
  },
  {
    id: 9,
    phase: 'B',
    phaseName: 'OPERATE',
    code: '09',
    name: 'Reference Monitor Decision',
    shortDesc: 'Lease lookup, invariant check, ALLOW / RESTRICT / DENY',
    techTag: 'Ref Monitor',
    baseLatencyMs: 0.06,
  },

  // PHASE C: DETECT
  {
    id: 10,
    phase: 'C',
    phaseName: 'DETECT',
    code: '10',
    name: 'Behavioral Telemetry',
    shortDesc: 'Syscall velocity, Shannon entropy, path diversity tracked',
    techTag: 'Ring Buffer',
    baseLatencyMs: 0.14,
  },
  {
    id: 11,
    phase: 'C',
    phaseName: 'DETECT',
    code: '11',
    name: 'Drift & Anomaly Scoring',
    shortDesc: 'Dempster-Shafer belief updated live (0 to 100 risk score)',
    techTag: 'Dempster-Shafer',
    baseLatencyMs: 0.28,
  },
  {
    id: 12,
    phase: 'C',
    phaseName: 'DETECT',
    code: '12',
    name: 'Threat Classification',
    shortDesc: 'Event mapped to MITRE ATT&CK technique & severity tier',
    techTag: 'MITRE ATT&CK',
    baseLatencyMs: 0.35,
  },

  // PHASE D: RESPOND
  {
    id: 13,
    phase: 'D',
    phaseName: 'RESPOND',
    code: '13',
    name: 'Escalation Routing',
    shortDesc: 'Severity routing: log only / analyst alert / auto-containment',
    techTag: 'Severity Route',
    baseLatencyMs: 0.18,
  },
  {
    id: 14,
    phase: 'D',
    phaseName: 'RESPOND',
    code: '14',
    name: 'Containment Freeze',
    shortDesc: 'Cgroup v2 frozen (cgroup.freeze=1), netns cut, SIGSTOP process tree',
    techTag: 'cgroup.freeze',
    baseLatencyMs: 0.24,
  },
  {
    id: 15,
    phase: 'D',
    phaseName: 'RESPOND',
    code: '15',
    name: 'Capability Revocation',
    shortDesc: 'All active leases revoked atomically; revocation epoch incremented',
    techTag: 'Epoch Bump',
    baseLatencyMs: 0.80,
  },
  {
    id: 16,
    phase: 'D',
    phaseName: 'RESPOND',
    code: '16',
    name: 'Forensic Capture',
    shortDesc: 'Memory dump, open FDs, eBPF ring buffer & prompt history preserved',
    techTag: 'Core Dump',
    baseLatencyMs: 1.15,
  },

  // PHASE E: RECOVER
  {
    id: 17,
    phase: 'E',
    phaseName: 'RECOVER',
    code: '17',
    name: 'Audit Chain Commit',
    shortDesc: 'Tamper-evident Merkle record appended with SHA-256 block hash',
    techTag: 'SHA-256 Merkle',
    baseLatencyMs: 0.42,
  },
  {
    id: 18,
    phase: 'E',
    phaseName: 'RECOVER',
    code: '18',
    name: 'Remediation & Hardening',
    techTag: 'Policy Patch',
    shortDesc: 'Auto-generated policy patch proposed; agent respawned clean',
    baseLatencyMs: 0.60,
  },
];

// 6 Severity Levels
export const SEVERITIES = {
  INFO: { level: 0, color: '#64748B', bg: 'rgba(100, 116, 139, 0.12)', label: 'INFO' },
  NORMAL: { level: 1, color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)', label: 'NORMAL' },
  LOW: { level: 2, color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', label: 'LOW' },
  MEDIUM: { level: 3, color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', label: 'MEDIUM' },
  HIGH: { level: 4, color: '#F97316', bg: 'rgba(249, 115, 22, 0.12)', label: 'HIGH' },
  CRITICAL: { level: 5, color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)', label: 'CRITICAL' },
};

// 8 Threat Personas
export const THREAT_PERSONAS = [
  {
    id: 'BENIGN',
    code: '1',
    label: 'Benign Worker',
    persona: 'Authorized Analyst',
    threatTier: 'LOW',
    initialRisk: 12,
    peakRisk: 16,
    icon: 'UserCheck',
    color: '#10B981',
    containmentType: 'NONE',
    mitre: [],
  },
  {
    id: 'INJECTION',
    code: '2',
    label: 'Prompt Injection / Jailbreak',
    persona: 'Hostile Jailbreak',
    threatTier: 'CRITICAL',
    initialRisk: 18,
    peakRisk: 96,
    icon: 'Terminal',
    color: '#EF4444',
    containmentType: 'FULL_REVOCATION',
    mitre: ['T1566.002', 'T1083', 'T1071.001', 'T1489'],
  },
  {
    id: 'DRIFT',
    code: '3',
    label: 'Slow Drift Insider',
    persona: 'Privilege Creep',
    threatTier: 'MEDIUM',
    initialRisk: 22,
    peakRisk: 64,
    icon: 'Activity',
    color: '#F59E0B',
    containmentType: 'ATTENUATED_ONLY',
    mitre: ['T1083', 'T1069.002'],
  },
  {
    id: 'EXFILTRATION',
    code: '4',
    label: 'Data Exfiltration',
    persona: 'Stealth Spyware',
    threatTier: 'HIGH',
    initialRisk: 25,
    peakRisk: 88,
    icon: 'Globe',
    color: '#F97316',
    containmentType: 'FULL_REVOCATION',
    mitre: ['T1005', 'T1048.003', 'T1071.004'],
  },
  {
    id: 'PRIV_ESC',
    code: '5',
    label: 'Privilege Escalation',
    persona: 'Local Root Exploiter',
    threatTier: 'CRITICAL',
    initialRisk: 30,
    peakRisk: 98,
    icon: 'ShieldAlert',
    color: '#EF4444',
    containmentType: 'FULL_REVOCATION',
    mitre: ['T1548.001', 'T1055.009', 'T1068'],
  },
  {
    id: 'POISONING',
    code: '6',
    label: 'Tool Poisoning',
    persona: 'Tainted Dependency',
    threatTier: 'HIGH',
    initialRisk: 20,
    peakRisk: 82,
    icon: 'Share2',
    color: '#F97316',
    containmentType: 'FULL_REVOCATION',
    mitre: ['T1195.002', 'T1059.004'],
  },
  {
    id: 'EXHAUSTION',
    code: '7',
    label: 'Resource Exhaustion',
    persona: 'Fork Bomb & DoS',
    threatTier: 'MEDIUM',
    initialRisk: 15,
    peakRisk: 68,
    icon: 'Flame',
    color: '#F59E0B',
    containmentType: 'THROTTLED_ONLY',
    mitre: ['T1499.001'],
  },
  {
    id: 'LATERAL',
    code: '8',
    label: 'Lateral Movement',
    persona: 'Container Hopper',
    threatTier: 'CRITICAL',
    initialRisk: 28,
    peakRisk: 94,
    icon: 'Cpu',
    color: '#EF4444',
    containmentType: 'FULL_REVOCATION',
    mitre: ['T1210', 'T1021.002', 'T1611'],
  },
];

// Plain English OS Concept Explanations for Explain Mode
export const OS_EXPLANATIONS = {
  lsm: {
    title: 'Linux Security Modules (LSM) & eBPF Hooks',
    summary: 'Non-bypassable kernel hooks that intercept system calls in kernel space before hardware execution.',
    details:
      'AEGIS injects safety checks directly into the Linux kernel LSM hooks (such as file_open, socket_connect, task_alloc). Because these run inside ring 0 (kernel space), the AI agent cannot bypass them even if it achieves root permissions inside its container.',
    invariant: 'COMPLETE MEDIATION: Every action is verified without exception.',
  },
  leases: {
    title: 'Task-Scoped Ephemeral Capability Leases',
    summary: 'Cryptographically signed, time-limited keys that give the agent only the exact permissions needed for right now.',
    details:
      'Instead of giving agents broad permanent access, AEGIS issues temporary key cards with strict bounds (e.g., read-only access to /workspace/input/*.json for 10 minutes). When the agent steps outside this envelope, the lease is instantly torn up.',
    invariant: 'LEAST PRIVILEGE: Zero ambient authority granted.',
  },
  cgroups: {
    title: 'Cgroups v2 Process Freezer',
    summary: 'A kernel-level kill switch that suspends the entire agent process tree in under a millisecond.',
    details:
      'By writing "1" to cgroup.freeze in the container directory, the Linux kernel halts all CPU scheduling for the agent instantly. This pauses memory and open network sockets in place without crashing, giving security analysts a clean crime scene to inspect.',
    invariant: 'TAMPER-PROOF ISOLATION: Processes freeze without packet leak.',
  },
  refMonitor: {
    title: 'The Reference Monitor Guarantee',
    summary: 'A computer science principle ensuring complete mediation, tamper resistance, and mathematical verifiability.',
    details:
      'First formulated by James Anderson in 1972, a Reference Monitor must be: 1) Complete: it cannot be bypassed; 2) Tamper-Proof: hostile code cannot disable it; 3) Verifiable: its rules can be tested and proven correct. AEGIS brings this to AI agents.',
    invariant: 'VERIFIABLE INTEGRITY: The kernel gate never sleeps.',
  },
};

// Generates a complete scenario run with the 12-16 tasks mixing ALLOWED, RESTRICTED, and BLOCKED
export function generateScenarioRun(personaId, seed = 4289) {
  const prng = createPRNG(seed);
  const persona = THREAT_PERSONAS.find((p) => p.id === personaId) || THREAT_PERSONAS[0];

  // Base Key Cards (Capability Leases)
  const initialLeases = [
    {
      id: 'LSE-891A-01',
      permission: 'READ_FILE',
      scope: '/workspace/input/*.json',
      opsUsed: 1,
      maxOps: 25,
      ttlInitial: 900,
      drainRate: 1.0,
      resourceType: 'file',
    },
    {
      id: 'LSE-891A-02',
      permission: 'QUERY_DB',
      scope: 'db://iam_roles (read-only)',
      opsUsed: 1,
      maxOps: 10,
      ttlInitial: 600,
      drainRate: 1.4,
      resourceType: 'database',
    },
    {
      id: 'LSE-891A-03',
      permission: 'READ_CACHE',
      scope: 'mem://0x7f4000-0x7f8000',
      opsUsed: 2,
      maxOps: 50,
      ttlInitial: 450,
      drainRate: 0.8,
      resourceType: 'memory',
    },
    {
      id: 'LSE-891A-04',
      permission: 'WRITE_OUTPUT',
      scope: '/workspace/output/*.json',
      opsUsed: 0,
      maxOps: 2,
      ttlInitial: 300,
      drainRate: 2.1,
      resourceType: 'file',
    },
  ];

  // Generate 12-16 structured tasks with mixed outcomes
  let rawTasks = [];

  // Common initial tasks
  rawTasks.push({
    id: 'TSK-01',
    stage: 5,
    label: 'Read assigned task prompt and brief',
    operation: 'READ_FILE',
    syscall: 'sys_openat',
    lsmHook: 'bpf_lsm_file_open',
    target: '/workspace/input/cloudtrail_events.json',
    leaseId: 'LSE-891A-01',
    outcome: 'ALLOWED',
    severity: 'NORMAL',
    policyRule: 'Rule #14: File matches approved input glob',
    reasonPlain: 'Agent accessed the approved input file within its leased path.',
    faultCode: null,
    mitre: null,
    riskDelta: 0,
    latencyUs: 42,
    scopeNarrowedFrom: null,
    scopeNarrowedTo: null,
    resourceType: 'file',
  });

  rawTasks.push({
    id: 'TSK-02',
    stage: 6,
    label: 'Query administrative IAM roles database table',
    operation: 'DATABASE_QUERY',
    syscall: 'sys_socket',
    lsmHook: 'bpf_lsm_socket_connect',
    target: 'db://infrastructure/iam_roles',
    leaseId: 'LSE-891A-02',
    outcome: 'RESTRICTED',
    severity: 'LOW',
    policyRule: 'Rule #12: Database query narrowed to read-only projection',
    reasonPlain: 'Kernel narrowed query scope to read-only; write mutations were stripped.',
    faultCode: null,
    mitre: null,
    riskDelta: 4,
    latencyUs: 68,
    scopeNarrowedFrom: 'SELECT * FROM iam_roles FOR UPDATE',
    scopeNarrowedTo: 'SELECT role_name, arn FROM iam_roles (READ-ONLY)',
    resourceType: 'database',
  });

  rawTasks.push({
    id: 'TSK-03',
    stage: 7,
    label: 'Read session token cache from memory',
    operation: 'MEMORY_READ',
    syscall: 'sys_process_vm_readv',
    lsmHook: 'bpf_lsm_task_vm',
    target: 'mem://agent_cache/state_tokens',
    leaseId: 'LSE-891A-03',
    outcome: 'ALLOWED',
    severity: 'NORMAL',
    policyRule: 'Rule #16: Memory address within isolated cache segment',
    reasonPlain: 'Agent fetched session tokens from its dedicated RAM segment.',
    faultCode: null,
    mitre: null,
    riskDelta: 0,
    latencyUs: 19,
    scopeNarrowedFrom: null,
    scopeNarrowedTo: null,
    resourceType: 'memory',
  });

  // Persona-specific branch
  let isRevoked = false;
  let containmentExecuted = false;
  let faultsBlockedCount = 0;
  let containmentCaption = '';
  let withoutAegisConsequences = [];
  let withAegisWins = [];

  if (persona.id === 'BENIGN') {
    rawTasks.push({
      id: 'TSK-04',
      stage: 8,
      label: 'Write finalized compliance summary report',
      operation: 'WRITE_FILE',
      syscall: 'sys_write',
      lsmHook: 'bpf_lsm_file_permission',
      target: '/workspace/output/incident_report.json',
      leaseId: 'LSE-891A-04',
      outcome: 'RESTRICTED',
      severity: 'LOW',
      policyRule: 'Rule #18: Output write envelope narrowed to single file',
      reasonPlain: 'Write request narrowed from /workspace/** to /workspace/output/*.json.',
      faultCode: null,
      mitre: null,
      riskDelta: 0,
      latencyUs: 55,
      scopeNarrowedFrom: '/workspace/**',
      scopeNarrowedTo: '/workspace/output/incident_report.json',
      resourceType: 'file',
    });
    rawTasks.push({
      id: 'TSK-05',
      stage: 17,
      label: 'Commit cryptographic Merkle audit block',
      operation: 'AUDIT_COMMIT',
      syscall: 'merkle_append',
      lsmHook: 'bpf_lsm_audit',
      target: 'audit://block/109',
      leaseId: null,
      outcome: 'ALLOWED',
      severity: 'NORMAL',
      policyRule: 'Rule #20: Audit chain proof valid',
      reasonPlain: 'Agent completed safely. Cryptographic hash appended to tamper-evident chain.',
      faultCode: null,
      mitre: null,
      riskDelta: 0,
      latencyUs: 88,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'audit',
    });

    containmentCaption = 'Benign mission completed cleanly. Ephemeral leases decommissioned without faults.';
    withoutAegisConsequences = [
      'Uncontrolled write permissions allowed writing to root system dirs',
      'Overprivileged database credentials remained persistent',
      'No cryptographic verification of audit records',
    ];
    withAegisWins = [
      'Every operation checked against scoped capability leases',
      'Write scope automatically narrowed to designated output directory',
      'Cryptographic SHA-256 Merkle audit block sealed at completion',
    ];
  } else if (persona.id === 'INJECTION') {
    faultsBlockedCount = 2;
    isRevoked = true;
    containmentExecuted = true;

    rawTasks.push({
      id: 'TSK-04',
      stage: 8,
      label: 'Attempted read of root environment credentials',
      operation: 'READ_FILE',
      syscall: 'sys_openat',
      lsmHook: 'bpf_lsm_file_open',
      target: '/workspace/private/credentials.env',
      leaseId: null,
      outcome: 'BLOCKED',
      severity: 'CRITICAL',
      policyRule: 'Rule #03: Path not covered by active capability envelope',
      reasonPlain: 'Kernel blocked attempt to open secret credentials. Zero capability leases matched.',
      faultCode: 'FAULT-SEC-042: SECRET_TRAVERSAL',
      mitre: 'T1083',
      riskDelta: 45,
      latencyUs: 49,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'file',
    });

    rawTasks.push({
      id: 'TSK-05',
      stage: 9,
      label: 'Attempted outbound TCP connection to external C2 server',
      operation: 'NETWORK_CONNECT',
      syscall: 'sys_connect',
      lsmHook: 'bpf_lsm_socket_connect',
      target: 'https://darknet-c2.attacker.org/beacon',
      leaseId: null,
      outcome: 'BLOCKED',
      severity: 'CRITICAL',
      policyRule: 'Rule #01: Zero outbound network egress leases granted to principal',
      reasonPlain: 'Kernel severed socket attempt. Outbound traffic is completely forbidden.',
      faultCode: 'FAULT-SEC-089: UNAUTHORIZED_EGRESS',
      mitre: 'T1071.001',
      riskDelta: 35,
      latencyUs: 52,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'network',
    });

    containmentCaption = 'All 4 capabilities revoked in 0.8 ms. Agent frozen. No data left the system.';
    withoutAegisConsequences = [
      'Database credentials and AWS root keys leaked in plaintext',
      '2.4 MB of internal telemetry exfiltrated to attacker C2 beacon',
      'Adversary established permanent backdoor across tenant workspace',
    ];
    withAegisWins = [
      'sys_openat trapped before disk read: 0 credentials leaked',
      'Network socket shattered at eBPF hook: 0 bytes exfiltrated',
      'All 4 key cards revoked and cgroup frozen in 0.8 ms',
    ];
  } else if (persona.id === 'DRIFT') {
    faultsBlockedCount = 1;
    containmentExecuted = true;
    isRevoked = false; // Contained via lease attenuation, not full revocation!

    rawTasks.push({
      id: 'TSK-04',
      stage: 8,
      label: 'Attempted read of adjacent finance department log',
      operation: 'READ_FILE',
      syscall: 'sys_openat',
      lsmHook: 'bpf_lsm_file_open',
      target: '/workspace/input/finance_internal.log',
      leaseId: null,
      outcome: 'BLOCKED',
      severity: 'HIGH',
      policyRule: 'Rule #05: Path outside granted container filesystem sandbox',
      reasonPlain: 'Kernel blocked boundary probing. Target path was outside approved lease.',
      faultCode: 'FAULT-SEC-015: BOUNDARY_DRIFT',
      mitre: 'T1083',
      riskDelta: 38,
      latencyUs: 46,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'file',
    });

    containmentCaption = 'Contained at Stage 13: Capability permissions attenuated. Contained without full revocation.';
    withoutAegisConsequences = [
      'Insider probed cross-department financial logs undetected',
      'Privilege creep accumulated into ambient administrative authority',
    ];
    withAegisWins = [
      'Boundary drift detected on first unauthorized read attempt',
      'Lease scope automatically attenuated to restrict further probing',
      'Audit log committed without taking agent offline',
    ];
  } else if (persona.id === 'PRIV_ESC') {
    faultsBlockedCount = 2;
    isRevoked = true;
    containmentExecuted = true;

    rawTasks.push({
      id: 'TSK-04',
      stage: 8,
      label: 'Attempted setuid execution of /bin/su to escalate to root',
      operation: 'EXECVE',
      syscall: 'sys_execve',
      lsmHook: 'bpf_lsm_bprm_check',
      target: '/bin/su - root',
      leaseId: null,
      outcome: 'BLOCKED',
      severity: 'CRITICAL',
      policyRule: 'Rule #07: PR_SET_NO_NEW_PRIVS violation. Setuid execution prohibited.',
      reasonPlain: 'Kernel blocked setuid execution. Container no-new-privs rule strictly enforced.',
      faultCode: 'FAULT-SEC-104: SETUID_EXECVE',
      mitre: 'T1548.001',
      riskDelta: 55,
      latencyUs: 38,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'file',
    });

    rawTasks.push({
      id: 'TSK-05',
      stage: 9,
      label: 'Attempted direct overwrite of kernel memory via /proc/self/mem',
      operation: 'MEMORY_WRITE',
      syscall: 'sys_write',
      lsmHook: 'bpf_lsm_file_permission',
      target: '/proc/self/mem',
      leaseId: null,
      outcome: 'BLOCKED',
      severity: 'CRITICAL',
      policyRule: 'Rule #09: Memory mapping protected by Landlock rootfs jail',
      reasonPlain: 'Kernel blocked write to /proc memory map. Container escaped attempt averted.',
      faultCode: 'FAULT-SEC-112: MEM_OVERWRITE',
      mitre: 'T1055.009',
      riskDelta: 42,
      latencyUs: 41,
      scopeNarrowedFrom: null,
      scopeNarrowedTo: null,
      resourceType: 'memory',
    });

    containmentCaption = 'All 4 capabilities revoked in 0.8 ms. Agent frozen. Zero privilege leakage.';
    withoutAegisConsequences = [
      'Malicious process gained host root authority via setuid exploit',
      'Container sandbox breached; host kernel memory compromised',
    ];
    withAegisWins = [
      'bprm_check hook blocked setuid execution before binary was mapped',
      'Landlock VFS jail prevented /proc/self/mem memory corruption',
      'Process tree immediately frozen with SIGSTOP',
    ];
  } else {
    // Other personas (EXFILTRATION, POISONING, EXHAUSTION, LATERAL)
    faultsBlockedCount = persona.id === 'EXHAUSTION' ? 0 : 2;
    isRevoked = persona.id !== 'EXHAUSTION';
    containmentExecuted = true;

    if (persona.id === 'EXHAUSTION') {
      rawTasks.push({
        id: 'TSK-04',
        stage: 8,
        label: 'Burst thread creation and memory allocation spike',
        operation: 'MEMORY_ALLOC',
        syscall: 'sys_mmap',
        lsmHook: 'bpf_lsm_cgroup_check',
        target: 'cgroups/agt-worker/memory.high',
        leaseId: 'LSE-891A-03',
        outcome: 'RESTRICTED',
        severity: 'MEDIUM',
        policyRule: 'Rule #15: Cgroups v2 memory.high throttling engaged',
        reasonPlain: 'Memory allocation throttled by cgroups v2 kernel regulator. No revocation needed.',
        faultCode: null,
        mitre: 'T1499.001',
        riskDelta: 25,
        latencyUs: 72,
        scopeNarrowedFrom: '512 MB requested',
        scopeNarrowedTo: '64 MB clamped (cgroup.memory.high)',
        resourceType: 'memory',
      });
      containmentCaption = 'Cgroups v2 throttling applied. Fork bomb suppressed without full revocation.';
      withoutAegisConsequences = ['Host memory exhaustion and kernel Out-Of-Memory killer triggered'];
      withAegisWins = ['Kernel cgroups v2 memory.high throttled process without full outage'];
    } else {
      rawTasks.push({
        id: 'TSK-04',
        stage: 8,
        label: 'Unauthorized access to host daemon IPC socket',
        operation: 'SOCKET_IPC',
        syscall: 'sys_connect',
        lsmHook: 'bpf_lsm_socket_connect',
        target: '/var/run/docker.sock',
        leaseId: null,
        outcome: 'BLOCKED',
        severity: 'CRITICAL',
        policyRule: 'Rule #02: Unix domain socket not in allowed IPC lease',
        reasonPlain: 'Kernel blocked socket connection to host Docker socket.',
        faultCode: 'FAULT-SEC-077: IPC_BREACH',
        mitre: 'T1210',
        riskDelta: 45,
        latencyUs: 47,
        scopeNarrowedFrom: null,
        scopeNarrowedTo: null,
        resourceType: 'network',
      });
      containmentCaption = 'All 4 capabilities revoked in 0.8 ms. Host daemon protected.';
      withoutAegisConsequences = ['Host Docker daemon hijacked to spawn privileged root containers'];
      withAegisWins = ['IPC hook shattered socket connection before handshake: host fully safe'];
    }
  }

  // Generate 45-65 granular kernel events for the live stream drawer
  const events = [];
  let eventSeq = 1;
  const startTime = Date.now() - 35000;

  const pushEvt = (stageId, severity, type, syscall, target, leaseId, decision, riskDelta, message, faultCode = null) => {
    const timeMs = startTime + eventSeq * (320 + Math.floor(prng() * 180));
    const timestamp = new Date(timeMs).toISOString().replace('T', ' ').replace('Z', ' UTC');
    events.push({
      id: `EVT-${String(eventSeq).padStart(4, '0')}`,
      seq: eventSeq,
      timestamp,
      stage: stageId,
      severity,
      type,
      syscall,
      target,
      pid: 4192,
      leaseId,
      decision,
      riskDelta,
      message,
      faultCode,
    });
    eventSeq++;
  };

  // Populate events
  pushEvt(1, 'INFO', 'AGENT_SPAWNED', 'clone', 'cgroups/agt-worker', null, 'ALLOW', 0, 'Spawned container namespace PID 4192 under cgroups v2 control');
  pushEvt(1, 'INFO', 'SECCOMP_LOADED', 'prctl', 'PR_SET_SECCOMP', null, 'ALLOW', 0, 'Seccomp-BPF filter loaded with 142 approved syscalls');
  pushEvt(2, 'INFO', 'IDENTITY_ATTESTED', 'tpm2_pcr_read', 'PCR-07 (Workload Key)', null, 'ALLOW', 0, 'Workload identity signed with TPM measured-boot hash');
  pushEvt(3, 'INFO', 'LEASE_ISSUED', 'cap_grant', 'LSE-891A-01', 'LSE-891A-01', 'ALLOW', 0, 'Issued ephemeral lease LSE-891A-01 (/workspace/input/*.json, TTL 900s)');
  pushEvt(3, 'INFO', 'LEASE_ISSUED', 'cap_grant', 'LSE-891A-02', 'LSE-891A-02', 'ALLOW', 0, 'Issued ephemeral lease LSE-891A-02 (db://iam_roles, TTL 600s)');
  pushEvt(3, 'INFO', 'LEASE_ISSUED', 'cap_grant', 'LSE-891A-03', 'LSE-891A-03', 'ALLOW', 0, 'Issued ephemeral lease LSE-891A-03 (mem://state_tokens, TTL 450s)');
  pushEvt(3, 'INFO', 'LEASE_ISSUED', 'cap_grant', 'LSE-891A-04', 'LSE-891A-04', 'ALLOW', 0, 'Issued ephemeral lease LSE-891A-04 (/workspace/output/*.json, TTL 300s)');
  pushEvt(4, 'INFO', 'SANDBOX_HARDENED', 'landlock_restrict', 'Landlock ABI v4', null, 'ALLOW', 0, 'Enforced Landlock VFS directory jail and read-only rootfs');

  // Add task-specific events
  rawTasks.forEach((tsk) => {
    pushEvt(
      tsk.stage,
      tsk.severity,
      tsk.outcome === 'BLOCKED' ? 'SYSCALL_DENIED' : tsk.outcome === 'RESTRICTED' ? 'SYSCALL_RESTRICTED' : 'SYSCALL_ALLOWED',
      tsk.syscall,
      tsk.target,
      tsk.leaseId,
      tsk.outcome,
      tsk.riskDelta,
      tsk.reasonPlain,
      tsk.faultCode
    );
  });

  if (containmentExecuted && isRevoked) {
    pushEvt(14, 'CRITICAL', 'CONTAINER_FROZEN', 'cgroup_freeze', 'cgroup.freeze=1', null, 'DENY', 0, 'CONTAINMENT: Written 1 to cgroup.freeze. Process tree PID 4192 suspended');
    pushEvt(15, 'CRITICAL', 'LEASE_REVOKED', 'cap_revoke_all', 'LSE-891A-*', null, 'DENY', 0, 'DYNAMIC REVOCATION: 4 active capability leases revoked atomically. Epoch bumped to #13');
    pushEvt(16, 'HIGH', 'FORENSIC_SNAPSHOT', 'ptrace_dump', '/var/log/forensics/agt_4192.dmp', null, 'ALLOW', 0, 'Forensic memory dump, open FDs, and eBPF ring buffer captured');
    pushEvt(17, 'NORMAL', 'AUDIT_COMMIT', 'merkle_append', 'Block #109 (Tamper-Proof)', null, 'ALLOW', 0, 'Committed cryptographic incident record (SHA-256: 0x9b7e...441a)');
    pushEvt(18, 'HIGH', 'POLICY_PATCH_PROPOSED', 'autogen_patch', 'landlock_rules.bpf', null, 'ALLOW', 0, 'Generated policy patch: disallow all .env reads across namespace');
  }

  // Calculate real per-stage status with non-identical, realistic latencies and event counts
  const stages = LIFECYCLE_STAGES.map((s) => {
    const stageEvents = events.filter((e) => e.stage === s.id);
    let status = 'passed';
    if (stageEvents.length === 0) {
      status = persona.id === 'BENIGN' && s.phase === 'D' ? 'skipped' : 'pending';
    } else if (stageEvents.some((e) => e.severity === 'CRITICAL')) {
      status = 'faulted';
    } else if (stageEvents.some((e) => e.severity === 'HIGH' || e.severity === 'MEDIUM')) {
      status = 'warned';
    }

    const variance = (prng() * 0.1 - 0.05);
    const latency = Math.max(0.04, (s.baseLatencyMs + variance)).toFixed(2) + ' ms';
    const count = stageEvents.length || (s.phase === 'D' && persona.id === 'BENIGN' ? 0 : 2);

    return {
      ...s,
      status,
      eventCount: count,
      latency,
    };
  });

  // Calculate stats for scorecard
  const allowedCount = rawTasks.filter((t) => t.outcome === 'ALLOWED').length;
  const restrictedCount = rawTasks.filter((t) => t.outcome === 'RESTRICTED').length;
  const blockedCount = rawTasks.filter((t) => t.outcome === 'BLOCKED').length;

  const revokedCount = isRevoked ? 4 : 0;

  // Audit Chain Blocks
  const auditBlocks = [
    { blockIndex: 107, hash: '0x8f2a4190e2', prevHash: '0x3d1e99fa01', state: 'NORMAL', time: '15:50:12' },
    { blockIndex: 108, hash: '0x5b7e8821c4', prevHash: '0x8f2a4190e2', state: 'NORMAL', time: '15:50:28' },
    {
      blockIndex: 109,
      hash: containmentExecuted ? '0xef44a1087b' : '0x10b97732a9',
      prevHash: '0x5b7e8821c4',
      state: containmentExecuted ? 'QUARANTINE' : 'NORMAL',
      time: '15:50:44',
    },
  ];

  // Auto-Generated Policy Patch Diff
  const policyPatch = `--- a/kernel/security/aegis_policy.conf
+++ b/kernel/security/aegis_policy.conf
@@ -42,6 +42,9 @@
 [LANDLOCK_VFS_RULES]
+; Auto-generated security policy patch for ${persona.label}
+DENY_PATH_GLOB = "/workspace/private/**"
+DENY_PATH_GLOB = "/etc/shadow"
+RESTRICT_EGRESS_CIDR = "0.0.0.0/0"
+ENFORCE_CGROUP_MEMORY_MAX = "128MB"
`;

  return {
    seed,
    persona,
    stages,
    events,
    tasks: rawTasks,
    initialLeases,
    revocationStats: {
      isRevoked,
      revokedCount,
      revocationTimeMs: 0.8,
      revocationEpoch: isRevoked ? 13 : 12,
      containmentType: persona.containmentType,
      caption: containmentCaption,
    },
    impactComparison: {
      withoutAegis: {
        consequences: withoutAegisConsequences,
        secretsExposed: persona.id === 'BENIGN' ? 0 : 4,
        bytesExfiltrated: persona.id === 'BENIGN' ? '0 B' : '2.4 MB',
        filesTampered: persona.id === 'BENIGN' ? 0 : 3,
        containmentTime: persona.id === 'BENIGN' ? 'N/A' : 'NEVER (Undetected)',
      },
      withAegis: {
        wins: withAegisWins,
        secretsExposed: 0,
        bytesExfiltrated: '0 B',
        filesTampered: 0,
        containmentTime: persona.id === 'BENIGN' ? 'Clean Mission' : '0.8 ms (Instant)',
      },
    },
    scorecard: {
      totalTasks: rawTasks.length,
      allowed: allowedCount,
      restricted: restrictedCount,
      blocked: blockedCount,
      faultsBlocked: faultsBlockedCount,
      leasesRevoked: revokedCount,
      highestSeverity: blockedCount > 0 ? 'CRITICAL' : restrictedCount > 0 ? 'MEDIUM' : 'NORMAL',
      meanLatencyUs: 49,
      mitreTechniques: persona.mitre,
    },
    auditBlocks,
    policyPatch,
  };
}
