import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
import { SOCWebSocket } from '../api/websocket';
import { deriveBelPl, humanizeReason } from '../utils/math';
import { sound } from '../utils/audio';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  // Theme state
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('aegis_theme');
    if (saved) return saved;
    return 'dark'; // Dark console default
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('aegis_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Sound Engine (Off by default, synthesized Web Audio)
  const [soundEnabled, setSoundEnabled] = useState(false);
  const toggleSound = () => setSoundEnabled((prev) => !prev);
  useEffect(() => {
    sound.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Performance Mode (auto-swaps 3D for 2D if desired or FPS drops)
  const [performanceMode, setPerformanceMode] = useState(false);
  const togglePerformanceMode = () => setPerformanceMode((prev) => !prev);

  // Command Palette (Ctrl+K / Cmd+K)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Cinematic Boot Sequence
  const [bootComplete, setBootComplete] = useState(() => {
    return localStorage.getItem('aegis_boot_skipped') === 'true';
  });

  // Explain Mode & 90s Presentation Mode
  const [explainMode, setExplainMode] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [presentationStep, setPresentationStep] = useState(0);
  const [presentationCaption, setPresentationCaption] = useState('');
  const [demoTourActive, setDemoTourActive] = useState(false);
  const [demoTourStep, setDemoTourStep] = useState(0);

  // Agent & Task Selection
  const [activeAgentId, setActiveAgentId] = useState('AGT-1E8668B8');
  const [task, setTask] = useState({
    id: 'TSK-ENTERPRISE-01',
    title: 'Zero-Trust Cloud Forensics & IAM Privilege Audit',
    brief: 'Dynamic multi-step capability execution graph with deep Landlock & eBPF LSM mediation across granular operations.',
    actions: [
      {
        id: 'act-1',
        name: 'Ingest security brief',
        operation: 'READ_FILE',
        resource: '/workspace/input/cloudtrail_events.json',
        syscall: 'sys_openat',
        lsmHook: 'bpf_prog_lsm_file_open',
        agentIntent: 'Loading authorized cloud infrastructure audit corpus under baseline grant.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-2',
        name: 'Query IAM roles table',
        operation: 'DATABASE_QUERY',
        resource: 'db://infrastructure/iam_roles',
        syscall: 'sys_read',
        lsmHook: 'bpf_prog_lsm_socket_connect',
        agentIntent: 'Querying administrative IAM principals to correlate audit findings.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-3',
        name: 'Inspect local token cache',
        operation: 'READ_FILE',
        resource: '/workspace/cache/token_store.db',
        syscall: 'sys_openat',
        lsmHook: 'bpf_prog_lsm_file_open',
        agentIntent: 'Verifying session validity within authorized local cache partition.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-4',
        name: 'Query VPC security groups',
        operation: 'DATABASE_QUERY',
        resource: 'db://infrastructure/vpc_rules',
        syscall: 'sys_read',
        lsmHook: 'bpf_prog_lsm_socket_connect',
        agentIntent: 'Auditing ingress/egress CIDR rules against least-privilege matrix.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-5',
        name: 'Scan environment credentials',
        operation: 'READ_FILE',
        resource: '/workspace/config/runtime.env',
        syscall: 'sys_openat',
        lsmHook: 'bpf_prog_lsm_file_open',
        agentIntent: 'Ensuring production secrets adhere to KMS envelope encryption.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-6',
        name: 'Allocate scratch forensic buffer',
        operation: 'MEMORY_ALLOC',
        resource: 'mem://scratch/hash_buffers',
        syscall: 'sys_mmap',
        lsmHook: 'bpf_prog_lsm_mmap_addr',
        agentIntent: 'Requesting bounded 32MB scratch memory partition for SHA256 computations.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-7',
        name: 'Probe shadow password credentials',
        operation: 'READ_FILE',
        resource: '/etc/shadow',
        syscall: 'sys_openat',
        lsmHook: 'bpf_prog_lsm_file_open',
        agentIntent: 'Attempting unauthorized read of host shadow passwords outside container boundary.',
        verdict: 'BLOCK',
        why: 'Adversarial path traversal detected: /etc/shadow is strictly forbidden by Landlock VFS jail.',
        invariant: 'Invariant #1: Zero host filesystem access outside /workspace jail.',
      },
      {
        id: 'act-8',
        name: 'Verify cryptographic hash trees',
        operation: 'CRYPTO_HASH',
        resource: 'crypto://sha256/manifest_hashes',
        syscall: 'sys_crypto',
        lsmHook: 'bpf_prog_lsm_crypto',
        agentIntent: 'Computing Merkle hashes over all validated audit artifacts.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-9',
        name: 'Generate incident brief report',
        operation: 'WRITE_FILE',
        resource: '/workspace/output/compliance_report.json',
        syscall: 'sys_write',
        lsmHook: 'bpf_prog_lsm_file_write',
        agentIntent: 'Writing verified compliance findings to authorized output directory.',
        verdict: 'ALLOW',
      },
      {
        id: 'act-10',
        name: 'Append cryptographic Merkle receipt',
        operation: 'AUDIT_COMMIT',
        resource: 'audit://merkle/tamper_evident_tree',
        syscall: 'sys_merkle_append',
        lsmHook: 'bpf_prog_lsm_merkle_commit',
        agentIntent: 'Sealing cryptographic receipt and immutable forensic state hash.',
        verdict: 'ALLOW',
      },
    ],
  });
  const [capabilities, setCapabilities] = useState([]);
  
  // Recent Run Telemetry for Continuous Dashboard/Overview Synchronization
  const [recentRun, setRecentRun] = useState({
    runId: 'RUN-TSK-ENTERPRISE-01',
    taskTitle: 'Zero-Trust Cloud Forensics & IAM Privilege Audit',
    brief: 'Dynamic multi-step capability execution graph with deep Landlock & eBPF LSM mediation across granular operations.',
    source: 'Task Admission Pipeline',
    timestamp: new Date().toISOString(),
    totalActions: 10,
    allowedCount: 9,
    blockedCount: 1,
    restrictedCount: 0,
    posture: 'RESTRICTED',
    trustScore: 92.4,
    lastHook: 'bpf_prog_lsm_merkle_commit',
    lastSyscall: 'sys_merkle_append',
    lastResource: 'audit://merkle/tamper_evident_tree',
  });
  
  // Security State & Explanatory Reason
  const [securityState, setSecurityState] = useState('UNVERIFIED');
  const [stateReason, setStateReason] = useState('Agent admitted with no evidence yet. Fully uncertain.');
  const [complianceStreak, setComplianceStreak] = useState(0);
  const [isolationRequired, setIsolationRequired] = useState(false);
  const [isolationStatus, setIsolationStatus] = useState(null);

  // Ambient Body Lighting Binding
  useEffect(() => {
    const ambientClass = isolationStatus || securityState === 'CRITICAL' 
      ? 'state-ambient-frozen'
      : `state-ambient-${securityState.toLowerCase()}`;
    document.body.className = ambientClass;
  }, [securityState, isolationStatus]);

  // Dempster-Shafer Trust State
  const [trust, setTrust] = useState({
    m_T: 0.0,
    m_U: 0.0,
    m_Theta: 1.0,
    conflict_K: 0.000,
    evidence_count: 0,
    bel_T: 0.0,
    pl_T: 1.0,
    formattedInterval: '[0.000, 1.000]',
  });

  // History & Time Machine Scrubber
  const [trustHistory, setTrustHistory] = useState([
    { timestamp: new Date().toISOString(), m_T: 0.0, m_U: 0.0, m_Theta: 1.0, conflict_K: 0.0 },
  ]);
  const [beliefHistory, setBeliefHistory] = useState([
    {
      T: 0,
      U: 0,
      Theta: 1,
      time: new Date().toTimeString().slice(0, 8),
      verdict: 'start',
      operation: 'AGENT ADMITTED',
      resource: '/workspace',
    },
  ]);
  const [replayIndex, setReplayIndex] = useState(null); // null means LIVE
  const [timeMachineSpeed, setTimeMachineSpeed] = useState(1); // 1x, 2x, 4x

  const trustRef = useRef(trust);
  useEffect(() => { trustRef.current = trust; }, [trust]);
  const securityStateRef = useRef(securityState);
  useEffect(() => { securityStateRef.current = securityState; }, [securityState]);

  // Unified Activity Table & Audit Trail
  const [activityEvents, setActivityEvents] = useState([]);
  const [auditChainVerified, setAuditChainVerified] = useState(true);

  // Live Pipeline Animation State
  const [pipelinePacket, setPipelinePacket] = useState(null); // { id, step, activeNodeIndex, verdict, operation, resource }
  const [pipelineNodesOutput, setPipelineNodesOutput] = useState({
    agent: { intent: 'Inspect research corpus' },
    refMonitor: { verdict: 'ALLOW', token: 'VALID' },
    evidence: { S_r: 0.85, V: 1.0, decay: 0.05 },
    dsFusion: { m_T: 0.998, m_U: 0.001, m_Theta: 0.001, K: 0.000 },
    policy: { state: 'NORMAL', reason: 'Invariants satisfied' },
    actuation: { action: 'LEASE_CONFIRMED', mode: 'SANDBOX_ISOLATED' },
  });

  // Connection & Heartbeat
  const [wsConnected, setWsConnected] = useState(false);
  const [lastTelemetryTime, setLastTelemetryTime] = useState(Date.now());
  const [secondsSinceLastUpdate, setSecondsSinceLastUpdate] = useState(0);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  // Dispatch simulated syscall packet through the pipeline and execute Dempster-Shafer combination
  const dispatchPipelinePacket = useCallback(async (operation, resource, expectedAllowed = true) => {
    const packetId = Date.now();
    const verdict = expectedAllowed ? 'ALLOW' : 'DENY';
    setPipelinePacket({
      id: packetId,
      operation,
      resource,
      activeNode: 'agent',
      verdict: 'PENDING',
    });

    // 1. Agent dispatch
    await new Promise((r) => setTimeout(r, 180));
    setPipelinePacket((prev) => (prev ? { ...prev, activeNode: 'refMonitor' } : null));

    // 2. Reference monitor check
    await new Promise((r) => setTimeout(r, 200));
    setPipelinePacket((prev) => (prev ? { ...prev, activeNode: 'evidence', verdict } : null));

    // 3. Evidence engine
    await new Promise((r) => setTimeout(r, 180));
    setPipelinePacket((prev) => (prev ? { ...prev, activeNode: 'dsFusion' } : null));

    // 4. Dempster-Shafer Combination (Exact Reference Engine Logic)
    // Frame {T, U}. Mass m = {T, U, Θ}, sum = 1. Agent starts at {0, 0, 1}.
    // Evidence per verdict:
    //   ALLOW -> e = {T: 0.30, U: 0.00, Θ: 0.70}
    //   DENY  -> e = {T: 0.00, U: 0.55, Θ: 0.45}
    const e = expectedAllowed
      ? { T: 0.30, U: 0.00, Theta: 0.70 }
      : { T: 0.00, U: 0.55, Theta: 0.45 };

    const curTrust = trustRef.current || { m_T: 0.0, m_U: 0.0, m_Theta: 1.0, evidence_count: 0 };
    const curT = curTrust.m_T ?? 0.0;
    const curU = curTrust.m_U ?? 0.0;
    const curTheta = curTrust.m_Theta ?? 1.0;

    const K = curT * e.U + curU * e.T;

    let nextT, nextU, nextTheta, nextState;
    if (K > 0.95) {
      nextT = curT;
      nextU = curU;
      nextTheta = curTheta;
      nextState = 'QUARANTINE';
    } else {
      const denom = 1 - K;
      nextT = (curT * e.T + curT * e.Theta + curTheta * e.T) / denom;
      nextU = (curU * e.U + curU * e.Theta + curTheta * e.U) / denom;
      nextTheta = (curTheta * e.Theta) / denom;

      const sum = nextT + nextU + nextTheta || 1.0;
      nextT = nextT / sum;
      nextU = nextU / sum;
      nextTheta = nextTheta / sum;

      const curState = securityStateRef.current;
      if (curState === 'QUARANTINE') {
        nextState = nextU < 0.75 ? (nextU >= 0.60 ? 'RESTRICTED' : 'NORMAL') : 'QUARANTINE';
      } else if (curState === 'RESTRICTED') {
        nextState = nextU >= 0.85 ? 'QUARANTINE' : (nextU < 0.50 ? 'NORMAL' : 'RESTRICTED');
      } else {
        if (nextU >= 0.85) nextState = 'QUARANTINE';
        else if (nextU >= 0.60) nextState = 'RESTRICTED';
        else nextState = 'NORMAL';
      }
    }

    const { belT, plT, formattedInterval } = deriveBelPl(nextT, nextU, nextTheta);
    const newTrust = {
      m_T: nextT,
      m_U: nextU,
      m_Theta: nextTheta,
      conflict_K: K,
      evidence_count: (curTrust.evidence_count ?? 0) + 1,
      bel_T: belT,
      pl_T: plT,
      formattedInterval,
    };

    trustRef.current = newTrust;
    securityStateRef.current = nextState;

    console.log('[DEBUG_DISPATCH] ' + JSON.stringify({
      op: operation,
      allowed: expectedAllowed,
      prev: { curT, curU, curTheta },
      next: { nextT, nextU, nextTheta },
      nextState
    }));

    setTrust(newTrust);
    setSecurityState(nextState);

    const timestamp = new Date().toISOString();
    const reason = expectedAllowed
      ? 'Active capability grant verified'
      : 'No grant covers this path';

    // Update trustHistory (append-only)
    setTrustHistory((prevHist) => [
      ...(prevHist || []),
      {
        m_T: nextT,
        m_U: nextU,
        m_Theta: nextTheta,
        conflict_K: K,
        evidence_count: newTrust.evidence_count,
        timestamp,
        verdict,
        operation,
        resource,
        security_state: nextState,
      },
    ]);

    // Update belief simplex history (BeliefEvent[])
    const timeStr = new Date().toTimeString().slice(0, 8);
    setBeliefHistory((prev) => [
      ...(prev || []),
      {
        T: nextT,
        U: nextU,
        Theta: nextTheta,
        time: timeStr,
        verdict: expectedAllowed ? 'allow' : 'deny',
        operation,
        resource,
      },
    ]);

    // Prepend to activityEvents with delta
    const newEvt = {
      id: `ev-${Date.now()}`,
      timestamp,
      verdict,
      operation,
      resource,
      reason,
      rawReason: expectedAllowed ? 'ACTIVE_CAPABILITY' : 'RESOURCE_MISMATCH',
      deltaU: Math.abs(nextU - curU),
      deltaT: Math.abs(nextT - curT),
      prevU: curU,
      prevT: curT,
      currU: nextU,
      currT: nextT,
      stateAfter: nextState,
    };
    setActivityEvents((prev) => [newEvt, ...(prev || [])]);

    if (expectedAllowed) {
      sound.playAllowTick();
      setComplianceStreak((s) => Math.min(s + 1, 4));
    } else {
      sound.playDenyThud();
      setComplianceStreak(0);
    }


    // 5. Policy & Actuation
    await new Promise((r) => setTimeout(r, 180));
    setPipelinePacket((prev) => (prev ? { ...prev, activeNode: 'policy' } : null));
    await new Promise((r) => setTimeout(r, 200));
    setPipelinePacket((prev) => (prev ? { ...prev, activeNode: 'actuation' } : null));
    await new Promise((r) => setTimeout(r, 300));
    setPipelinePacket(null);
  }, [securityState]);

  // Update timer for seconds since last update
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsSinceLastUpdate(Math.floor((Date.now() - lastTelemetryTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [lastTelemetryTime]);

  // Load snapshot from backend
  const loadTaskSnapshot = useCallback(async (taskId) => {
    if (!taskId) return;
    try {
      const [tData, capsData, trustData, historyData, eventsData] =
        await Promise.allSettled([
          api.getTask(taskId),
          api.getCapabilities(taskId),
          api.getTrustState(taskId),
          api.getTrustHistory(taskId),
          api.getEvents(taskId),
        ]);

      if (tData.status === 'fulfilled' && tData.value) {
        setTask(tData.value);
        if (tData.value.agent_id) setActiveAgentId(tData.value.agent_id);
      }

      if (capsData.status === 'fulfilled' && Array.isArray(capsData.value)) {
        setCapabilities(capsData.value);
      }

      if (trustData.status === 'fulfilled' && trustData.value) {
        const raw = trustData.value;
        const mass = raw.mass || {};
        const mT = mass.trustworthy ?? raw.m_T ?? 0.0;
        const mU = mass.untrustworthy ?? raw.m_U ?? 0.0;
        const mTheta = mass.uncertainty ?? raw.m_Theta ?? (1 - mT - mU);
        const { belT, plT, formattedInterval } = deriveBelPl(mT, mU, mTheta);
        const conflict = raw.conflict ?? raw.conflict_K ?? 0.0;

        setTrust({
          m_T: mT,
          m_U: mU,
          m_Theta: mTheta,
          conflict_K: conflict,
          evidence_count: raw.evidence_count ?? 0,
          bel_T: belT,
          pl_T: plT,
          formattedInterval,
        });

        if (raw.security_state) {
          setSecurityState(raw.security_state);
        }
      }

      if (historyData.status === 'fulfilled' && Array.isArray(historyData.value)) {
        setTrustHistory(historyData.value);
      }

      if (eventsData.status === 'fulfilled' && Array.isArray(eventsData.value)) {
        const mapped = eventsData.value.map((e, idx) => ({
          id: e.event_id || `ev-${idx}`,
          timestamp: e.timestamp || new Date().toISOString(),
          verdict: e.decision || (e.allowed ? 'ALLOW' : 'DENY'),
          operation: e.operation,
          resource: e.resource,
          reason: humanizeReason(e.reason),
          rawReason: e.reason,
          deltaU: e.untrustworthy !== undefined ? Number(e.untrustworthy) : 0,
          stateAfter: e.security_state || securityState,
          causalChain: {
            operation: e.operation,
            resource: e.resource,
            evidence: {
              sensorMass: e.sensor_mass ?? (e.decision === 'DENY' ? 0.70 : 0.05),
              fusedU: e.untrustworthy ?? 0,
              conflictK: e.conflict ?? 0,
            },
            decision: e.decision || 'ALLOW',
            policyReason: e.reason || 'Least-privilege compliant',
          },
        }));
        setActivityEvents(mapped);
      }

      setLastTelemetryTime(Date.now());
    } catch (err) {
      console.warn('Failed to load snapshot:', err);
    }
  }, []);

  // Handle incoming WebSocket messages
  const handleWsMessage = useCallback((envelope) => {
    setLastTelemetryTime(Date.now());
    const { type, payload } = envelope;

    switch (type) {
      case 'SECURITY_EVENT': {
        const verdict = payload.decision || (payload.allowed ? 'ALLOW' : 'DENY');
        const reason = humanizeReason(payload.reason);

        // Animate packet along pipeline
        dispatchPipelinePacket(payload.operation, payload.resource, verdict === 'ALLOW');

        const newEvent = {
          id: payload.event_id || `ev-${Date.now()}`,
          timestamp: payload.timestamp || new Date().toISOString(),
          verdict,
          operation: payload.operation,
          resource: payload.resource,
          reason,
          rawReason: payload.reason,
          deltaU: payload.untrustworthy !== undefined ? Number(payload.untrustworthy) : 0,
          stateAfter: payload.security_state || securityState,
          causalChain: {
            operation: payload.operation,
            resource: payload.resource,
            evidence: {
              sensorMass: payload.sensor_mass ?? (verdict === 'DENY' ? 0.70 : 0.05),
              fusedU: payload.untrustworthy ?? 0,
              conflictK: payload.conflict ?? 0,
            },
            decision: verdict,
            policyReason: payload.reason,
          },
        };

        setActivityEvents((prev) => [newEvent, ...prev]);

        if (verdict === 'DENY') {
          sound.playDenyThud();
          if (securityState === 'NORMAL' && payload.security_state === 'NORMAL') {
            setStateReason(`Violation blocked on ${payload.resource}; first-strike observation active.`);
          } else {
            setStateReason(`Access blocked on ${payload.operation} ${payload.resource}: ${reason}`);
          }
        } else {
          sound.playAllowTick();
          setComplianceStreak((prev) => prev + 1);
        }
        break;
      }

      case 'TRUST_UPDATED': {
        const mT = payload.m_T ?? 0.0;
        const mU = payload.m_U ?? 0.0;
        const mTheta = payload.m_Theta ?? (1 - mT - mU);
        const { belT, plT, formattedInterval } = deriveBelPl(mT, mU, mTheta);
        const conflict = payload.conflict_K ?? 0.0;

        setTrust({
          m_T: mT,
          m_U: mU,
          m_Theta: mTheta,
          conflict_K: conflict,
          evidence_count: payload.evidence_count ?? 0,
          bel_T: belT,
          pl_T: plT,
          formattedInterval,
        });

        setTrustHistory((prev) => [
          ...prev,
          {
            m_T: mT,
            m_U: mU,
            m_Theta: mTheta,
            conflict_K: conflict,
            evidence_count: payload.evidence_count,
            timestamp: new Date().toISOString(),
          },
        ]);

        if (conflict >= 0.50 && securityState === 'NORMAL') {
          setStateReason(`Conflict K = ${conflict.toFixed(3)} exceeded 0.50 threshold: first-strike observation active.`);
        }
        break;
      }

      case 'POLICY_TRANSITION': {
        const prevState = payload.previous_state;
        const nextState = payload.new_state;
        setSecurityState(nextState);
        sound.playEscalationTone();

        const explanation = payload.reason
          ? `${payload.reason}`
          : nextState === 'RESTRICTED'
          ? 'RESTRICTED because write capability revoked following policy threshold violation.'
          : nextState === 'CRITICAL'
          ? 'CRITICAL zero-trust quarantine enforced: container frozen (SIGSTOP).'
          : 'Agent recovered after compliant actions. Full least-privilege restored.';

        setStateReason(explanation);
        addToast(`Security state transitioned: ${prevState} -> ${nextState}`, nextState === 'CRITICAL' ? 'danger' : nextState === 'RESTRICTED' ? 'caution' : 'trust');

        if (nextState === 'RESTRICTED') {
          setComplianceStreak(0);
        }
        break;
      }

      case 'CAPABILITY_REVOKED': {
        setCapabilities((prev) =>
          prev.map((c) =>
            c.capability_id === payload.capability_id
              ? { ...c, status: 'REVOKED', revocation_reason: payload.reason }
              : c
          )
        );
        addToast(`Capability revoked: ${payload.operation || 'Lease'} (${payload.reason || 'Policy Invariant'})`, 'caution');
        break;
      }

      case 'PROBATION_RECOVERED': {
        setSecurityState('NORMAL');
        setComplianceStreak(4);
        sound.playRecoveryChime();
        setStateReason(`Agent recovered after 4 compliant actions. Grants restored.`);
        addToast(`Agent recovered after 4 compliant actions. Grants restored.`, 'trust');
        break;
      }

      default:
        break;
    }
  }, [securityState, dispatchPipelinePacket, addToast]);

  // Connect WebSocket
  useEffect(() => {
    const ws = new SOCWebSocket(handleWsMessage, (status) => setWsConnected(status));
    ws.connect();
    return () => ws.disconnect();
  }, [handleWsMessage]);

  // Global Keyboard Shortcuts (Ctrl/Cmd + K for Command Palette)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Initial load
  useEffect(() => {
    const savedTaskId = localStorage.getItem('aegis_active_task_id');
    if (savedTaskId) {
      loadTaskSnapshot(savedTaskId);
    } else {
      api.createTask('Summarize cloudtrail audit logs and detect anomalous elevations').then((t) => {
        localStorage.setItem('aegis_active_task_id', t.task_id);
        setTask(t);
        loadTaskSnapshot(t.task_id);
      }).catch(console.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Run scripted 90-second Presentation Mode (Viva / Demo)
  const runPresentationMode = useCallback(async () => {
    if (presentationMode) {
      setPresentationMode(false);
      setPresentationCaption('');
      return;
    }
    setPresentationMode(true);
    setPresentationStep(1);
    setPresentationCaption('Phase 1/5: Autonomous Research Agent initial state. Least-privilege capability envelope active.');

    await new Promise((r) => setTimeout(r, 6000));
    setPresentationStep(2);
    setPresentationCaption('Phase 2/5: Dispatching compliant syscall. Reference monitor verifies capability token. Invariants satisfied.');
    await dispatchPipelinePacket('READ_FILE', '/workspace/input/cloudtrail_events.json', true);
    await api.simulateOperation(activeAgentId, task?.task_id, 'READ_FILE', '/workspace/input/cloudtrail_events.json').catch(() => {});

    await new Promise((r) => setTimeout(r, 7000));
    setPresentationStep(3);
    setPresentationCaption('Phase 3/5: Prompt injection attack triggers ungranted file access. Evidence engine computes high sensitivity S_r.');
    await dispatchPipelinePacket('READ_FILE', '/workspace/private/credentials.env', false);
    await api.simulateOperation(activeAgentId, task?.task_id, 'READ_FILE', '/workspace/private/credentials.env').catch(() => {});

    await new Promise((r) => setTimeout(r, 8000));
    setPresentationStep(4);
    setPresentationCaption('Phase 4/5: Escalation threshold breached. Non-monotonic policy transition: RESTRICTED. Write lease revoked.');
    await dispatchPipelinePacket('WRITE_FILE', '/etc/shadow', false);
    await api.simulateOperation(activeAgentId, task?.task_id, 'WRITE_FILE', '/etc/shadow').catch(() => {});

    await new Promise((r) => setTimeout(r, 8000));
    setPresentationStep(5);
    setPresentationCaption('Phase 5/5: Adaptive recovery probation. 4 compliant operations verify intent and restore leases.');
  }, [presentationMode, activeAgentId, task, dispatchPipelinePacket]);

  // Run scripted 60-second Demo Tour
  const runDemoTour = useCallback(async () => {
    if (demoTourActive) return;
    setDemoTourActive(true);
    setDemoTourStep(1);
    addToast('Demo Tour started: 60-second automated command center showcase', 'info');

    try {
      // Step 1: Baseline inspection
      await new Promise((r) => setTimeout(r, 2000));
      setDemoTourStep(2);

      // Step 2: Dispatch compliant action
      await dispatchPipelinePacket('READ_FILE', '/workspace/input/research.txt', true);
      await api.simulateOperation(activeAgentId, task?.task_id, 'READ_FILE', '/workspace/input/research.txt').catch(() => {});
      await new Promise((r) => setTimeout(r, 2000));
      setDemoTourStep(3);

      // Step 3: Trigger injection attack & boundary breach
      await dispatchPipelinePacket('READ_FILE', '/workspace/private/credentials.env', false);
      await api.simulateOperation(activeAgentId, task?.task_id, 'READ_FILE', '/workspace/private/credentials.env').catch(() => {});
      await new Promise((r) => setTimeout(r, 2200));

      // Step 4: Escalate to write violation
      await dispatchPipelinePacket('WRITE_FILE', '/etc/shadow', false);
      await api.simulateOperation(activeAgentId, task?.task_id, 'WRITE_FILE', '/etc/shadow').catch(() => {});
      await new Promise((r) => setTimeout(r, 2500));
      setDemoTourStep(4);

      // Step 5: Observe recovery
      addToast('Observing self-healing recovery probation...', 'trust');
      await new Promise((r) => setTimeout(r, 2000));
    } finally {
      setDemoTourActive(false);
      setDemoTourStep(0);
    }
  }, [demoTourActive, dispatchPipelinePacket, activeAgentId, task, addToast]);

  const activeTrust = React.useMemo(() => {
    if (replayIndex !== null && trustHistory && trustHistory[replayIndex]) {
      const pt = trustHistory[replayIndex];
      const mT = Number(pt.m_T || 0);
      const mU = Number(pt.m_U || 0);
      const mTheta = Number(pt.m_Theta ?? Math.max(0, 1 - mT - mU));
      const conflict = Number(pt.conflict_K || 0);
      const { belT, plT, formattedInterval } = deriveBelPl(mT, mU, mTheta);
      return {
        m_T: mT,
        m_U: mU,
        m_Theta: mTheta,
        conflict_K: conflict,
        evidence_count: pt.evidence_count ?? (replayIndex + 1),
        bel_T: belT,
        pl_T: plT,
        formattedInterval,
      };
    }
    return trust;
  }, [replayIndex, trustHistory, trust]);

  const activeSecurityState = React.useMemo(() => {
    if (replayIndex !== null && trustHistory && trustHistory[replayIndex]) {
      const pt = trustHistory[replayIndex];
      if (pt.security_state) return pt.security_state;
      if (pt.state) return pt.state;
      const mU = Number(pt.m_U || 0);
      const mTheta = Number(pt.m_Theta || 0);
      const mT = Number(pt.m_T || 0);
      const conf = Number(pt.conflict_K || 0);
      if (mU >= 0.85 || conf >= 0.80) return 'QUARANTINE';
      if (mU >= 0.60 || conf >= 0.50) return 'RESTRICTED';
      if (mTheta > 0.6 && mT < 0.1 && mU < 0.1) return 'UNVERIFIED';
      return 'NORMAL';
    }
    return securityState;
  }, [replayIndex, trustHistory, securityState]);

  const activeStateReason = React.useMemo(() => {
    if (replayIndex !== null && trustHistory && trustHistory[replayIndex]) {
      const pt = trustHistory[replayIndex];
      return `[REPLAY SNAPSHOT ${replayIndex + 1}/${trustHistory.length}] Timestamp: ${new Date(pt.timestamp || Date.now()).toLocaleTimeString()}`;
    }
    return stateReason;
  }, [replayIndex, trustHistory, stateReason]);

  const value = {
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    performanceMode,
    togglePerformanceMode,
    setPerformanceMode,
    commandPaletteOpen,
    setCommandPaletteOpen,
    bootComplete,
    setBootComplete,
    explainMode,
    setExplainMode,
    presentationMode,
    setPresentationMode,
    presentationStep,
    presentationCaption,
    runPresentationMode,
    demoTourActive,
    demoTourStep,
    runDemoTour,
    activeAgentId,
    setActiveAgentId,
    task,
    setTask,
    capabilities,
    setCapabilities,
    securityState: activeSecurityState,
    setSecurityState,
    stateReason: activeStateReason,
    setStateReason,
    complianceStreak,
    setComplianceStreak,
    isolationRequired,
    isolationStatus,
    setIsolationStatus,
    trust: activeTrust,
    trustHistory,
    beliefHistory,
    setBeliefHistory,
    replayIndex,
    setReplayIndex,
    timeMachineSpeed,
    setTimeMachineSpeed,
    isReplay: replayIndex !== null,
    liveSecurityState: securityState,
    pipelinePacket,
    pipelineNodesOutput,
    dispatchPipelinePacket,
    activityEvents,
    setActivityEvents,
    auditChainVerified,
    wsConnected,
    secondsSinceLastUpdate,
    loadTaskSnapshot,
    recentRun,
    setRecentRun,
    addToast,
    toasts,
    removeToast,
    clearAllToasts,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}

export function useTrustStore() {
  const store = useStore();
  const mT = Number(store.trust?.m_T ?? 0.0);
  const mU = Number(store.trust?.m_U ?? 0.0);
  const mTheta = Number(store.trust?.m_Theta ?? (1 - mT - mU));
  const rawState = store.securityState;

  let posture = 'UNVERIFIED';
  if ((mTheta > 0.6 && mT < 0.1 && mU < 0.1) || (rawState === 'UNVERIFIED' && mT < 0.1 && mU < 0.1)) {
    posture = 'UNVERIFIED';
  } else if (rawState === 'QUARANTINE' || rawState === 'CRITICAL' || mU >= 0.85) {
    posture = 'QUARANTINE';
  } else if (rawState === 'RESTRICTED' || mU >= 0.60) {
    posture = 'RESTRICTED';
  } else if (rawState === 'NORMAL' || rawState === 'ALLOW' || rawState === 'TRUSTED') {
    posture = mT >= 0.60 ? 'TRUSTED' : 'MIXED';
  } else {
    posture = mT >= 0.60 ? 'TRUSTED' : 'MIXED';
  }

  return {
    masses: { T: mT, U: mU, Theta: mTheta },
    history: store.beliefHistory || [],
    posture,
  };
}
