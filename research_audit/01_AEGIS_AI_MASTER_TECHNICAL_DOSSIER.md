# AEGIS-AI Master Technical Dossier

**Audit date:** 2026-10-19  
**Implementation of record:** active `AEGIS-AI/` tree, not sibling backups  
**Method:** read-only static analysis, read-only SQLite/artifact aggregation, and 16 pure unit tests. No external provider request, Docker action, database write, source edit, credential read, or destructive action was performed.  
**Status vocabulary:** **IV** = implemented and verified by a safe test or durable runtime artifact; **INU** = implemented but not runtime-verified in this audit; **PI** = partially implemented; **SIM** = simulated/demo/fallback; **DNI** = designed but not implemented; **PFW** = proposed future work; **UNK** = insufficient evidence.

## 1. Executive technical summary

AEGIS-AI is a Python/FastAPI and React/Vite research prototype for mediating autonomous-agent operations with task- and agent-scoped capability records, a host-application Reference Monitor, Dempster–Shafer (D-S) evidence fusion, adaptive policy states, capability revocation, SQLite event projections, JSONL forensic logs, WebSocket/SSE telemetry, and provider-specific GitHub, Google Drive, and generic HTTP demonstrations.

The defensible research core is narrower than the product language. `SecurityRuntime.evaluate` coordinates `ReferenceMonitor.authorize`, evidence mapping, normalized binary D-S fusion, policy classification, revocation, persistence, and telemetry (`backend/runtime/security_runtime.py:64-285`). Capability matching is exact after path normalization (`backend/capability/capability_scope.py:10-54`; `backend/reference_monitor/resource_matcher.py:4-15`). Expired and revoked records deny (`backend/reference_monitor/monitor.py:38-108`). The D-S combination rule is mathematically correct for focal sets `{T}`, `{U}`, and `Theta` (`backend/trust_engine/dempster_shafer.py:33-89`). These claims are **IV** through 16 safe pure tests and recorded artifacts.

The system is not an OS kernel, LSM, eBPF, hypervisor, or mandatory system-wide reference monitor. It is an application-level coordinator. Complete mediation holds only where provider adapters explicitly call it. It is violated by `GET /api/drive/files/{file_id}/preview`: after evaluation, most denied file IDs still reach `fetch_file_content_bytes` (`backend/api/drive_routes.py:262-288`). No HTTP caller authentication, role authorization, CSRF protection, provider-session ownership, or tenant boundary exists; all administrative APIs and the SOC WebSocket are exposed without an authenticated principal (`backend/main.py:44-51`; route catalogue in Deliverable 10). Accordingly, capability checks bind caller-supplied `agent_id` and `task_id`, not a proven identity.

The authoritative capability store, runtime trust states, security states, GitHub/Drive sessions and plans, API-security grants, credentials, and audit ledger are process memory. SQLite stores historical projections but does not rehydrate enforcement state (`backend/capability/capability_store.py:8-58`; `backend/services/security_service.py:28-49`). Restart semantics therefore reset authority/trust while retaining history. CRITICAL isolation is normally only requested because the singleton is built with `isolation_manager=None` (`backend/services/security_service.py:22-49`).

Provider claims require care. GitHub contains real REST calls, but anonymous failure/rate-limit paths synthesize repository trees and file content (`backend/github/github_service.py:168-225,345-359,421-460`). Drive has real OAuth 2.0 PKCE and Drive REST logic, but also an embedded “Sovereign Research Workspace” when no token exists (`backend/drive/drive_oauth.py:89-98,346-363`; `backend/drive/drive_client.py:28-232`). API Security uses a separate capability service rather than the shared Reference Monitor object and permits task-level fallback across agents (`backend/api_security/api_capability_service.py:203-215`).

The repository contains 210 canonical scenario JSON files (7 scenarios x 30) and 12 CSV summaries. They are deterministic prototype traces from an older commit/configuration. Production uses dynamic evidence and recovery (`backend/services/security_service.py:28-49`), whereas the experiment harness uses static evidence and recovery disabled (`experiments/experiment_runner.py:134-168`). Results therefore demonstrate the historical harness, not current HEAD. The 30 repetitions vary mainly in timing and are not 30 independent statistical samples.

## 2. Identity, problem, and research hypothesis

“Adaptive Evidence-Guided Isolation Security for Autonomous AI Agents” maps to four concrete mechanisms:

1. **Adaptive:** trust-derived NORMAL/RESTRICTED/CRITICAL policy plus first-strike hysteresis and optional recovery (`backend/policy/policy_engine.py:37-165`).
2. **Evidence-guided:** authorization events map to D-S mass functions and are fused over time (`backend/trust_engine/evidence_mapper.py:25-141`; `backend/trust_engine/trust_state.py:36-54`).
3. **Isolation:** CRITICAL returns `isolation_required=True`; real container stopping requires an injected `IsolationManager`, absent from normal wiring (`backend/revocation/revocation_controller.py:97-110`; `backend/runtime/security_runtime.py:233-252`).
4. **Agent security:** capabilities bind agent, task, operation, exact resource, status, and optional expiration (`backend/capability/capability.py:29-66`).

The problem is that provider authentication answers “which account may call GitHub/Drive?” but not “which autonomous task, agent, operation, resource, or time window should use that account now?” OAuth tokens are broad provider credentials. A task-scoped capability adds application authorization, while a pre-dispatch mediator can withhold credentials and skip external calls on denial.

The defensible hypothesis is: **for operations routed through the protected engines, exact task/agent/operation/resource capabilities can prevent out-of-scope dispatch, and post-decision evidence can remove other authority under configured thresholds.** It is not defensible to claim universal non-bypassability, calibrated maliciousness probability, kernel isolation, formal verification, or superiority over baseline systems.

## 3. Architecture and trust boundaries

```mermaid
flowchart LR
  U[Browser/operator] -->|unauthenticated HTTP| API[FastAPI control plane]
  A[Agent/client] --> RT[SecurityRuntime]
  API --> TS[TaskService]
  API --> GH[GitHub Studio]
  API --> DR[Drive Studio]
  API --> AS[API Security subsystem]
  TS --> RT
  GH --> RT
  DR --> RT
  RT --> RM[ReferenceMonitor]
  RM --> CS[(In-memory CapabilityStore)]
  RT --> DS[D-S + adaptive policy]
  DS --> RV[RevocationController]
  RT --> DB[(SQLite audit projection)]
  RT --> WS[WebSocket telemetry]
  GH -->|ALLOW only in engine| GHP[GitHub REST]
  DR -->|ALLOW only in engine| GDP[Google Drive REST]
  AS --> ACS[Separate API capability service]
  ACS --> HTTP[Provider adapters]
```

Primary trust boundaries are: untrusted browser/agent input to unauthenticated FastAPI; trusted application coordinator to in-memory authority; trusted gateway to external providers; and mutable local process/filesystem to SQLite/JSONL artifacts. Provider credentials are trusted secrets but are not equivalent to task authorization. The application and its database are outside any demonstrated tamper-resistant boundary.

## 4. Technology stack

| Layer | Actual technology | Evidence and implications |
|---|---|---|
| Backend | Python, FastAPI, Uvicorn, Pydantic | `requirements.txt`; `backend/main.py:3-75`. Async and sync provider code coexist. |
| Persistence | SQLAlchemy + SQLite (`aiosqlite` listed but sync sessions used) | `backend/database/database.py:9-38`; seven tables in `backend/database/models.py:13-96`. No migrations framework or FKs. |
| Frontend | React 18.3.1, Vite 5.4.2 | `frontend/package.json`; hash-route shell in `frontend/src/App.jsx`. |
| UI/visualization | Recharts, Three.js, React Three Fiber/Drei, Framer Motion, Lucide, react-markdown | `frontend/package.json`. Many views mix live and fixture data. |
| External I/O | `httpx`; GitHub REST; Google OAuth/Drive REST; Groq/OpenAI/Gemini/Ollama/xAI fallbacks | `backend/github/github_service.py`; `backend/drive/*`; `backend/services/task_analyzer_service.py`; `atlas_x_service.py`. |
| Tests | pytest, pytest-asyncio, FastAPI/httpx test clients | 140 discoverable test functions; only 16 pure tests rerun safely here. |
| Isolation | Docker SDK modules and sandbox Dockerfile | Optional/test/demo; normal service does not inject isolation manager. |
| Deployment | local scripts, minimal `docker-compose.yml`, backend Node launcher | No production reverse proxy, identity provider, secret manager, TLS, or deployment policy. |

Environment names discovered without reading values: `AEGIS_DATABASE_URL`, `AEGIS_ENV`, `AEGIS_LOG_LEVEL`, `GITHUB_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL`, `GROQ_TIMEOUT_SECONDS`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_TIMEOUT_SECONDS`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `MISTRAL_API_KEY`, `MISTRAL_MODEL`, `OLLAMA_ENABLED`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`, `OLLAMA_CONTEXT_TOKENS`, `OLLAMA_MAX_OUTPUT_TOKENS`, `OLLAMA_KEEP_ALIVE`, `OLLAMA_WARMUP`, `XAI_API_KEY`, and `GROK_API_KEY`.

## 5. Capability and Reference Monitor model

`Capability` fields are `agent_id`, `task_id`, `operation`, exact `resource`, generated `capability_id`, status, creation/expiration/revocation times, reason, and attenuation metadata (`backend/capability/capability.py:29-115`). It is a server-side record, not a signed bearer object. IDs are labels; authorization searches the store by agent/task rather than accepting a presented token.

Grant normalizes resources, de-duplicates identical ACTIVE grants, stores the record in memory, and attempts JSONL logging (`backend/capability/capability_manager.py:19-70`). SQLite receives a history row only through service-level audit calls. Expiry is lazy on `is_active`; revocation mutates memory (`backend/capability/capability.py:58-66,109-115`).

Reference Monitor decision order is: select exact agent/task records; require operation; require normalized exact resource; require active status/TTL; return ALLOW with capability ID or DENY with `NO_CAPABILITY`, `RESOURCE_MISMATCH`, `CAPABILITY_EXPIRED`, or `CAPABILITY_REVOKED` (`backend/reference_monitor/monitor.py:29-172`). Audit failures are swallowed, so authorization is fail-closed but audit completeness is fail-open.

Classic properties:

| Property | Assessment |
|---|---|
| Complete mediation | **PI.** Strong inside GitHub/Drive execution engines and secure agent tools; broken in Drive preview; metadata routes and multiple control APIs bypass the core runtime; API Security uses a parallel evaluator. |
| Tamper resistance | **Not supported.** Same application process owns policies, store, providers, and logs; no kernel/TEE/MAC boundary. |
| Verifiability/simplicity | **Partially supported.** Core matcher is small and exact, but end-to-end surface is large, has duplicate stores/evaluators, swallowed errors, fallbacks, and stateful UI demos. |

## 6. Mathematical model and adaptive policy

The frame is `Theta={T,U}` with masses `m(T)`, `m(U)`, and `m(Theta)` summing to one (`backend/trust_engine/mass_function.py:11-57`). Given masses 1 and 2:

`K = t1*u2 + u1*t2`

`m12(T) = (t1*t2 + t1*q2 + q1*t2)/(1-K)`  
`m12(U) = (u1*u2 + u1*q2 + q1*u2)/(1-K)`  
`m12(Theta) = (q1*q2)/(1-K)`

`K` near one raises `TotalConflictError` (`backend/trust_engine/dempster_shafer.py:47-89`). The runtime does not catch it, so total conflict can become an availability/fail-closed ambiguity rather than a policy decision.

Static masses are authorized `(0.75,0.05,0.20)`, network denial `(0.10,0.60,0.30)`, file denial `(0.05,0.70,0.25)`, repeated denial `(0.05,0.80,0.15)`, generic denial `(0.10,0.55,0.35)`, and unknown `(0.05,0.05,0.90)` (`backend/trust_engine/evidence_mapper.py:25-59`). Production enables dynamic sensitivity, velocity, decay, and canaries; canonical experiments do not.

Thresholds are engineering parameters, not D-S theorems: RESTRICTED at `m(U)>=0.60` or `K>=0.50`; CRITICAL at `m(U)>=0.85` or `K>=0.80` (`backend/policy/thresholds.py:7-48`). A first ordinary denial remains NORMAL; a second proposed CRITICAL is capped to RESTRICTED; severe/repeated/canary events bypass the softening (`backend/policy/policy_engine.py:57-78`). RESTRICTED revokes write/network/execute/delete/keystore/memory-write/IPC; CRITICAL revokes all (`backend/revocation/revocation_controller.py:41-110`).

Recovery is internally inconsistent. Current service enables it, but RESTRICTED performs irreversible revocation while recovery restores only attenuated records (`backend/revocation/revocation_controller.py:67-79,134-182`). The state may return NORMAL while prior authority remains revoked. `attenuate_disbelief` can also round normalized components to `0.9999`, violating the mass tolerance and raising (`backend/trust_engine/trust_state.py:94-113`).

## 7. End-to-end protected operations

### GitHub execution

User connects a repository -> service validates `github.com`, probes metadata, and stores session/token in memory -> planner grants exact per-file READ/WRITE records -> background engine calls `SecurityRuntime.evaluate` -> only ALLOW invokes `read_file_content` or `write_file_content`; DENY sets `github_api_called=False` (`backend/github/github_execution_engine.py:378-538`). This engine path is **INU** against real GitHub in this audit and **IV** at code/recorded-demo level. Anonymous network/rate-limit fallbacks can fabricate content, so provider success must be based on explicit provider-call/status provenance, not UI completion.

### Drive execution

OAuth uses state, PKCE, read-only Drive metadata/content, email, and profile scopes (`backend/drive/drive_oauth.py:35-46,124-264`). Tokens are volatile and refreshable. Planner grants selected file IDs and creates probe nodes. Engine calls runtime before `fetch_file_content_bytes` (`backend/drive/drive_execution_engine.py:386-475`). This protected engine is **INU** against a real Drive account in this audit. The standalone preview endpoint is a confirmed bypass and prevents a general complete-mediation claim.

### Generic API Security

The seven-stage pipeline evaluates an `ApiCapabilityGrant` before credential lookup and provider dispatch (`backend/api_security/api_execution_engine.py:76-268`). A denial skips stages 5/6 and records zero dispatch. However, this is a separate in-memory authorization model, not the shared store/trust/policy loop. Its fallback from exact agent/task to any grant for the task permits cross-agent reuse (`backend/api_security/api_capability_service.py:203-215`). Minted API keys are returned but never stored/verified for request authentication (`backend/api_security/routes.py:261-354`).

## 8. Remaining product modules

| Module | Actual status |
|---|---|
| Overview | **PI/SIM.** Mixes backend report/event data with fixture trajectories and visual narrative. |
| Tasks/Agents | Backend task/agent CRUD exists, but active frontend pages include browser-side simulation; failed admission can still be presented as success. |
| Incidents | **PI.** Combines backend events with fixtures; no normalized Incident table. Sentinel is embedded here. |
| Sentinel Copilot / ATLAS-X | Backend retrieval and multiple LLM provider fallbacks exist; no tool-mediated state change was found. Prompt claims about non-bypassability exceed actual coverage. |
| NEXUS | **PI.** Backend builds graphs/timelines from SQLite and JSONL; explicit simulated demonstration mode exists. Frontend includes a fallback latency metric. |
| ATLAS/ATLAS-X pages | Source exists but routes are inactive in the current shell. |
| API Security | Functional volatile gateway plus simulations; not integrated with core D-S trust/revocation. |
| Monitoring stubs | Several monitoring/audit modules are one-line placeholders. |

## 9. Persistence and data model

SQLite has `agents` (18 observed rows), `tasks` (20), `capability_history` (69), `security_events` (53), `trust_snapshots` (73), `policy_transitions` (17), and `revocations` (4). Counts are a read-only observation of the supplied database, not benchmark results. Models have primary keys and indexes but no declared foreign keys (`backend/database/models.py:13-96`). Initialization uses `create_all` and one ad hoc column ALTER; there is no versioned migration system (`backend/database/database.py:36-43`).

Security events and snapshots are durable through SQLAlchemy; authority and active state are not. JSONL logs append event narratives, while HTML/PDF reports are generated artifacts. API-security “sealed” records are hashes of mutable in-memory data, not signatures or a previous-hash chain. “Immutable” and “cryptographically tamper-proof” are unsupported.

## 10. Threat model and findings

Protected assets include provider tokens, repository/Drive content, task authority, event history, trust state, and sandbox processes. Trusted components are the host application, Reference Monitor, capability store, provider gateways, and local persistence. Untrusted inputs include browser/API clients, agents, prompts, provider content, file paths/IDs, and external responses.

Highest-priority confirmed findings:

1. **Critical if exposed:** no control-plane authentication or tenant boundary; all policy, capability, OAuth, provider, event, and WebSocket routes accept anonymous callers.
2. **Critical confidentiality bypass:** Drive preview retrieves most files after a DENY; its boolean expression also always denies two hard-coded IDs irrespective of authorization (`backend/api/drive_routes.py:274`).
3. **High:** unauthenticated Drive OAuth configuration rewrites `.env`; redirect is not allowlisted (`backend/api/drive_routes.py:80-117`; `backend/drive/drive_oauth.py:106-179`).
4. **High:** API-capability agent fallback breaks agent isolation and endpoint prefix matching is over-broad (`backend/api_security/api_capability_service.py:203-215,294-307`).
5. **High:** minted API keys are decorative; credential connection/provider ownership is absent.
6. **Medium:** GitHub/Drive/API state is volatile; restart can display durable ACTIVE history with no corresponding enforceable record.
7. **Medium:** provider and audit response bodies/snippets may expose sensitive data; several routes echo raw exceptions.
8. **Medium:** SSRF validation is subject to DNS rebinding/TOCTOU and permissive test/example-name exceptions.
9. **Medium:** audit writes and telemetry broadcasts may fail silently; JSONL is not a cryptographic chain.
10. **Research critical:** D-S evidence dependence is unmodeled; repeated correlated denials can create unjustified certainty.

## 11. Existing evidence and experiments

The canonical artifact set contains 30 runs for each of normal, accidental violation, conflicting evidence, repeated violation, severe violation, unauthorized file, and unauthorized network. Recorded states are identical within scenarios: normal/unauthorized-network -> NORMAL; accidental/file/conflicting -> RESTRICTED; repeated/severe -> CRITICAL. Unauthorized attempts are recorded as blocked, but this primarily validates missing-capability enforcement; D-S operates after the denial.

Observed artifact means include normal final `(T,U,Q)=(.9324,.0243,.0432)` and unauthorized-network `(.5872,.3028,.1101)`. The latter exactly equals a deterministic combination of one authorized and one network-denial mass. This is arithmetic reproducibility, not statistical generalization. Revocation “latency” times a later state getter, and the overhead baseline is `_ = True`, so those figures do not measure the named causal intervals. Reported provenance/overhead in `docs/report.md` conflicts with result metadata.

This audit safely ran:

```text
python -m pytest -q -p no:cacheprovider \
  tests/unit/test_dempster_shafer.py \
  tests/unit/test_evidence_mapper.py \
  tests/unit/test_policy_engine.py
16 passed in 0.10s
```

Capability/revocation tests were not rerun because their global logger writes JSONL. Database/API/Docker/provider suites were not run.

## 12. Formalized intended invariants

Let `Authorize(a,t,o,r,s)` be the monitor decision over store `s`, `Dispatch` an external call, and `Active(c,now)` mean non-revoked and unexpired.

- Authorization-before-dispatch: `Dispatch(a,t,o,r) => Authorize(a,t,o,r,s)=ALLOW`. **Supported only for enumerated engine paths; false platform-wide because Drive preview bypasses it.**
- Exact authority: `ALLOW => exists c in s: c.agent=a and c.task=t and c.op=o and normalize(c.resource)=normalize(r) and Active(c,now)`. **Supported by the core monitor.**
- Temporal validity: `now>=c.expires_at => c cannot authorize`. **Supported lazily.**
- Revocation: `c.status=REVOKED => c cannot authorize`. **Supported in memory.**
- No automatic expansion: a policy downgrade should not create authority. **Current recovery does not recreate revoked caps, but UI/state language can imply restoration; requires clarification.**
- Durable continuity: history and enforcement survive restart consistently. **Not supported.**

No property has a machine-checked formal proof.

## 13. Defensible contributions

1. A concrete prototype joining task-scoped exact-resource capabilities with pre-dispatch provider mediation.
2. Correct normalized D-S fusion for a restricted binary frame, with explicit uncertainty and conflict telemetry.
3. An explainable closed loop from authorization event to evidence, policy, authority removal, persistence, and observability.
4. A heterogeneous-provider demonstration spanning filesystem-like GitHub/Drive resources and HTTP endpoint grants.
5. Useful forensic schemas and replay-oriented visualizations, with explicit simulated modes in parts of NEXUS.

Novelty limitations: capability systems, reference monitors, D-S fusion, adaptive access control, and provider gateways all have substantial prior art. The contribution is presently integration and prototype evaluation. Literature review is required before any novelty claim.

## 14. Limitations and threats to validity

Internal validity is limited by stale results, mismatched static/dynamic configurations, hard-coded labels, circular blocking metrics, invalid latency proxies, and demo fallbacks. Construct validity is limited because `m(U)` is heuristic evidence mass, not a calibrated probability of maliciousness, and “isolation” often means logical revocation/request rather than container stop. Statistical validity is limited by deterministic pseudoreplication and absent confidence-worthy sampling. External validity is limited to scripted local tasks and three provider surfaces. Reproducibility is limited by a dirty/untracked worktree, absent backend lockfile, older result commit, mutable external APIs, and incomplete environment metadata.

## 15. Reproducibility guidance

Before publication: create clean tagged static and dynamic evaluands; record commit plus diff/hash manifest; lock Python/Node dependencies; use disposable SQLite/log directories; mock provider writes; separate simulated and live runs; record hardware/OS/runtime; export JUnit; include configuration and random seeds; run equivalent baselines; use independent held-out task traces; report warm/cold distributions and bootstrap confidence intervals; and never infer provider success from authorization alone.

Safe setup with placeholders should use a fresh clone/copy and environment variables such as `GOOGLE_CLIENT_ID=<id>`, `GOOGLE_CLIENT_SECRET=<secret>`, `GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback`, `GITHUB_TOKEN=<token>`, and selected LLM key/model variables. Start backend with `uvicorn backend.main:app --host 127.0.0.1 --port 8000` and frontend with `npm --prefix frontend run dev`. Do not expose the backend beyond localhost until authentication and origin restrictions exist.

## 16. Evidence-backed conclusion

AEGIS-AI is a substantial research prototype with a real, testable core: exact task-scoped in-memory capability enforcement, mathematically correct binary normalized D-S fusion, policy-driven revocation, and rich local observability. Its strongest paper is an honest systems case study about application-level pre-dispatch governance and evidence-guided authority reduction. It cannot yet support claims of universal complete mediation, kernel-level isolation, cryptographic immutability, secure multi-user operation, calibrated threat detection, statistically generalizable effectiveness, or verified live cross-provider enforcement. The Drive preview bypass and unauthenticated control plane must be treated as blocking publication risks for strong security-guarantee language.
