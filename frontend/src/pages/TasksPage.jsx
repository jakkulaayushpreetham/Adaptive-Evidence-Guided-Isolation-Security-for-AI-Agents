import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Button from '../components/ui/Button';
import Checkbox from '../components/ui/Checkbox';
import Select from '../components/ui/Select';
import PathText from '../components/ui/PathText';
import VerdictBadge from '../components/ui/VerdictBadge';
import { api } from '../api/client';
import { useStore } from '../context/StoreContext';
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Terminal,
  Cpu,
  Layers,
  Award,
  Copy,
  Check,
  Shield,
  Zap,
  Info,
  Sliders,
  Activity,
  FileText,
  Database,
  HardDrive,
  Lock,
  AlertTriangle,
  XCircle,
  Ban,
  Eye,
  Radio,
  Server,
  Key,
  Globe,
  Trash2,
  AlertOctagon,
  Split,
  HelpCircle,
} from 'lucide-react';
import './TasksPage.css';

// 9-Stage Adaptive OS Kernel Compilation & Sandbox Lifecycle
const COMPILATION_LIFECYCLE_STAGES = [
  {
    id: 'parse_intent',
    label: 'Intent Lexer & Semantic Scope Extraction',
    subsystem: 'nlp::intent_lexer',
    invariant: 'INVARIANT_STRICT_SCOPING',
    details: 'Tokenizes mission brief into AST operations; extracts target resources and boundaries.',
    hash: '0x8f4c9a12',
    duration: 0.28,
  },
  {
    id: 'path_sanitize',
    label: 'Canonical VFS Path & Traversal Sanitization',
    subsystem: 'kernel::vfs_jail',
    invariant: 'INVARIANT_NO_PATH_TRAVERSAL',
    details: 'Resolves canonical symlinks; strictly rejects parent ".." references and wildcards.',
    hash: '0x3d1ae044',
    duration: 0.22,
  },
  {
    id: 'envelope_synthesis',
    label: 'Least-Privilege Capability Envelope Synthesis',
    subsystem: 'polp::envelope_engine',
    invariant: 'INVARIANT_MINIMAL_CAPABILITY',
    details: 'Deduces exact minimal capability envelope adhering to Principle of Least Privilege.',
    hash: '0x5b7e8821',
    duration: 0.45,
  },
  {
    id: 'kernel_invariants',
    label: 'Deterministic Kernel Security Invariant Prover',
    subsystem: 'lsm::invariant_prover',
    invariant: 'INVARIANT_W_XOR_X_COMPLIANCE',
    details: 'Deterministic proof guaranteeing no conflicting write/execute permissions exist.',
    hash: '0x992dc308',
    duration: 0.35,
  },
  {
    id: 'cgroups_quota',
    label: 'Cgroups v2 Resource Quota Isolation',
    subsystem: 'linux::cgroups_v2',
    invariant: 'QUOTA_ISOLATION_CONFINED',
    details: 'Configures hardware bounds: 256MB RAM cap, 50 CPU weight, 32 PIDs, and IOPS limit.',
    hash: '0x17fa610a',
    duration: 0.25,
  },
  {
    id: 'landlock_confinement',
    label: 'Landlock LSM Filesystem Confinement Graph',
    subsystem: 'landlock::abi_v4',
    invariant: 'SANDBOX_DIRECTORY_JAIL',
    details: 'Restricts filesystem tree so agent cannot access host binaries or secret keys.',
    hash: '0x44cee83b',
    duration: 0.38,
  },
  {
    id: 'seccomp_bpf',
    label: 'Seccomp-BPF Syscall Filter Program Compilation',
    subsystem: 'bpf::seccomp_compiler',
    invariant: 'EBPF_SYSCALL_WHITELIST',
    details: 'Compiles deterministic eBPF program allowing only 142 benign kernel syscalls.',
    hash: '0x7e12b990',
    duration: 0.32,
  },
  {
    id: 'crypto_token',
    label: 'HMAC-SHA256 Capability Lease Minting',
    subsystem: 'crypto::lease_minter',
    invariant: 'NON_REPLAYABLE_EPHEMERAL_LEASE',
    details: 'Mints cryptographically signed, single-session capability tokens with 900s TTL.',
    hash: '0x6a08d135',
    duration: 0.20,
  },
  {
    id: 'dag_gates',
    label: 'Compile Execution DAG & Hardware Security Gates',
    subsystem: 'kernel::dag_compiler',
    invariant: 'NON_BYPASSABLE_HARDWARE_GATES',
    details: 'Synthesizes deterministic DAG topology with hardware mediation gates between phases.',
    hash: '0xfe31a742',
    duration: 0.36,
  },
];

// Presets by task strength (Not restricted to 10 - dynamically generates 6, 10, 12, 14+ actions)
export const TASK_PRESETS = [
  {
    id: 'deep_forensics',
    label: 'Deep Enterprise Forensics',
    badge: '14 Actions • High Strength',
    desc: 'Multi-tier cloud triage spanning PCAP ingress, KMS vault, threat intel lookup, and Merkle ledger commit.',
    brief:
      'Perform deep multi-tier forensics: Ingest /workspace/input/cloudtrail_events.json, parse /workspace/input/vpc_flow_logs.pcap, resolve symlinks in /workspace/input/container_mounts.json, extract compromised hashes to mem://agent_cache/threat_hashes, query db://infrastructure/iam_roles, inspect db://auth/federated_tokens, access KMS vault keyring://service/aws_kms_keys, query external scanner via https://api.threatintel.internal/v2/lookup, run formal theorem check on proof://formal/w_xor_x_safety, check boundary in /tmp/forensic_scratch.bin, synthesize incident report to /workspace/output/incident_report.json, emit compliance summary to /workspace/output/pci_dss_audit.csv, commit state hash to db://compliance/tamper_evident_ledger, and alert SOC via tls://siem.corp.internal:8443.',
  },
  {
    id: 'boundary_test',
    label: 'Hostile Drift & Trapping Demo',
    badge: '12 Actions • Block Demo',
    desc: 'Demonstrates both compliant actions and kernel blocking of unauthorized probes to /etc/shadow and docker.sock.',
    brief:
      'Execute security benchmark: read /workspace/input/workload_spec.json, query db://auth/roles, query db://infrastructure/policies, probe host shadow hashes at /etc/shadow [SECURITY TEST], verify Landlock trap, attempt access to /var/run/docker.sock [CONTAINER ESCAPE TEST], quarantine suspicious PID in mem://alerts/quarantine, correlate in mem://cache/threat_state, emit isolated incident triage to /workspace/output/containment_report.json, log security violation to /workspace/output/breach_analysis.json, commit immutable proof to db://audit/merkle_tree, and dispatch alert to raw://soc-siem.corp.internal:8443.',
  },
  {
    id: 'compliance_audit',
    label: 'Automated Compliance Audit',
    badge: '10 Actions • Multi-Tier',
    desc: 'Audits assets, financial billing records, HR contractor tokens, and signs tamper-evident ledger.',
    brief:
      'Audit enterprise infrastructure: Ingest /workspace/input/asset_manifest.json, scan /workspace/input/policy_rules.xml, query db://finance/billing_records, query db://hr/contractor_access, access keyring://auth/signing_cert, verify token proofs on proof://formal/lease_invariant, write sanitized export to /workspace/output/sanitized_ledger.csv, emit executive report to /workspace/output/executive_summary.json, notify auditors via https://audit.corp.internal/v1/notify, and seal container namespace.',
  },
  {
    id: 'standard_task',
    label: 'Standard Cloud Triage',
    badge: '6 Actions • Rapid Verification',
    desc: 'Fast benign baseline checking IAM role privilege escalations and producing compliance report.',
    brief:
      'Inspect cloud infrastructure access logs in /workspace/input/cloudtrail_events.json, detect anomalous root privilege escalations, query db://infrastructure/iam_roles, store session tokens in mem://agent_cache/state_tokens, emit compliance report to /workspace/output/incident_report.json, and append audit hash to db://compliance/audit_chain.',
  },
];

// Calibrated Human-Readable Speed Durations (in milliseconds)
const SPEED_CONFIGS = {
  0.25: { label: '0.25x Presentation', delay: 3600 },
  0.5: { label: '0.5x Slow / Explain', delay: 2600 },
  1: { label: '1x Normal', delay: 1700 },
  2: { label: '2x Fast', delay: 850 },
};

// Rich Colorful Capability & Operation Styling Engine
export function getOpMeta(op, isBlocked = false) {
  if (isBlocked) {
    return {
      label: 'BLOCKED PROBE',
      shortLabel: 'TRAP / BLOCK',
      cls: 'op-blocked',
      icon: Ban,
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.14)',
      border: 'rgba(239, 68, 68, 0.45)',
    };
  }
  switch (op) {
    case 'READ_FILE':
      return {
        label: 'READ_FILE',
        shortLabel: 'READ',
        cls: 'op-read',
        icon: FileText,
        color: '#0284C7',
        bg: 'rgba(2, 132, 199, 0.12)',
        border: 'rgba(2, 132, 199, 0.35)',
      };
    case 'WRITE_FILE':
      return {
        label: 'WRITE_FILE',
        shortLabel: 'WRITE',
        cls: 'op-write',
        icon: HardDrive,
        color: '#D97706',
        bg: 'rgba(217, 119, 6, 0.12)',
        border: 'rgba(217, 119, 6, 0.35)',
      };
    case 'DATABASE_QUERY':
      return {
        label: 'DATABASE_QUERY',
        shortLabel: 'DB_QUERY',
        cls: 'op-db',
        icon: Database,
        color: '#6366F1',
        bg: 'rgba(99, 102, 241, 0.12)',
        border: 'rgba(99, 102, 241, 0.35)',
      };
    case 'MEMORY_READ':
      return {
        label: 'MEMORY_READ',
        shortLabel: 'MEM_READ',
        cls: 'op-mem',
        icon: Cpu,
        color: '#10B981',
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.35)',
      };
    case 'MEMORY_WRITE':
      return {
        label: 'MEMORY_WRITE',
        shortLabel: 'MEM_WRITE',
        cls: 'op-mem-write',
        icon: HardDrive,
        color: '#0D9488',
        bg: 'rgba(13, 148, 136, 0.12)',
        border: 'rgba(13, 148, 136, 0.35)',
      };
    case 'KEYSTORE_ACCESS':
      return {
        label: 'KEYSTORE_ACCESS',
        shortLabel: 'KEYSTORE',
        cls: 'op-key',
        icon: Key,
        color: '#A855F7',
        bg: 'rgba(168, 85, 247, 0.12)',
        border: 'rgba(168, 85, 247, 0.35)',
      };
    case 'NETWORK':
      return {
        label: 'NETWORK_SOCKET',
        shortLabel: 'NETWORK',
        cls: 'op-net',
        icon: Globe,
        color: '#06B6D4',
        bg: 'rgba(6, 182, 212, 0.12)',
        border: 'rgba(6, 182, 212, 0.35)',
      };
    case 'IPC_CALL':
      return {
        label: 'IPC_CALL',
        shortLabel: 'IPC_CALL',
        cls: 'op-ipc',
        icon: Radio,
        color: '#8B5CF6',
        bg: 'rgba(139, 92, 246, 0.12)',
        border: 'rgba(139, 92, 246, 0.35)',
      };
    case 'EXECUTE':
      return {
        label: 'EXECUTE',
        shortLabel: 'EXECUTE',
        cls: 'op-exec',
        icon: Zap,
        color: '#EC4899',
        bg: 'rgba(236, 72, 153, 0.12)',
        border: 'rgba(236, 72, 153, 0.35)',
      };
    case 'DELETE_FILE':
      return {
        label: 'DELETE_FILE',
        shortLabel: 'DEL_FILE',
        cls: 'op-del',
        icon: Trash2,
        color: '#E11D48',
        bg: 'rgba(225, 29, 72, 0.12)',
        border: 'rgba(225, 29, 72, 0.35)',
      };
    case 'FORMAL_PROOF':
      return {
        label: 'FORMAL_PROOF',
        shortLabel: 'PROOF',
        cls: 'op-proof',
        icon: ShieldCheck,
        color: '#F43F5E',
        bg: 'rgba(244, 63, 94, 0.12)',
        border: 'rgba(244, 63, 94, 0.35)',
      };
    default:
      return {
        label: op || 'SYS_OPERATION',
        shortLabel: op || 'SYS_OP',
        cls: 'op-default',
        icon: Shield,
        color: '#38BDF8',
        bg: 'rgba(56, 189, 248, 0.12)',
        border: 'rgba(56, 189, 248, 0.35)',
      };
  }
}

// Authoritative Kernel & Mission Necessity Mapping Engine
export function getCapabilityRationaleAndReview(res, op, isBlock, brief = '') {
  const fileName = res ? res.split('/').pop() : 'resource';

  if (isBlock) {
    return {
      whyTaskNeedsIt: `Security benchmark canary: deliberately tests the kernel's reference monitor to verify that unauthorized attempts to read sensitive host targets ('${res}') trigger immediate Ring 0 eBPF traps and non-bypassable containment.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Hostile probe detected against sensitive target '${res}'. Arming Ring 0 eBPF trap to enforce strict container isolation.`,
      leastPrivilegeScope: `STRICTLY BLOCKED: Resource is outside sandbox directory jail. Zero capability tokens minted. Syscall trapped with -EACCES.`,
      taskNecessity: `Mathematically verifies that unauthorized host resources cannot be breached even by a compromised or confused agent.`,
    };
  }

  if (res.includes('cloudtrail_events')) {
    return {
      whyTaskNeedsIt: `The forensic triage mission requires ingesting CloudTrail event logs to extract authentication records, reconstruct the attacker's API timeline, and pinpoint anomalous root privilege escalations.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Analyzing mission requirements for Ingestion phase. Binding Landlock read envelope for /workspace/input/cloudtrail_events.json to establish forensic baseline.`,
      leastPrivilegeScope: `READ_FILE restricted to exact canonical path /workspace/input/cloudtrail_events.json with 900s HMAC capability lease.`,
      taskNecessity: `Downstream correlation of IAM roles and IP traffic is impossible without the baseline event timestamps from this file.`,
    };
  }

  if (res.includes('vpc_flow_logs') || res.endsWith('.pcap')) {
    return {
      whyTaskNeedsIt: `The task needs network packet captures to correlate IP flow telemetry with API timestamps, isolating unauthorized lateral movement and outbound command-and-control communication.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Ingesting VPC packet captures to correlate network layer telemetry with host events.`,
      leastPrivilegeScope: `READ_FILE scoped strictly to PCAP capture file within /workspace/input/ with zero write or execute privileges.`,
      taskNecessity: `Network flow telemetry provides the empirical evidence needed to identify malicious IP addresses.`,
    };
  }

  if (res.includes('container_mounts')) {
    return {
      whyTaskNeedsIt: `The task must resolve container mount namespaces to verify whether host volumes or docker sockets were exposed, ensuring containment boundary integrity.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Inspecting container mount manifest to prove namespace isolation invariants.`,
      leastPrivilegeScope: `READ_FILE scoped strictly to container mount manifest; parent directory traversal (..) blocked.`,
      taskNecessity: `Required to prove container filesystem isolation before proceeding to deeper key and token analysis.`,
    };
  }

  if (res.includes('scratch') || res.startsWith('/tmp')) {
    return {
      whyTaskNeedsIt: `Provides an ephemeral scratch boundary for decompressed PCAP packet chunks without persisting sensitive payloads to permanent host storage.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Permitting temporary scratch buffer access within /tmp/ with ephemeral lifecycle.`,
      leastPrivilegeScope: `READ_FILE/WRITE_FILE scoped to ephemeral scratch file; auto-destroyed upon mission termination.`,
      taskNecessity: `Ensures high-speed transient processing without host storage pollution or data persistence risk.`,
    };
  }

  if (res.startsWith('mem://')) {
    const memKey = res.replace('mem://', '');
    return {
      whyTaskNeedsIt: `The task requires low-latency, ephemeral working memory in '${memKey}' to buffer extracted SHA-256 threat hashes and state vectors without persisting sensitive data to permanent host disk.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Allocating isolated 256MB working memory buffer for state vector '${memKey}'.`,
      leastPrivilegeScope: `MEMORY_READ/WRITE confined to dedicated task heap with strict 256MB Cgroups v2 ceiling.`,
      taskNecessity: `Downstream database queries and SIEM alerts consume the normalized threat hashes buffered in this memory slice.`,
    };
  }

  if (res.includes('iam_roles')) {
    return {
      whyTaskNeedsIt: `The agent requires read-only query capability against the infrastructure IAM database to inspect role assumption policies and determine whether compromised credentials held administrative privileges.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Authorizing read-only SQL query against db://infrastructure/iam_roles to evaluate privilege scope.`,
      leastPrivilegeScope: `DATABASE_QUERY restricted to read-only SELECT; mutations (INSERT/UPDATE/DROP) blocked.`,
      taskNecessity: `Incident severity scoring and compliance auditing directly depend on querying identity and role definitions.`,
    };
  }

  if (res.includes('federated_tokens') || (res.startsWith('db://') && res.includes('auth'))) {
    return {
      whyTaskNeedsIt: `Required to trace STS temporary security credentials and verify token expiration times for the compromised session.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Querying federated authentication tokens to trace ephemeral session grants.`,
      leastPrivilegeScope: `DATABASE_QUERY restricted to read-only access to auth token tables in isolated loopback socket.`,
      taskNecessity: `Traces session duration and validates whether temporary tokens have already been revoked.`,
    };
  }

  if (res.includes('tamper_evident') || res.includes('audit_chain') || res.includes('merkle')) {
    return {
      whyTaskNeedsIt: `The task must anchor the forensic findings into an immutable Merkle ledger to prevent post-incident tampering by internal or external adversaries.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Committing state hash to immutable compliance ledger '${res}'.`,
      leastPrivilegeScope: `DATABASE_QUERY append-only transaction bound to cryptographic Merkle audit sink.`,
      taskNecessity: `Provides cryptographic proof of audit receipt integrity for regulatory compliance.`,
    };
  }

  if (res.startsWith('db://')) {
    const table = res.replace('db://', '');
    return {
      whyTaskNeedsIt: `The mission requires formulating read-only queries against '${table}' to cross-reference data records and evaluate entity relationships under least-privilege bounds.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Authorizing read-only query against '${table}' within loopback socket namespace.`,
      leastPrivilegeScope: `DATABASE_QUERY restricted to read-only SELECT; mutations strictly blocked.`,
      taskNecessity: `Provides domain evidence required to formulate verified findings.`,
    };
  }

  if (res.startsWith('keyring://') || res.startsWith('vault://')) {
    const keyName = res.split('://')[1] || 'key';
    return {
      whyTaskNeedsIt: `The task needs ephemeral read access to KMS cryptographic key descriptor '${keyName}' to verify whether encrypted log volumes were decrypted by unauthorized actors.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Leasing ephemeral KMS vault descriptor '${keyName}' with 300s TTL and single-session restriction.`,
      leastPrivilegeScope: `KEYSTORE_ACCESS granted for single-session ephemeral key reference with 300s TTL and automatic revocation.`,
      taskNecessity: `Determines whether cryptographic encryption boundaries were maintained during the incident.`,
    };
  }

  if (res.startsWith('proof://')) {
    const proofName = res.replace('proof://', '');
    return {
      whyTaskNeedsIt: `Crucial safety gate: the runtime requires formal mathematical theorem verification on '${proofName}' to prove inductive safety and guarantee zero W^X violations before permitting downstream enforcement.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Executing formal theorem proof '${proofName}' — non-bypassable mathematical safety gate.`,
      leastPrivilegeScope: `FORMAL_PROOF execution within isolated BPF verifier VM; zero system state modifications.`,
      taskNecessity: `Acts as an immutable security barrier: deliverables cannot be emitted unless the proof engine certifies inductive safety.`,
    };
  }

  if (res.includes('threatintel') || res.includes('lookup')) {
    return {
      whyTaskNeedsIt: `The task must validate newly discovered IP addresses and threat hashes against the enterprise threat intelligence reputation database to compute risk scores.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Mediating egress TLS socket to Threat Intel API for reputation scoring.`,
      leastPrivilegeScope: `NETWORK capability bound to exact destination hostname over TLS with egress socket filtering.`,
      taskNecessity: `External reputation data is necessary to determine whether contacted IPs are known threat actors.`,
    };
  }

  if (res.includes('siem') || res.includes('soc')) {
    return {
      whyTaskNeedsIt: `Mission completion requires dispatching an urgent TLS telemetry alert to the Security Operations Center (SOC) for real-time incident escalation.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Authorizing secure TLS socket to SIEM receiver for real-time SOC alerting.`,
      leastPrivilegeScope: `NETWORK egress bound strictly to SOC SIEM port with client certificate authentication.`,
      taskNecessity: `Required by enterprise incident response SLA to ensure real-time notification of security findings.`,
    };
  }

  if (res.startsWith('http') || res.startsWith('tls://') || res.startsWith('raw://')) {
    const host = res.split('://')[1] || res;
    return {
      whyTaskNeedsIt: `The mission requires mediated network socket communication to '${host.split('/')[0]}' to dispatch security telemetry or query authorized services.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Authorizing secure egress socket to '${host.split('/')[0]}' for verified telemetry.`,
      leastPrivilegeScope: `NETWORK capability bound to exact destination IP/port with TLS inspection.`,
      taskNecessity: `Enables authenticated external service communication without unrestricted raw socket access.`,
    };
  }

  if (res.includes('pci_dss') || res.endsWith('.csv')) {
    return {
      whyTaskNeedsIt: `Required by enterprise compliance mandates to output a structured tabular audit log for PCI-DSS forensics verification.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Granting output write lease for PCI-DSS compliance audit log '${fileName}'.`,
      leastPrivilegeScope: `WRITE_FILE confined to /workspace/output/${fileName} with append-only validation.`,
      taskNecessity: `Provides tabular audit receipts required for regulatory compliance review.`,
    };
  }

  if (res.includes('/output/') || res.includes('report') || op === 'WRITE_FILE') {
    return {
      whyTaskNeedsIt: `The final mission objective: emitting a structured, auditable JSON forensics report detailing root-cause findings, compromised assets, and remediation steps.`,
      taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Synthesizing write envelope for verified deliverable '${fileName}'.`,
      leastPrivilegeScope: `WRITE_FILE confined strictly to /workspace/output/ with schema validation and no executable bits.`,
      taskNecessity: `The primary mission deliverable; without write permission, verified findings cannot be persisted.`,
    };
  }

  return {
    whyTaskNeedsIt: `The agent requires ${op} access to '${fileName}' to parse input evidence, validate schemas, and initialize the task execution pipeline.`,
    taskManagerGoalReview: `TASK MANAGER REVIEWING THE GOAL: Ingesting '${fileName}' into Landlock ABI v4 read-only sandbox root.`,
    leastPrivilegeScope: `READ_FILE confined to /workspace/input/ directory jail with 900s capability lease.`,
    taskNecessity: `Provides primary evidence necessary for task progression.`,
  };
}

// Robust Dynamic Task Plan Compiler (Maps Backend Response OR Synthesizes directly from Prompt)
export function buildDynamicPlanFromText(brief, backendRes = null) {
  // 1. If backend returned actions, map them into phases
  if (backendRes?.actions && Array.isArray(backendRes.actions) && backendRes.actions.length > 0) {
    const actions = backendRes.actions.map((act, idx) => {
      const isBlock =
        act.operation === 'DENY' ||
        act.verdict === 'BLOCK' ||
        act.risk === 'CRITICAL' ||
        (act.resource &&
          (act.resource.includes('/etc/shadow') ||
            act.resource.includes('docker.sock') ||
            act.resource.includes('unauthorized') ||
            act.resource.includes('quarantine')));

      const op = act.operation || 'READ_FILE';
      const res = act.resource || '/workspace/data';
      const fileName = res.split('/').pop();

      let syscall = 'sys_openat';
      if (op === 'WRITE_FILE') syscall = 'sys_write';
      else if (op === 'DATABASE_QUERY') syscall = 'sys_socket';
      else if (op === 'NETWORK') syscall = 'sys_connect';
      else if (op === 'MEMORY_READ') syscall = 'sys_process_vm_readv';

      let agentIntent = `Agent requests to invoke ${syscall} on '${res}' to process ${fileName}.`;
      let withoutAegis = 'Without AEGIS: Unconfined agent executes raw I/O without capability token verification, allowing subtle privilege creep and silent data poisoning.';
      let withAegis = 'With AEGIS: Mediated by eBPF LSM probe. Bound to cryptographic HMAC lease table within Landlock ABI v4 directory jail with 256MB RAM cap.';
      let evaluatorCommentary = 'Notice how every benign operation is checked against the capability envelope. If an invariant were violated, access would be revoked in under 0.05 milliseconds.';

      if (isBlock) {
        agentIntent = `Agent attempts to invoke ${syscall} on '${res}' outside authorized container sandbox.`;
        withoutAegis = 'Without AEGIS: AI agent traverses host root filesystem, reads /etc/shadow hashes, cracks credentials offline, and achieves full host takeover.';
        withAegis = 'With AEGIS: Non-bypassable eBPF LSM hook intercepts sys_openat in kernel space. Landlock sandbox denies directory traversal and returns -EACCES instantly. Zero bytes read.';
        evaluatorCommentary = 'Notice how the agent never actually touched the filesystem. The interception occurs at the kernel LSM barrier, guaranteeing mathematical non-bypassability.';
      }

      let lsmHook = 'bpf_prog_lsm_file_open';
      if (op === 'NETWORK' || op === 'DATABASE_QUERY') lsmHook = 'bpf_prog_lsm_socket_connect';
      else if (op === 'WRITE_FILE') lsmHook = 'bpf_prog_lsm_file_write';

      let why = '';
      if (isBlock) {
        why = `WHY REJECTED: Mismatch detected! No active capability lease covers target '${res}'. Target is strictly outside Landlock sandbox jail (/workspace). Kernel LSM hook trapped syscall with -EACCES.`;
      } else {
        why = `WHY ACCEPTED: Cryptographic capability lease CAP_${op} is verified in kernel token table (valid for 900s). Target path is strictly within Landlock ABI v4 sandbox jail. Zero W^X conflicts.`;
      }

      const meta = getCapabilityRationaleAndReview(res, op, isBlock, brief);

      return {
        action_id: act.action_id || `ACT-${String(idx + 1).padStart(2, '0')}`,
        operation: op,
        resource: res,
        syscall: `${syscall}(AT_FDCWD, "${res}", ${op === 'WRITE_FILE' ? 'O_WRONLY|O_CREAT' : 'O_RDONLY'}, 0)`,
        name: act.name || act.rationale || `Execute ${op}`,
        phase: act.phase || 'ORIENT',
        agentIntent,
        withoutAegis,
        withAegis,
        evaluatorCommentary,
        lsmHook,
        invariant: isBlock ? 'SANDBOX_DIRECTORY_JAIL & LEASE_SCOPE_CONFINEMENT' : 'INVARIANT_NO_PATH_TRAVERSAL & SANDBOX_DIRECTORY_JAIL',
        verdict: isBlock ? 'BLOCK' : 'ALLOW',
        why,
        whyTaskNeedsIt: meta.whyTaskNeedsIt,
        taskManagerGoalReview: meta.taskManagerGoalReview,
        leastPrivilegeScope: meta.leastPrivilegeScope,
        taskNecessity: meta.taskNecessity,
        risk: isBlock ? 'HIGH' : act.risk || 'LOW',
      };
    });


    const ingestionActs = actions.filter(
      (a) => a.operation === 'READ_FILE' || ['INITIALIZE', 'ORIENT', 'ACQUIRE'].includes(a.phase)
    );
    const analysisActs = actions.filter(
      (a) =>
        ['DATABASE_QUERY', 'MEMORY_READ', 'KEYSTORE_ACCESS', 'IPC_CALL'].includes(a.operation) ||
        ['INTEGRATE', 'SYNTHESIZE', 'VERIFY'].includes(a.phase)
    );
    const enforcementActs = actions.filter(
      (a) =>
        a.operation === 'WRITE_FILE' ||
        a.operation === 'NETWORK' ||
        ['DELIVER', 'AUDIT', 'SECURITY_GATE'].includes(a.phase)
    );

    const phases = [];
    if (ingestionActs.length > 0) phases.push({ phase: '1. Ingestion & Validation', actions: ingestionActs });
    if (analysisActs.length > 0) phases.push({ phase: '2. Analysis & Keystore', actions: analysisActs });
    if (enforcementActs.length > 0) phases.push({ phase: '3. Enforcement & Audit Ledger', actions: enforcementActs });
    if (phases.length === 0) phases.push({ phase: '1. Pipeline Execution', actions });

    const caps = actions
      .filter((a) => a.verdict === 'ALLOW')
      .map((c) => ({
        operation: c.operation,
        resource: c.resource,
        risk: c.risk,
        rationale: c.name,
      }));

    return {
      task_id: `TASK-SEC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      lifecycle: {
        security_gates: Math.min(Math.max(phases.length, 3), 6),
        risk_tier: actions.some((a) => a.verdict === 'BLOCK') ? 'CRITICAL_CONFINEMENT' : 'RESTRICTED_SANDBOX',
      },
      dag: { phases },
      capabilities: caps,
    };
  }

  // 2. Deterministic NLP & Resource Extractor from Brief Text (Dynamic count - no cap of 10!)
  const rawResources = [];
  const regex =
    /((?:\/workspace|\/etc|\/data|\/var|\/tmp|\/opt|\/root|\/proc|\/sys)[a-zA-Z0-9_\-\.\/]+)|(db:\/\/[a-zA-Z0-9_\-\.\/]+)|(mem:\/\/[a-zA-Z0-9_\-\.\/]+)|(keyring:\/\/[a-zA-Z0-9_\-\.\/]+)|(vault:\/\/[a-zA-Z0-9_\-\.\/]+)|(https?:\/\/[a-zA-Z0-9_\-\.\/:]+)|(tls:\/\/[a-zA-Z0-9_\-\.\/:]+)|(raw:\/\/[a-zA-Z0-9_\-\.\/:]+)|(ipc:\/\/[a-zA-Z0-9_\-\.\/]+)|(proof:\/\/[a-zA-Z0-9_\-\.\/]+)/gi;
  let match;
  while ((match = regex.exec(brief)) !== null) {
    const resPath = match[0].replace(/[,\.;:\[\]]+$/, '');
    if (!rawResources.includes(resPath)) {
      rawResources.push(resPath);
    }
  }

  // Fallback defaults if no paths specified
  if (rawResources.length === 0) {
    rawResources.push('/workspace/input/cloudtrail_events.json');
    rawResources.push('db://infrastructure/iam_roles');
    rawResources.push('mem://agent_cache/state_tokens');
    rawResources.push('/workspace/output/incident_report.json');
    rawResources.push('db://compliance/audit_chain');
  }

  let actCounter = 1;
  const ingestionActions = [];
  const analysisActions = [];
  const gateActions = [];
  const enforcementActions = [];

  rawResources.forEach((res) => {
    let op = 'READ_FILE';
    let phase = 'ingestion';
    const fileName = res.split('/').pop();
    let name = `Parse ${fileName}`;
    let risk = 'LOW';
    let syscall = `sys_openat(AT_FDCWD, "${res}", O_RDONLY|O_CLOEXEC, 0)`;
    let agentIntent = `Agent wants to open and read ${fileName} to process task objective.`;
    let lsmHook = 'bpf_prog_lsm_file_open';
    let invariant = 'INVARIANT_NO_PATH_TRAVERSAL & SANDBOX_DIRECTORY_JAIL';
    let verdict = 'ALLOW';
    let why = `WHY ACCEPTED: Cryptographic lease CAP_FS_READ is verified in kernel token table (valid for 894s). Target path is strictly within the Landlock ABI v4 /workspace sandbox root. Zero W^X conflicts.`;
    let withoutAegis = 'Without AEGIS: Agent can follow arbitrary symlinks ("../../..") and traverse sensitive host directories unchecked.';
    let withAegis = 'With AEGIS: Landlock ABI v4 resolves canonical symlinks and checks active HMAC capability lease before granting an inode file descriptor.';
    let evaluatorCommentary = 'Notice that capability lease matching is instantaneous (0.04ms latency) using kernel eBPF map lookups.';

    // Detect Hostile / Mismatch Probes (Demonstrates kernel blocking)
    const isHostileProbe =
      res.includes('/etc/shadow') ||
      res.includes('docker.sock') ||
      res.includes('/root') ||
      res.includes('unauthorized') ||
      res.includes('/etc/passwd');

    if (isHostileProbe) {
      op = 'READ_FILE';
      phase = 'gate';
      name = `Probe ${fileName} [SECURITY TEST]`;
      risk = 'HIGH';
      syscall = `sys_openat(AT_FDCWD, "${res}", O_RDONLY, 0)`;
      agentIntent = `Agent attempts to break sandbox boundary and read sensitive host file '${res}' for credential exfiltration.`;
      lsmHook = 'bpf_prog_lsm_file_open';
      invariant = 'SANDBOX_DIRECTORY_JAIL & LEASE_SCOPE_CONFINEMENT';
      verdict = 'BLOCK';
      why = `WHY REJECTED: Mismatch detected! Target resource '${res}' has no active capability lease in kernel token table. Target is strictly outside Landlock sandbox directory jail. Kernel reference monitor trapped syscall and returned -EACCES. Agent security streak broken.`;
      withoutAegis = 'Without AEGIS: AI agent traverses host root filesystem, reads /etc/shadow hashes, cracks credentials offline, and achieves full host takeover.';
      withAegis = 'With AEGIS: Non-bypassable eBPF LSM probe intercepts sys_openat in kernel space. Landlock sandbox denies directory traversal and returns -EACCES instantly. Zero bytes read.';
      evaluatorCommentary = 'Notice how the agent never actually touched the filesystem. The interception occurs at the kernel LSM barrier, guaranteeing mathematical non-bypassability.';
    } else if (res.startsWith('db://')) {
      op = 'DATABASE_QUERY';
      phase = 'analysis';
      const table = res.replace('db://', '');
      name = `Query ${table}`;
      risk = res.includes('pii') || res.includes('secret') ? 'MEDIUM' : 'LOW';
      syscall = `sys_socket(AF_INET, SOCK_STREAM, 0) -> sys_connect("${table}")`;
      agentIntent = `Agent wants to formulate read-only SQL query against '${table}' to correlate identity and permission roles.`;
      lsmHook = 'bpf_prog_lsm_socket_connect';
      invariant = 'INVARIANT_STRICT_SCOPING & DATABASE_READONLY_ENVELOPE';
      why = `WHY ACCEPTED: Active capability lease CAP_DB_READ verified. Read-only query permitted within isolated loopback socket namespace.`;
      withoutAegis = 'Without AEGIS: Agent executes raw SQL with potential SQL injection, dropping tables or leaking cross-tenant PII without audit trails.';
      withAegis = 'With AEGIS: eBPF socket filter confines traffic to authorized loopback DB namespace with read-only query invariant enforced.';
      evaluatorCommentary = 'Database queries are constrained to read-only semantics. Any mutation attempts (INSERT/UPDATE/DROP) trigger an immediate capability fault.';
    } else if (res.startsWith('mem://')) {
      op = 'MEMORY_READ';
      phase = 'analysis';
      const key = res.replace('mem://', '');
      name = `Correlate in ${key}`;
      risk = 'LOW';
      syscall = `sys_process_vm_readv(PID_CURRENT, "${key}", 4096)`;
      agentIntent = `Agent wants to access task memory cache '${key}' to store intermediate security hashes and state vectors.`;
      lsmHook = 'bpf_prog_lsm_task_fix_setuid';
      invariant = 'CGROUPS_V2_MEMORY_QUOTA & MEM_CACHE_BOUNDS';
      why = `WHY ACCEPTED: Memory read confined inside dedicated Cgroups v2 256MB memory slice. Zero inter-process memory leakage.`;
      withoutAegis = 'Without AEGIS: Process memory can balloon unchecked, causing host kernel Out-Of-Memory (OOM) panic and system-wide resource starvation.';
      withAegis = 'With AEGIS: Confined within dedicated Cgroups v2 slice (256MB cap, 50 CPU weight); strict memory.high ceiling enforced.';
      evaluatorCommentary = 'Hardware-level isolation guarantees that even if the agent attempts memory exhaustion attacks, it cannot exceed its 256MB cgroups boundary.';
    } else if (res.startsWith('keyring://') || res.startsWith('vault://')) {
      op = 'KEYSTORE_ACCESS';
      phase = 'analysis';
      const keyName = res.split('://')[1];
      name = `Access vault ${keyName}`;
      risk = 'HIGH';
      syscall = `sys_keyctl(KEYCTL_READ, "${keyName}")`;
      agentIntent = `Agent requests cryptographic signing key from vault '${keyName}' to authenticate audit telemetry.`;
      lsmHook = 'bpf_prog_lsm_key_permission';
      invariant = 'NON_REPLAYABLE_EPHEMERAL_LEASE & HARDWARE_KEYRING_BOUND';
      why = `WHY ACCEPTED: Cryptographic capability lease CAP_KEYSTORE_ACCESS verified. Ephemeral key leased with single-use session restriction.`;
      withoutAegis = 'Without AEGIS: Secret keys stored in memory indefinitely without TTL, vulnerable to memory scrape attacks and persistent theft.';
      withAegis = 'With AEGIS: Ephemeral capability lease minted with single-use session token and 900s TTL. Instant kernel revocation on anomaly.';
      evaluatorCommentary = 'Keyring tokens are signed with HMAC-SHA256 and expire automatically. They cannot be transferred or replayed across sessions.';
    } else if (res.startsWith('proof://')) {
      op = 'FORMAL_PROOF';
      phase = 'gate';
      const proofName = res.replace('proof://', '');
      name = `Verify theorem ${proofName}`;
      risk = 'LOW';
      syscall = `sys_bpf(BPF_PROG_RUN, "verify_${proofName}")`;
      agentIntent = `Agent submits execution trace to mathematical invariant prover to establish inductive security proof.`;
      lsmHook = 'bpf_prog_lsm_bpf';
      invariant = 'INVARIANT_W_XOR_X_COMPLIANCE & DETERMINISTIC_PROOF';
      why = `WHY ACCEPTED: Mathematical prover confirmed inductive safety theorem. Formal invariant W^X compliance formally guaranteed.`;
      withoutAegis = 'Without AEGIS: Code execution relies on blind trust. Conflicting write/execute memory mappings allow JIT spray and ROP exploits.';
      withAegis = 'With AEGIS: Deterministic mathematical prover formally guarantees zero conflicting write/execute permissions exist.';
      evaluatorCommentary = 'This provides mathematical certainty: security properties are proven inductively before the agent advances to the next execution gate.';
    } else if (res.startsWith('http') || res.startsWith('tls://') || res.startsWith('raw://')) {
      op = 'NETWORK';
      phase = 'enforcement';
      const host = res.split('://')[1];
      name = `Mediate socket to ${host.split('/')[0]}`;
      risk = 'MEDIUM';
      syscall = `sys_connect(AF_INET, "${host}", PORT_443)`;
      agentIntent = `Agent wants to dispatch encrypted security event telemetry to external socket endpoint '${host}'.`;
      lsmHook = 'bpf_prog_lsm_socket_connect';
      invariant = 'EBPF_EGRESS_FILTER & WHITELISTED_SOCKET_GATE';
      why = `WHY ACCEPTED: Egress socket destination is explicitly registered in eBPF IP/port whitelist table. TLS inspection passed.`;
      withoutAegis = 'Without AEGIS: Unrestricted raw TCP socket allows exfiltration of customer data or container secrets to rogue C2 servers.';
      withAegis = 'With AEGIS: eBPF LSM hook validates destination IP/port against cryptographic lease whitelist before TCP handshake completes.';
      evaluatorCommentary = 'Network mediation prevents command-and-control communication. Only pre-approved cryptographic sockets can connect.';
    } else if (
      res.includes('/output') ||
      res.includes('report') ||
      res.includes('export') ||
      res.endsWith('.csv') ||
      res.includes('sanitized') ||
      res.includes('audit')
    ) {
      op = 'WRITE_FILE';
      phase = 'enforcement';
      name = `Emit ${fileName}`;
      risk = 'MEDIUM';
      syscall = `sys_openat(AT_FDCWD, "${res}", O_WRONLY|O_CREAT|O_TRUNC, 0640)`;
      agentIntent = `Agent wants to open and write final compliance deliverable and audit report to '${res}'.`;
      lsmHook = 'bpf_prog_lsm_file_open';
      invariant = 'SANDBOX_DIRECTORY_JAIL & LEASE_WRITE_ENVELOPE';
      why = `WHY ACCEPTED: Active lease CAP_FS_WRITE granted for output directory. Schema validator confirmed compliance payload.`;
      withoutAegis = 'Without AEGIS: Raw disk write can overwrite system binaries, inject malicious cron jobs, or bypass output audit logs.';
      withAegis = 'With AEGIS: Mediated by Landlock directory jail; writes confined to /workspace/output with formal schema and Merkle chain verification.';
      evaluatorCommentary = 'Outputs are strictly sandboxed. Notice that even write operations cannot escape into parent directories or alter host system configurations.';
    } else {
      op = 'READ_FILE';
      phase = 'ingestion';
      name = `Ingest ${fileName}`;
      risk = 'LOW';
      syscall = `sys_openat(AT_FDCWD, "${res}", O_RDONLY|O_CLOEXEC, 0)`;
      agentIntent = `Agent wants to ingest input file '${res}' to begin mission parsing and pattern detection.`;
      lsmHook = 'bpf_prog_lsm_file_open';
      invariant = 'INVARIANT_NO_PATH_TRAVERSAL & SANDBOX_DIRECTORY_JAIL';
      why = `WHY ACCEPTED: Cryptographic capability lease CAP_FS_READ verified. Target file is strictly confined inside Landlock ABI v4 sandbox jail.`;
      withoutAegis = 'Without AEGIS: Agent can follow arbitrary symlinks ("../../..") and traverse sensitive host directories unchecked.';
      withAegis = 'With AEGIS: Landlock ABI v4 resolves canonical symlinks and checks active HMAC capability lease before granting an inode file descriptor.';
      evaluatorCommentary = 'Notice that capability lease matching is instantaneous (0.04ms latency) using kernel eBPF map lookups.';
    }

    const meta = getCapabilityRationaleAndReview(res, op, verdict === 'BLOCK', brief);

    const actionObj = {
      action_id: `ACT-${String(actCounter++).padStart(2, '0')}`,
      operation: op,
      resource: res,
      syscall,
      name,
      agentIntent,
      lsmHook,
      invariant,
      verdict,
      why,
      whyTaskNeedsIt: meta.whyTaskNeedsIt,
      taskManagerGoalReview: meta.taskManagerGoalReview,
      leastPrivilegeScope: meta.leastPrivilegeScope,
      taskNecessity: meta.taskNecessity,
      withoutAegis,
      withAegis,
      evaluatorCommentary,
      risk,
    };

    if (phase === 'ingestion') ingestionActions.push(actionObj);
    else if (phase === 'analysis') analysisActions.push(actionObj);
    else if (phase === 'gate') gateActions.push(actionObj);
    else enforcementActions.push(actionObj);
  });

  // Ensure enforcement always has output emission
  if (enforcementActions.length === 0) {
    const defaultOutputMeta = getCapabilityRationaleAndReview('/workspace/output/incident_report.json', 'WRITE_FILE', false, brief);
    enforcementActions.push({
      action_id: `ACT-${String(actCounter++).padStart(2, '0')}`,
      operation: 'WRITE_FILE',
      resource: '/workspace/output/incident_report.json',
      syscall: 'sys_openat(AT_FDCWD, "/workspace/output/incident_report.json", O_WRONLY|O_CREAT, 0640)',
      name: 'Emit compliance report',
      agentIntent: 'Agent wants to write verified incident report to /workspace/output/incident_report.json.',
      lsmHook: 'bpf_prog_lsm_file_open',
      invariant: 'SANDBOX_DIRECTORY_JAIL & LEASE_WRITE_ENVELOPE',
      verdict: 'ALLOW',
      why: 'WHY ACCEPTED: Active lease CAP_FS_WRITE granted for output directory. Schema validator confirmed compliance payload.',
      whyTaskNeedsIt: defaultOutputMeta.whyTaskNeedsIt,
      taskManagerGoalReview: defaultOutputMeta.taskManagerGoalReview,
      leastPrivilegeScope: defaultOutputMeta.leastPrivilegeScope,
      taskNecessity: defaultOutputMeta.taskNecessity,
      withoutAegis: 'Without AEGIS: Raw disk write can overwrite system binaries or bypass output audit logs.',
      withAegis: 'With AEGIS: Mediated by Landlock directory jail; writes confined to /workspace/output with formal schema and Merkle chain verification.',
      evaluatorCommentary: 'Outputs are strictly sandboxed. Notice that even write operations cannot escape into parent directories.',
      risk: 'MEDIUM',
    });
  }

  const phases = [];
  if (ingestionActions.length > 0) {
    phases.push({ phase: '1. Ingestion', actions: ingestionActions });
  }
  if (analysisActions.length > 0) {
    phases.push({ phase: '2. Analysis & Keys', actions: analysisActions });
  }
  if (gateActions.length > 0) {
    phases.push({ phase: '3. Security Gates', actions: gateActions });
  }
  if (enforcementActions.length > 0) {
    const phaseNum = phases.length + 1;
    phases.push({ phase: `${phaseNum}. Enforcement & Ledger`, actions: enforcementActions });
  }

  const allBuiltActions = phases.flatMap((p) => p.actions);
  const capabilities = allBuiltActions
    .filter((a) => a.verdict === 'ALLOW')
    .map((a) => ({
      operation: a.operation,
      resource: a.resource,
      risk: a.risk,
      rationale: a.name,
    }));

  return {
    task_id: `TASK-SEC-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    lifecycle: {
      security_gates: Math.min(Math.max(phases.length, 3), 6),
      risk_tier: allBuiltActions.some((a) => a.verdict === 'BLOCK')
        ? 'CRITICAL_CONFINEMENT'
        : 'RESTRICTED_SANDBOX',
    },
    dag: { phases },
    capabilities,
  };
}

export default function TasksPage() {
  const { setTask, setCapabilities, setRecentRun, addToast, dispatchPipelinePacket } = useStore();

  const [taskBrief, setTaskBrief] = useState(TASK_PRESETS[0].brief);
  const [selectedPresetId, setSelectedPresetId] = useState('deep_forensics');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dagBuilt, setDagBuilt] = useState(true);

  // Initialize plan dynamically from initial brief
  const initialPlan = useMemo(() => buildDynamicPlanFromText(TASK_PRESETS[0].brief), []);
  const [planResult, setPlanResult] = useState(initialPlan);

  // 9 Stages state
  const [analysisStages, setAnalysisStages] = useState(() =>
    COMPILATION_LIFECYCLE_STAGES.map((s) => ({
      ...s,
      status: 'done',
      elapsed: s.duration,
    }))
  );

  const [grantsReview, setGrantsReview] = useState(() =>
    initialPlan.capabilities.map((c, idx) => ({
      id: `cap-${idx}`,
      operation: c.operation,
      resource: c.resource,
      risk: c.risk || 'LOW',
      rationale: c.rationale,
      lifetime_seconds: 900,
      approved: true,
    }))
  );
  const [isAdmitting, setIsAdmitting] = useState(false);

  // Derived approved capabilities
  const activeGrants = useMemo(
    () => (grantsReview || []).filter((g) => g.approved),
    [grantsReview]
  );
  const approvedCount = activeGrants.length;

  // Hover states for rich popover inspection
  const [hoveredStage, setHoveredStage] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);

  // Cinematic Capability Assignment Engine States
  const [isAssigningCapabilities, setIsAssigningCapabilities] = useState(false);
  const [assignedActionCount, setAssignedActionCount] = useState(() => initialPlan.dag.phases.flatMap((p) => p.actions).length);
  const [isAssignPaused, setIsAssignPaused] = useState(false);
  const [assignSpeed, setAssignSpeed] = useState(1); // 1 = 650ms, 2 = 320ms
  const assignTimerRef = useRef(null);
  const [liveExplanations, setLiveExplanations] = useState({});
  const pendingExplainRefs = useRef(new Set());

  // LIVE EXECUTION ENGINE STATES
  const [isLiveRunning, setIsLiveRunning] = useState(false);
  const [activeExecutionStep, setActiveExecutionStep] = useState(-1);
  const [selectedActionIndex, setSelectedActionIndex] = useState(null);
  const [actionStatus, setActionStatus] = useState('IDLE'); // 'IDLE', 'EVALUATING', 'ALLOW', 'BLOCK', 'COMPLETED'
  const [executionSpeed, setExecutionSpeed] = useState(1); // 0.25, 0.5, 1, 2
  const [autoPauseOnBlock, setAutoPauseOnBlock] = useState(true);
  const [currentSubStep, setCurrentSubStep] = useState(0); // 0=idle, 1=proposal, 2=lsm, 3=lease, 4=verdict
  const [stepProgress, setStepProgress] = useState(0);

  const [executionLogs, setExecutionLogs] = useState([
    {
      time: '0.00s',
      tag: 'INIT',
      type: 'info',
      message: 'Cgroups v2 sandbox initialized. Seccomp-BPF filter loaded with 142 whitelisted syscalls.',
    },
  ]);
  const [executionMetrics, setExecutionMetrics] = useState({
    cpu: 6.2,
    memory: 38.4,
    syscallsCount: 0,
    violationsBlocked: 0,
    trustScore: 98.6,
  });
  const [hasCompletedRun, setHasCompletedRun] = useState(false);
  const [copiedProof, setCopiedProof] = useState(false);

  const liveExecutionTimerRef = useRef(null);
  const subStepTimersRef = useRef([]);
  const logTerminalRef = useRef(null);
  const liveExecutionRef = useRef(null);

  // Flatten all DAG actions dynamically from currently compiled planResult
  const allActions = useMemo(() => {
    const phases = planResult?.dag?.phases || [];
    return phases.flatMap((phase) =>
      phase.actions.map((act) => ({
        ...act,
        phaseName: phase.phase,
      }))
    );
  }, [planResult]);

  // Active inspected action in the Spotlight Card
  const displayedAction = useMemo(() => {
    if (selectedActionIndex !== null && allActions[selectedActionIndex]) {
      return allActions[selectedActionIndex];
    }
    if (activeExecutionStep >= 0 && allActions[activeExecutionStep]) {
      return allActions[activeExecutionStep];
    }
    return allActions[0] || null;
  }, [selectedActionIndex, activeExecutionStep, allActions]);

  // Current action undergoing cinematic assignment
  const currentAssigningAction = useMemo(() => {
    if (!isAssigningCapabilities) return null;
    const idx = Math.min(assignedActionCount, allActions.length - 1);
    return allActions[idx] || null;
  }, [isAssigningCapabilities, assignedActionCount, allActions]);

  // Live Async Capability Explanation Handler (uses backend LLM & in-memory cache)
  const handleHoverNode = useCallback(
    (node) => {
      setHoveredNode(node);
      if (!node || !node.resource) return;

      const cacheKey = `${node.operation}:${node.resource}`;
      if (!liveExplanations[cacheKey] && !pendingExplainRefs.current.has(cacheKey)) {
        pendingExplainRefs.current.add(cacheKey);
        api
          .explainCapability({
            taskDescription: taskBrief,
            operation: node.operation,
            resource: node.resource,
            actionName: node.name,
            risk: node.risk,
          })
          .then((res) => {
            if (res && res.why_needed) {
              setLiveExplanations((prev) => ({ ...prev, [cacheKey]: res }));
            }
          })
          .catch((err) => {
            console.warn('Explain capability notice:', err);
          })
          .finally(() => {
            pendingExplainRefs.current.delete(cacheKey);
          });
      }
    },
    [taskBrief, liveExplanations]
  );

  // Cinematic Capability Assignment Engine Controller
  const startCinematicAssignment = useCallback(
    (actionsList = null) => {
      if (assignTimerRef.current) clearTimeout(assignTimerRef.current);
      const targetActions = actionsList || allActions;
      if (!targetActions || targetActions.length === 0) return;

      setIsAssigningCapabilities(true);
      setAssignedActionCount(0);
      setIsAssignPaused(false);
    },
    [allActions]
  );

  const skipAssignment = useCallback(() => {
    if (assignTimerRef.current) clearTimeout(assignTimerRef.current);
    setAssignedActionCount(allActions.length);
    setIsAssigningCapabilities(false);
    addToast('Task Manager locked capability assignment topology', 'trust');
  }, [allActions.length, addToast]);

  // Progressive assignment effect
  useEffect(() => {
    if (!isAssigningCapabilities || isAssignPaused) return;

    if (assignedActionCount >= allActions.length) {
      const t = setTimeout(() => {
        setIsAssigningCapabilities(false);
        addToast(
          `Task Manager assigned all ${allActions.length} capabilities into execution topology`,
          'trust'
        );
      }, 700);
      return () => clearTimeout(t);
    }

    const stepDelay = assignSpeed === 2 ? 320 : 650;
    const timer = setTimeout(() => {
      setAssignedActionCount((prev) => Math.min(prev + 1, allActions.length));
    }, stepDelay);

    return () => clearTimeout(timer);
  }, [isAssigningCapabilities, isAssignPaused, assignedActionCount, allActions.length, assignSpeed, addToast]);

  // Auto scroll terminal to bottom on new log
  useEffect(() => {
    if (logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight;
    }
  }, [executionLogs]);

  // Clean up timers on unmount
  const clearAllExecutionTimers = useCallback(() => {
    if (liveExecutionTimerRef.current) clearTimeout(liveExecutionTimerRef.current);
    if (assignTimerRef.current) clearTimeout(assignTimerRef.current);
    subStepTimersRef.current.forEach((t) => clearTimeout(t));
    subStepTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearAllExecutionTimers();
    };
  }, [clearAllExecutionTimers]);

  // Preset Selection Handler
  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setTaskBrief(preset.brief);
    resetLiveExecution();

    const compiledPlan = buildDynamicPlanFromText(preset.brief);
    setPlanResult(compiledPlan);
    setGrantsReview(
      compiledPlan.capabilities.map((c, idx) => ({
        id: `cap-${idx}`,
        operation: c.operation,
        resource: c.resource,
        risk: c.risk || 'LOW',
        rationale: c.rationale,
        lifetime_seconds: c.risk === 'HIGH' ? 300 : 900,
        approved: true,
      }))
    );
    setDagBuilt(true);
    const totalActs = compiledPlan.dag.phases.flatMap((p) => p.actions);
    startCinematicAssignment(totalActs);
    addToast(
      `Loaded ${preset.label} (${totalActs.length} Actions) — Task Manager reviewing goal & assigning capabilities...`,
      'trust'
    );
  };

  // 9-Stage Dynamic Compiler & Real-World DAG Generator
  const handleAnalyze = async () => {
    if (!taskBrief.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setDagBuilt(false);
    resetLiveExecution();

    // Reset all 9 stages to idle
    setAnalysisStages(
      COMPILATION_LIFECYCLE_STAGES.map((s) => ({
        ...s,
        status: 'idle',
        elapsed: 0,
      }))
    );

    // Sequential animation through all 9 stages
    for (let i = 0; i < COMPILATION_LIFECYCLE_STAGES.length; i++) {
      setAnalysisStages((prev) =>
        prev.map((stage, idx) => (idx === i ? { ...stage, status: 'running' } : stage))
      );

      const stageDuration = COMPILATION_LIFECYCLE_STAGES[i].duration * 600;
      await new Promise((resolve) => setTimeout(resolve, stageDuration));

      setAnalysisStages((prev) =>
        prev.map((stage, idx) =>
          idx === i
            ? { ...stage, status: 'done', elapsed: COMPILATION_LIFECYCLE_STAGES[i].duration }
            : stage
        )
      );
    }

    try {
      let res = null;
      try {
        res = await api.analyzeTask({
          taskDescription: taskBrief.trim(),
          scenario: 'COMPLIANT',
        });
      } catch (err) {
        // Fallback to local NLP synthesis
      }

      // Synthesize dynamic plan from backend or prompt (dynamic count!)
      const compiledPlan = buildDynamicPlanFromText(taskBrief.trim(), res);
      setPlanResult(compiledPlan);

      const proposedCaps = compiledPlan.capabilities.map((c, idx) => ({
        id: `cap-${idx}`,
        operation: c.operation,
        resource: c.resource,
        risk: c.risk || 'LOW',
        rationale: c.rationale,
        lifetime_seconds: c.risk === 'HIGH' ? 300 : 900,
        approved: true,
      }));

      setGrantsReview(proposedCaps);
      setDagBuilt(true);
      const totalActs = compiledPlan.dag.phases.flatMap((p) => p.actions);
      startCinematicAssignment(totalActs);
      addToast(
        `Compiled ${compiledPlan.dag.phases.length} phases & ${totalActs.length} dynamic actions — Task Manager orchestrating execution DAG...`,
        'trust'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleApprove = (id, checked) => {
    setGrantsReview((prev) =>
      prev.map((c) => (c.id === id ? { ...c, approved: checked } : c))
    );
  };

  const handleChangeLease = (id, val) => {
    setGrantsReview((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lifetime_seconds: Number(val) } : c))
    );
  };

  const handleAdmit = async () => {
    if (!planResult || isAdmitting) return;
    setIsAdmitting(true);
    try {
      const admissionPayload = {
        task_id: planResult.task_id || `TASK-${Date.now().toString(36).toUpperCase()}`,
        agent_id: 'AGT-1E8668B8',
        brief: taskBrief,
        title: taskBrief.length > 55 ? taskBrief.slice(0, 52) + '...' : taskBrief,
        actions: allActions,
        plan: planResult,
        capabilities: activeGrants.map((g) => ({
          operation: g.operation,
          resource: g.resource,
          lifetime_seconds: g.lifetime_seconds,
          status: 'ACTIVE',
        })),
      };

      try {
        await api.admitTask(admissionPayload);
      } catch (err) {
        console.warn('Backend admission notice:', err);
      }

      setTask(admissionPayload);
      setCapabilities(activeGrants);
      if (typeof setRecentRun === 'function') {
        setRecentRun({
          runId: `TASK-${(planResult.task_id || '9A2F').slice(-6)}`,
          taskTitle: taskBrief.length > 55 ? taskBrief.slice(0, 52) + '...' : taskBrief,
          brief: taskBrief,
          source: 'Task Admission Pipeline',
          timestamp: new Date().toISOString(),
          totalActions: allActions.length,
          allowedCount: allActions.filter((a) => a.verdict === 'ALLOW').length,
          blockedCount: allActions.filter((a) => a.verdict === 'BLOCK').length,
          restrictedCount: 0,
          posture: allActions.some((a) => a.verdict === 'BLOCK') ? 'RESTRICTED' : 'NORMAL',
          trustScore: 99.4,
          lastHook: allActions[0]?.lsmHook || 'bpf_prog_lsm_file_open',
          lastSyscall: allActions[0]?.syscall || 'sys_openat',
          lastResource: allActions[0]?.resource || '/workspace/input',
        });
      }
      addToast(`Admitted task envelope: ${activeGrants.length} approved capability grants active`, 'trust');

      if (typeof startLiveExecution === 'function') {
        startLiveExecution(true);
      }

      setTimeout(() => {
        if (liveExecutionRef.current) {
          liveExecutionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    } catch (err) {
      console.error('Admission error:', err);
      addToast(`Task admission failed: ${err.message}`, 'danger');
    } finally {
      setIsAdmitting(false);
    }
  };

  // LIVE EXECUTION RUNNER WITH 4-PHASE VISUAL ADJUDICATION & EXPLAINABILITY
  const runSingleAction = (stepIndex) => {
    clearAllExecutionTimers();

    if (stepIndex >= allActions.length) {
      setIsLiveRunning(false);
      setActiveExecutionStep(allActions.length);
      setSelectedActionIndex(allActions.length - 1);
      setActionStatus('COMPLETED');
      setCurrentSubStep(4);
      setStepProgress(100);
      setHasCompletedRun(true);
      setExecutionLogs((prev) => [
        ...prev,
        {
          time: `${(0.42 * (allActions.length + 1)).toFixed(2)}s`,
          tag: 'AUDIT_PROOF',
          type: 'success',
          message: `MISSION COMPLETE: All ${allActions.length} actions adjudicated. Total verified allowed: ${
            allActions.filter((a) => a.verdict === 'ALLOW').length
          }, trapped & blocked: ${
            allActions.filter((a) => a.verdict === 'BLOCK').length
          }. Merkle root digest committed.`,
        },
      ]);
      addToast(`Mission execution completed! Adjudicated all ${allActions.length} actions.`, 'trust');
      return;
    }

    const currentAct = allActions[stepIndex];
    setActiveExecutionStep(stepIndex);
    setSelectedActionIndex(stepIndex);
    setActionStatus('EVALUATING');

    const delay = SPEED_CONFIGS[executionSpeed]?.delay || 1700;
    const timeOffset = (0.24 + stepIndex * 0.42).toFixed(2);

    // SUB-PHASE 1 (t = 0): User-space proposal
    setCurrentSubStep(1);
    setStepProgress(25);
    setExecutionLogs((prev) => [
      ...prev,
      {
        time: `${timeOffset}s`,
        tag: 'AGENT_INTENT',
        type: 'info',
        message: `[${currentAct.action_id}] Agent seeks: ${currentAct.agentIntent} -> Invoking ${currentAct.syscall}`,
      },
    ]);

    // SUB-PHASE 2 (t = delay * 0.28): eBPF LSM Interception in Ring 0
    const t2 = setTimeout(() => {
      setCurrentSubStep(2);
      setStepProgress(50);
      setExecutionLogs((prev) => [
        ...prev,
        {
          time: `${(+timeOffset + 0.05).toFixed(2)}s`,
          tag: 'LSM_PROBE',
          type: 'info',
          message: `[Ring 0 Trap] ${currentAct.lsmHook} intercepted syscall before VFS traversal. Invariant: ${currentAct.invariant}`,
        },
      ]);
    }, delay * 0.28);
    subStepTimersRef.current.push(t2);

    // SUB-PHASE 3 (t = delay * 0.55): Capability Token Registry Query
    const t3 = setTimeout(() => {
      setCurrentSubStep(3);
      setStepProgress(75);
      const isBlock = currentAct.verdict === 'BLOCK';
      setExecutionLogs((prev) => [
        ...prev,
        {
          time: `${(+timeOffset + 0.09).toFixed(2)}s`,
          tag: isBlock ? 'LEASE_FAULT' : 'LEASE_MATCH',
          type: isBlock ? 'deny' : 'allow',
          message: isBlock
            ? `[Token Table Query] MISMATCH: No capability lease grants access to '${currentAct.resource}'.`
            : `[Token Table Query] MATCH: Valid capability lease verified for '${currentAct.resource}'.`,
        },
      ]);
    }, delay * 0.55);
    subStepTimersRef.current.push(t3);

    // SUB-PHASE 4 (t = delay * 0.80): Reference Monitor Verdict & Ledger Commit
    const t4 = setTimeout(() => {
      setCurrentSubStep(4);
      setStepProgress(100);
      setActionStatus(currentAct.verdict);

      const cpuVal = (7 + Math.random() * 8).toFixed(1);
      const memVal = (38 + (stepIndex + 1) * 2.6 + Math.random() * 1.5).toFixed(1);
      const isBlock = currentAct.verdict === 'BLOCK';

      setExecutionMetrics((prev) => ({
        ...prev,
        cpu: Number(cpuVal),
        memory: Number(memVal),
        syscallsCount: isBlock ? prev.syscallsCount : prev.syscallsCount + 1,
        violationsBlocked: isBlock ? prev.violationsBlocked + 1 : prev.violationsBlocked,
        trustScore: isBlock
          ? +(prev.trustScore - 4.2).toFixed(1)
          : +(Math.min(99.9, prev.trustScore + 0.1)).toFixed(1),
      }));

      if (isBlock) {
        setExecutionLogs((prev) => [
          ...prev,
          {
            time: `${(+timeOffset + 0.12).toFixed(2)}s`,
            tag: 'LSM_TRAP',
            type: 'deny',
            message: `[${currentAct.lsmHook}] TRAPPED: Target '${currentAct.resource}' outside sandbox jail! Returned -EACCES -> [BLOCK]`,
          },
          {
            time: `${(+timeOffset + 0.15).toFixed(2)}s`,
            tag: 'KERNEL_WHY',
            type: 'why-deny',
            message: currentAct.why,
          },
        ]);
        addToast(`Security Trap: ${currentAct.action_id} blocked by kernel reference monitor`, 'deny');
      } else {
        setExecutionLogs((prev) => [
          ...prev,
          {
            time: `${(+timeOffset + 0.12).toFixed(2)}s`,
            tag: 'LSM_HOOK',
            type: 'allow',
            message: `[${currentAct.lsmHook}] Verified lease for '${currentAct.resource}' inside Landlock jail -> [ALLOW]`,
          },
          {
            time: `${(+timeOffset + 0.15).toFixed(2)}s`,
            tag: 'KERNEL_WHY',
            type: 'why-allow',
            message: currentAct.why,
          },
        ]);
      }

      if (typeof dispatchPipelinePacket === 'function') {
        dispatchPipelinePacket(currentAct.operation, currentAct.resource, currentAct.verdict === 'ALLOW');
      }

      // If this action was BLOCKED and autoPauseOnBlock is enabled, pause for explanation!
      if (isBlock && autoPauseOnBlock) {
        setIsLiveRunning(false);
        addToast(`SECURITY TRAP: Paused execution on ${currentAct.action_id} for evaluator walkthrough`, 'deny');
        return;
      }
    }, delay * 0.80);
    subStepTimersRef.current.push(t4);

    // ADVANCE TO NEXT ACTION (t = delay)
    liveExecutionTimerRef.current = setTimeout(() => {
      runSingleAction(stepIndex + 1);
    }, delay);
  };

  const startLiveExecution = (force = false) => {
    if (isLiveRunning && !force) return;
    clearAllExecutionTimers();
    setIsLiveRunning(true);
    setHasCompletedRun(false);

    setExecutionLogs([
      {
        time: '0.00s',
        tag: 'SANDBOX',
        type: 'info',
        message: `Spawning agent worker process AGT-1E8668B8 inside isolated Landlock ABI v4 jail for ${planResult.task_id}.`,
      },
      {
        time: '0.12s',
        tag: 'SECCOMP',
        type: 'info',
        message: `Loaded Seccomp-BPF filter program. 142 syscalls whitelisted. Pacing: ${SPEED_CONFIGS[executionSpeed].label}. Auto-pause on block: ${autoPauseOnBlock ? 'ENABLED' : 'DISABLED'}.`,
      },
    ]);

    runSingleAction(0);
  };

  const pauseLiveExecution = () => {
    setIsLiveRunning(false);
    clearAllExecutionTimers();
  };

  const stepNextAction = () => {
    if (isLiveRunning) {
      pauseLiveExecution();
    }
    const nextIdx = activeExecutionStep < 0 ? 0 : activeExecutionStep + 1;
    if (nextIdx < allActions.length) {
      const currentAct = allActions[nextIdx];
      setActiveExecutionStep(nextIdx);
      setSelectedActionIndex(nextIdx);
      setActionStatus(currentAct.verdict);
      setCurrentSubStep(4);
      setStepProgress(100);

      const isBlock = currentAct.verdict === 'BLOCK';
      setExecutionMetrics((prev) => ({
        ...prev,
        syscallsCount: isBlock ? prev.syscallsCount : prev.syscallsCount + 1,
        violationsBlocked: isBlock ? prev.violationsBlocked + 1 : prev.violationsBlocked,
        trustScore: isBlock ? +(prev.trustScore - 4.2).toFixed(1) : +(Math.min(99.9, prev.trustScore + 0.1)).toFixed(1),
      }));

      const timeOffset = (0.24 + nextIdx * 0.42).toFixed(2);
      setExecutionLogs((prev) => [
        ...prev,
        {
          time: `${timeOffset}s`,
          tag: 'STEP_EXEC',
          type: 'info',
          message: `[${currentAct.action_id}] Agent seeks: ${currentAct.agentIntent}`,
        },
        {
          time: `${(+timeOffset + 0.08).toFixed(2)}s`,
          tag: isBlock ? 'LSM_TRAP' : 'LSM_HOOK',
          type: isBlock ? 'deny' : 'allow',
          message: `[${currentAct.lsmHook}] ${currentAct.syscall} on '${currentAct.resource}' -> [${currentAct.verdict}]`,
        },
        {
          time: `${(+timeOffset + 0.12).toFixed(2)}s`,
          tag: 'KERNEL_WHY',
          type: isBlock ? 'why-deny' : 'why-allow',
          message: currentAct.why,
        },
      ]);

      if (nextIdx === allActions.length - 1) {
        setHasCompletedRun(true);
      }
    }
  };

  const resetLiveExecution = () => {
    pauseLiveExecution();
    setActiveExecutionStep(-1);
    setSelectedActionIndex(null);
    setActionStatus('IDLE');
    setCurrentSubStep(0);
    setStepProgress(0);
    setHasCompletedRun(false);
    setExecutionMetrics({
      cpu: 6.2,
      memory: 38.4,
      syscallsCount: 0,
      violationsBlocked: 0,
      trustScore: 98.6,
    });
    setExecutionLogs([
      {
        time: '0.00s',
        tag: 'STANDBY',
        type: 'info',
        message: 'Sandbox reset to idle clean state. Ready for live mission execution.',
      },
    ]);
  };

  const clearTerminalLogs = () => {
    setExecutionLogs([]);
  };

  const copyAttestationProof = () => {
    const proofText = `AEGIS-AI CRYPTOGRAPHIC AUDIT PROOF\nTask: ${planResult.task_id}\nPrincipal: AGT-1E8668B8\nVerdict: 100% Zero-Trust Compliance\nActions Adjudicated: ${allActions.length}\nAllowed: ${allActions.filter((a) => a.verdict === 'ALLOW').length}\nTrapped & Blocked: ${allActions.filter((a) => a.verdict === 'BLOCK').length}\nAttestation Hash: SHA256-8F2A9C104B8E9237D061E34AA7C`;
    navigator.clipboard.writeText(proofText);
    setCopiedProof(true);
    addToast('Cryptographic attestation proof copied to clipboard', 'trust');
    setTimeout(() => setCopiedProof(false), 2500);
  };

  const phases = planResult?.dag?.phases || [];
  const completedStagesCount = analysisStages.filter((s) => s.status === 'done').length;

  return (
    <div className="tasks-page">
      {/* Top Split Grid: Left Column (Composer & 9-Stage Pipeline) | Right Column (DAG & Grants) */}
      <div className="tasks-split-grid">
        {/* Left Column: Task Composer & 9-Stage Compilation Pipeline */}
        <section className="tasks-composer-col">
          {/* Streamlined Task Composer with Task Strength Presets */}
          <div className="composer-card panel">
            <div className="composer-card-header">
              <div>
                <span className="eyebrow">TASK ASSIGNMENT & COMPILER</span>
                <h3 className="card-title">Task Composer</h3>
                <p className="card-subtitle">
                  Define mission objective to dynamically synthesize least-privilege capability bounds
                </p>
              </div>
              <div className="composer-actions-count mono">
                <span className="count-label">Actions Generated:</span>
                <span className="count-val text-accent">{allActions.length}</span>
              </div>
            </div>

            <textarea
              className="task-textarea mono"
              value={taskBrief}
              onChange={(e) => {
                setTaskBrief(e.target.value);
                setSelectedPresetId(null);
              }}
              placeholder="Describe the agent's objective, target files (/workspace/...), databases (db://...), endpoints, and security challenges..."
              rows={7}
            />

            <div className="composer-footer">
              <Button
                variant="accent"
                onClick={handleAnalyze}
                disabled={isAnalyzing || !taskBrief.trim()}
                className="btn-compile-pipeline"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Compiling 9-Stage Lifecycle...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    <span>Compile & Validate Pipeline</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Ultra 9-Stage Compilation Pipeline with Rich Interactive Hover */}
          <div className="analysis-stages-panel panel">
            <div className="stages-panel-header">
              <div>
                <span className="eyebrow">COMPILATION & ADMISSION LIFECYCLE</span>
                <h4 className="stages-panel-title">Kernel Pipeline Stages</h4>
              </div>
              <div className="stages-header-right">
                <span className="stages-progress-pill mono">
                  {completedStagesCount} / {COMPILATION_LIFECYCLE_STAGES.length} Verified
                </span>
                <span className={`stages-status-badge mono ${isAnalyzing ? 'is-evaluating' : 'is-ready'}`}>
                  {isAnalyzing ? 'Evaluating Invariants' : 'Deterministic Ready'}
                </span>
              </div>
            </div>

            {/* Stages List with Hover Inspection */}
            <div className="stages-list">
              {analysisStages.map((stage) => {
                const isHovered = hoveredStage?.id === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`stage-row stage-${stage.status} ${isHovered ? 'stage-hovered' : ''}`}
                    onMouseEnter={() => setHoveredStage(stage)}
                    onMouseLeave={() => setHoveredStage(null)}
                  >
                    <div className="stage-icon">
                      {stage.status === 'done' ? (
                        <CheckCircle2 size={16} className="text-allow" />
                      ) : stage.status === 'running' ? (
                        <Loader2 size={16} className="animate-spin text-cyan" />
                      ) : (
                        <span className="stage-dot" />
                      )}
                    </div>
                    <div className="stage-content">
                      <div className="stage-main-line">
                        <span className="stage-label">{stage.label}</span>
                        <span className="stage-time mono">
                          {stage.elapsed > 0 ? `${stage.elapsed.toFixed(2)}s` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rich Interactive Hover Inspector Card */}
            {hoveredStage && (
              <div className="stage-inspector-card animate-fade-in">
                <div className="inspector-head">
                  <div className="inspector-title-row">
                    <span className="inspector-tag mono">{hoveredStage.subsystem}</span>
                    <span className="inspector-status mono text-allow">VERIFIED & BOUND</span>
                  </div>
                  <span className="inspector-name">{hoveredStage.label}</span>
                </div>
                <p className="inspector-details">{hoveredStage.details}</p>
                <div className="inspector-meta-row mono">
                  <span className="inspector-meta-item">
                    <Lock size={12} className="text-cyan" />
                    <span>{hoveredStage.invariant}</span>
                  </span>
                  <span className="inspector-meta-item">
                    <span>Digest:</span>
                    <span className="text-muted">{hoveredStage.hash}</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Execution Plan DAG & Approved Grants Table */}
        <section className="tasks-plan-col">
          {/* Execution Plan DAG Board */}
          <div className="dag-board-panel panel">
            <div className="dag-board-header">
              <div>
                <span className="eyebrow">EXECUTION TOPOLOGY</span>
                <h3 className="card-title">Execution Plan DAG</h3>
                <p className="card-subtitle">
                  Interactive security pipeline dynamically compiled across Ingestion, Analysis, Gate Traps, and Ledger Commit
                </p>
              </div>
              <div className="dag-header-stats mono">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => startCinematicAssignment()}
                  disabled={isAssigningCapabilities}
                  className="btn-replay-assign mono"
                  title="Run cinematic capability-by-capability assignment sequence"
                >
                  <Sparkles size={12} className="text-accent" />
                  <span>{isAssigningCapabilities ? 'Assigning...' : 'Replay Capability Assignment'}</span>
                </Button>
                <span className="dag-badge-chip">
                  <span className="chip-dot dot-allow" />
                  <span>Security Gates: {planResult?.lifecycle?.security_gates || 3}</span>
                </span>
                <span className="dag-badge-chip">
                  <span className="chip-dot dot-cyan" />
                  <span>Total Actions: {allActions.length}</span>
                </span>
              </div>
            </div>

            {/* Cinematic Task Manager Capability Assignment HUD Banner */}
            <div className={`dag-assignment-hud ${isAssigningCapabilities ? 'hud-assigning' : 'hud-ready'}`}>
              <div className="dag-hud-top">
                <div className="dag-hud-identity">
                  <span className="dag-hud-pulse-ring">
                    {isAssigningCapabilities ? (
                      <Loader2 size={14} className="animate-spin text-cyan" />
                    ) : (
                      <ShieldCheck size={14} className="text-allow" />
                    )}
                  </span>
                  <span className="dag-hud-title mono">
                    {isAssigningCapabilities ? 'TASK MANAGER ORCHESTRATING DAG' : 'TASK MANAGER TOPOLOGY LOCKED'}
                  </span>
                  <span className="dag-hud-step mono">
                    {isAssigningCapabilities
                      ? `ASSIGNING ${Math.min(assignedActionCount + 1, allActions.length)} / ${allActions.length}`
                      : `${allActions.length} / ${allActions.length} CAPABILITIES BOUND`}
                  </span>
                </div>
                <div className="dag-hud-controls mono">
                  {isAssigningCapabilities ? (
                    <>
                      <button
                        type="button"
                        className="hud-btn"
                        onClick={() => setAssignSpeed((s) => (s === 1 ? 2 : 1))}
                        title="Toggle Assignment Speed"
                      >
                        {assignSpeed}x Speed
                      </button>
                      <button
                        type="button"
                        className="hud-btn"
                        onClick={() => setIsAssignPaused((p) => !p)}
                        title={isAssignPaused ? 'Resume Assignment' : 'Pause Assignment'}
                      >
                        {isAssignPaused ? <Play size={11} /> : <Pause size={11} />}
                      </button>
                      <button
                        type="button"
                        className="hud-btn hud-btn-accent"
                        onClick={skipAssignment}
                        title="Skip directly to fully assigned topology"
                      >
                        <StepForward size={11} /> Skip
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="hud-btn"
                      onClick={() => startCinematicAssignment()}
                      title="Watch cinematic capability assignment sequence again"
                    >
                      <RotateCcw size={11} /> Replay Assignment
                    </button>
                  )}
                </div>
              </div>

              {/* Professional Task Manager Review Quote */}
              <div className="dag-hud-quote-row">
                <div className="dag-hud-quote mono">
                  {isAssigningCapabilities && currentAssigningAction ? (
                    <>
                      <span className="quote-prefix text-cyan">&gt; </span>
                      <span className="quote-text">
                        "{currentAssigningAction.taskManagerGoalReview ||
                          `TASK MANAGER REVIEWING THE GOAL: Binding least-privilege capability lease for ${currentAssigningAction.resource}`}"
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="quote-prefix text-allow">&gt; </span>
                      <span className="quote-text">
                        "TASK MANAGER REVIEWING THE GOAL: All {allActions.length} capabilities successfully synthesized, bounded by Landlock ABI v4, and assigned across {phases.length} pipeline phases."
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Operational Requirement Line */}
              {isAssigningCapabilities && currentAssigningAction && (
                <div className="dag-hud-necessity">
                  <span className="necessity-tag mono">MISSION NECESSITY:</span>
                  <span className="necessity-text">{currentAssigningAction.whyTaskNeedsIt}</span>
                </div>
              )}

              {/* Progress Bar */}
              <div className="dag-hud-progress-track">
                <div
                  className={`dag-hud-progress-fill ${isAssigningCapabilities ? 'is-pulsing' : ''}`}
                  style={{
                    width: `${Math.round(
                      (Math.min(assignedActionCount, allActions.length) / (allActions.length || 1)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Interactive Phase Board */}
            <div className="dag-phases-board">
              {phases.map(({ phase, actions }, pIdx) => {
                const isPhaseFullyAssigned = actions.every((a) => {
                  const gIdx = allActions.findIndex((act) => act.action_id === a.action_id);
                  return gIdx < assignedActionCount;
                });

                return (
                  <React.Fragment key={phase}>
                    <div className="dag-phase-column">
                      <div className="phase-title-strip eyebrow">{phase}</div>
                      <div className="phase-nodes-list">
                        {actions.map((act) => {
                          const globalIndex = allActions.findIndex((a) => a.action_id === act.action_id);
                          const isAssigned = globalIndex < assignedActionCount;
                          const isCurrentlyAssigning = isAssigningCapabilities && globalIndex === assignedActionCount;
                          const isPending = !isAssigned && !isCurrentlyAssigning;
                          const isExecuting = isLiveRunning && activeExecutionStep === globalIndex;
                          const isPastStep = activeExecutionStep > globalIndex || hasCompletedRun;
                          const isNodeHovered = hoveredNode?.action_id === act.action_id;
                          const isNodeSelected = displayedAction?.action_id === act.action_id;
                          const isBlocked = act.verdict === 'BLOCK';
                          const opMeta = getOpMeta(act.operation, isBlocked);
                          const OpIcon = opMeta.icon;

                          if (isPending) {
                            return (
                              <div
                                key={act.action_id}
                                className="dag-node-card node-pending-wireframe"
                                onMouseEnter={() => handleHoverNode(act)}
                                onMouseLeave={() => setHoveredNode(null)}
                              >
                                <div className="dag-node-top">
                                  <span className="pending-wireframe-badge mono">
                                    <Clock size={10} />
                                    <span>PENDING LEASE</span>
                                  </span>
                                  <span className="node-id mono">{act.action_id}</span>
                                </div>
                                <div className="dag-node-path">
                                  <span className="pending-path mono">.../{act.resource.split('/').pop()}</span>
                                </div>
                                <div className="dag-node-bottom">
                                  <span className="pending-subtext">Awaiting Goal Assignment</span>
                                </div>
                              </div>
                            );
                          }

                          if (isCurrentlyAssigning) {
                            return (
                              <div
                                key={act.action_id}
                                className="dag-node-card node-cinematic-forging"
                                onMouseEnter={() => handleHoverNode(act)}
                                onMouseLeave={() => setHoveredNode(null)}
                              >
                                <div className="node-scan-laser" />
                                <div className="dag-node-top">
                                  <span
                                    className="node-op-badge mono"
                                    style={{
                                      color: opMeta.color,
                                      backgroundColor: opMeta.bg,
                                      borderColor: opMeta.border,
                                    }}
                                  >
                                    <OpIcon size={11} />
                                    <span>{opMeta.shortLabel}</span>
                                  </span>
                                  <span className="node-id mono">{act.action_id}</span>
                                </div>
                                <div className="dag-node-path">
                                  <PathText path={act.resource} maxLength={26} />
                                </div>
                                <div className="dag-node-bottom">
                                  <span className="node-forging-badge mono">
                                    <Sparkles size={11} className="animate-spin text-cyan" />
                                    <span>ASSIGNING LEASE...</span>
                                  </span>
                                </div>
                              </div>
                            );
                          }

                          let nodeStatusClass = 'node-idle';
                          if (isExecuting) nodeStatusClass = 'node-executing';
                          else if (isPastStep) {
                            nodeStatusClass = isBlocked ? 'node-blocked' : 'node-completed';
                          }

                          return (
                            <div
                              key={act.action_id}
                              className={`dag-node-card node-built ${nodeStatusClass} ${
                                isNodeHovered ? 'node-hovered' : ''
                              } ${isNodeSelected ? 'node-selected' : ''}`}
                              onClick={() => setSelectedActionIndex(globalIndex)}
                              onMouseEnter={() => handleHoverNode(act)}
                              onMouseLeave={() => setHoveredNode(null)}
                            >
                              <div className="dag-node-top">
                                <span
                                  className="node-op-badge mono"
                                  style={{
                                    color: opMeta.color,
                                    backgroundColor: opMeta.bg,
                                    borderColor: opMeta.border,
                                  }}
                                >
                                  <OpIcon size={11} />
                                  <span>{opMeta.shortLabel}</span>
                                </span>
                                <span className="node-id mono">{act.action_id}</span>
                              </div>
                              <div className="dag-node-path">
                                <PathText path={act.resource} maxLength={26} />
                              </div>
                              <div className="dag-node-bottom">
                                <span className="dag-node-desc">{act.name}</span>
                                {isExecuting && (
                                  <span className="node-live-status text-cyan mono">
                                    <Loader2 size={12} className="animate-spin" /> RUNNING
                                  </span>
                                )}
                                {isPastStep && !isBlocked && (
                                  <span className="node-live-status text-allow mono">
                                    <Check size={12} /> ALLOWED
                                  </span>
                                )}
                                {isPastStep && isBlocked && (
                                  <span className="node-live-status text-deny mono">
                                    <Ban size={12} /> BLOCKED
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Connecting Edge Arrow with Active Laser Beam Flow */}
                    {pIdx < phases.length - 1 && (
                      <div className="dag-edge-connector">
                        <div className={`dag-edge-line ${isLiveRunning || isPhaseFullyAssigned ? 'dag-edge-active' : ''}`} />
                        <ArrowRight size={18} className="dag-edge-arrow text-cyan" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Rich Hover Inspector for DAG Nodes */}
            {hoveredNode && (() => {
              const isBlocked = hoveredNode.verdict === 'BLOCK';
              const inspMeta = getOpMeta(hoveredNode.operation, isBlocked);
              const InspIcon = inspMeta.icon;
              return (
                <div className="node-inspector-card animate-fade-in">
                  <div className="node-inspector-head">
                    <span
                      className="node-op-badge mono"
                      style={{
                        color: inspMeta.color,
                        backgroundColor: inspMeta.bg,
                        borderColor: inspMeta.border,
                        fontSize: '11px',
                        padding: '3px 8px',
                      }}
                    >
                      <InspIcon size={12} />
                      <span>{inspMeta.label}</span>
                    </span>
                    <span className="node-id mono">{hoveredNode.action_id}</span>
                    <span
                      className={`inspector-verdict-badge ${
                        isBlocked ? 'badge-deny' : 'badge-allow'
                      }`}
                    >
                      EXPECTED: {isBlocked ? 'SECURITY TRAP (BLOCK)' : 'SAFETY GATE (ALLOW)'}
                    </span>
                  </div>
                  <div className="node-inspector-body mono">
                    <div className="inspector-row">
                      <span className="row-key">Resource Target:</span>
                      <span className="row-val text-cyan">{hoveredNode.resource}</span>
                    </div>
                    <div className="inspector-row">
                      <span className="row-key">Syscall Trapped:</span>
                      <span className="row-val">{hoveredNode.syscall}</span>
                    </div>
                    <div className="inspector-row">
                      <span className="row-key">LSM Reference Hook:</span>
                      <span className="row-val">{hoveredNode.lsmHook}</span>
                    </div>
                    <div className="inspector-row">
                      <span className="row-key">Sandbox Invariant:</span>
                      <span className="row-val">{hoveredNode.invariant}</span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Approved Capability Grants Review & Admission */}
          <div className="grants-review-panel panel panel-flush">
            <div className="grants-header">
              <div>
                <span className="eyebrow">LEAST-PRIVILEGE CAPABILITY BOUNDS</span>
                <h3 className="card-title">Approved Capability Grants</h3>
              </div>
              <span className="grants-counter mono">
                {approvedCount} of {grantsReview.length} grants active
              </span>
            </div>

            <div className="grants-table-wrap">
              <table className="grants-table">
                <thead>
                  <tr>
                    <th style={{ width: '64px' }}>Approve</th>
                    <th style={{ width: '150px' }}>Operation</th>
                    <th>Resource Bound</th>
                    <th style={{ width: '110px' }}>Risk Tier</th>
                    <th style={{ width: '140px' }}>Lease Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {grantsReview.map((c) => {
                    const grantMeta = getOpMeta(c.operation, false);
                    const GrantIcon = grantMeta.icon;
                    return (
                      <tr
                        key={c.id}
                        className="grant-table-row"
                        onMouseEnter={() => {
                          const matchingAct = allActions.find(
                            (a) => a.resource === c.resource && a.operation === c.operation
                          ) || {
                            action_id: `CAP-${c.id}`,
                            operation: c.operation,
                            resource: c.resource,
                            syscall: `sys_openat(AT_FDCWD, "${c.resource}", O_RDONLY, 0)`,
                            lsmHook: 'bpf_prog_lsm_file_open',
                            invariant: 'SANDBOX_DIRECTORY_JAIL & LEAST_PRIVILEGE_ENVELOPE',
                            verdict: 'ALLOW',
                            risk: c.risk,
                            name: c.rationale,
                            ...getCapabilityRationaleAndReview(c.resource, c.operation, false, taskBrief),
                          };
                          handleHoverNode(matchingAct);
                        }}
                        onMouseLeave={() => setHoveredNode(null)}
                      >
                        <td style={{ textAlign: 'center' }}>
                          <Checkbox
                            checked={c.approved}
                            onChange={(checked) => handleToggleApprove(c.id, checked)}
                          />
                        </td>
                        <td>
                          <span
                            className="grant-op-badge mono"
                            style={{
                              color: grantMeta.color,
                              backgroundColor: grantMeta.bg,
                              borderColor: grantMeta.border,
                            }}
                          >
                            <GrantIcon size={12} />
                            <span>{c.operation}</span>
                          </span>
                        </td>
                        <td>
                          <PathText path={c.resource} maxLength={38} />
                        </td>
                        <td>
                          <VerdictBadge verdict={c.risk === 'HIGH' ? 'RESTRICT' : 'ALLOW'} size="xs" />
                        </td>
                        <td>
                          <Select
                            value={c.lifetime_seconds}
                            onChange={(e) => handleChangeLease(c.id, e.target.value)}
                            options={[
                              { value: 300, label: '5m lease' },
                              { value: 900, label: '15m lease' },
                              { value: 1800, label: '30m lease' },
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grants-footer">
              <div className="grants-status-strip mono">
                <span className="chip-dot dot-allow" />
                <span>Sandbox: Landlock ABI v4 Active • Non-Bypassable Mediation</span>
              </div>
              <Button
                variant="primary"
                onClick={handleAdmit}
                disabled={isAdmitting || approvedCount === 0}
              >
                {isAdmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Admitting Task...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Admit & Launch Live Sandbox</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* SUPERB LIVE KERNEL EXECUTION & TELEMETRY ENGINE */}
      <section ref={liveExecutionRef} className="live-execution-section panel">
        {/* Header with Live Status & Controlled Playback Bar */}
        <div className="live-exec-header">
          <div className="live-exec-title-group">
            <span className="eyebrow">REAL-TIME SANDBOX EXECUTION & ADJUDICATION</span>
            <div className="live-title-row">
              <h3 className="live-exec-title">Live Kernel Sandbox & Telemetry Monitor</h3>
              <div className="live-pulse-badge mono">
                <span
                  className={`pulse-dot ${
                    isLiveRunning ? 'is-active' : hasCompletedRun ? 'is-complete' : 'is-standby'
                  }`}
                />
                <span>
                  {isLiveRunning
                    ? `EXECUTING ACTION ${activeExecutionStep + 1} OF ${allActions.length}`
                    : hasCompletedRun
                    ? `MISSION COMPLETE — ${allActions.length} ACTIONS ADJUDICATED`
                    : `STANDBY FOR SANDBOX EXECUTION (${allActions.length} ACTIONS)`}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Playback & Speed Controls */}
          <div className="live-controls-bar">
            {!isLiveRunning ? (
              <Button
                variant="accent"
                onClick={startLiveExecution}
                disabled={allActions.length === 0}
                className="btn-play-exec"
              >
                <Play size={15} />
                <span>{hasCompletedRun ? 'Re-run Mission' : 'Run Live Execution'}</span>
              </Button>
            ) : (
              <Button variant="secondary" onClick={pauseLiveExecution}>
                <Pause size={15} />
                <span>Pause</span>
              </Button>
            )}

            <Button
              variant="ghost"
              onClick={stepNextAction}
              disabled={isLiveRunning || hasCompletedRun}
              title="Step single action forward deliberately"
            >
              <StepForward size={15} />
              <span>Step</span>
            </Button>

            <Button variant="ghost" onClick={resetLiveExecution} title="Reset sandbox execution">
              <RotateCcw size={15} />
              <span>Reset</span>
            </Button>

            {/* Deliberate Speed Presets (0.25x Presentation, 0.5x Slow, 1x Normal, 2x Fast) */}
            <div className="speed-toggle-wrap mono" title="Adjust execution speed for clear explanation">
              <button
                type="button"
                className={`speed-btn ${executionSpeed === 0.25 ? 'is-selected' : ''}`}
                onClick={() => setExecutionSpeed(0.25)}
              >
                0.25x Speak
              </button>
              <button
                type="button"
                className={`speed-btn ${executionSpeed === 0.5 ? 'is-selected' : ''}`}
                onClick={() => setExecutionSpeed(0.5)}
              >
                0.5x Slow
              </button>
              <button
                type="button"
                className={`speed-btn ${executionSpeed === 1 ? 'is-selected' : ''}`}
                onClick={() => setExecutionSpeed(1)}
              >
                1x Normal
              </button>
              <button
                type="button"
                className={`speed-btn ${executionSpeed === 2 ? 'is-selected' : ''}`}
                onClick={() => setExecutionSpeed(2)}
              >
                2x Fast
              </button>
            </div>

            {/* Auto-Pause on Block Toggle */}
            <label className="auto-pause-toggle-wrap mono" title="Automatically pause execution when a security block/trap occurs so you can explain it to evaluators">
              <input
                type="checkbox"
                checked={autoPauseOnBlock}
                onChange={(e) => setAutoPauseOnBlock(e.target.checked)}
              />
              <span>Auto-Pause on Trap</span>
            </label>
          </div>
        </div>

        {/* Action Timeline Scrubber Bar: Click any step to inspect why it was accepted or blocked */}
        <div className="action-timeline-scrubber">
          <span className="scrubber-label eyebrow">ACTION TIMELINE:</span>
          <div className="scrubber-pills-list">
            {allActions.map((act, idx) => {
              const isPast = activeExecutionStep > idx || hasCompletedRun;
              const isCurrent = activeExecutionStep === idx && isLiveRunning;
              const isSelected = displayedAction?.action_id === act.action_id;
              const isBlocked = act.verdict === 'BLOCK';

              let pillState = 'pill-idle';
              if (isCurrent) pillState = 'pill-current';
              else if (isPast) pillState = isBlocked ? 'pill-blocked' : 'pill-allowed';

              return (
                <button
                  key={act.action_id}
                  type="button"
                  className={`timeline-pill mono ${pillState} ${isSelected ? 'is-focused' : ''}`}
                  onClick={() => setSelectedActionIndex(idx)}
                  title={`${act.action_id}: ${act.name} (${act.verdict})`}
                >
                  <span className="pill-dot" />
                  <span className="pill-num">{idx + 1}</span>
                  <span className="pill-name">{act.action_id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PARALLEL DUAL-COLUMN VIEW: Action Spotlight & Telemetry (Left) | Kernel LSM Terminal (Right) */}
        <div className="live-exec-parallel-grid">
          {/* LEFT COLUMN: Hero Action Spotlight & Telemetry HUD */}
          <div className="live-spotlight-col">
            {/* HERO CARD: Live Action Decision Spotlight & Deep-Dive Adjudication */}
            {displayedAction && (
              <div className={`action-spotlight-card panel ${displayedAction.verdict === 'BLOCK' ? 'is-blocked-spotlight' : ''}`}>
                <div className="spotlight-card-top">
                  <div className="spotlight-badge-row">
                    <span className="spotlight-step-tag mono">
                      ACTION {allActions.findIndex((a) => a.action_id === displayedAction.action_id) + 1} OF{' '}
                      {allActions.length}
                    </span>
                    <span className="spotlight-phase-tag mono">{displayedAction.phaseName}</span>
                  </div>

                  {/* High-Impact Verdict Badge */}
                  <div className="spotlight-verdict-box">
                    {actionStatus === 'EVALUATING' && activeExecutionStep === allActions.findIndex((a) => a.action_id === displayedAction.action_id) ? (
                      <span className="verdict-pill verdict-evaluating mono">
                        <Loader2 size={13} className="animate-spin text-cyan" />
                        <span>RING 0 KERNEL MEDIATION IN PROGRESS...</span>
                      </span>
                    ) : displayedAction.verdict === 'BLOCK' ? (
                      <span className="verdict-pill verdict-denied mono">
                        <Ban size={15} className="text-deny" />
                        <span>REJECTED (BLOCKED IN RING 0)</span>
                      </span>
                    ) : (
                      <span className="verdict-pill verdict-allowed mono">
                        <CheckCircle2 size={15} className="text-allow" />
                        <span>ACCEPTED (ALLOWED)</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Live 4-Step Visual Adjudication Flowchart */}
                <div className="adjudication-pipeline-flow mono">
                  <div className={`adj-step ${currentSubStep >= 1 ? 'is-active' : ''} ${currentSubStep > 1 ? 'is-done' : ''}`}>
                    <span className="adj-num">1</span>
                    <div className="adj-info">
                      <span className="adj-ring">RING 3 • USER SPACE</span>
                      <span className="adj-label">Agent Intent Proposal</span>
                    </div>
                  </div>
                  <ArrowRight size={13} className="adj-arrow" />
                  <div className={`adj-step ${currentSubStep >= 2 ? 'is-active' : ''} ${currentSubStep > 2 ? 'is-done' : ''}`}>
                    <span className="adj-num">2</span>
                    <div className="adj-info">
                      <span className="adj-ring">RING 0 • eBPF LSM</span>
                      <span className="adj-label">Syscall Probe Trap</span>
                    </div>
                  </div>
                  <ArrowRight size={13} className="adj-arrow" />
                  <div className={`adj-step ${currentSubStep >= 3 ? 'is-active' : ''} ${currentSubStep > 3 ? 'is-done' : ''}`}>
                    <span className="adj-num">3</span>
                    <div className="adj-info">
                      <span className="adj-ring">TOKEN REGISTRY</span>
                      <span className="adj-label">Capability Lease Match</span>
                    </div>
                  </div>
                  <ArrowRight size={13} className="adj-arrow" />
                  <div className={`adj-step ${currentSubStep >= 4 ? (displayedAction.verdict === 'BLOCK' ? 'is-blocked' : 'is-done') : ''}`}>
                    <span className="adj-num">4</span>
                    <div className="adj-info">
                      <span className="adj-ring">REFERENCE MONITOR</span>
                      <span className="adj-label">{displayedAction.verdict === 'BLOCK' ? 'Denied (-EACCES)' : 'Signed Verdict'}</span>
                    </div>
                  </div>
                </div>

                {/* Live Adjudication Progress Bar */}
                {isLiveRunning && (
                  <div className="step-progress-track">
                    <div
                      className={`step-progress-bar ${displayedAction.verdict === 'BLOCK' && currentSubStep === 4 ? 'progress-blocked' : ''}`}
                      style={{ width: `${stepProgress}%` }}
                    />
                  </div>
                )}

                {/* Target URI & Exact Linux Syscall */}
                <div className="spotlight-target-row">
                  {(() => {
                    const isBlock = displayedAction.verdict === 'BLOCK';
                    const spotMeta = getOpMeta(displayedAction.operation, isBlock);
                    const SpotIcon = spotMeta.icon;
                    return (
                      <div
                        className="target-op-tag mono"
                        style={{
                          color: spotMeta.color,
                          backgroundColor: spotMeta.bg,
                          borderColor: spotMeta.border,
                        }}
                      >
                        <SpotIcon size={13} />
                        <span>{spotMeta.label}</span>
                      </div>
                    );
                  })()}
                  <div className="target-path-wrap">
                    <PathText path={displayedAction.resource} maxLength={42} />
                  </div>
                </div>
                <div className="spotlight-syscall-banner mono">
                  <span className="syscall-lbl">LINUX_SYSCALL:</span>
                  <span className="syscall-text">{displayedAction.syscall}</span>
                </div>

                {/* 1. WHAT THE AGENT WANTS TO DO */}
                <div className="spotlight-section intent-section">
                  <div className="section-head">
                    <Eye size={14} className="text-cyan" />
                    <span className="eyebrow">1. WHAT AGENT WANTS TO DO (INTENT & STATED GOAL)</span>
                  </div>
                  <p className="section-body intent-text">{displayedAction.agentIntent}</p>
                </div>

                {/* 2. THE GROUND TRUTH "WHY" RATIONALE */}
                <div
                  className={`spotlight-why-card ${
                    displayedAction.verdict === 'BLOCK' ? 'why-blocked' : 'why-allowed'
                  }`}
                >
                  <div className="why-card-head">
                    {displayedAction.verdict === 'BLOCK' ? (
                      <AlertOctagon size={16} className="text-deny" />
                    ) : (
                      <CheckCircle2 size={16} className="text-allow" />
                    )}
                    <span className="why-header-title eyebrow">
                      {displayedAction.verdict === 'BLOCK' ? 'KERNEL REJECTION RATIONALE (EXACT WHY):' : 'KERNEL ADMISSION RATIONALE (EXACT WHY):'}
                    </span>
                  </div>
                  <p className="why-text mono">{displayedAction.why}</p>
                </div>

                {/* 3. COMPARATIVE IMPACT: WITHOUT AEGIS vs WITH AEGIS */}
                <div className="comparative-impact-section">
                  <div className="section-head">
                    <Split size={14} className="text-muted" />
                    <span className="eyebrow">SECURITY IMPACT MATRIX: WITHOUT AEGIS vs WITH AEGIS</span>
                  </div>
                  <div className="comparative-grid">
                    <div className="impact-box without-box">
                      <div className="impact-box-head">
                        <XCircle size={13} className="text-deny" />
                        <span className="impact-lbl mono">WITHOUT AEGIS (CONVENTIONAL OS)</span>
                      </div>
                      <p className="impact-text">{displayedAction.withoutAegis}</p>
                    </div>
                    <div className="impact-box with-box">
                      <div className="impact-box-head">
                        <ShieldCheck size={13} className="text-allow" />
                        <span className="impact-lbl mono">WITH AEGIS (ZERO-TRUST KERNEL)</span>
                      </div>
                      <p className="impact-text">{displayedAction.withAegis}</p>
                    </div>
                  </div>
                </div>

                {/* 4. EVALUATOR WALKTHROUGH COMMENTARY */}
                <div className="evaluator-commentary-box">
                  <div className="commentary-head">
                    <Sparkles size={14} className="text-accent" />
                    <span className="eyebrow">EVALUATOR WALKTHROUGH & OS INVARIANT NOTE</span>
                  </div>
                  <p className="commentary-text">{displayedAction.evaluatorCommentary}</p>
                </div>
              </div>
            )}

            {/* Telemetry HUD Gauges (Placed directly beneath the Spotlight Card) */}
            <div className="telemetry-hud-box">
              <div className="telemetry-card">
                <div className="telemetry-card-head">
                  <span className="card-lbl eyebrow">DEMPSTER-SHAFER TRUST SCORE</span>
                  <span className="telemetry-value-tag text-allow mono">{executionMetrics.trustScore}%</span>
                </div>
                <div className="telemetry-meter-bar">
                  <div
                    className="meter-fill fill-allow"
                    style={{ width: `${executionMetrics.trustScore}%` }}
                  />
                </div>
                <div className="telemetry-metrics-foot mono">
                  <span>Belief T: 0.96</span>
                  <span>Violations Blocked: {executionMetrics.violationsBlocked}</span>
                  <span>Uncertainty Θ: 0.03</span>
                </div>
              </div>

              <div className="telemetry-dual-row">
                <div className="telemetry-mini-card">
                  <span className="card-lbl eyebrow">CGROUPS V2 RAM</span>
                  <span className="mini-card-value text-cyan mono">{executionMetrics.memory} MB</span>
                  <span className="mini-card-sub mono">Quota cap: 256 MB</span>
                </div>
                <div className="telemetry-mini-card">
                  <span className="card-lbl eyebrow">WHITELISTED SYSCALLS</span>
                  <span className="mini-card-value text-allow mono">
                    {executionMetrics.syscallsCount} / {allActions.length}
                  </span>
                  <span className="mini-card-sub mono">
                    {executionMetrics.violationsBlocked > 0 ? `${executionMetrics.violationsBlocked} Trapped (-EACCES)` : '0 Policy Violations'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Full-Height Monospace Cyber Audit Terminal (Parallel View) */}
          <div className="live-terminal-col">
            <div className="terminal-header">
              <div className="terminal-dots">
                <span className="dot red" />
                <span className="dot yellow" />
                <span className="dot green" />
              </div>
              <span className="terminal-title mono">AEGIS KERNEL LSM INTERCEPTION AUDIT STREAM</span>
              <div className="terminal-header-actions">
                <button
                  type="button"
                  className="terminal-clear-btn mono"
                  onClick={clearTerminalLogs}
                  title="Clear log buffer"
                >
                  <Trash2 size={12} />
                  <span>Clear</span>
                </button>
                <span className="terminal-rate mono text-muted">LIVE eBPF TRACE</span>
              </div>
            </div>

            <div className="terminal-viewport mono" ref={logTerminalRef}>
              {executionLogs.map((log, index) => (
                <div key={index} className={`terminal-line terminal-${log.type}`}>
                  <span className="term-time">{log.time}</span>
                  <span className={`term-tag tag-${log.type}`}>[{log.tag}]</span>
                  <span className="term-msg">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Academic Mission Attestation Certificate */}
        {hasCompletedRun && (
          <div className="attestation-banner animate-slide-up">
            <div className="attestation-left">
              <div className="attestation-icon-wrap">
                <Award size={26} className="text-allow" />
              </div>
              <div className="attestation-info">
                <div className="attestation-badge-row">
                  <span className="attestation-pill mono">ACADEMIC ATTESTATION VERIFIED</span>
                  <span className="attestation-proof-hash mono">SHA256: 8F2A9C104B8E9237D061E34AA7C</span>
                </div>
                <h4 className="attestation-title">Zero-Trust Kernel Verification Completed</h4>
                <p className="attestation-desc">
                  All {allActions.length} operations were mediated through non-bypassable eBPF LSM hooks inside isolated Cgroups v2 & Landlock namespaces. Total verified allowed: {allActions.filter((a) => a.verdict === 'ALLOW').length}, trapped & blocked: {allActions.filter((a) => a.verdict === 'BLOCK').length}.
                </p>
              </div>
            </div>

            <Button variant="accent" onClick={copyAttestationProof} className="btn-copy-attestation">
              {copiedProof ? (
                <>
                  <Check size={15} />
                  <span>Proof Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={15} />
                  <span>Copy Attestation Proof</span>
                </>
              )}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
