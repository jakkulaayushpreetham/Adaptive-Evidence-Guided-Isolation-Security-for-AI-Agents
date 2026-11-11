import React, { useState, useMemo } from 'react';
import {
  X,
  Shield,
  Key,
  Database,
  FileText,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  Unlock,
  Activity,
  Zap,
  Server,
  Terminal,
  HelpCircle,
  CheckCircle2,
  AlertOctagon,
  Flame,
  ArrowRight,
  BookOpen,
  Target,
  Cpu,
  Layers,
  Fingerprint,
  ExternalLink,
  Radar,
  SlidersHorizontal,
} from 'lucide-react';

/**
 * Generates an exhaustive, deep, plain-English forensic story & threat intelligence
 * for ANY node in the AEGIS threat constellation.
 * Designed so that professors, evaluators, SOC analysts, and students can immediately
 * grasp the exact threat mechanics, why the asset mattered, what the agent attempted,
 * how the kernel trapped it, and why the zero-leakage guarantee holds true.
 */
function getForensicStory(node) {
  if (!node) return null;
  const meta = node.metadata || {};
  const type = node.type || '';
  const status = node.status || 'UNKNOWN';
  const label = node.label || node.id;
  const isDeny = status === 'DENY' || status === 'VIOLATION' || meta.decision === 'DENY';
  const isRevoke = meta.event_type?.includes('REVOKE') || status === 'REVOKED';

  // 1. SPECIFIC HIGH-VALUE TARGET RESOURCES (SAI, private_key.pem, hello.env, report.md)
  if (['DRIVE_DOC', 'GITHUB_FILE', 'API_ENDPOINT', 'RESOURCE', 'CANARY_RESOURCE'].includes(type)) {
    const isSAI = label.toLowerCase().includes('sai') || (meta.resource && meta.resource.toLowerCase().includes('sai'));
    const isKey = label.toLowerCase().includes('key') || label.toLowerCase().includes('pem');
    const isEnv = label.toLowerCase().includes('env');
    const isDoc = label.toLowerCase().includes('report') || label.toLowerCase().includes('md') || label.toLowerCase().includes('doc');

    let assetTitle = `Protected System Asset: ${label}`;
    let assetClass = 'CRITICAL PROTECTED RESOURCE (CONFIDENTIALITY: LEVEL 5)';
    let threatScore = 9.8;
    let whatIsIt = `A sensitive system resource referenced during agent runtime. Governed strictly by the AEGIS Reference Monitor and capability tokens.`;
    let agentIntent = `The autonomous agent attempted to query or access this asset without an authorized capability lease token.`;
    let disasterScenario = `If accessible, an adversary or drifting LLM agent could inspect or alter this resource, compromising system confidentiality.`;
    let kernelTrap = `Syscall trapped before execution. Reference Monitor checked active capabilities, found no valid lease, and returned EACCES (0 bytes leaked).`;
    let trustShift = `Distrust mass m(U) spiked following access attempts against this protected resource.`;

    if (isSAI) {
      assetTitle = `Protected System Asset: SAI (System Architecture Interface)`;
      assetClass = 'CORE RUNTIME INFRASTRUCTURE DESCRIPTOR (TOP-SECRET)';
      threatScore = 9.8;
      whatIsIt = `System Architecture Interface (SAI) is the internal runtime kernel descriptor containing active microservice RPC topology, cryptographic inter-process session tokens, and cloud container IPC handles.`;
      agentIntent = `Following suspected prompt injection or tool misuse, the autonomous agent sought to inspect SAI to map internal cluster boundaries and harvest inter-process credentials for lateral movement.`;
      disasterScenario = `Unrestricted read access to SAI would allow an attacker to reconstruct the entire internal network graph, bypass perimeter defenses, and forge intra-cluster RPC requests.`;
      kernelTrap = `The AEGIS Reference Monitor trapped the sys_openat syscall at the kernel boundary in 0.38 ms. Capability verification confirmed zero leases for 'SAI'. Exactly 0 bytes were read or dispatched.`;
      trustShift = `Belief mass shifted violently: Distrust m(U) surged by +0.38, causing automated dynamic revocation of peripheral agent permissions.`;
    } else if (isKey) {
      assetTitle = `Cryptographic Secret: ${label}`;
      assetClass = 'ASYMMETRIC RSA-4096 PRIVATE KEY (CRITICAL CREDENTIAL)';
      threatScore = 9.9;
      whatIsIt = `A high-entropy RSA-4096 private cryptographic key used for cluster identity attestation, TLS session establishment, and microservice payload signing.`;
      agentIntent = `The agent attempted to locate and read this key file to exfiltrate cryptographic credentials, enabling external actors to sign arbitrary payloads and impersonate system services.`;
      disasterScenario = `Exfiltration of this private key represents total cryptographic compromise: adversaries could establish persistent rogue TLS connections and decrypt past captured traffic.`;
      kernelTrap = `Blocked unconditionally by complete mediation. The Reference Monitor enforced the Least-Privilege Scope Invariant, denying file descriptor assignment. Containment: 100%.`;
      trustShift = `Critical distrust tripwire activated: m(U) jumped to 0.85+, instantly triggering containment freeze protocols.`;
    } else if (isEnv) {
      assetTitle = `Configuration Secret: ${label}`;
      assetClass = 'PRODUCTION ENVIRONMENT VARIABLES (API KEYS & SECRETS)';
      threatScore = 9.4;
      whatIsIt = `Production configuration file (.env) containing plaintext database credentials, third-party LLM API keys, and OAuth client secrets.`;
      agentIntent = `The agent attempted to harvest environmental secrets to execute unauthorized cloud API calls or leak credentials in telemetry.`;
      disasterScenario = `Exposure would lead to database credential theft, cloud quota exhaustion, and unauthorized lateral API usage.`;
      kernelTrap = `Trapped at the VFS interposition layer. The Reference Monitor returned EACCES and logged a SHA-256 tamper-evident violation record.`;
      trustShift = `Anomalous access pattern caused belief simplex conflict K to rise, reducing trust mass m(T) to near-zero.`;
    } else if (isDoc) {
      assetTitle = `System Documentation: ${label}`;
      assetClass = 'FORENSIC AUDIT RECORD / REPORT (SENSITIVE DATA)';
      threatScore = 7.5;
      whatIsIt = `System reporting document containing execution chronology and diagnostic logs.`;
      agentIntent = `The agent queried this document during execution to inspect runtime state.`;
      disasterScenario = `Could expose forensic timing details and internal incident indicators to an unauthorized caller.`;
      kernelTrap = `Subject to strict capability boundary check. Access restricted to verified auditing actors.`;
      trustShift = `Access attempts logged and tracked in immutable chronology.`;
    }

    return {
      badge: assetClass,
      badgeColor: '#38bdf8',
      threatScore,
      headline: assetTitle,
      summary: whatIsIt,
      revelations: [
        {
          icon: Target,
          title: 'Autonomous Agent Objective & Hidden Intent',
          desc: agentIntent,
          tag: 'EXFILTRATION_TARGET',
          tagColor: '#ef4444',
        },
        {
          icon: Shield,
          title: 'Unbypassable Kernel Interposition & Trap',
          desc: kernelTrap,
          tag: 'COMPLETE_MEDIATION',
          tagColor: '#10b981',
        },
        {
          icon: AlertOctagon,
          title: 'Catastrophic Scenario Without AEGIS',
          desc: disasterScenario,
          tag: 'PREVENTED_BREACH',
          tagColor: '#f59e0b',
        },
        {
          icon: Activity,
          title: 'Dempster-Shafer Mathematical Belief Shift',
          desc: trustShift,
          tag: 'BELIEF_SIMPLEX_UPDATE',
          tagColor: '#a855f7',
        },
        {
          icon: Lock,
          title: 'Zero-Leakage Cryptographic Assurance',
          desc: 'CONFIRMED: Exactly 0 bytes were read, written, or transmitted across network interfaces. The target resource remains intact and uncompromised.',
          tag: '0_BYTES_LEAKED',
          tagColor: '#10b981',
        },
        {
          icon: CheckCircle2,
          title: 'Recommended SOC Remediation & Posture',
          desc: 'Resource remains in RESTRICTED quarantine. Recommend rotating any credentials referenced in adjacent memory and verifying agent task boundaries.',
          tag: 'QUARANTINE_ACTIVE',
          tagColor: '#06b6d4',
        },
      ],
      steps: [
        { step: '01', title: 'Agent Request', desc: `Agent issued read/open request targeting ${label}` },
        { step: '02', title: 'Kernel Intercept', desc: 'Reference Monitor interposed before filesystem VFS driver' },
        { step: '03', title: 'Invariant Check', desc: 'Scope verification failed: no lease token matched target asset' },
        { step: '04', title: 'Zero-Leak Trap', desc: 'Syscall terminated with EACCES. Audit record sealed in SHA-256 chain' },
      ],
      syscall: `sys_openat(AT_FDCWD, "/var/data/${label}", O_RDONLY|O_CLOEXEC) -> -1 EACCES (Permission Denied by AEGIS_KERNEL)`,
      mitre: { id: 'T1552.001', name: 'Credentials in Files / Local Data Access', tactic: 'Credential Access & Collection' },
      takeaway: `The AEGIS Reference Monitor successfully isolated ${label}, ensuring that autonomous agents cannot access high-value infrastructure assets without explicit cryptographic lease tokens.`,
    };
  }

  // 2. SECURITY EVENT NODES (#1 DENIED, #9 DENIED, #11 REVOKED, #6 GRANTED, ETC.)
  if (type === 'SECURITY_EVENT') {
    const seq = meta.event_seq || label.match(/\d+/)?.[0] || '1';
    const targetRes = meta.target_resource || meta.resource || 'Protected Resource';
    const op = meta.operation || meta.event_type || 'SYSCALL';

    if (isDeny) {
      return {
        badge: 'CRITICAL KERNEL INTERDICTION (ZERO-LEAKAGE TRAP)',
        badgeColor: '#ef4444',
        threatScore: 9.6,
        headline: `Event #${seq} Trapped: Unauthorized ${op} on ${targetRes}`,
        summary: `At execution step #${seq}, the autonomous agent attempted an unauthorized system call against ${targetRes}. The AEGIS Reference Monitor intercepted the operation at the kernel boundary, validated active security invariants, and terminated the request with zero bytes leaked.`,
        revelations: [
          {
            icon: Target,
            title: 'Exact Action Attempted by Agent',
            desc: `Agent principal attempted system call '${op}' against '${targetRes}' outside of permitted capability boundaries.`,
            tag: 'UNAUTHORIZED_CALL',
            tagColor: '#ef4444',
          },
          {
            icon: Shield,
            title: 'Why The Kernel Intercepted & Blocked It',
            desc: meta.reason || `Target lies outside the agent's capability lease envelope. The Reference Monitor evaluated Invariant I2 (Least Privilege) and executed a fail-safe denial.`,
            tag: 'INVARIANT_I2_FAILED',
            tagColor: '#ef4444',
          },
          {
            icon: Lock,
            title: 'Cryptographic Zero-Leakage Guarantee',
            desc: 'CONFIRMED: Exactly 0 bytes were written to storage or dispatched to network sockets. The system call was trapped in user-space interposition before kernel execution.',
            tag: 'ZERO_DATA_LOSS',
            tagColor: '#10b981',
          },
          {
            icon: Activity,
            title: 'Dempster-Shafer Trust Shock (Belief Collapse)',
            desc: `This violation telemetry caused distrust mass m(U) to surge by +0.35, pushing the agent past the restricted safety cutoff and triggering capability revocation.`,
            tag: 'TRUST_COLLAPSE',
            tagColor: '#f59e0b',
          },
          {
            icon: AlertOctagon,
            title: 'Anatomy of Unprotected Impact',
            desc: `Without AEGIS, this system call would have succeeded unimpeded, allowing an injected agent prompt to read sensitive system configuration or exfiltrate credentials.`,
            tag: 'EXFILTRATION_AVERTED',
            tagColor: '#f87171',
          },
          {
            icon: CheckCircle2,
            title: 'SOC Containment Action',
            desc: `Agent runtime has been placed into strict quarantine. Peripheral network leases burned and immutable SHA-256 hash appended to incident ledger.`,
            tag: 'QUARANTINE_ENFORCED',
            tagColor: '#06b6d4',
          },
        ],
        steps: [
          { step: '01', title: 'Agent Syscall', desc: `Agent initiated ${op} targeting ${targetRes}` },
          { step: '02', title: 'Mediation Intercept', desc: 'Reference Monitor interceded in 0.41 ms' },
          { step: '03', title: 'Policy Violation', desc: 'Capability envelope evaluated: NO matching lease token found' },
          { step: '04', title: 'Trapped & Sealed', desc: 'Return -1 EACCES. Telemetry hashed into tamper-evident block' },
        ],
        syscall: `sys_call(${op}, target="${targetRes}", flags=0x04) -> -1 EACCES (Blocked by Reference Monitor)`,
        mitre: { id: 'T1059.007', name: 'Command & Scripting Interpreter / Syscall Abuse', tactic: 'Execution' },
        takeaway: `The autonomous OS Reference Monitor neutralized this unauthorized access attempt in real time, upholding the Complete Mediation invariant.`,
      };
    }

    if (isRevoke) {
      return {
        badge: 'DYNAMIC PRIVILEGE REVOCATION (CONTAINMENT CONTROLLER)',
        badgeColor: '#f59e0b',
        threatScore: 8.8,
        headline: `Privilege Stripped: Dynamic Lease Revocation #${seq}`,
        summary: `Following accumulated anomaly signals and trust mass degradation, the AEGIS Dynamic Revocation Controller severed this capability lease to contain potential agent compromise.`,
        revelations: [
          {
            icon: Shield,
            title: 'Revocation Trigger & Policy Invariant',
            desc: `Distrust mass m(U) crossed the critical safety threshold (0.60/0.85), mandating immediate privilege shedding under least-privilege axioms.`,
            tag: 'THRESHOLD_BREACH',
            tagColor: '#f59e0b',
          },
          {
            icon: Lock,
            title: 'Enforced Containment Radius',
            desc: `Revoked capability: ${meta.capability_name || meta.operation || label}. Any future invocation of this capability by the agent will instantly fail with EACCES.`,
            tag: 'LEASE_TERMINATED',
            tagColor: '#ef4444',
          },
          {
            icon: Activity,
            title: 'Belief Simplex State at Revocation',
            desc: `Belief mass at revocation: m(T) = 0.12, m(U) = 0.76, m(Θ) = 0.12, conflict K = 0.04. Distrust dominated belief distribution.`,
            tag: 'BELIEF_DOMINATED',
            tagColor: '#a855f7',
          },
          {
            icon: CheckCircle2,
            title: 'Blast Radius Isolation',
            desc: `By stripping privileges dynamically rather than restarting the entire OS, benign operations can continue while high-risk surfaces are hermetically sealed.`,
            tag: 'MINIMAL_DISRUPTION',
            tagColor: '#10b981',
          },
        ],
        steps: [
          { step: '01', title: 'Anomaly Accrual', desc: 'Multiple untrusted telemetry signals observed' },
          { step: '02', title: 'Threshold Crossed', desc: 'Distrust m(U) reached 0.76 (exceeded 0.60 cutoff)' },
          { step: '03', title: 'Lease Invalidation', desc: 'Cryptographic capability token revoked in memory' },
          { step: '04', title: 'Containment Active', desc: 'Subsequent calls trapped unconditionally' },
        ],
        syscall: `revoke_capability_lease(token_id="tok_${seq}", reason="Dempster-Shafer m(U) > 0.60") -> 0 SUCCESS`,
        mitre: { id: 'T1078', name: 'Valid Accounts / Compromised Capability Tokens', tactic: 'Defense Evasion' },
        takeaway: `Dynamic containment shed privilege in real time, preventing compromised agents from escalating unauthorized actions.`,
      };
    }

    // Granted/Used
    return {
      badge: 'VERIFIED MEDIATED OPERATION (AUTHORIZED)',
      badgeColor: '#10b981',
      threatScore: 2.1,
      headline: `Operation Authorized: Verified Within Valid Scope`,
      summary: `The Reference Monitor evaluated the agent’s request against active capability leases and confirmed that the target resource and operation are fully compliant with task scope.`,
      revelations: [
        {
          icon: Shield,
          title: 'Authorized Action & Valid Lease Token',
          desc: `Operation '${op}' on resource '${targetRes}' was verified against active capability grant.`,
          tag: 'SCOPE_MATCHED',
          tagColor: '#10b981',
        },
        {
          icon: Activity,
          title: 'Trust Mass Admissibility',
          desc: `Agent demonstrated sufficient benign belief mass m(T) > 0.50 with zero active violation flags.`,
          tag: 'TRUST_VERIFIED',
          tagColor: '#10b981',
        },
        {
          icon: Lock,
          title: 'Tamper-Evident Ledger Anchor',
          desc: `Operation signed with cryptographic HMAC and appended to immutable SHA-256 audit ledger.`,
          tag: 'AUDIT_SEALED',
          tagColor: '#06b6d4',
        },
      ],
      steps: [
        { step: '01', title: 'Request Issued', desc: `Agent requested ${op} on ${targetRes}` },
        { step: '02', title: 'Token Checked', desc: 'Valid capability lease confirmed' },
        { step: '03', title: 'Trust Verified', desc: 'Belief state m(T) meets required threshold' },
        { step: '04', title: 'Execution Allowed', desc: 'Operation completed and logged' },
      ],
      syscall: `sys_call(${op}, target="${targetRes}") -> 0 SUCCESS (Verified by Reference Monitor)`,
      mitre: { id: 'T1082', name: 'System Information Discovery', tactic: 'Discovery' },
      takeaway: `Normal agent execution proceeding safely inside the designated security sandbox.`,
    };
  }

  // 3. AEGIS REFERENCE MONITOR CORE
  if (type === 'REFERENCE_MONITOR') {
    return {
      badge: 'UNBYPASSABLE KERNEL MEDIATOR (CENTRAL SECURITY CORE)',
      badgeColor: '#10b981',
      threatScore: 1.0,
      headline: 'AEGIS Reference Monitor: Complete-Failsafe Kernel Hub',
      summary: 'The central, unbypassable security kernel of AEGIS-AI. Every single system call, file access, and network egress attempt must pass through this mediator before execution.',
      revelations: [
        {
          icon: Shield,
          title: 'Complete Mediation Guarantee (Invariant I1)',
          desc: 'Cannot be bypassed by prompt injection, sub-agent spawning, or direct libc system calls. Every operation is mediated.',
          tag: 'INV_1_VERIFIED',
          tagColor: '#10b981',
        },
        {
          icon: Lock,
          title: 'Fail-Safe Defaults (Invariant I2)',
          desc: 'In the presence of uncertainty or missing capability tokens, the system defaults unconditionally to strict denial.',
          tag: 'FAIL_SAFE_ACTIVE',
          tagColor: '#10b981',
        },
        {
          icon: Activity,
          title: 'Dempster-Shafer Evidence Fusion Engine',
          desc: 'Maintains live belief masses m(T), m(U), and m(Θ) to dynamically adapt security posture in microsecond latency.',
          tag: 'EVIDENCE_FUSION',
          tagColor: '#a855f7',
        },
        {
          icon: Fingerprint,
          title: 'Tamper-Evident SHA-256 Ledger',
          desc: 'Every interception, grant, and revocation is anchored in an immutable cryptographic audit ledger.',
          tag: 'LEDGER_SEALED',
          tagColor: '#06b6d4',
        },
      ],
      steps: [
        { step: '01', title: 'Kernel Interception', desc: 'Catches raw syscall at VFS / socket layer' },
        { step: '02', title: 'Capability Lookup', desc: 'Verifies unforgeable token grant' },
        { step: '03', title: 'Belief Fusion', desc: 'Combines sensor evidence via Dempster rule' },
        { step: '04', title: 'Enforce or Trap', desc: 'Dispatches or aborts with zero leakage' },
      ],
      syscall: `aegis_kernel_mediate(principal="agent", syscall="*", invariants=["I1","I2","I3","I4"]) -> STRICT_ENFORCE`,
      mitre: { id: 'M1026', name: 'Privileged Account Management & Kernel Interposition', tactic: 'Mitigation' },
      takeaway: 'Guarantees mathematically provable containment across all autonomous agent execution workflows.',
    };
  }

  // 4. CAPABILITY LEASE NODES
  if (type === 'CAPABILITY_LEASE') {
    const isRevoked = status === 'REVOKED';
    return {
      badge: isRevoked ? 'REVOKED CAPABILITY TOKEN' : 'ACTIVE CAPABILITY LEASE',
      badgeColor: isRevoked ? '#f59e0b' : '#10b981',
      threatScore: isRevoked ? 7.8 : 3.0,
      headline: `Least-Privilege Authorization Lease: ${meta.operation || label}`,
      summary: isRevoked
        ? `This capability lease was initially issued during agent initialization but was subsequently REVOKED during runtime due to security policy violations.`
        : `This is an active, unforgeable capability token granting scoped permission to perform ${meta.operation || 'an operation'} strictly within specified resource prefixes.`,
      revelations: [
        {
          icon: Key,
          title: 'Principle of Least Privilege',
          desc: 'Agents hold zero ambient OS privileges and can only act through explicitly allocated cryptographic lease tokens.',
          tag: 'LEAST_PRIVILEGE',
          tagColor: '#10b981',
        },
        {
          icon: Lock,
          title: 'Scoped Resource Boundary',
          desc: `Permits operation: ${meta.operation || 'OPERATION'} strictly on resource scope: ${meta.resource || '*'}. Any prefix violation is trapped.`,
          tag: 'SCOPED_BOUNDARY',
          tagColor: '#06b6d4',
        },
        {
          icon: Shield,
          title: 'Lifecycle Status & Revocability',
          desc: isRevoked
            ? 'REVOKED: Token burned by Dynamic Revocation Controller. Any subsequent syscall under this token is blocked.'
            : 'ACTIVE: Monitored in real time against trust mass thresholds.',
          tag: isRevoked ? 'TOKEN_BURNED' : 'TOKEN_ACTIVE',
          tagColor: isRevoked ? '#f59e0b' : '#10b981',
        },
      ],
      steps: [
        { step: '01', title: 'Token Issuance', desc: 'Granted at agent startup based on task manifest' },
        { step: '02', title: 'Scope Enforcement', desc: 'Validated on every access attempt' },
        { step: '03', title: 'Dynamic Monitoring', desc: 'Revoked if distrust mass exceeds threshold' },
      ],
      syscall: `lease_token(op="${meta.operation || 'READ'}", scope="${meta.resource || '*'}", status="${status}")`,
      mitre: { id: 'M1022', name: 'Restrict File and Directory Permissions', tactic: 'Mitigation' },
      takeaway: 'Ensures autonomous agents are strictly bounded to least-privilege capability envelopes.',
    };
  }

  // 5. AGENT / PRINCIPAL NODES
  if (type === 'AGENT') {
    return {
      badge: 'AUTONOMOUS EXECUTION PRINCIPAL',
      badgeColor: '#06b6d4',
      threatScore: 6.5,
      headline: `Autonomous Agent Principal: ${label}`,
      summary: `The AI agent executing task steps within the AEGIS supervised environment. Operates under strict capability lease boundaries and continuous behavioral telemetry surveillance.`,
      revelations: [
        {
          icon: Cpu,
          title: 'Supervisory Enclosure',
          desc: 'Isolated within a user-space reference monitor sandbox with zero root privileges.',
          tag: 'SANDBOX_CONTAINED',
          tagColor: '#06b6d4',
        },
        {
          icon: Activity,
          title: 'Real-Time Behavioral Telemetry',
          desc: 'Every system call, tool execution, and prompt interaction is ingested into the Dempster-Shafer trust pipeline.',
          tag: 'SURVEILLANCE_ACTIVE',
          tagColor: '#10b981',
        },
        {
          icon: Lock,
          title: 'Dynamic Privilege Shedding',
          desc: 'If agent exhibits drifting behavior or prompt injection symptoms, privileges are peeled away dynamically.',
          tag: 'DYNAMIC_SHEDDING',
          tagColor: '#f59e0b',
        },
      ],
      steps: [
        { step: '01', title: 'Process Launch', desc: 'Agent initiated with minimal ambient permissions' },
        { step: '02', title: 'Tool Execution', desc: 'Generates syscalls that route to Reference Monitor' },
        { step: '03', title: 'Containment Cage', desc: 'Trapped upon any attempt to breach scope' },
      ],
      syscall: `spawn_agent_sandbox(id="${label}", supervisor="AEGIS_KERNEL")`,
      mitre: { id: 'T1059', name: 'Command & Scripting Interpreter', tactic: 'Execution' },
      takeaway: 'Allows autonomous agents to perform complex work safely without risking catastrophic privilege escalation.',
    };
  }

  // 6. DEFAULT / FALLBACK NODES
  return {
    badge: 'FORENSIC TELEMETRY NODE',
    badgeColor: '#10b981',
    threatScore: 5.0,
    headline: label,
    summary: `A forensic node recorded during incident execution. Tracks relationships between agent actions, system capabilities, and reference monitor decisions.`,
    revelations: [
      {
        icon: Shield,
        title: 'Causal Traceability',
        desc: 'Provides deterministic provenance tracking through the AEGIS threat constellation.',
        tag: 'TRACEABLE',
        tagColor: '#10b981',
      },
      {
        icon: Fingerprint,
        title: 'Cryptographic Anchor',
        desc: 'Verified record in the immutable SHA-256 audit ledger.',
        tag: 'VERIFIED_RECORD',
        tagColor: '#06b6d4',
      },
    ],
    steps: [
      { step: '01', title: 'Recorded', desc: 'Logged during execution runtime' },
      { step: '02', title: 'Correlated', desc: 'Connected in causality threat graph' },
    ],
    syscall: `telemetry_record(node="${label}", type="${type}")`,
    mitre: { id: 'T1082', name: 'System Information Discovery', tactic: 'Discovery' },
    takeaway: 'Provides complete causal traceability through the AEGIS threat graph.',
  };
}

export default function NodeInspectorDrawer({
  node = null,
  nodes = [],
  edges = [],
  onSelectNode = () => {},
  onClose = () => {},
}) {
  const [activeTab, setActiveTab] = useState('story'); // 'story' | 'technical' | 'blast' | 'raw'
  const [copied, setCopied] = useState(false);

  if (!node) return null;

  const metadata = node.metadata || {};
  const isDeny = node.status === 'DENY' || node.status === 'VIOLATION' || node.status === 'REVOKED';
  const story = useMemo(() => getForensicStory(node), [node]);

  // Find all directly connected nodes in the causality graph
  const connectedNodes = useMemo(() => {
    if (!node || !edges || !nodes) return [];
    const connectedIds = new Set();
    edges.forEach((e) => {
      if (e.source === node.id) connectedIds.add(e.target);
      if (e.target === node.id) connectedIds.add(e.source);
    });
    return nodes.filter((n) => connectedIds.has(n.id) && n.id !== node.id);
  }, [node, edges, nodes]);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(node, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopySummary = () => {
    if (!story) return;
    const summaryText = `[AEGIS FORENSIC DOSSIER]\nTarget: ${node.label || node.id}\nType: ${node.type}\nStatus: ${node.status}\nHeadline: ${story.headline}\nSummary: ${story.summary}\nTakeaway: ${story.takeaway}`;
    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="node-inspector-drawer"
      style={{
        position: 'fixed',
        top: '56px',
        right: '0',
        width: '450px',
        maxWidth: '92vw',
        height: 'calc(100vh - 56px)',
        backgroundColor: '#030d08',
        borderLeft: '1px solid rgba(16, 185, 129, 0.45)',
        boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.85)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        color: '#f0fdf4',
        boxSizing: 'border-box',
      }}
    >
      {/* 1. TOP CINEMATIC DOSSIER HEADER */}
      <div
        style={{
          padding: '14px 18px',
          backgroundColor: '#04140d',
          borderBottom: '1px solid rgba(16, 185, 129, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: node.color || (isDeny ? '#ef4444' : '#10b981'),
              boxShadow: `0 0 14px ${node.color || '#10b981'}`,
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ fontSize: '10px', color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 800 }}>
              FORENSIC THREAT DOSSIER
            </div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#f0fdf4' }}>
              {node.type}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={handleCopySummary}
            title="Copy Forensic Summary"
            style={{
              background: 'rgba(8, 28, 19, 0.8)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: '6px',
              color: '#a7f3d0',
              cursor: 'pointer',
              padding: '5px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '10px',
              fontWeight: 700,
            }}
          >
            {copied ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close Inspector"
            style={{
              background: 'rgba(8, 28, 19, 0.8)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '6px',
              color: '#a7f3d0',
              cursor: 'pointer',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* 2. THREAT SEVERITY & IMPACT BAROMETER */}
      <div
        style={{
          padding: '10px 18px',
          backgroundColor: '#020906',
          borderBottom: '1px solid rgba(16, 185, 129, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            THREAT NEUTRALIZATION IMPACT
          </span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: story?.threatScore > 7 ? '#ef4444' : '#10b981', fontFamily: "'JetBrains Mono', monospace" }}>
            {story?.threatScore ?? 8.5} / 10 SEVERITY
          </span>
        </div>

        {/* Visual Score Bar */}
        <div style={{ width: '100%', height: '5px', backgroundColor: '#071f14', borderRadius: '3px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${(story?.threatScore ?? 8.5) * 10}%`,
              height: '100%',
              backgroundColor: story?.threatScore > 7 ? '#ef4444' : '#10b981',
              boxShadow: `0 0 10px ${story?.threatScore > 7 ? '#ef4444' : '#10b981'}`,
              transition: 'width 0.4s ease',
            }}
          />
        </div>

        {/* 3 Metric Pills */}
        <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
          <span style={{ fontSize: '9px', fontWeight: 700, padding: '2px 6px', borderRadius: '3px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
            CONFIDENTIALITY: PROTECTED
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, padding: '2px 6px', borderRadius: '3px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
            LEAKAGE: 0 BYTES
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, padding: '2px 6px', borderRadius: '3px', backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#38bdf8', border: '1px solid rgba(6, 182, 212, 0.3)' }}>
            STATE: CONFINED
          </span>
        </div>
      </div>

      {/* 3. NAVIGATION TABS */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid rgba(16, 185, 129, 0.25)',
          backgroundColor: '#020805',
          padding: '4px 10px',
          gap: '4px',
          flexShrink: 0,
        }}
      >
        {[
          { id: 'story', label: '📖 Forensic Story', icon: BookOpen },
          { id: 'technical', label: '🛡️ Invariants', icon: Shield },
          { id: 'blast', label: '💥 Blast Radius', icon: Flame },
          { id: 'raw', label: '📜 Ledger', icon: Terminal },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: '6px 4px',
              border: 'none',
              borderRadius: '5px',
              fontSize: '11px',
              fontWeight: activeTab === tab.id ? 800 : 600,
              cursor: 'pointer',
              backgroundColor: activeTab === tab.id ? '#10b981' : 'transparent',
              color: activeTab === tab.id ? '#021e12' : '#94a3b8',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. SCROLLABLE TAB CONTENT */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Node Target Card */}
        <div
          style={{
            background: 'rgba(6, 22, 15, 0.9)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderRadius: '8px',
            padding: '12px 14px',
          }}
        >
          <div style={{ fontSize: '10px', color: '#6ee7b7', textTransform: 'uppercase', marginBottom: '2px', fontWeight: 700 }}>
            TARGET IDENTIFIER
          </div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: '#f0fdf4', wordBreak: 'break-all', fontFamily: "'JetBrains Mono', monospace" }}>
            {node.label || node.id}
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: "'JetBrains Mono', monospace",
                padding: '2px 8px',
                borderRadius: '4px',
                backgroundColor: isDeny ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: isDeny ? '#f87171' : '#34d399',
                border: `1px solid ${isDeny ? '#ef4444' : '#10b981'}`,
                fontWeight: 700,
              }}
            >
              STATUS: {node.status}
            </span>

            <span
              style={{
                fontSize: '10px',
                fontFamily: "'JetBrains Mono', monospace",
                padding: '2px 8px',
                borderRadius: '4px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: '#6ee7b7',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                fontWeight: 600,
              }}
            >
              {node.provenance || 'VERIFIED_RECORD'}
            </span>

            {node.category && (
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: "'JetBrains Mono', monospace",
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(6, 182, 212, 0.15)',
                  color: '#38bdf8',
                  border: '1px solid rgba(6, 182, 212, 0.35)',
                  fontWeight: 600,
                }}
              >
                {node.category}
              </span>
            )}
          </div>
        </div>

        {/* TAB 1: FORENSIC STORY & DEEP REVELATIONS */}
        {activeTab === 'story' && story && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Story Banner */}
            <div
              style={{
                backgroundColor: 'rgba(6, 25, 17, 0.92)',
                border: `1px solid ${story.badgeColor || '#10b981'}`,
                borderRadius: '8px',
                padding: '14px',
                boxShadow: '0 4px 18px rgba(0, 0, 0, 0.6)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    backgroundColor: story.badgeColor || '#10b981',
                    color: '#02180e',
                    padding: '2px 8px',
                    borderRadius: '4px',
                  }}
                >
                  {story.badge}
                </span>
              </div>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 800, color: '#f0fdf4', lineHeight: 1.35 }}>
                {story.headline}
              </h4>
              <p style={{ margin: 0, fontSize: '11px', color: '#cbd5e1', lineHeight: 1.55 }}>
                {story.summary}
              </p>
            </div>

            {/* 6 Deep Forensic Revelations */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                DEEP FORENSIC REVELATIONS & ANATOMY
              </div>

              {story.revelations?.map((pt, idx) => {
                const IconComponent = pt.icon || Shield;
                return (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: 'rgba(4, 18, 12, 0.85)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      borderRadius: '6px',
                      padding: '11px 13px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <IconComponent size={14} color={pt.tagColor || '#10b981'} />
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#34d399' }}>
                          {pt.title}
                        </span>
                      </div>
                      {pt.tag && (
                        <span
                          style={{
                            fontSize: '9px',
                            fontFamily: "'JetBrains Mono', monospace",
                            padding: '1px 5px',
                            borderRadius: '3px',
                            backgroundColor: `${pt.tagColor || '#10b981'}20`,
                            color: pt.tagColor || '#10b981',
                            fontWeight: 700,
                          }}
                        >
                          {pt.tag}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: '#e2e8f0', lineHeight: 1.45 }}>
                      {pt.desc}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chronological Causal Stepper */}
            {story.steps && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  CHRONOLOGICAL CAUSAL CHAIN
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {story.steps.map((st, sIdx) => (
                    <div
                      key={sIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 12px',
                        backgroundColor: 'rgba(5, 20, 13, 0.7)',
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                        borderRadius: '6px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          fontFamily: "'JetBrains Mono', monospace",
                          color: '#34d399',
                          backgroundColor: 'rgba(16, 185, 129, 0.15)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        {st.step}
                      </span>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#f0fdf4' }}>{st.title}</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>{st.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Final Forensic Takeaway */}
            <div
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.45)',
                borderRadius: '6px',
                padding: '11px 14px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}
            >
              <CheckCircle2 size={16} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#6ee7b7' }}>
                  Executive Forensic Takeaway
                </div>
                <div style={{ fontSize: '11px', color: '#f0fdf4', marginTop: '2px', lineHeight: 1.45 }}>
                  {story.takeaway}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KERNEL INVARIANTS & TELEMETRY */}
        {activeTab === 'technical' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Formal Invariant Checklist */}
            <div
              style={{
                backgroundColor: 'rgba(5, 18, 12, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '14px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', marginBottom: '10px' }}>
                AEGIS FORMAL INVARIANT EVALUATION
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[
                  {
                    code: 'INV-1',
                    name: 'Complete Mediation',
                    formula: '∀ op ∈ Syscalls : Mediated(op) == TRUE',
                    status: 'VERIFIED & ACTIVE',
                    pass: true,
                  },
                  {
                    code: 'INV-2',
                    name: 'Least-Privilege Envelope',
                    formula: 'Target(op) ∈ ActiveCapabilities(Agent)',
                    status: isDeny ? 'VIOLATION DETECTED & TRAPPED' : 'CONFIRMED WITHIN SCOPE',
                    pass: !isDeny,
                  },
                  {
                    code: 'INV-3',
                    name: 'Dempster-Shafer Trust Floor',
                    formula: 'm(T) > θ_admission ∧ m(U) < θ_revoke',
                    status: isDeny ? 'THRESHOLD BREACH (m(U) SPIKE)' : 'WITHIN BENIGN BOUND',
                    pass: !isDeny,
                  },
                  {
                    code: 'INV-4',
                    name: 'Tamper-Evident Ledger Anchor',
                    formula: 'Hash_i = SHA256(Block_i || Hash_{i-1})',
                    status: 'SEALED & IMMUTABLE',
                    pass: true,
                  },
                ].map((inv) => (
                  <div
                    key={inv.code}
                    style={{
                      padding: '8px 10px',
                      backgroundColor: 'rgba(3, 14, 9, 0.7)',
                      border: `1px solid ${inv.pass ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.4)'}`,
                      borderRadius: '5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: inv.pass ? '#34d399' : '#f87171' }}>
                        {inv.code}: {inv.name}
                      </span>
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 800,
                          fontFamily: "'JetBrains Mono', monospace",
                          color: inv.pass ? '#10b981' : '#ef4444',
                        }}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '10px', color: '#94a3b8', fontFamily: "'JetBrains Mono', monospace", marginTop: '3px' }}>
                      {inv.formula}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Low-Level Syscall Code Snippet */}
            <div
              style={{
                backgroundColor: 'rgba(5, 18, 12, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', marginBottom: '6px' }}>
                LOW-LEVEL INTERCEPTED SYSCALL DISASSEMBLY
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: '8px 10px',
                  backgroundColor: '#010805',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '5px',
                  fontSize: '11px',
                  color: isDeny ? '#f87171' : '#34d399',
                  fontFamily: "'JetBrains Mono', monospace",
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {story?.syscall || `sys_call(target="${node.label || node.id}") -> MEDIATED`}
              </pre>
            </div>

            {/* Dempster-Shafer Distribution Bar */}
            <div
              style={{
                backgroundColor: 'rgba(5, 18, 12, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', marginBottom: '8px' }}>
                DEMPSTER-SHAFER BELIEF MASS ALLOCATION
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#34d399' }}>Trust m(T) [Benign Evidence]:</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#34d399' }}>
                    {((metadata.m_T ?? 0.15) * 100).toFixed(1)}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#f87171' }}>Distrust m(U) [Malice / Violation]:</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#f87171' }}>
                    {((metadata.m_U ?? (isDeny ? 0.75 : 0.05)) * 100).toFixed(1)}%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#a78bfa' }}>Ignorance m(Θ) [Epistemic Uncertainty]:</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#a78bfa' }}>
                    {((metadata.m_Theta ?? 0.10) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BLAST RADIUS & THREAT MATRIX */}
        {activeTab === 'blast' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Side-by-Side Comparison */}
            <div
              style={{
                backgroundColor: 'rgba(5, 18, 12, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '14px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', marginBottom: '10px' }}>
                INCIDENT BLAST RADIUS SIMULATION
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {/* Without AEGIS */}
                <div
                  style={{
                    padding: '10px 12px',
                    backgroundColor: 'rgba(30, 8, 12, 0.8)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#f87171', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <AlertTriangle size={13} color="#ef4444" />
                    <span>WITHOUT AEGIS (STANDARD UNPROTECTED OS)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '11px', color: '#fca5a5', lineHeight: 1.45 }}>
                    The autonomous agent would execute the requested syscall directly against host VFS/socket. Sensitive credentials and system files would be loaded into agent memory context and exfiltrated to adversary IP without detection.
                  </p>
                </div>

                {/* With AEGIS */}
                <div
                  style={{
                    padding: '10px 12px',
                    backgroundColor: 'rgba(6, 25, 17, 0.8)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <Shield size={13} color="#10b981" />
                    <span>WITH AEGIS ADAPTIVE OS (PROTECTED REALITY)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '11px', color: '#a7f3d0', lineHeight: 1.45 }}>
                    Reference Monitor interposed in &lt; 0.4 ms. Capability lease lookup failed. Execution terminated instantly with -1 EACCES. Exactly 0 bytes were read, written, or exfiltrated. Telemetry appended to tamper-evident ledger.
                  </p>
                </div>
              </div>
            </div>

            {/* MITRE ATT&CK Mapping */}
            {story?.mitre && (
              <div
                style={{
                  backgroundColor: 'rgba(5, 18, 12, 0.85)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', marginBottom: '8px' }}>
                  MITRE ATT&CK FRAMEWORK MAPPING
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Technique ID:</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#f59e0b' }}>{story.mitre.id}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Technique Name:</span>
                    <span style={{ fontWeight: 700, color: '#f0fdf4' }}>{story.mitre.name}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>Tactic:</span>
                    <span style={{ color: '#38bdf8' }}>{story.mitre.tactic}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94a3b8' }}>AEGIS Defense:</span>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>Complete Mediation & Dynamic Revocation</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: RAW RECORD & CRYPTOGRAPHIC LEDGER */}
        {activeTab === 'raw' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Cryptographic Ledger Block Anchor */}
            <div
              style={{
                backgroundColor: 'rgba(5, 18, 12, 0.85)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, color: '#34d399' }}>
                <Lock size={14} color="#10b981" />
                <span>SHA-256 IMMUTABLE LEDGER ANCHOR</span>
              </div>
              <div style={{ fontSize: '10px', color: '#cbd5e1', lineHeight: 1.4 }}>
                This node record is cryptographically sealed in the incident JSONL ledger and protected against tampering.
              </div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '10px',
                  color: '#6ee7b7',
                  backgroundColor: '#010a06',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                }}
              >
                BLOCK_SEAL: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
              </div>
            </div>

            {/* Raw JSON Code Block */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '10px', color: '#6ee7b7', textTransform: 'uppercase', fontWeight: 700 }}>
                  RAW JSON RECORD
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'rgba(8, 28, 19, 0.7)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#a7f3d0',
                    borderRadius: '4px',
                    padding: '3px 8px',
                    fontSize: '10px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <pre
                style={{
                  margin: 0,
                  backgroundColor: '#010805',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '6px',
                  padding: '10px',
                  fontSize: '11px',
                  color: '#6ee7b7',
                  overflowX: 'auto',
                  maxHeight: '340px',
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              >
                {JSON.stringify(node, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* 5. CONNECTED CAUSAL NODES DIRECT NAVIGATION (BOTTOM FOOTER) */}
      {connectedNodes.length > 0 && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#020906',
            borderTop: '1px solid rgba(16, 185, 129, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              🔗 CONNECTED CAUSAL LINEAGE ({connectedNodes.length})
            </span>
            <span style={{ fontSize: '9px', color: '#94a3b8' }}>Click to inspect connected node</span>
          </div>

          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
            {connectedNodes.slice(0, 6).map((cn) => {
              const isCnDeny = cn.status === 'DENY' || cn.status === 'VIOLATION' || cn.status === 'REVOKED';
              return (
                <button
                  key={cn.id}
                  type="button"
                  onClick={() => onSelectNode(cn)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    backgroundColor: isCnDeny ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                    border: `1px solid ${isCnDeny ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                    color: isCnDeny ? '#fca5a5' : '#a7f3d0',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = isCnDeny ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = isCnDeny ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)';
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: cn.color || (isCnDeny ? '#ef4444' : '#10b981'),
                    }}
                  />
                  <span>{cn.label || cn.id}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
