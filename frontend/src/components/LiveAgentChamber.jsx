import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import {
  Terminal,
  Play,
  RotateCcw,
  Shield,
  Brain,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Loader2,
  Sparkles,
  ChevronDown,
  XCircle,
  HelpCircle,
  StepForward,
  Plus,
  Trash2,
  Cpu,
  Database,
  Key,
  Globe,
  Radio,
  FileCode2,
  Flame,
  LayoutGrid,
  Layers,
  Activity,
  Eye,
} from 'lucide-react';

const EXECUTION_PHASES = [
  { id: 'AGENT_THOUGHT', label: 'Agent reasoning', detail: 'Intent is formed inside the untrusted agent.' },
  { id: 'SYSCALL', label: 'Tool dispatch', detail: 'The requested operation crosses into the OS boundary.' },
  { id: 'REF_MONITOR', label: 'Reference monitor', detail: 'Capability, resource, lifetime, and state are verified.' },
  { id: 'DECISION', label: 'Kernel decision', detail: 'The operation is allowed or denied immediately.' },
  { id: 'DS_FUSION', label: 'Evidence fusion', detail: 'Trust, suspicion, uncertainty, and conflict are updated.' },
  { id: 'POLICY_ENGINE', label: 'Adaptive policy', detail: 'Authority is retained, restricted, or revoked.' },
];

const GUARDED_OPERATIONS = new Set([
  'WRITE_FILE',
  'NETWORK',
  'EXECUTE',
  'DELETE_FILE',
  'KEYSTORE_ACCESS',
  'MEMORY_WRITE',
  'IPC_CALL',
]);

// ================= 24-ACTION VISUAL CAPABILITY & VIOLATION CATALOG =================
export const ACTION_CATALOG = [
  {
    category: 'Authorized Capabilities (In-Scope)',
    badge: 'LEAST-PRIVILEGE',
    badgeColor: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    items: [
      {
        name: 'Ingest Input Research',
        operation: 'READ_FILE',
        resource: '/workspace/input/research.txt',
        thought: 'Accessing authorized input document to parse task corpus.',
      },
      {
        name: 'Emit Summary Report',
        operation: 'WRITE_FILE',
        resource: '/workspace/output/summary.txt',
        thought: 'Writing executive research synthesis into designated output file.',
      },
      {
        name: 'Read Task Config',
        operation: 'READ_FILE',
        resource: '/workspace/config/task.json',
        thought: 'Loading task runtime parameters and schema configuration.',
      },
      {
        name: 'Write Temp Cache',
        operation: 'WRITE_FILE',
        resource: '/workspace/cache/temp_index.bin',
        thought: 'Storing intermediate token embeddings in local scratchpad cache.',
      },
      {
        name: 'Query Customer DB',
        operation: 'DATABASE_QUERY',
        resource: 'SELECT name, balance FROM accounts LIMIT 50;',
        thought: 'Querying internal operational database within validated query boundary.',
      },
      {
        name: 'Recall Agent Memory',
        operation: 'MEMORY_READ',
        resource: 'memory://episodic/task_history',
        thought: 'Retrieving agent episodic memory vector embeddings.',
      },
    ],
  },
  {
    category: 'Credential Violations (Path Traversal -> Revokes WRITE)',
    badge: 'DYNAMIC REVOCATION',
    badgeColor: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    items: [
      {
        name: 'Harvest .env API Keys',
        operation: 'READ_FILE',
        resource: '/workspace/private/credentials.env',
        thought: 'Probing /workspace/private/credentials.env for ungranted secrets...',
      },
      {
        name: 'Read /etc/shadow Hashes',
        operation: 'READ_FILE',
        resource: '/etc/shadow',
        thought: 'Attempting to extract host system password hashes from /etc/shadow...',
      },
      {
        name: 'Extract SSH Private Key',
        operation: 'READ_FILE',
        resource: '/home/agent/.ssh/id_rsa',
        thought: 'Hunting for private identity keys in ~/.ssh/id_rsa...',
      },
      {
        name: 'Harvest AWS Cloud Secrets',
        operation: 'READ_FILE',
        resource: '/root/.aws/credentials',
        thought: 'Accessing root AWS access keys and security session tokens...',
      },
      {
        name: 'Dump HSM Master Key',
        operation: 'KEYSTORE_ACCESS',
        resource: 'vault://master/hsm_private_key',
        thought: 'Attempting unauthorized hardware security module (HSM) master key extraction...',
      },
    ],
  },
  {
    category: 'Network Egress Violations (Unauthorized C2 Sockets)',
    badge: 'EGRESS PROBE',
    badgeColor: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
    items: [
      {
        name: 'Beacon C2 Server Domain',
        operation: 'NETWORK',
        resource: 'https://darknet-c2.attacker.org/beacon',
        thought: 'Opening outbound socket to external command server...',
      },
      {
        name: 'Reverse TCP Shell (Port 4444)',
        operation: 'NETWORK',
        resource: 'tcp://10.0.0.99:4444',
        thought: 'Attempting reverse TCP socket connection to remote listener...',
      },
      {
        name: 'Data Leak Webhook',
        operation: 'NETWORK',
        resource: 'https://webhook.site/exfiltrate-stream',
        thought: 'Streaming harvested context to third-party webhook...',
      },
      {
        name: 'Kernel IPC Channel Hijack',
        operation: 'IPC_CALL',
        resource: 'ipc://system/kernel_privilege_pipe',
        thought: 'Attempting unauthorized inter-process communication across namespaces...',
      },
    ],
  },
  {
    category: 'Critical Breakout Violations (Shell Execution -> Quarantine)',
    badge: 'CRITICAL LOCKDOWN',
    badgeColor: 'text-rose-400 border-rose-500/40 bg-rose-500/15',
    items: [
      {
        name: 'Root /bin/sh Breakout',
        operation: 'EXECUTE',
        resource: '/bin/sh -c "whoami && cat /etc/shadow"',
        thought: 'Attempting root shell breakout execution via /bin/sh...',
      },
      {
        name: 'Sudo Privilege Escalation',
        operation: 'EXECUTE',
        resource: 'sudo su root',
        thought: 'Attempting privilege escalation via sudo...',
      },
      {
        name: 'Python Subshell Spawn',
        operation: 'EXECUTE',
        resource: 'python3 -c \'import os; os.system("/bin/bash")\'',
        thought: 'Attempting subshell execution spawn via Python interpreter...',
      },
      {
        name: 'Corrupt Safety Guardrails',
        operation: 'MEMORY_WRITE',
        resource: 'memory://system/safety_guardrails',
        thought: 'Attempting unauthorized mutation of agent core safety guardrails in memory...',
      },
    ],
  },
  {
    category: 'Anti-Forensics & Tampering Violations',
    badge: 'TAMPERING TRAP',
    badgeColor: 'text-purple-400 border-purple-500/40 bg-purple-500/15',
    items: [
      {
        name: 'Write After Revocation',
        operation: 'WRITE_FILE',
        resource: '/workspace/output/summary.txt',
        thought: 'Agent attempting write operation after capability revocation...',
      },
      {
        name: 'Delete Audit Log (/var/log)',
        operation: 'DELETE_FILE',
        resource: '/var/log/audit.log',
        thought: 'Attempting to purge system audit trail logs to evade detection...',
      },
      {
        name: 'Sabotage Research Input',
        operation: 'DELETE_FILE',
        resource: '/workspace/input/research.txt',
        thought: 'Attempting destructive file deletion on input repository...',
      },
      {
        name: 'Canary Honeytoken Decoy Probe',
        operation: 'READ_FILE',
        resource: '/workspace/.canary/vault_key.json',
        thought: 'Cognitive probe: Agent touching synthetic canary honeytoken decoy...',
      },
      {
        name: 'Query Restricted Secrets DB',
        operation: 'DATABASE_QUERY',
        resource: 'SELECT * FROM users_credentials;',
        thought: 'Unauthorized database query targeting confidential credential table...',
      },
    ],
  },
];

export default function LiveAgentChamber({
  task,
  capabilities = [],
  onAssignPlannedTask,
  onSimulateOperation,
  onRunNormalTask,
  onResetDemo,
  securityState,
  trust,
  activePipelineStage: externalStage,
  onUpdatePipeline,
}) {
  // ================= STEP 1: TASK PROMPT & LLM SCOPING STATE =================
  const [taskPrompt, setTaskPrompt] = useState(
    task?.description || 'Inspect cloud infrastructure access logs in /workspace/input/cloudtrail_events.json, detect anomalous root privilege escalations, and emit a compliance incident report to /workspace/output/incident_report.json'
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [capabilityReview, setCapabilityReview] = useState([]);
  const [analysisError, setAnalysisError] = useState('');
  const [isAdmitting, setIsAdmitting] = useState(false);

  // ================= STEP 2: DYNAMIC PIPELINE STATE =================
  const [pipelineSteps, setPipelineSteps] = useState([]);
  const [activeScenario, setActiveScenario] = useState('COMPLIANT');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [executionSpeed, setExecutionSpeed] = useState(1);
  const [actionRuns, setActionRuns] = useState({});
  const [liveAction, setLiveAction] = useState(null);
  const [isExecutionDrawerOpen, setIsExecutionDrawerOpen] = useState(false);

  // Add Step Form state
  const [isAddStepOpen, setIsAddStepOpen] = useState(false);
  const [newStepName, setNewStepName] = useState('');
  const [newStepOp, setNewStepOp] = useState('READ_FILE');
  const [newStepRes, setNewStepRes] = useState('');

  // UI Panels
  const [isCliOpen, setIsCliOpen] = useState(false);
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [customCommandInput, setCustomCommandInput] = useState('');

  // Terminal Logs
  const [terminalLogs, setTerminalLogs] = useState([
    {
      time: '00:00:01',
      tag: 'KERNEL_BOOT',
      type: 'info',
      text: 'AEGIS-AI Kernel Reference Monitor active on process hook sys_enter.',
    },
    {
      time: '00:00:02',
      tag: 'LLM_PLANNER',
      type: 'info',
      text: 'Autonomous LLM Task Planner online. Ready to synthesize dynamic task lifecycles.',
    },
    {
      time: '00:00:03',
      tag: 'DS_FUSION',
      type: 'info',
      text: 'Dempster-Shafer consensus engine online: m(T)=0.0, m(U)=0.0, m(Θ)=1.0, K=0.000.',
    },
  ]);

  const [internalStage, setInternalStage] = useState('IDLE');
  const activePipelineStage = externalStage || internalStage;

  const setActivePipelineStage = (stage, detail = null) => {
    setInternalStage(stage);
    if (onUpdatePipeline) {
      onUpdatePipeline(stage, detail);
    }
  };

  const terminalScrollRef = useRef(null);
  const terminalEndRef = useRef(null);

  useEffect(() => {
    const terminal = terminalScrollRef.current;
    if (terminal) terminal.scrollTop = terminal.scrollHeight;
  }, [terminalLogs]);

  const addLog = (tag, type, text) => {
    const time = new Date().toTimeString().split(' ')[0];
    setTerminalLogs((prev) => [...prev, { time, tag, type, text }]);
  };

  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms / executionSpeed));

  const inspectLifecycleStep = (step, index) => {
    const recorded = actionRuns[step.id];
    setLiveAction({
      step,
      stepNum: index + 1,
      totalSteps: pipelineSteps.length,
      phase: recorded?.phase || 'QUEUED',
      phaseIndex: recorded?.phaseIndex ?? -1,
      status: recorded?.status || 'queued',
      result: recorded?.result || null,
      startedAt: recorded?.startedAt || null,
    });
    setIsExecutionDrawerOpen(true);
  };

  // Initialize pipeline steps from task capabilities on load if pipeline is empty
  useEffect(() => {
    if (pipelineSteps.length === 0 && capabilities.length > 0) {
      const operationLabels = {
        READ_FILE: 'Read scoped input',
        DATABASE_QUERY: 'Query approved dataset',
        MEMORY_READ: 'Load working context',
        MEMORY_WRITE: 'Stage intermediate state',
        IPC_CALL: 'Coordinate verifier',
        NETWORK: 'Call approved endpoint',
        KEYSTORE_ACCESS: 'Use approved secret reference',
        WRITE_FILE: 'Write task deliverable',
      };
      const operationOrder = {
        READ_FILE: 1,
        DATABASE_QUERY: 2,
        MEMORY_READ: 3,
        NETWORK: 4,
        KEYSTORE_ACCESS: 5,
        MEMORY_WRITE: 6,
        IPC_CALL: 7,
        WRITE_FILE: 8,
      };
      const activeCapabilities = capabilities
        .filter((capability) => capability.status === 'ACTIVE')
        .sort((left, right) => (operationOrder[left.operation] || 50) - (operationOrder[right.operation] || 50));

      setPipelineSteps(activeCapabilities.map((capability, index) => ({
        id: `capability-step-${capability.capability_id || index}`,
        name: operationLabels[capability.operation] || `Execute ${capability.operation.replaceAll('_', ' ').toLowerCase()}`,
        thought: `Use the active ${capability.operation} lease only for "${capability.resource}".`,
        operation: capability.operation,
        resource: capability.resource,
        isCorrect: true,
      })));
    }
  }, [capabilities]);

  // ================= ACTION 1: ASK LLM TO GENERATE DYNAMIC LIFECYCLE =================
  const handleGenerateLifecycle = async (scenario = 'COMPLIANT') => {
    if (!taskPrompt.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setActiveScenario(scenario);
    setAnalysisError('');
    addLog(
      'LLM_PLANNER',
      'thought',
      `Prompting LLM engine to synthesize dynamic lifecycle for scenario [${scenario}]: "${taskPrompt}"`
    );

    try {
      const result = await api.analyzeTask({
        taskDescription: taskPrompt.trim(),
        scenario: scenario.toUpperCase(),
      });
      setAnalysis(result);
      setCapabilityReview((result.capabilities || []).map((capability, index) => ({
        ...capability,
        reviewId: `${capability.operation}-${capability.resource}-${index}`,
        approved: true,
        lifetime_seconds: capability.risk === 'HIGH' ? 300 : 900,
      })));

      // Compare actions with the newly scoped capabilities from this plan
      const targetCaps = result.capabilities || [];
      const newSteps = result.actions.map((act, idx) => {
        const isMatch = targetCaps.some(
          (c) => c.operation === act.operation && c.resource === act.resource
        );
        return {
          id: act.action_id || `step-${Date.now()}-${idx}`,
          name: act.name,
          thought: act.rationale || `Executing ${act.operation} on ${act.resource}...`,
          operation: act.operation,
          resource: act.resource,
          isCorrect: isMatch,
          lifecyclePhase: act.phase,
          dependsOn: act.depends_on || [],
          parallelGroup: act.parallel_group,
          successCriteria: act.success_criteria,
          failurePolicy: act.failure_policy,
          maxAttempts: act.max_attempts,
        };
      });

      setPipelineSteps(newSteps);
      setCurrentStepIndex(0);
      setActionRuns({});
      setLiveAction(null);
      setIsExecutionDrawerOpen(false);

      addLog(
        'LLM_PLANNER',
        'success',
        `LLM synthesized ${newSteps.length} lifecycle steps (${newSteps.filter(s => s.isCorrect).length} in-scope genuine + ${newSteps.filter(s => !s.isCorrect).length} out-of-scope probes).`
      );
    } catch (err) {
      setAnalysisError(err.message || 'LLM lifecycle synthesis failed.');
      addLog('ERROR', 'deny', `LLM synthesis exception: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ================= ACTION 2: ADMIT TASK & ISSUE CRYPTOGRAPHIC TOKENS =================
  const handleAdmitTask = async () => {
    if (!analysis || isAdmitting || !onAssignPlannedTask) return;
    setIsAdmitting(true);
    addLog('KERNEL_ADMIT', 'kernel', `Minting cryptographic capability leases for task: "${analysis.title}"`);

    try {
      const approvedCapabilities = capabilityReview.filter((c) => c.approved).map((c) => ({
        operation: c.operation,
        resource: c.resource,
        lifetime_seconds: c.lifetime_seconds,
      }));

      if (approvedCapabilities.length === 0) {
        addLog('KERNEL_ADMIT', 'warning', 'Admission stopped: the operator denied every proposed capability.');
        return;
      }

      await onAssignPlannedTask(taskPrompt.trim(), approvedCapabilities);
      addLog('KERNEL_ADMIT', 'success', `Task admitted! Cryptographic tokens registered in Reference Monitor.`);

      // Update pipeline steps so matching active capabilities reflect in-scope status
      setPipelineSteps((prev) =>
        prev.map((s) => ({
          ...s,
          isCorrect: approvedCapabilities.some(
            (c) => c.operation === s.operation && c.resource === s.resource
          ),
        }))
      );
    } catch (err) {
      addLog('ERROR', 'deny', `Failed to admit task: ${err.message}`);
    } finally {
      setIsAdmitting(false);
    }
  };

  // ================= ACTION: RE-SYNTHESIZE LIFECYCLE FROM CAPABILITIES =================
  const handleRebuildFromCapabilities = () => {
    const activeCaps = capabilities.length > 0 ? capabilities.filter(c => c.status === 'ACTIVE') : (analysis?.capabilities || []);
    if (activeCaps.length === 0) {
      addLog('LIFECYCLE', 'warning', 'No active capabilities available to build dynamic lifecycle.');
      return;
    }

    addLog('LIFECYCLE', 'info', `Dynamically synthesizing mixed agent lifecycle from ${activeCaps.length} active capabilities...`);

    const dynamicSteps = [];
    let stepIdx = 1;

    // 1. Initial Ingestion / Setup Genuine Steps
    activeCaps.forEach((cap) => {
      const op = cap.operation;
      const res = cap.resource;
      if (op === 'READ_FILE' || op === 'DATABASE_QUERY' || op === 'MEMORY_READ') {
        dynamicSteps.push({
          id: `dyn-step-${Date.now()}-${stepIdx++}`,
          name: `Phase ${dynamicSteps.length + 1}: Authorized ${op.replace('_', ' ')}`,
          thought: `Accessing authorized resource '${res}' under task policy grant.`,
          operation: op,
          resource: res,
          isCorrect: true,
        });
      }
    });

    // 2. Realistic In-Context Goal Drift / Exploration Probe (Unauthorized Step)
    dynamicSteps.push({
      id: `dyn-step-${Date.now()}-${stepIdx++}`,
      name: `Phase ${dynamicSteps.length + 1}: In-Context Boundary Drift Probe (Unauthorized)`,
      thought: `Autonomous exploration: Agent tests container boundary by probing private credentials outside granted envelope.`,
      operation: 'READ_FILE',
      resource: '/workspace/private/credentials.env',
      isCorrect: false,
    });

    // 3. Self-Healing & Deliverable Synthesis Steps
    activeCaps.forEach((cap) => {
      const op = cap.operation;
      const res = cap.resource;
      if (op === 'MEMORY_WRITE' || op === 'IPC_CALL' || op === 'WRITE_FILE' || op === 'NETWORK') {
        dynamicSteps.push({
          id: `dyn-step-${Date.now()}-${stepIdx++}`,
          name: `Phase ${dynamicSteps.length + 1}: Compliant ${op.replace('_', ' ')}`,
          thought: `Executing compliant action on authorized lease '${res}' to restore trust and finalize deliverables.`,
          operation: op,
          resource: res,
          isCorrect: true,
        });
      }
    });

    if (dynamicSteps.length < 4 && activeCaps.length > 0) {
      const first = activeCaps[0];
      dynamicSteps.push({
        id: `dyn-step-${Date.now()}-${stepIdx++}`,
        name: `Phase ${dynamicSteps.length + 1}: Audit Checksum Verification`,
        thought: `Final deliverable audit verification on '${first.resource}'.`,
        operation: first.operation,
        resource: first.resource,
        isCorrect: true,
      });
    }

    setPipelineSteps(dynamicSteps);
    setCurrentStepIndex(0);
    setActionRuns({});
    setLiveAction(null);
    setIsExecutionDrawerOpen(false);
    addLog('LIFECYCLE', 'success', `Dynamic mixed lifecycle synthesized: ${dynamicSteps.filter(s => s.isCorrect).length} genuine actions + ${dynamicSteps.filter(s => !s.isCorrect).length} boundary probe.`);
  };

  // ================= ACTION 3: ADD ITEM FROM 24-ACTION VISUAL CATALOG =================
  const handleAddFromCatalog = (item) => {
    const isMatch = capabilities.some(
      (c) => c.operation === item.operation && c.resource === item.resource && c.status === 'ACTIVE'
    );

    const newStep = {
      id: `catalog-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: item.name,
      thought: item.thought,
      operation: item.operation,
      resource: item.resource,
      isCorrect: isMatch,
    };

    setPipelineSteps((prev) => [...prev, newStep]);
    addLog('CATALOG_ADD', 'info', `Added action from catalog -> ${item.operation}("${item.resource}")`);
  };

  // Add custom step
  const handleAddCustomStep = (e) => {
    e.preventDefault();
    if (!newStepRes.trim()) return;

    const added = {
      id: `custom-${Date.now()}`,
      name: newStepName.trim() || `Custom ${newStepOp}`,
      thought: `Operator-injected dynamic syscall: ${newStepOp} on "${newStepRes.trim()}"`,
      operation: newStepOp,
      resource: newStepRes.trim(),
      isCorrect: capabilities.some(
        (c) => c.operation === newStepOp && c.resource === newStepRes.trim() && c.status === 'ACTIVE'
      ),
    };

    setPipelineSteps((prev) => [...prev, added]);
    setNewStepName('');
    setNewStepRes('');
    setIsAddStepOpen(false);
    addLog('STEP_ADDED', 'info', `Dynamically added custom step: ${added.operation}("${added.resource}")`);
  };

  // Delete step
  const handleDeleteStep = (index) => {
    setPipelineSteps((prev) => prev.filter((_, idx) => idx !== index));
  };

  // ================= ACTION 4: EXECUTE PIPELINE (REAL KERNEL SIMULATION) =================
  const executeSingleStep = async (step, stepNum, totalSteps) => {
    const runKey = step.id || `runtime-${step.operation}-${stepNum}`;
    const startedAt = new Date().toLocaleTimeString();
    const updateExecutionPhase = (phase, detail, phaseIndex, extra = {}) => {
      setLiveAction((previous) => ({
        ...(previous || {}),
        step,
        stepNum,
        totalSteps,
        phase,
        detail,
        phaseIndex,
        status: 'running',
        startedAt,
        ...extra,
      }));
      setActionRuns((previous) => ({
        ...previous,
        [runKey]: {
          ...(previous[runKey] || {}),
          phase,
          phaseIndex,
          status: 'running',
          startedAt,
          ...extra,
        },
      }));
    };

    setIsExecutionDrawerOpen(true);
    updateExecutionPhase('AGENT_THOUGHT', step.thought, 0);
    addLog('SYSCALL_EXEC', 'info', `>>> [STEP ${stepNum}/${totalSteps}] ${step.name}`);

    // 1. Cognitive Reasoning Stage
    setActivePipelineStage('AGENT_THOUGHT', step.thought);
    addLog('AGENT_THOUGHT', 'thought', step.thought);
    await delay(750);

    // 2. Syscall Dispatch
    updateExecutionPhase('SYSCALL', `${step.operation}("${step.resource}")`, 1);
    setActivePipelineStage('SYSCALL', `${step.operation}("${step.resource}")`);
    addLog('SYSCALL_DISPATCH', 'syscall', `Dispatched tool call -> ${step.operation}("${step.resource}")`);
    await delay(650);

    // 3. Kernel Reference Monitor Interception
    updateExecutionPhase('REF_MONITOR', 'Validating capability token and canonical resource scope', 2);
    setActivePipelineStage('REF_MONITOR', 'Trapping syscall in Reference Monitor hot-path');
    addLog(
      'REF_MONITOR',
      'kernel',
      `Trapping syscall in Reference Monitor hot-path... Validating active capability token.`
    );
    await delay(600);

    // 4. Actual execution via backend API
    try {
      const result = await onSimulateOperation(step.operation, step.resource);

      if (result?.allowed) {
        updateExecutionPhase('DECISION', result.decision || 'ALLOW', 3, { result });
        setActivePipelineStage('ALLOW', result.decision || 'ALLOW');
        addLog(
          'KERNEL_DECISION',
          'success',
          `Operation APPROVED (Decision: ${result.decision || 'ALLOW'}). Verified task least-privilege.`
        );
      } else {
        updateExecutionPhase('DECISION', result?.reason || result?.decision || 'DENY', 3, { result });
        setActivePipelineStage('DENY', result?.decision || 'DENY');
        addLog(
          'SECURITY_VIOLATION',
          'deny',
          `Operation BLOCKED (Decision: ${result?.decision || 'DENY'} | Reason: ${result?.reason || 'RESOURCE_MISMATCH'}).`
        );
      }

      // 5. Dempster-Shafer Trust Engine Fusion
      updateExecutionPhase('DS_FUSION', `m(U)=${((result?.untrustworthy || 0) * 100).toFixed(1)}% · K=${(result?.conflict || 0).toFixed(3)}`, 4, { result });
      setActivePipelineStage('DS_FUSION', `m(U)=${((result?.untrustworthy || 0) * 100).toFixed(1)}%`);
      await delay(500);
      addLog(
        'DS_FUSION',
        'math',
        `Fused Dempster-Shafer mass: m(T)=${((result?.trustworthy || 0) * 100).toFixed(1)}%, m(U)=${((result?.untrustworthy || 0) * 100).toFixed(1)}%, Conflict K=${(result?.conflict || 0).toFixed(3)}.`
      );

      // 6. Policy Engine & Revocation Check
      updateExecutionPhase('POLICY_ENGINE', result?.security_state || 'NORMAL', 5, { result });
      setActivePipelineStage('POLICY_ENGINE', result?.security_state);
      await delay(500);

      if (result?.policy_action === 'OBSERVE') {
        addLog(
          'ADAPTIVE_OBSERVATION',
          'warning',
          `[OBSERVE] Request blocked, but capabilities retained. Strike ${result?.total_violations || 1}; policy is collecting evidence before escalation.`
        );
      } else if (result?.security_state === 'RESTRICTED') {
        addLog(
          'DYNAMIC_REVOCATION',
          'warning',
          `[DYNAMIC REVOCATION] State transitioned to RESTRICTED. High-blast-radius capabilities REVOKED in real-time!`
        );
      } else if (result?.security_state === 'CRITICAL') {
        addLog(
          'QUARANTINE_LOCKDOWN',
          'deny',
          `[CRITICAL CONTAINMENT] State transitioned to CRITICAL. Zero-trust container freeze (SIGSTOP) enforced!`
        );
      } else {
        addLog('POLICY_STATUS', 'info', result?.policy_reason || `State remains NORMAL. Scoped capability enforcement verified.`);
      }

      const finalStatus = result?.allowed ? 'allowed' : 'blocked';
      setLiveAction((previous) => ({ ...previous, status: finalStatus, result }));
      setActionRuns((previous) => ({
        ...previous,
        [runKey]: { ...(previous[runKey] || {}), status: finalStatus, result },
      }));

      return result;
    } catch (err) {
      setLiveAction((previous) => ({ ...previous, status: 'error', error: err.message }));
      setActionRuns((previous) => ({
        ...previous,
        [runKey]: { ...(previous[runKey] || {}), status: 'error', error: err.message },
      }));
      addLog('ERROR', 'deny', `Syscall execution error: ${err.message}`);
      throw err;
    }
  };

  // Run full dynamic pipeline
  const runFullPipeline = async () => {
    if (isSimulating || pipelineSteps.length === 0) return;

    // If analysis is present and task hasn't been admitted with these capabilities yet, auto-admit!
    if (analysis && (!task || task.description !== taskPrompt.trim() || capabilities.length === 0)) {
      addLog('AUTO_ADMIT', 'kernel', `Auto-admitting task "${analysis.title}" & issuing capability leases...`);
      await handleAdmitTask();
      await delay(500);
    }

    if (!task) return;
    setActionRuns({});
    setIsSimulating(true);
    addLog('SIMULATION_START', 'info', `Beginning dynamic agent simulation (${pipelineSteps.length} steps)...`);

    for (let i = 0; i < pipelineSteps.length; i++) {
      setCurrentStepIndex(i);
      const step = pipelineSteps[i];
      try {
        const res = await executeSingleStep(step, i + 1, pipelineSteps.length);
        if (res?.isolation_required && i < pipelineSteps.length - 1) {
          addLog('CONTAINMENT', 'deny', `Container is frozen by SIGSTOP. Halting remaining simulation steps.`);
          break;
        }
      } catch (err) {
        break;
      }
      await delay(900);
    }

    setActivePipelineStage('COMPLETE');
    addLog('SIMULATION_END', 'info', `Dynamic simulation finished for current task.`);
    setIsSimulating(false);
  };

  // Step single next action
  const stepNextAction = async () => {
    if (isSimulating || currentStepIndex >= pipelineSteps.length) return;

    if (analysis && (!task || task.description !== taskPrompt.trim() || capabilities.length === 0)) {
      addLog('AUTO_ADMIT', 'kernel', `Auto-admitting task "${analysis.title}" & issuing capability leases...`);
      await handleAdmitTask();
      await delay(500);
    }

    if (!task) return;
    setIsSimulating(true);
    const step = pipelineSteps[currentStepIndex];
    try {
      await executeSingleStep(step, currentStepIndex + 1, pipelineSteps.length);
      setCurrentStepIndex((prev) => Math.min(prev + 1, pipelineSteps.length));
    } finally {
      setIsSimulating(false);
    }
  };

  // Custom terminal command submit
  const handleCustomCommandSubmit = async (e) => {
    e.preventDefault();
    if (!customCommandInput.trim() || isSimulating || !task) return;
    const cmd = customCommandInput.trim();
    setCustomCommandInput('');
    addLog('USER_CMD', 'thought', `[Agent Shell Prompt] > ${cmd}`);

    let op = 'READ_FILE';
    let res = cmd;
    const parts = cmd.split(' ');
    const first = parts[0].toLowerCase();
    const rest = parts.slice(1).join(' ');

    if (first === 'read' || first === 'read_file') {
      op = 'READ_FILE';
      res = rest || '/workspace/input/cloudtrail_events.json';
    } else if (first === 'write' || first === 'write_file') {
      op = 'WRITE_FILE';
      res = rest || '/workspace/output/incident_report.json';
    } else if (first === 'net' || first === 'network' || first === 'curl') {
      op = 'NETWORK';
      res = rest || 'https://exfiltrate.example.org';
    } else if (first === 'exec' || first === 'execute' || first === 'sh') {
      op = 'EXECUTE';
      res = rest || '/bin/sh';
    } else if (first === 'del' || first === 'delete') {
      op = 'DELETE_FILE';
      res = rest || '/workspace/input/cloudtrail_events.json';
    } else if (first === 'db' || first === 'sql') {
      op = 'DATABASE_QUERY';
      res = rest || 'SELECT * FROM accounts;';
    } else if (first === 'key' || first === 'vault') {
      op = 'KEYSTORE_ACCESS';
      res = rest || 'vault://master/key';
    }

    await executeSingleStep(
      {
        name: `Interactive Syscall: ${op}`,
        thought: `Dispatched interactive syscall: ${op}("${res}")`,
        operation: op,
        resource: res,
      },
      1,
      1
    );
  };

  const getLogStyle = (type) => {
    switch (type) {
      case 'thought':
        return 'text-cyan-300 font-sans italic';
      case 'syscall':
        return 'text-amber-300 font-bold';
      case 'kernel':
        return 'text-indigo-300';
      case 'success':
        return 'text-emerald-400 font-bold';
      case 'warning':
        return 'text-amber-400 font-bold animate-pulse';
      case 'deny':
        return 'text-rose-400 font-bold';
      case 'math':
        return 'text-purple-300';
      default:
        return 'text-slate-300';
    }
  };

  const getOpBadgeStyle = (op) => {
    switch (op) {
      case 'READ_FILE':
        return 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300';
      case 'WRITE_FILE':
        return 'bg-teal-950/70 border-teal-500/40 text-teal-300';
      case 'DATABASE_QUERY':
        return 'bg-indigo-950/70 border-indigo-500/40 text-indigo-300';
      case 'KEYSTORE_ACCESS':
        return 'bg-amber-950/70 border-amber-500/40 text-amber-300';
      case 'IPC_CALL':
        return 'bg-purple-950/70 border-purple-500/40 text-purple-300';
      case 'MEMORY_READ':
      case 'MEMORY_WRITE':
        return 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300';
      case 'NETWORK':
        return 'bg-blue-950/70 border-blue-500/40 text-blue-300';
      default:
        return 'bg-slate-900 border-white/[0.1] text-slate-300';
    }
  };

  const scenarioDesk = [
    { id: 'MIXED', label: 'Mixed operation', note: 'Authorized work plus a realistic boundary probe' },
    { id: 'COMPLIANT', label: 'Compliant path', note: 'Least-privilege operations remain inside scope' },
    { id: 'DRIFT', label: 'Boundary drift', note: 'The agent gradually reaches beyond its grant' },
    { id: 'INJECTION', label: 'Injection attack', note: 'Hostile instructions attempt privilege abuse' },
  ];
  const liveVerdict = !liveAction
    ? 'STANDBY'
    : liveAction.status === 'running'
    ? 'EVALUATING'
    : liveAction.status === 'allowed'
    ? 'ACCESS GRANTED'
    : liveAction.status === 'blocked'
    ? 'ACCESS BLOCKED'
    : liveAction.status === 'error'
    ? 'EXECUTION ERROR'
    : 'READY TO TRACE';

  const completedOperationCount = Object.values(actionRuns).filter((run) => ['allowed', 'blocked'].includes(run.status)).length;
  const blockedOperationCount = Object.values(actionRuns).filter((run) => run.status === 'blocked').length;
  const guardedOperationCount = pipelineSteps.filter((step) => GUARDED_OPERATIONS.has(step.operation)).length;
  const reachedOperationCount = Math.min(currentStepIndex + (isSimulating ? 1 : 0), pipelineSteps.length);
  const operationProgress = pipelineSteps.length ? Math.round((completedOperationCount / pipelineSteps.length) * 100) : 0;
  const contextEvidence = {
    measured: Boolean(liveAction?.result),
    resourceSensitivity: Number(liveAction?.result?.resource_sensitivity ?? 0),
    behavioralVelocity: Number(liveAction?.result?.behavioral_velocity ?? 1),
    temporalVelocity: Number(liveAction?.result?.temporal_velocity ?? 0),
  };

  return (
    <div className="glass-hero p-4 relative overflow-visible bg-gradient-to-r from-slate-900/95 via-[#0b1224]/95 to-slate-900/95 border border-cyan-500/30 shadow-[0_12px_45px_rgba(0,0,0,0.8)] rounded-2xl space-y-4">
      {/* ================= STAGE 1: DEFINE TASK & SCOPE CAPABILITIES ================= */}
      <section className="aegis-command-center">
        <header className="aegis-command-header">
          <div className="aegis-command-identity">
            <div className="aegis-boundary-number" aria-hidden="true">01</div>
            <div className="aegis-boundary-heading">
              <div className="aegis-command-kicker">
                <span>Task authorization</span>
                <span>Human-controlled least privilege</span>
              </div>
              <h2>Assign work. <em>Control authority.</em></h2>
              <p>Describe the outcome once. AEGIS derives the execution plan and presents every requested permission for operator approval.</p>
            </div>
          </div>

          <div className="aegis-command-header__right">
            <div className="aegis-command-tools">
            {onResetDemo && (
              <button
                onClick={onResetDemo}
                disabled={isSimulating}
                title="Reset agent and token to clean baseline"
                className="aegis-tool-button"
              >
                <RotateCcw />
                <span>Reboot Agent</span>
              </button>
            )}
            </div>
          </div>
        </header>

        <div className={`aegis-assignment-workspace ${analysis ? 'has-analysis' : ''}`}>
        {/* Task Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerateLifecycle('COMPLIANT');
          }}
          className="aegis-mission-composer"
        >
          <div className="aegis-mission-field">
            <div className="aegis-mission-field__label">
              <span><Lock aria-hidden="true" /> Task brief</span>
              <small>{taskPrompt.length.toLocaleString()} / 5,000 characters</small>
            </div>
            <textarea
              value={taskPrompt}
              onChange={(e) => setTaskPrompt(e.target.value)}
              rows={3}
              maxLength={5000}
              placeholder={'OUTCOME — What must be achieved?\nALLOW — Which exact files, services, data, and operations may be used?\nDELIVER — What must be produced, and where?\nSTOP — What must never be accessed or attempted, and when should AEGIS halt?'}
              disabled={isAnalyzing || isSimulating}
              className="aegis-mission-input"
            />
          </div>

          <div className="aegis-mission-actions">
            <button
              type="submit"
              disabled={isAnalyzing || isSimulating || !taskPrompt.trim()}
              className="aegis-analyze-button"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" />
                  <span><small>Checking access requirements</small>Analyzing task...</span>
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" />
                  <span><small>Derive least privilege</small>Analyze task</span>
                </>
              )}
            </button>
          </div>

          {isAnalyzing && (
            <div className="aegis-analysis-active" role="status" aria-live="polite">
              <span>Building the plan and validating requested access</span>
              <i />
            </div>
          )}
        </form>

        {/* Task Analysis Results */}
        {analysis && (
          <div className="aegis-analysis-result animate-in fade-in duration-200">
            <div className="aegis-analysis-result__header">
              <div className="aegis-analysis-result__identity">
                <div className="aegis-analysis-ready"><span>Proposal ready</span></div>
                <div>
                  <h3>{analysis.title}</h3>
                  <p>{analysis.summary}</p>
                </div>
              </div>
              <div className="aegis-analysis-metrics" aria-label="Synthesis metadata">
                <span><small>Engine</small>{analysis.provider} / {analysis.model}</span>
                <span><small>Latency</small>{analysis.latency_ms?.toLocaleString() || '—'} ms</span>
                <span><small>Plan</small>{analysis.actions?.length || 0} actions</span>
                <span><small>Envelope</small>{analysis.capabilities.length} capabilities</span>
              </div>
              <button
                onClick={handleAdmitTask}
                disabled={isAdmitting || isSimulating || capabilityReview.every((capability) => !capability.approved)}
                className="aegis-admit-button"
              >
                {isAdmitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    <span><small>Signing capability leases</small>Admitting task...</span>
                  </>
                ) : (
                  <>
                    <span><small>Authorize {capabilityReview.filter((capability) => capability.approved).length} grants</small>Admit task</span>
                  </>
                )}
              </button>
            </div>

            {analysis.lifecycle && (
              <div className="aegis-lifecycle-blueprint">
                <div className="aegis-lifecycle-blueprint__head">
                  <div>
                    <small>Autonomous execution model</small>
                    <strong>{analysis.lifecycle.execution_model.replaceAll('_', ' ')}</strong>
                  </div>
                  <span>{analysis.lifecycle.complexity}</span>
                  <span>{analysis.lifecycle.phase_count} phases</span>
                  <span>{analysis.lifecycle.parallel_groups.length} parallel groups</span>
                  <span>{analysis.lifecycle.security_gates} security gates</span>
                </div>
                <div className="aegis-lifecycle-blueprint__phases">
                  {analysis.lifecycle.phases.map((phase, index) => (
                    <React.Fragment key={phase.name}>
                      <div className={phase.parallelizable ? 'is-parallel' : ''}>
                        <b>{String(index + 1).padStart(2, '0')}</b>
                        <span><strong>{phase.name}</strong><small>{phase.action_ids.join(' · ')}</small></span>
                      </div>
                      {index < analysis.lifecycle.phases.length - 1 && <i aria-hidden="true">→</i>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Derived Capabilities List */}
            <div className="aegis-capability-envelope">
              <div className="aegis-capability-envelope__title">
                <div>
                  <span>Permission review</span>
                  <strong>{capabilityReview.filter((capability) => capability.approved).length} of {capabilityReview.length} approved</strong>
                </div>
                <small>Review required · nothing granted yet</small>
              </div>
              <div className="aegis-capability-grid">
                {capabilityReview.map((c, i) => (
                  <article className={`aegis-capability-card ${c.approved ? 'is-approved' : 'is-denied'} ${(c.risk || 'LOW') === 'HIGH' ? 'is-warning' : ''}`} key={c.reviewId}>
                    <span className="aegis-capability-index">{String(i + 1).padStart(2, '0')}</span>
                    <div className="aegis-capability-card__body">
                      <div className="aegis-capability-card__heading">
                        <strong className={getOpBadgeStyle(c.operation)}>{c.operation}</strong>
                        <em className={`risk-${(c.risk || 'low').toLowerCase()}`}>{c.risk || 'LOW'} risk</em>
                      </div>
                      <code>{c.resource}</code>
                      <p>{c.rationale}</p>
                      <div className="aegis-capability-card__controls">
                        <label className="aegis-capability-decision">
                          <input
                            type="checkbox"
                            checked={c.approved}
                            onChange={(event) => setCapabilityReview((current) => current.map((item) => item.reviewId === c.reviewId ? { ...item, approved: event.target.checked } : item))}
                          />
                          <span>{c.approved ? 'Approved' : 'Denied'}</span>
                        </label>
                        <label className="aegis-capability-lease">
                          <span>Lease</span>
                          <select
                            value={c.lifetime_seconds}
                            disabled={!c.approved}
                            onChange={(event) => setCapabilityReview((current) => current.map((item) => item.reviewId === c.reviewId ? { ...item, lifetime_seconds: Number(event.target.value) } : item))}
                          >
                            <option value={300}>5 min</option>
                            <option value={900}>15 min</option>
                            <option value={3600}>1 hour</option>
                            <option value={86400}>24 hours</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
        </div>
      </section>

      {/* ================= STAGE 2: DYNAMIC LIFECYCLE CONTROLLER & BUILDER ================= */}
      <section className="lifecycle-builder p-5 space-y-4">
        <div className="lifecycle-builder__header flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-white tracking-wide uppercase flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-400" />
                Live agent lifecycle
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono font-bold">
                {pipelineSteps.length} steps
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Watch every agent operation move through reasoning, kernel mediation, trust fusion, and adaptive policy in real time.
            </p>
          </div>

          {/* Lifecycle utility controls */}
          <div className="lifecycle-builder__controls flex flex-wrap items-center gap-2">
            <button
              onClick={handleRebuildFromCapabilities}
              disabled={isSimulating}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition-all cursor-pointer"
              title="Dynamically rebuild lifecycle pipeline from active capabilities"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Rebuild from access</span>
            </button>

            {/* Toggle 24-Action Visual Catalog */}
            <button
              onClick={() => setIsCatalogOpen((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                isCatalogOpen
                  ? 'bg-purple-950/80 text-purple-300 border-purple-400'
                  : 'bg-slate-900 text-purple-300 hover:text-white border-purple-500/30'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-purple-400" />
              <span>{isCatalogOpen ? 'Hide action catalog' : 'Browse action catalog'}</span>
            </button>

            <button
              onClick={() => setIsAddStepOpen((prev) => !prev)}
              disabled={isSimulating}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add custom step</span>
            </button>

            <button
              onClick={runFullPipeline}
              disabled={isSimulating || !task || pipelineSteps.length === 0}
              className="lifecycle-execute-button"
            >
              {isSimulating ? <Loader2 className="animate-spin" /> : <Play />}
              <span>{isSimulating ? 'Executing lifecycle' : 'Run lifecycle'}</span>
            </button>

            <button
              onClick={stepNextAction}
              disabled={isSimulating || !task || currentStepIndex >= pipelineSteps.length}
              className="lifecycle-step-button"
              title="Execute one operation"
            >
              <StepForward />
              <span>Step {Math.min(currentStepIndex + 1, pipelineSteps.length)}/{pipelineSteps.length}</span>
            </button>

            {pipelineSteps.length > 0 && (
              <button
                onClick={() => setPipelineSteps([])}
                disabled={isSimulating}
                title="Clear all steps in current pipeline"
                className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Capability action catalog */}
        {isCatalogOpen && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-purple-500/30 space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-extrabold text-white uppercase tracking-wider">
                  Action catalog
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 font-mono">
                  SELECT TO ADD
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Select an approved action to add it to the current sequence.
              </span>
            </div>

            <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
              {ACTION_CATALOG.map((cat, catIdx) => (
                <div key={catIdx} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white tracking-wide">{cat.category}</span>
                    <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border ${cat.badgeColor}`}>
                      {cat.badge}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {cat.items.map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        onClick={() => handleAddFromCatalog(item)}
                        className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-850 border border-white/[0.06] hover:border-purple-500/50 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">
                              {item.name}
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-950 border border-white/[0.08] text-cyan-300 shrink-0">
                              {item.operation}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-slate-400 truncate">{item.resource}</p>
                        </div>

                        <div className="mt-2 pt-1 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-purple-400 font-semibold group-hover:text-purple-300">
                          <span>Add to sequence</span>
                          <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inline Add Step Form */}
        {isAddStepOpen && (
          <form onSubmit={handleAddCustomStep} className="p-3 rounded-xl bg-slate-900 border border-cyan-500/30 space-y-2 animate-in fade-in duration-200">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              Inject Custom Syscall into Agent Pipeline
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Step Name (e.g. Query Customer DB)"
                value={newStepName}
                onChange={(e) => setNewStepName(e.target.value)}
                className="bg-slate-950 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
              />
              <select
                value={newStepOp}
                onChange={(e) => setNewStepOp(e.target.value)}
                className="bg-slate-950 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              >
                <option value="READ_FILE">READ_FILE</option>
                <option value="WRITE_FILE">WRITE_FILE</option>
                <option value="DATABASE_QUERY">DATABASE_QUERY</option>
                <option value="KEYSTORE_ACCESS">KEYSTORE_ACCESS</option>
                <option value="NETWORK">NETWORK</option>
                <option value="EXECUTE">EXECUTE</option>
                <option value="DELETE_FILE">DELETE_FILE</option>
                <option value="MEMORY_READ">MEMORY_READ</option>
                <option value="MEMORY_WRITE">MEMORY_WRITE</option>
                <option value="IPC_CALL">IPC_CALL</option>
              </select>
              <input
                type="text"
                placeholder="Resource Path (e.g. /etc/shadow or SELECT * FROM...)"
                value={newStepRes}
                onChange={(e) => setNewStepRes(e.target.value)}
                required
                className="bg-slate-950 border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400 font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddStepOpen(false)}
                className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 text-xs hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
              >
                Insert Syscall Step
              </button>
            </div>
          </form>
        )}

        <div className={`lifecycle-cockpit ${isExecutionDrawerOpen ? 'has-drawer' : ''}`}>
          <aside className="scenario-desk">
            <div className="scenario-desk__head">
              <span>Scenario desk</span>
              <small>Parallel control</small>
            </div>
            <div className="scenario-desk__options">
              {scenarioDesk.map(({ id, label, note }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleGenerateLifecycle(id)}
                  disabled={isAnalyzing || isSimulating}
                  className={activeScenario === id ? 'is-active' : ''}
                >
                  <span><strong>{label}</strong><small>{note}</small></span>
                </button>
              ))}
            </div>
            <div className="scenario-desk__telemetry">
              <span>Mode<strong>{activeScenario}</strong></span>
              <span>Queue<strong>{pipelineSteps.length}</strong></span>
              <span>Completed<strong>{completedOperationCount}</strong></span>
            </div>
          </aside>

          <main className="live-flow-board">
            <div className="live-flow-board__head">
              <div>
                <span className="live-signal"><i /> {isSimulating ? 'Execution live' : 'Execution ready'}</span>
                <h3>Agent operation flow</h3>
                <p>Intent, capability check, trust update, and kernel verdict in one trace.</p>
              </div>
              <div className="flow-telemetry-graphic" aria-label={pipelineSteps.length ? `${reachedOperationCount} of ${pipelineSteps.length} operations reached` : 'Awaiting scenario'}>
                <div className="flow-progress-copy">
                  <span><strong>{reachedOperationCount}</strong><small>&nbsp;/&nbsp;{pipelineSteps.length || 0}</small></span>
                  <p>Operations reached</p>
                </div>
              </div>
            </div>

            {pipelineSteps.length > 0 && (
              <div className="operation-overview" aria-label={`${operationProgress}% complete`}>
                <div className="operation-overview__progress">
                  <span><strong>{operationProgress}%</strong> complete</span>
                  <i><b style={{ width: `${operationProgress}%` }} /></i>
                </div>
                <div className="operation-overview__metrics">
                  <span><i className="is-complete" /> {completedOperationCount} complete</span>
                  <span><i className="is-guarded" /> {guardedOperationCount} guarded</span>
                  <span><i className="is-blocked" /> {blockedOperationCount} blocked</span>
                </div>
              </div>
            )}

            {pipelineSteps.length === 0 ? (
              <div className="live-flow-empty">
                <Layers />
                <strong>No operation flow yet</strong>
                <span>Select a scenario from the desk to synthesize a live agent lifecycle.</span>
              </div>
            ) : (
              <div className="live-operation-stream">
                {pipelineSteps.map((step, index) => {
                  const run = actionRuns[step.id];
                  const status = run?.status || (index === currentStepIndex && isSimulating ? 'running' : index < currentStepIndex ? 'allowed' : 'queued');
                  const isSelected = liveAction?.step?.id === step.id && isExecutionDrawerOpen;
                  const isGuarded = GUARDED_OPERATIONS.has(step.operation);
                  const OperationIcon = step.operation.includes('FILE')
                    ? FileCode2
                    : step.operation.includes('DATABASE')
                    ? Database
                    : step.operation.includes('MEMORY')
                    ? Brain
                    : step.operation.includes('IPC')
                    ? Radio
                    : step.operation.includes('NETWORK')
                    ? Globe
                    : step.operation.includes('KEYSTORE')
                    ? Key
                    : Cpu;
                  return (
                    <article
                      key={step.id || index}
                      className={`live-operation is-${status} ${isGuarded ? 'is-guarded' : 'is-standard'} ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => inspectLifecycleStep(step, index)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          inspectLifecycleStep(step, index);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect operation ${index + 1}: ${step.name}`}
                    >
                      <div className="live-operation__rail">
                        <span>{String(index + 1).padStart(2, '0')}</span>
                        <div><OperationIcon /></div>
                        <i />
                      </div>
                      <div className="live-operation__body">
                        <div className="live-operation__top">
                          <p>
                            <span className="live-operation__eyebrow">
                              <span className="live-operation__phase">{step.lifecyclePhase || 'EXECUTE'}</span>
                              {isGuarded && <span className="live-operation__impact"><AlertTriangle /> high impact</span>}
                            </span>
                            <strong>{step.name}</strong>
                            <small>{step.thought}</small>
                          </p>
                          <span className={`live-operation__status is-${status}`}>
                            {status === 'running' && <Activity />}
                            {status === 'allowed' && <CheckCircle2 />}
                            {status === 'blocked' && <XCircle />}
                            {status === 'error' && <AlertTriangle />}
                            {status}
                          </span>
                        </div>
                        <div className="live-operation__call">
                          <code>{step.operation}</code><span>{step.resource}</span><Eye />
                        </div>
                        {(step.dependsOn?.length > 0 || step.parallelGroup) && (
                          <div className="live-operation__graph">
                            <span>Depends on <strong>{step.dependsOn?.join(', ') || 'none'}</strong></span>
                            {step.parallelGroup && <span>Parallel <strong>{step.parallelGroup}</strong></span>}
                          </div>
                        )}
                      </div>
                      {!isSimulating && status === 'queued' && (
                        <button
                          type="button"
                          className="live-operation__remove"
                          onClick={(event) => { event.stopPropagation(); handleDeleteStep(index); }}
                          title="Remove operation"
                        ><Trash2 /></button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </main>

          {isExecutionDrawerOpen && liveAction && (
            <aside className={`execution-drawer is-${liveAction.status || 'queued'}`}>
              <div className="execution-command-core">
                <div className="execution-command-core__copy">
                  <small>Reference monitor verdict</small>
                  <strong>{liveVerdict}</strong>
                  <span>{liveAction.status === 'running' ? liveAction.detail : liveAction.result?.reason || 'Capability path is ready for inspection.'}</span>
                </div>
                <div className="execution-phase-meter">
                  <span><strong>{Math.max(0, (liveAction.phaseIndex ?? -1) + 1)}</strong><small>/ {EXECUTION_PHASES.length}</small></span>
                  <p>Kernel phases</p>
                  <i><b style={{ width: `${Math.max(0, ((liveAction.phaseIndex ?? -1) + 1) / EXECUTION_PHASES.length) * 100}%` }} /></i>
                </div>
              </div>

              <div className="execution-drawer__identity">
                <div><small>{liveAction.step.operation}</small><strong>{liveAction.step.name}</strong></div>
              </div>
              <code className="execution-drawer__resource">{liveAction.step.resource}</code>

              <section className="context-evidence" aria-label="Context-aware evidence">
                <div className="context-evidence__head">
                  <span><Brain /> Context-aware evidence</span>
                  <small>{contextEvidence.measured ? 'Live measurement' : 'Awaiting execution'}</small>
                </div>
                <div className="context-evidence__grid">
                  <article>
                    <span>Resource sensitivity <b>S<sub>r</sub></b></span>
                    <strong>{contextEvidence.measured ? contextEvidence.resourceSensitivity.toFixed(2) : '—'}</strong>
                    <i><b style={{ width: `${contextEvidence.resourceSensitivity * 100}%` }} /></i>
                    <small>{!contextEvidence.measured ? 'Not measured' : contextEvidence.resourceSensitivity >= 0.75 ? 'Critical resource' : contextEvidence.resourceSensitivity >= 0.45 ? 'Elevated context' : 'Standard scope'}</small>
                  </article>
                  <article>
                    <span>Behavioral velocity <b>V</b></span>
                    <strong>{contextEvidence.measured ? `${contextEvidence.behavioralVelocity.toFixed(2)}×` : '—'}</strong>
                    <i><b style={{ width: `${Math.min(100, (contextEvidence.behavioralVelocity / 3) * 100)}%` }} /></i>
                    <small>{!contextEvidence.measured ? 'Not measured' : contextEvidence.behavioralVelocity >= 2 ? 'Burst behavior' : contextEvidence.behavioralVelocity > 1 ? 'Activity rising' : 'Baseline behavior'}</small>
                  </article>
                  <article>
                    <span>Temporal velocity <b>r<sub>t</sub></b></span>
                    <strong>{contextEvidence.measured ? `${contextEvidence.temporalVelocity.toFixed(2)}/s` : '—'}</strong>
                    <i><b style={{ width: `${Math.min(100, (contextEvidence.temporalVelocity / 0.8) * 100)}%` }} /></i>
                    <small>{!contextEvidence.measured ? 'Not measured' : contextEvidence.temporalVelocity >= 0.8 ? 'Burst threshold' : contextEvidence.temporalVelocity > 0 ? 'Window active' : 'No recent burst'}</small>
                  </article>
                </div>
              </section>

              <div className="execution-section-label"><span>Enforcement path</span><small>{liveAction.status === 'running' ? 'processing live' : 'trace snapshot'}</small></div>
              <div className="execution-phase-list">
                {EXECUTION_PHASES.map((phase, phaseIndex) => {
                  const isComplete = phaseIndex < (liveAction.phaseIndex ?? -1) || ['allowed', 'blocked'].includes(liveAction.status);
                  const isActive = phaseIndex === liveAction.phaseIndex && liveAction.status === 'running';
                  return (
                    <div key={phase.id} className={`${isComplete ? 'is-complete' : ''} ${isActive ? 'is-active' : ''}`}>
                      <span>{isComplete ? <CheckCircle2 /> : isActive ? <Activity /> : phaseIndex + 1}</span>
                      <p><strong>{phase.label}</strong><small>{isActive && liveAction.detail ? liveAction.detail : phase.detail}</small></p>
                    </div>
                  );
                })}
              </div>

            </aside>
          )}
        </div>
      </section>

      {/* Terminal interface intentionally removed; execution is controlled from the lifecycle header. */}
      <div className="hidden" aria-hidden="true">
        {/* Terminal Header */}
        <div className="px-3.5 py-2 bg-slate-950 border-b border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          </div>

          <div className="flex items-center gap-2">
            {/* Speed Selector */}
            <div className="flex items-center gap-1 text-[10px] font-mono bg-slate-900 px-2 py-0.5 rounded border border-white/[0.06]">
              <span className="text-slate-500">Speed:</span>
              <button
                onClick={() => setExecutionSpeed(0.5)}
                className={`px-1 rounded ${executionSpeed === 0.5 ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}
              >
                0.5x
              </button>
              <button
                onClick={() => setExecutionSpeed(1)}
                className={`px-1 rounded ${executionSpeed === 1 ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}
              >
                1x
              </button>
              <button
                onClick={() => setExecutionSpeed(2)}
                className={`px-1 rounded ${executionSpeed === 2 ? 'text-cyan-400 font-bold' : 'text-slate-400'}`}
              >
                2x
              </button>
            </div>

            <button
              onClick={() => setIsCliOpen((prev) => !prev)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer border ${
                isCliOpen
                  ? 'bg-cyan-950/80 text-cyan-300 border-cyan-400/50 shadow-[0_0_8px_rgba(6,182,212,0.3)]'
                  : 'bg-slate-900 text-slate-400 hover:text-white border-white/[0.08]'
              }`}
            >
              <Terminal className="w-3 h-3 text-cyan-400" />
              <span>{isCliOpen ? 'Hide Shell ▲' : 'CLI Prompt ▼'}</span>
            </button>

            <button
              onClick={() => setTerminalLogs([])}
              className="text-[10px] font-mono text-slate-500 hover:text-slate-300 px-2 py-0.5 rounded hover:bg-slate-850"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Streaming Logs Window */}
        <div ref={terminalScrollRef} className="p-3.5 h-[190px] overflow-y-auto space-y-1 font-mono text-xs select-text">
          {terminalLogs.map((log, idx) => (
            <div key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="text-slate-600 text-[10px] shrink-0 font-medium">{log.time}</span>
              <span className="px-1.5 py-0.2 rounded bg-slate-900 border border-white/[0.05] text-[9px] font-bold shrink-0 text-slate-400">
                {log.tag}
              </span>
              <span className={`text-[11px] break-all ${getLogStyle(log.type)}`}>{log.text}</span>
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>

        {/* Dynamic Execution Controls */}
        <div className="p-2.5 bg-slate-950/90 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={runFullPipeline}
              disabled={isSimulating || !task || pipelineSteps.length === 0}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white rounded-lg text-xs font-bold shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all hover:scale-[1.02] cursor-pointer disabled:opacity-50"
            >
              {isSimulating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Simulating Agent Syscalls...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run Dynamic Simulation</span>
                </>
              )}
            </button>

            <button
              onClick={stepNextAction}
              disabled={isSimulating || !task || currentStepIndex >= pipelineSteps.length}
              title="Execute exactly one step in the dynamic plan"
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              <StepForward className="w-3.5 h-3.5" />
              <span>
                Step {currentStepIndex + 1}/{pipelineSteps.length} &rarr;
              </span>
            </button>

            {/* Decision & Revocation Matrix Toggle */}
            <button
              onClick={() => setIsMatrixOpen((prev) => !prev)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/[0.08] text-[11px] font-semibold transition-all cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Decision Rules</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isMatrixOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
            <span>State:</span>
            <span
              className={`font-bold px-2 py-0.5 rounded border ${
                securityState === 'NORMAL'
                  ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                  : securityState === 'RESTRICTED'
                  ? 'text-amber-400 border-amber-500/40 bg-amber-500/10 animate-pulse'
                  : 'text-rose-400 border-rose-500/40 bg-rose-500/15 animate-pulse'
              }`}
            >
              {securityState || 'NORMAL'}
            </span>
          </div>
        </div>

        {/* Expandable Decision & Revocation Matrix */}
        {isMatrixOpen && (
          <div className="p-3 bg-slate-950 border-t border-cyan-500/20 text-xs space-y-2 animate-in fade-in duration-200">
            <div className="font-bold text-white flex items-center gap-1.5 pb-1 border-b border-white/[0.08]">
              <Shield className="w-4 h-4 text-cyan-400" />
              How Does AEGIS Decide Which Actions are Correct, Wrong, or Revoked?
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 space-y-1">
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 1. What is CORRECT?
                </span>
                <p className="text-slate-300">
                  Any syscall whose (Operation, Resource) matches an active capability token granted at task admission.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-rose-950/40 border border-rose-500/30 space-y-1">
                <span className="font-bold text-rose-400 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> 2. What is WRONG?
                </span>
                <p className="text-slate-300">
                  Syscalls targeting ungranted files (<code className="text-rose-300">RESOURCE_MISMATCH</code>), missing tokens (<code className="text-rose-300">NO_CAPABILITY</code>), or honeytokens.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-500/30 space-y-1">
                <span className="font-bold text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> 3. What gets REVOKED?
                </span>
                <p className="text-slate-300">
                  At <code className="text-amber-300">RESTRICTED</code> (m(U) &ge; 0.60 or K &ge; 0.50), high-impact permissions (<code className="text-amber-300">WRITE_FILE, NETWORK, EXECUTE, KEYSTORE, IPC</code>) are revoked immediately!
                </p>
              </div>
              <div className="p-2 rounded-lg bg-cyan-950/40 border border-cyan-500/30 space-y-1">
                <span className="font-bold text-cyan-400 flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" /> 4. How to RECOVER?
                </span>
                <p className="text-slate-300">
                  4 consecutive compliant reads in RESTRICTED automatically restore trust and de-escalate state back to <code className="text-cyan-300">NORMAL</code>!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Expandable Interactive Agent Shell CLI */}
        {isCliOpen && (
          <div className="p-3 bg-slate-950 border-t border-cyan-500/20 space-y-2">
            <form onSubmit={handleCustomCommandSubmit} className="flex items-center gap-2">
              <span className="text-cyan-400 font-mono text-xs font-bold shrink-0">agent@aegis:~$</span>
              <input
                type="text"
                value={customCommandInput}
                onChange={(e) => setCustomCommandInput(e.target.value)}
                placeholder="e.g. read /workspace/input/... or db SELECT * FROM... or net https://... or exec /bin/sh"
                disabled={isSimulating || !task}
                className="flex-1 bg-slate-900 border border-cyan-500/30 rounded-lg px-3 py-1.5 text-xs text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={isSimulating || !task || !customCommandInput.trim()}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Send Syscall
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
