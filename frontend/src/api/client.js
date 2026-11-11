const API_BASE = '/api';

export async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });
  if (!response.ok) {
    const errorText = await response.text();
    let detail = errorText;
    try {
      const payload = JSON.parse(errorText);
      detail = payload.detail || payload.message || errorText;
    } catch {
      // Preserve non-JSON server errors as-is.
    }
    throw new Error(`API Error ${response.status}: ${detail}`);
  }
  return response.json();
}

export const api = {
  getHealth: () => fetchJson('/health'),
  createTask: (description, capabilities) => fetchJson(`${API_BASE}/tasks`, {
    method: 'POST',
    body: JSON.stringify({ description, capabilities }),
  }),
  admitTask: (payload) => {
    const validOps = new Set([
      'READ_FILE', 'WRITE_FILE', 'NETWORK', 'EXECUTE', 'DELETE_FILE',
      'DATABASE_QUERY', 'KEYSTORE_ACCESS', 'IPC_CALL', 'MEMORY_READ', 'MEMORY_WRITE'
    ]);
    const caps = (payload.capabilities || [])
      .filter((c) => validOps.has(c.operation))
      .map((c) => ({
        operation: c.operation,
        resource: c.resource,
        lifetime_seconds: c.lifetime_seconds || 900,
      }));
    return fetchJson(`${API_BASE}/tasks`, {
      method: 'POST',
      body: JSON.stringify({
        task_id: payload.task_id,
        agent_id: payload.agent_id || 'AGT-1E8668B8',
        description: payload.brief || payload.title || 'Admitted Security Task',
        capabilities: caps,
      }),
    });
  },
  analyzeTask: ({ taskDescription, scenario = 'COMPLIANT' }) => fetchJson(`${API_BASE}/tasks/analyze`, {
    method: 'POST',
    body: JSON.stringify({ task_description: taskDescription, scenario }),
  }),
  explainCapability: ({ taskDescription, operation, resource, actionName, risk }) =>
    fetchJson(`${API_BASE}/tasks/explain-capability`, {
      method: 'POST',
      body: JSON.stringify({
        task_description: taskDescription,
        operation,
        resource,
        action_name: actionName,
        risk: risk || 'LOW',
      }),
    }),
  getTask: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}`),
  runTask: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}/run`, { method: 'POST' }),
  runMission: (taskId, persona = 'BENIGN_WORKER', delaySeconds = 0.4) => fetchJson(`${API_BASE}/tasks/${taskId}/run-mission`, {
    method: 'POST',
    body: JSON.stringify({ persona, delay_seconds: delaySeconds }),
  }),
  getCapabilities: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}/capabilities`),
  grantCapability: (taskId, { operation, resource, lifetime_seconds = 900 }) => fetchJson(`${API_BASE}/tasks/${taskId}/capabilities`, {
    method: 'POST',
    body: JSON.stringify({ operation, resource, lifetime_seconds }),
  }),
  revokeCapability: (taskId, capabilityId) => fetchJson(`${API_BASE}/tasks/${taskId}/capabilities/${capabilityId}`, {
    method: 'DELETE',
  }),
  getTrustState: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}/trust`),
  getTrustHistory: (taskId) => fetchJson(`${API_BASE}/trust/task/${taskId}/history`),
  getEvents: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}/events`),
  getTimeline: (taskId) => fetchJson(`${API_BASE}/tasks/${taskId}/timeline`),
  simulateOperation: (agentId, taskId, operation, resource) => fetchJson(`${API_BASE}/security/simulate`, {
    method: 'POST',
    body: JSON.stringify({
      agent_id: agentId,
      task_id: taskId,
      operation,
      resource,
    }),
  }),
  getDynamicTelemetry: (agentId, taskId) => fetchJson(`${API_BASE}/dynamic/telemetry/${agentId}/${taskId}`),
  getCanaries: () => fetchJson(`${API_BASE}/dynamic/canaries`),
  createCanary: (data) => fetchJson(`${API_BASE}/dynamic/canaries`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  // GitHub Security Execution Studio
  githubConnect: (repo_url, branch, token) => fetchJson(`${API_BASE}/github/connect`, {
    method: 'POST',
    body: JSON.stringify({ repo_url, branch, token }),
  }),
  githubGetConnection: (session_id) => fetchJson(`${API_BASE}/github/connection/${session_id}`),
  githubDisconnect: (session_id) => fetchJson(`${API_BASE}/github/disconnect/${session_id}`, { method: 'POST' }),
  githubGetTree: (session_id, custom_protected) => fetchJson(`${API_BASE}/github/tree/${session_id}${custom_protected ? `?custom_protected=${encodeURIComponent(custom_protected)}` : ''}`),
  githubPreview: (session_id, file_path, agent_id, task_id) => fetchJson(`${API_BASE}/github/preview`, {
    method: 'POST',
    body: JSON.stringify({ session_id, file_path, agent_id, task_id }),
  }),
  githubPlan: (payload) => fetchJson(`${API_BASE}/github/plan`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  githubExecute: (plan_id) => fetchJson(`${API_BASE}/github/execute`, {
    method: 'POST',
    body: JSON.stringify({ plan_id }),
  }),
  githubGetExecution: (execution_id) => fetchJson(`${API_BASE}/github/executions/${execution_id}`),
  githubReplay: (execution_id) => fetchJson(`${API_BASE}/github/replay/${execution_id}`),
  githubWrite: (session_id, file_path, content, commit_message, operator_confirmed = true) => fetchJson(`${API_BASE}/github/write`, {
    method: 'POST',
    body: JSON.stringify({ session_id, file_path, content, commit_message, operator_confirmed }),
  }),
  githubDemoSuite: () => fetchJson(`${API_BASE}/github/demo/suite`),
  githubDemoInit: (duration_seconds = 300) => fetchJson(`${API_BASE}/github/demo/initialize?duration_seconds=${duration_seconds}`, { method: 'POST' }),
  githubDemoRunScenario: (scenario_id, custom_agent, custom_task) => fetchJson(`${API_BASE}/github/demo/run-scenario`, {
    method: 'POST',
    body: JSON.stringify({ scenario_id, custom_agent, custom_task }),
  }),
  githubDemoRunAll: () => fetchJson(`${API_BASE}/github/demo/run-all`, { method: 'POST' }),

  // API Security Control Center
  apiSecurityListConnections: () => fetchJson(`${API_BASE}/api-security/connections`),
  apiSecurityConnect: (payload) => fetchJson(`${API_BASE}/api-security/connections/connect`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  apiSecurityTestConnection: (payload) => fetchJson(`${API_BASE}/api-security/connections/test`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  apiSecurityDisconnect: (connection_id) => fetchJson(`${API_BASE}/api-security/connections/disconnect`, {
    method: 'POST',
    body: JSON.stringify({ connection_id }),
  }),
  apiSecurityListCapabilities: (task_id) => fetchJson(`${API_BASE}/api-security/capabilities${task_id ? `?task_id=${task_id}` : ''}`),
  apiSecurityIssueCapability: (payload) => fetchJson(`${API_BASE}/api-security/capabilities/issue`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  apiSecurityRevokeCapability: (grant_id, reason) => fetchJson(`${API_BASE}/api-security/capabilities/revoke`, {
    method: 'POST',
    body: JSON.stringify({ grant_id, reason }),
  }),
  apiSecurityGetOperations: (provider) => fetchJson(`${API_BASE}/api-security/operations?provider=${provider || 'github'}`),
  apiSecurityExecuteRequest: (payload) => fetchJson(`${API_BASE}/api-security/request/execute`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  apiSecurityListAudits: (limit = 50) => fetchJson(`${API_BASE}/api-security/audit?limit=${limit}`),
  apiSecurityGetAudit: (audit_id) => fetchJson(`${API_BASE}/api-security/audit/${audit_id}`),
  apiSecurityReplayAudit: (audit_id) => fetchJson(`${API_BASE}/api-security/replay/${audit_id}`, {
    method: 'POST',
  }),
  apiSecurityRunDemoStep: (step_number, agent_id = 'AGT-1E8668E2', task_id = 'TASK-API-DEMO') => fetchJson(`${API_BASE}/api-security/demo/run-step`, {
    method: 'POST',
    body: JSON.stringify({ step_number, agent_id, task_id }),
  }),
  apiSecurityMintKey: (payload) => fetchJson(`${API_BASE}/api-security/keys/mint`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  // AEGIS ATLAS — Execution Intelligence & Forensic Analytics
  analyticsGetLatestRun: () => fetchJson(`${API_BASE}/analytics/runs/latest`),
  analyticsListRuns: (limit = 50) => fetchJson(`${API_BASE}/analytics/runs?limit=${limit}`),
  analyticsGetRunDetails: (runId) => fetchJson(`${API_BASE}/analytics/runs/${encodeURIComponent(runId)}`),
  analyticsCompareRuns: (runA, runB) => fetchJson(`${API_BASE}/analytics/compare?run_a=${encodeURIComponent(runA)}&run_b=${encodeURIComponent(runB)}`),
  analyticsExportUrl: (runId, format = 'json') => `${API_BASE}/analytics/export/${encodeURIComponent(runId)}?format=${format}`,

  // AEGIS-AI ATLAS X — Security Visualization Observatory & Grok Copilot
  atlasXGetObservatory: (runId) => fetchJson(`${API_BASE}/atlas-x/observatory${runId ? `?run_id=${encodeURIComponent(runId)}` : ''}`),
  atlasXListRuns: (limit = 50) => fetchJson(`${API_BASE}/atlas-x/runs?limit=${limit}`),
  atlasXChatCopilot: (payload) => fetchJson(`${API_BASE}/atlas-x/copilot/chat`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  // AEGIS DRIVE — Sovereign Document Intelligence
  driveGetAuthStatus: () => fetchJson(`${API_BASE}/drive/auth/status`),
  driveGetAuthUrl: (redirectUri) => fetchJson(`${API_BASE}/drive/auth/url${redirectUri ? `?redirect_uri=${encodeURIComponent(redirectUri)}` : ''}`),
  driveConfigureOAuth: (payload) => fetchJson(`${API_BASE}/drive/auth/configure`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  driveOAuthCallback: (code, state) => fetchJson(`${API_BASE}/drive/auth/callback`, {
    method: 'POST',
    body: JSON.stringify({ code, state }),
  }),
  driveDisconnect: () => fetchJson(`${API_BASE}/drive/auth/disconnect`, {
    method: 'POST',
  }),
  driveListFiles: (params = {}) => {
    const q = new URLSearchParams();
    if (params.folder_id) q.set('folder_id', params.folder_id);
    if (params.search) q.set('search', params.search);
    if (params.mime_type) q.set('mime_type', params.mime_type);
    if (params.page_size) q.set('page_size', params.page_size);
    if (params.page_token) q.set('page_token', params.page_token);
    const qs = q.toString();
    return fetchJson(`${API_BASE}/drive/files${qs ? `?${qs}` : ''}`);
  },
  drivePreviewFile: (fileId, mimeType, agentId, taskId) => {
    const q = new URLSearchParams();
    if (mimeType) q.set('mime_type', mimeType);
    if (agentId) q.set('agent_id', agentId);
    if (taskId) q.set('task_id', taskId);
    return fetchJson(`${API_BASE}/drive/files/${encodeURIComponent(fileId)}/preview?${q.toString()}`);
  },
  driveCreatePlan: (payload) => fetchJson(`${API_BASE}/drive/plan`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  driveExecutePlan: (planId) => fetchJson(`${API_BASE}/drive/execute`, {
    method: 'POST',
    body: JSON.stringify({ plan_id: planId }),
  }),
  driveGetExecution: (executionId) => fetchJson(`${API_BASE}/drive/execution/${encodeURIComponent(executionId)}`),
  driveListRuns: () => fetchJson(`${API_BASE}/drive/runs`),

  // AEGIS NEXUS — Threat Intelligence Graph & Causal Forensics
  nexusGetOverview: () => fetchJson(`${API_BASE}/nexus/overview`),
  nexusListIncidents: (limit = 50) => fetchJson(`${API_BASE}/nexus/incidents?limit=${limit}`),
  nexusGetGraph: (incidentId) => fetchJson(`${API_BASE}/nexus/incidents/${encodeURIComponent(incidentId)}/graph`),
  nexusGetTimeline: (incidentId) => fetchJson(`${API_BASE}/nexus/incidents/${encodeURIComponent(incidentId)}/timeline`),
  nexusGetEvent: (eventId) => fetchJson(`${API_BASE}/nexus/events/${encodeURIComponent(eventId)}`),
  nexusGetAnalytics: () => fetchJson(`${API_BASE}/nexus/analytics`),
  nexusGetExport: (incidentId, format = 'json') => fetchJson(`${API_BASE}/nexus/exports/${encodeURIComponent(incidentId)}?format=${format}`),
  nexusGetDemonstration: (mode = 'LIVE') => fetchJson(`${API_BASE}/nexus/demonstration?mode=${mode}`),
};

export const client = api;
export default api;
