# AEGIS-AI frontend modules: forensic audit notes

Audit date: 2026-10-19  
Scope: active frontend in `frontend/`; read-only inspection of application code and configuration. No secret values were copied into this report, no external/provider operation was invoked, and no application file was changed.  
Substantively inspected source/configuration files: **31** (generated screenshots, capture scripts, backups, `node_modules`, and secret-bearing environment files excluded).

## Classification key

- **Implemented/live-backed**: UI invokes a backend endpoint or live event stream and renders its response.
- **Hybrid**: live-backed path exists, but local fixtures/simulation/fallback can generate authoritative-looking results.
- **Local demonstration**: behavior and telemetry are generated in browser state/timers; no provider/kernel execution occurs.
- **Present but inactive**: source/API exists but is not reachable or consumed by the active shell.

## Executive assessment

The active shell is a React 18/Vite single-page application using hand-written hash navigation, one global context store, same-origin REST, a global `/ws/soc` WebSocket, and feature-specific SSE streams. Drive, API Security, GitHub, Sentinel, and NEXUS have real backend integrations. However, the frontend does not consistently distinguish live evidence from fixtures or simulations. Tasks and Agents are predominantly local simulations; Overview combines backend state with defaults; Incidents combines live store events with six static dossiers; GitHub silently falls back to a complete local execution; Drive begins by visually claiming a connected sovereign vault before the status request resolves; API Security seeds two browser-held key records and includes a synthetic secret fallback.

There is no application-level login/session UI, no bearer/cookie attachment in the shared client, no route guard, no role check, and no CSRF handling. All security authorization shown by the UI is therefore delegated to backend enforcement; the frontend itself is not an authentication boundary.

## Active routing and shell

| UI label / hash | Component | Classification | Evidence and behavior |
|---|---|---|---|
| Overview / `#overview` | `Dashboard` | Hybrid | `frontend/src/App.jsx:24-32,37-57,101-110`; `frontend/src/pages/Dashboard.jsx:20-50`. Polls `/api/reports/latest` every 5 seconds and opens `/api/reports/download`, while trust/capability/activity panels consume the mixed global store. |
| Tasks / `#tasks` | `TasksPage` | Hybrid, predominantly local demonstration | `frontend/src/App.jsx:103-105`; `frontend/src/pages/TasksPage.jsx:1105-1175,1189-1250,1253-1411`. Backend task analysis/admission are attempted, but analysis has a silent local compiler fallback and mission execution/metrics are timer- and RNG-driven in the browser. |
| Agents / `#scenario` | `ScenarioLab` | Local demonstration | Sidebar maps the “Agents” label to `scenario`, not `AgentDetails`: `frontend/src/components/layout/SidebarNav.jsx:45-51`; `frontend/src/App.jsx:105`. Scenario personas, syscall decisions, CPU, memory, kernel logs, cgroup state, and evidence are produced locally: `frontend/src/pages/ScenarioLab.jsx:41-78,165-290,1118-1281`. |
| Incidents / `#incidents` | `IncidentsPage` | Hybrid | `frontend/src/pages/IncidentsPage.jsx:52-267,294-355,475-530`. Merges global live events with six static incident dossiers and user-generated probe records. |
| Sentinel Copilot | drawer/tab inside `IncidentsPage`; no independent route | Implemented/live-backed with deterministic-provider default | `frontend/src/pages/IncidentsPage.jsx:315-450,1466-1782`; styles only in `SentinelCopilot.css`. Calls Atlas-X runs/chat endpoints and displays backend provider/model/citations. |
| GitHub Studio / `#github-studio` | `GitHubStudioPage` | Hybrid | Live connect/tree/plan/execute and SSE exist, but initial auto-connect and plan/execute failure paths silently produce a local repository and deterministic-looking audit. Evidence below. |
| API Security / `#api-security` | `ApiSecurityPage` | Hybrid | Connections, grants, audits, request execution, walkthrough, and minting call backend APIs, while key inventory/revocation/deletion and some gateway status are browser-local. |
| Google Drive / `#drive-studio` | `DriveStudioPage` | Implemented/live-backed with misleading initial/demo state | Auth/files/preview/plan/execute/runs use backend and SSE. Initial state is a hardcoded connected sovereign vault; OAuth callback API is unused by the active page. |
| NEXUS / `#nexus` | `NexusPage` | Implemented/live-backed | Incidents, graph, timeline, analytics, comparison, demonstration, and exports use backend. Missing-data fallbacks exist; one metric defaults to `24.5 ms`. |

`#analytics`, `#atlas-x`, and `#atlas` are accepted only as aliases to NEXUS (`App.jsx:29-31,45-47`). `AtlasPage.jsx` and `AtlasXPage.jsx` exist but are not imported by the active shell. Likewise `AgentDetails.jsx`, `TaskDetails.jsx`, and `IncidentHistory.jsx` exist but have no active route. The initial/default page is Drive, not Overview (`App.jsx:32,38-40`). Navigation persistence writes `aegis_last_nav` but initial routing never reads it (`App.jsx:24-35,53-57`).

## Module findings

### Overview

- **Data flow:** `Dashboard` composes `StateHeroGauge`, `TrustTrajectoryChart`, `BeliefMap`, `CapabilityLeaseBoard`, and `ActivityTable` (`Dashboard.jsx:105-135`). Trust, state, capabilities, and activities originate in `StoreContext` and can be replaced by REST snapshots or WebSocket messages (`StoreContext.jsx:447-528,530-665`).
- **Mixed provenance:** the store boots with a ten-action task, a recent-run record, unverified trust, and local pipeline defaults (`StoreContext.jsx:53-182,184-247`). If no saved task exists, mounting the UI performs `POST /api/tasks` automatically (`StoreContext.jsx:686-699`). Capability and audit widgets render static defaults whenever their live arrays are empty (`CapabilityLeaseBoard.jsx:29-68,144-167`; `ActivityTable.jsx:14-80`). Empty thus means “show demo data,” not “no evidence.”
- **Audit semantics:** `ActivityTable` genuinely hashes events with Web Crypto SHA-256, but it first builds a brand-new chain from whatever events it receives. Verification therefore proves the locally rebuilt chain is internally consistent, not that a backend-originated signed/immutable chain was preserved (`ActivityTable.jsx:76-98`; `frontend/src/utils/crypto.js:7-49,55-75`).
- **Report source:** report summary is independent of the shared client and silently disappears on error (`Dashboard.jsx:25-46`). Its metrics are backend response fields; no timestamp/staleness/source badge is shown.

### Tasks

- **Backend-supported surfaces:** task analysis (`api.analyzeTask`) and admission (`api.admitTask`) are wired (`TasksPage.jsx:1139-1152,1189-1215`). Capability explanations are also invoked elsewhere in this page/component family.
- **Local compiler:** `buildDynamicPlanFromText` and hardcoded presets synthesize phases, actions, grants, verdicts, rationales, syscalls, LSM hooks, and IDs. Failed analysis is swallowed and the same successful-looking plan is generated locally (`TasksPage.jsx:51-172,591-851,1140-1152`).
- **Admission ambiguity:** a failed backend admission is only logged; the UI still commits the task/capabilities to global state, reports success, and starts execution (`TasksPage.jsx:1208-1244`). This is a material false-success path.
- **Execution is not kernel telemetry:** `runSingleAction` uses timers and preassigned verdicts; CPU/memory/trust are generated or incremented locally (`TasksPage.jsx:1253-1411`). The displayed `m(T)=0.96` and `m(Theta)=0.03` are constant text, not store/backend masses (`TasksPage.jsx:2439-2456`). The copied “cryptographic audit proof” contains a fixed attestation hash and “100%” language regardless of run outcome (`TasksPage.jsx:1521-1526`).

### Agents

- The active Agents module is a scenario player, not an agent inventory/details screen. It consumes the admitted task when present, otherwise offers four hardcoded personas (`ScenarioLab.jsx:41-78,175-200,274-290`).
- All enforcement results are selected from step fixtures. CPU, elapsed times, kernel logs, cgroup status, revocation, trust score, and Merkle-commit messages are local state/timers (`ScenarioLab.jsx:202-271,1118-1281`). `dispatchPipelinePacket` updates global trust locally; it does not call a kernel/provider (`StoreContext.jsx:270-437`).
- A denial sets security state to `QUARANTINED` (`ScenarioLab.jsx:1236`), while the rest of the store recognizes `QUARANTINE`/`CRITICAL` (`StoreContext.jsx:795-810,899-917`). This vocabulary mismatch can yield incorrect posture/ambient styling.
- `AgentDetails.jsx:6-18` is a real REST-backed detail component, but it is unreachable in `App.jsx`.

### Incidents and Sentinel Copilot

- Six complete incident dossiers are fixed at module load with timestamps relative to `Date.now()` (`IncidentsPage.jsx:52-267`). Live store denials are mapped into dossier-shaped objects with fixed PID/register/trace/quarantine prose (`IncidentsPage.jsx:475-530`). Metrics are counts over static + custom + live records, so they are not a backend incident denominator (`IncidentsPage.jsx:562-566`).
- “Authorize Resume” only waits 600 ms, updates browser/global state, and marks a local copy resolved; it calls no backend containment endpoint (`IncidentsPage.jsx:568-597`). “Simulate Probe” constructs an entire critical incident with random digest fragments in browser memory (`IncidentsPage.jsx:599-650`).
- Sentinel fetches runs via `atlasXListRuns`, sends prompt, last six local chat messages, selected run, and selected incident context to `atlasXChatCopilot`, then renders returned answer/citations/provider/model (`IncidentsPage.jsx:335-433`). Provider defaults to `atlas-deterministic-engine`; `xai-grok` is only detected from the response and there is no user-facing provider choice in this module (`IncidentsPage.jsx:323,405-417,1506-1507`).
- Copilot history is ephemeral React state; no conversation ID, persistence, cancellation, streaming, or per-request timeout is present. Selected run data comes from list objects rather than a run-details request (`IncidentsPage.jsx:317-365`).

### GitHub Studio

- **Live path:** connection/tree/plan/execute APIs and `/api/github/stream/{execution_id}` SSE are wired (`GitHubStudioPage.jsx:474-555,705-788,875-957`). Demo-scenario APIs are also live-backed (`GitHubStudioPage.jsx:592-632`).
- **Silent demo substitution:** mount auto-connects. If that fails, it creates `demo-session-local`, decorates a fixed file tree, selects files, and appears connected (`GitHubStudioPage.jsx:464-514`). Plan failure creates a local plan (`GitHubStudioPage.jsx:789-870`); execution failure runs a timer/RNG simulation that produces capability IDs, latencies, security event IDs, file verdicts, and an audit ID (`GitHubStudioPage.jsx:958-1062`). The UI does not maintain a durable “SIMULATED” provenance flag.
- **Sensitive fixtures:** `SAMPLE_FILE_CONTENTS` contains credential/key-shaped synthetic values and protected-document content directly in the shipped JavaScript bundle (`GitHubStudioPage.jsx:87-173`). Values are intentionally omitted here. Even if demonstrative, this trains the UI to place secret-like material client-side and makes it extractable from source/build artifacts.
- **Token handling:** a GitHub token is held in component state and sent in JSON to `/api/github/connect` (`GitHubStudioPage.jsx:387-393,474-486`). It is not persisted locally, which is positive, but there is no page/session authentication protecting the endpoint from the browser side.
- “Verify Seal” is an 850 ms state transition and does not cryptographically verify the returned audit (`GitHubStudioPage.jsx:1158-1165`).

### API Security Center

- **Live path:** provider connect/test/disconnect, capability list/issue, request execution, audits, demo steps, and key minting call backend APIs (`ApiSecurityPage.jsx:131-225,250-296,321-409`). Metrics for allowed/denied requests and grants are derived from fetched arrays (`ApiSecurityPage.jsx:535-576`).
- **Browser-local key vault illusion:** the page initializes two full secret-shaped API key records in React source/state; values are omitted here (`ApiSecurityPage.jsx:63-93`). If the backend mint response omits a key, it fabricates a secret and fingerprint with `Math.random()` (`ApiSecurityPage.jsx:250-285`). Revoke/delete only mutate local state and do not call `apiSecurityRevokeCapability` or a key-management endpoint (`ApiSecurityPage.jsx:298-310`). Reload restores the seeded keys.
- **Misleading status/metrics:** JSONPlaceholder is rendered “Connected” unconditionally (`ApiSecurityPage.jsx:947-967`). “Zero Unapproved Bytes Leaked: 0 B” is constant UI text, not computed evidence (`ApiSecurityPage.jsx:579-586`). The connection cards contain hardcoded provider metadata even when backend connection state is empty (`ApiSecurityPage.jsx:899-1027`).
- Provider secrets are submitted as `raw_secret` in JSON (`ApiSecurityPage.jsx:175-190`). The frontend correctly clears the input after success and does not use localStorage, but its security depends entirely on TLS, backend vaulting, and authenticated access.

### Google Drive

- **Live path:** auth status, file list/search, preview, plan, execution, run history, SSE, and completion polling are wired (`DriveStudioPage.jsx:177-243,250-275,307-410`). Google credentials are submitted to backend and the secret input is cleared after success (`DriveStudioPage.jsx:412-432`). Authorization navigates to a backend-generated URL (`DriveStudioPage.jsx:434-447`).
- **Initial claim before evidence:** `authStatus` starts as `CONNECTED` with a sovereign-vault identity and scopes (`DriveStudioPage.jsx:126-138`). If status fetch fails, this claim remains (`DriveStudioPage.jsx:177-188`). Readiness and connection UI can therefore show connected/verified without a successful backend response.
- **OAuth gap:** `api.driveOAuthCallback` exists (`client.js:199-202`) but has no frontend call site. No component parses `code`/`state`. The configured default redirect is backend-local (`DriveStudioPage.jsx:137,1717-1720`), so callback completion must be entirely server-handled; otherwise the frontend flow is incomplete. There is no frontend state/nonce verification.
- Preview failure deliberately replaces content with a protected placeholder (`DriveStudioPage.jsx:250-271`), a clearly safer fallback than manufacturing document content. SSE has no retained ref/unmount cleanup, so navigation during an active execution can leave a connection alive (`DriveStudioPage.jsx:371-410`).
- The modal asserts “hardware-isolated,” TLS pinning, and four active capabilities as fixed presentation text rather than backend-derived attestations (`DriveStudioPage.jsx:1577-1678`).

### NEXUS

- Incidents/analytics load together; selecting an incident fetches graph and timeline (`NexusPage.jsx:89-136`). Comparison fetches two graphs (`components/nexus/IncidentComparisonModal.jsx:34-35`); presentation mode calls `nexusGetDemonstration` (`components/nexus/PresentationModeOverlay.jsx:19-35`).
- Errors are collapsed to empty/null without an error state (`NexusPage.jsx:94-107,121-131`), making “no evidence” indistinguishable from backend outage.
- Analytics cards are backend-driven except mean mediation latency, which falls back to `24.5 ms` if absent (`NexusPage.jsx:642-706`). The page correctly labels completion/false-revocation metrics “Insufficient data” when absent.
- Export bypasses the declared `nexusGetExport` API helper and opens a URL directly. Its toast call passes an object to `addToast`, whose contract is `(message, type)`; this can enqueue an object as a React child and break toast rendering (`NexusPage.jsx:185-191`; `StoreContext.jsx:257-260`).
- `nexusGetOverview`, `nexusGetEvent`, and `nexusGetExport` are declared but unused by the active frontend (`client.js:235-242`).

## Cross-module interaction map

```text
App hash shell
  -> StoreProvider
       -> startup: saved task snapshot OR automatic task creation
       -> REST: task/capability/trust/history/events
       -> /ws/soc: security, trust, policy, revocation events
       -> shared: trust, posture, capabilities, activity, active agent/task, recent run

Tasks --local plan + optional REST admission--> Store task/capabilities/recentRun
  -> Agents consumes admitted task actions
  -> Agents/Tasks call local dispatchPipelinePacket
       -> mutates Store trust/activity/security state
       -> Overview renders those values
       -> Incidents converts Store denials into live-looking dossiers

Incidents Sentinel -> Atlas-X run list/chat -> answer/provider/citations
Drive denial UI -> hash navigation -> Incidents (no incident payload handoff)

GitHub Studio -> feature REST + SSE (isolated component state)
API Security -> feature REST (plus browser-local key state)
Drive Studio -> feature REST + SSE (isolated component state)
NEXUS -> feature REST (isolated component state)
```

The specialized modules do not feed a common normalized evidence store. GitHub/API Security/Drive/NEXUS results generally stay inside their pages; only Tasks/Agents and global SOC REST/WebSocket flows materially populate Overview/Incidents. Consequently, “system-wide” Overview and Incident counts do not represent all provider modules.

## API client, transport, provider, and auth audit

- `fetchJson` always sends `Content-Type: application/json`, parses JSON, and throws server text/details (`frontend/src/api/client.js:1-23`). It has no timeout/abort, retry, request ID, schema validation, response-content handling, base URL configuration, `credentials` option, auth header injection, or 204 handling.
- All REST paths are same-origin `/api`; health uniquely uses `/health` (`client.js:25-26`). WebSocket is same host `/ws/soc`, reconnecting every 3 seconds without exponential backoff/jitter or auth token (`websocket.js:11-64`).
- SSE is constructed directly in GitHub and Drive, bypassing the client. Native `EventSource` also has no custom auth headers in this implementation (`GitHubStudioPage.jsx:894-957`; `DriveStudioPage.jsx:371-410`).
- No `import.meta.env`/`VITE_*` configuration is consumed. Provider selection and endpoints are mostly server-mediated/hardcoded in page payloads.
- API surface is broader than active consumption. Definition-only helpers include health, runTask/runMission, dynamic telemetry/canaries, multiple GitHub connection/preview/write/replay/demo-init calls, several API Security detail/revoke/replay/operations calls, NEXUS overview/event/export, and Drive OAuth callback. This indicates unfinished or orphaned frontend flows (`client.js:25-243`).
- Browser persistence is limited to theme, boot-skip, active task ID, and last navigation (`StoreContext.jsx:11-20,40-43,686-696`; `App.jsx:53-57`). No real provider token is intentionally stored there. Clipboard operations can expose API keys and evidence by explicit operator action.

## Metrics provenance matrix

| Surface | Source | Assessment |
|---|---|---|
| Overview trust masses/history | REST snapshot + SOC WebSocket + local `dispatchPipelinePacket` | Mixed; no provenance flag separates backend from browser fusion. |
| Overview capabilities/activity | REST/WS when non-empty; static defaults when empty | Empty backend data becomes demo evidence. |
| Overview forensic summary | `/api/reports/latest`, 5 s polling | Backend-derived; silently absent on failure. |
| Tasks CPU/RAM/syscalls/trust | timers, RNG, constants, preassigned verdicts | Demonstration only. |
| Agents CPU/RAM/evidence/latency/kernel events | timers, RNG, static scenario definitions | Demonstration only. |
| Incidents counts | six static dossiers + locally generated probes + mapped Store events | Not a backend incident denominator. |
| API Security allow/deny/grants | backend audit/grant arrays | Live-backed; 0-byte leakage and initial key count are not equivalent evidence. |
| GitHub execution | backend SSE when available; local simulator on error | Hybrid and insufficiently labeled. |
| Drive execution/intelligence | backend REST/SSE | Live-backed; readiness labels include hardcoded assertions. |
| NEXUS analytics | backend `/nexus/analytics` | Live-backed except the 24.5 ms fallback. |

## Build and deployment configuration

- Frontend scripts are only `vite`, `vite build`, and `vite preview`; there is no test, lint, typecheck, audit, or CI command (`frontend/package.json:6-29`). Most application code is JavaScript despite one TSX visualization.
- Vite dev proxy targets `http://127.0.0.1:8000` for `/api` and `/ws` only (`frontend/vite.config.js:5-20`). There is no production reverse-proxy/base-path configuration, CSP/security headers, source-map policy, chunk strategy, or environment-specific endpoint configuration.
- Root scripts only start backend or frontend development processes (`package.json:5-9`). `docker-compose.yml` declares no services. No frontend Dockerfile, Nginx config, Vercel/Netlify config, or other production deployment manifest was found.
- `index.html` loads Google Fonts from external origins (`frontend/index.html:8-10`), which creates a runtime network/privacy dependency and would require CSP allowances.
- Hash routing avoids server-side SPA rewrite requirements, but defaulting to Drive means provider-facing UI is the first surface (`App.jsx:24-40`).
- Dependencies use caret ranges and the lockfile exists; no build/test was executed because the audit was required to remain read-only and a Vite build would write `dist/`.

## Priority findings for the main audit

1. **Critical — secret-shaped material is shipped client-side:** API Security seeds full key strings; GitHub fixtures embed credential/key-shaped content. Treat as exposed regardless of “demo” intent; remove full values from browser bundles and use unmistakably non-secret placeholders.
2. **High — simulation can masquerade as enforcement evidence:** Tasks, Agents, Incidents resume/probe, GitHub fallbacks, API key fallback, Drive initial status, and constant metrics/assertions can produce success/security claims without backend confirmation.
3. **High — no frontend authentication or authorization guard:** all modules and mutating calls are accessible to any browser that can reach the app; backend must enforce identity, role, CSRF/origin, and per-resource authorization on every route/stream.
4. **High — failed task admission still reports success and executes locally:** `TasksPage.jsx:1208-1244` should fail closed or clearly enter a labeled simulation mode.
5. **Medium — fragmented evidence plane:** provider modules do not populate the shared audit/trust/incident model, so cross-module dashboards are incomplete while presented as system-wide.
6. **Medium — transport lifecycle/resilience gaps:** no request cancellation/timeouts, WS reconnect storm protection, or Drive SSE unmount cleanup; errors are often collapsed into empty/demo states.
7. **Medium — OAuth callback contract is not represented in frontend:** confirm backend-only callback/state verification or complete the client flow; avoid a UI claim that PKCE is used unless backend evidence supports it.
8. **Medium — NEXUS export toast contract defect:** fix `addToast` call signature and remove fabricated latency fallback.
9. **Low/medium — inactive route/API inventory:** remove or activate Atlas/Atlas-X/detail pages and unused client helpers to reduce drift and make the documented product surface match the executable shell.

## Inspected file inventory (31)

`frontend/src/App.jsx`; `frontend/src/main.jsx`; `frontend/src/api/client.js`; `frontend/src/api/websocket.js`; `frontend/src/context/StoreContext.jsx`; `frontend/src/pages/Dashboard.jsx`; `frontend/src/pages/TasksPage.jsx`; `frontend/src/pages/ScenarioLab.jsx`; `frontend/src/pages/AgentDetails.jsx`; `frontend/src/pages/IncidentsPage.jsx`; `frontend/src/pages/GitHubStudioPage.jsx`; `frontend/src/pages/ApiSecurityPage.jsx`; `frontend/src/pages/DriveStudioPage.jsx`; `frontend/src/pages/NexusPage.jsx`; `frontend/src/components/layout/SidebarNav.jsx`; `frontend/src/components/layout/TopBar.jsx`; `frontend/src/components/overview/StateHeroGauge.jsx`; `frontend/src/components/overview/TrustTrajectoryChart.jsx`; `frontend/src/components/overview/CapabilityLeaseBoard.jsx`; `frontend/src/components/overview/ActivityTable.jsx`; `frontend/src/components/belief-map/BeliefMap.tsx`; `frontend/src/components/nexus/PresentationModeOverlay.jsx`; `frontend/src/components/nexus/IncidentComparisonModal.jsx`; `frontend/src/utils/crypto.js`; `frontend/package.json`; `frontend/vite.config.js`; `frontend/index.html`; `package.json`; `docker-compose.yml`; `README.md`; `.gitignore`.
