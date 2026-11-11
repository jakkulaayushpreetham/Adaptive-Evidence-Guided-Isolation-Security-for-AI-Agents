# Source-Code Evidence Index

This index maps major dossier claims to the active implementation. `IV` means verified by safe tests or supplied durable evidence; `INU` means code-supported but not rerun against live providers; `PI` partial; `SIM` demo/fallback.

| Claim | Repository-relative source and symbol | Lines | Evidence/status |
|---|---|---:|---|
| FastAPI composes the control plane | `backend/main.py`, `app`, `lifespan` | 27-86 | INU; imports 13 HTTP routers and WS; wildcard CORS. |
| No API authentication middleware is installed | `backend/main.py` | 38-75 | Static inspection; `Depends` usages are DB/service injection. |
| SQLite is default persistence | `backend/database/database.py`, `engine`, `init_database` | 9-43 | IV by read-only schema observation. |
| Enforcement capabilities are in memory | `backend/capability/capability_store.py`, `CapabilityStore` | 8-58 | INU. No rehydration. |
| Capability binds agent/task/op/resource/time/status | `backend/capability/capability.py`, `Capability` | 22-115 | IV for expiry semantics via pure code/tests available; not all lifecycle tests rerun. |
| Resource normalization rejects parent traversal | `backend/capability/capability_scope.py`, `normalize_resource` | 10-41 | INU; exact path/URI normalization. |
| Matching is exact normalized equality | `backend/capability/capability_scope.py`, `exact_resource_match`; `backend/reference_monitor/resource_matcher.py` | 44-54; 4-15 | INU. |
| Grant and revoke mutate server records | `backend/capability/capability_manager.py`, `grant`, `revoke*` | 19-197 | INU; logging failures swallowed. |
| Monitor denies missing/op/resource/expired/revoked authority | `backend/reference_monitor/monitor.py`, `authorize` | 29-172 | Source-supported; associated tests exist; not rerun because logging writes. |
| Runtime connects authorization to evidence/policy/revocation | `backend/runtime/security_runtime.py`, `evaluate` | 64-285 | INU/recorded evidence. |
| Runtime trust and policy states are per `(agent,task)` and volatile | `backend/runtime/security_runtime.py` | 59-62, 287-329 | INU. |
| CRITICAL early path is labelled fail-closed but returns monitor result | `backend/runtime/security_runtime.py` | 82-105 | PI; depends on prior revocation remaining complete. |
| Binary D-S masses are validated | `backend/trust_engine/mass_function.py`, `MassFunction` | 11-94 | IV; safe tests passed. |
| Normalized Dempster rule is correct | `backend/trust_engine/dempster_shafer.py`, `combine` | 33-89 | IV; safe tests passed. |
| Total conflict raises and is uncaught by runtime | `dempster_shafer.py`; `trust_state.py`; `security_runtime.py` | 31-61; 36-54; 128-139 | INU risk. |
| Static evidence constants | `backend/trust_engine/evidence_mapper.py`, `EvidenceMapper` | 25-59, 113-141 | IV; safe tests passed. |
| Dynamic sensitivity/velocity/decay/canaries | `backend/trust_engine/dynamic_evidence_engine.py` | 35-321 | INU; heuristic, rule-order dependent. |
| Trust accumulates last and maximum conflict | `backend/trust_engine/trust_state.py`, `apply` | 36-54 | IV at unit level; policy uses last only. |
| Temporal decay and recovery mass transforms | `backend/trust_engine/trust_state.py` | 67-113 | PI; rounding can violate strict mass invariant. |
| Thresholds are .60/.85 and .50/.80 | `backend/policy/thresholds.py`, `PolicyThresholds` | 7-48 | IV; safe policy tests passed. |
| First-strike hysteresis and compliant-event guard | `backend/policy/policy_engine.py`, `evaluate` | 37-114 | IV; safe policy tests passed. |
| Policy classification order | `backend/policy/policy_engine.py`, `_classify` | 116-165 | IV. |
| RESTRICTED revokes high-risk ops; CRITICAL all | `backend/revocation/revocation_controller.py`, `apply`, `_restrict` | 41-110, 164-182 | INU/recorded. |
| Recovery only restores attenuated, not revoked, caps | `backend/revocation/revocation_controller.py`, `restore` | 67-79, 134-162 | Confirmed static mismatch. |
| Normal service omits physical isolation manager | `backend/services/security_service.py`, `SecurityService.__init__` | 22-49 | Confirmed static. |
| SQLite records events/snapshots/transitions/revocations | `backend/services/audit_sink.py`, `SqlAlchemyAuditSink` | 67-202 | IV via database row counts. |
| Database has seven tables and no FKs | `backend/database/models.py` | 13-96 | IV by read-only schema. |
| JSONL audit writes are plain and failures suppressed | `backend/audit/audit_log.py`, `log_event` | 56-149 | Confirmed static. |
| GitHub connection/session uses REST and in-memory token | `backend/github/github_service.py`, `create_session` | 139-253 | INU live. |
| GitHub engine authorizes before provider calls | `backend/github/github_execution_engine.py`, `_execute_workflow` | 378-538 | INU live; deny branch explicitly skips call. |
| GitHub may synthesize data on anonymous failures | `backend/github/github_service.py` | 168-225, 345-359, 421-460 | SIM; UI success is ambiguous. |
| GitHub preview has direct monitor guard | `backend/api/github_routes.py`, `preview_file` | 145-198 | INU; skips trust/persistent runtime path. |
| GitHub write confirmation is client boolean/hard-coded identity | `backend/api/github_routes.py`, `execute_confirmed_write` | 370-425 | PI/security limitation. |
| Drive OAuth uses PKCE/state and read-only scopes | `backend/drive/drive_oauth.py`, constants and flow | 35-46, 124-264 | INU against Google. |
| Drive tokens are in memory and refreshable | `backend/drive/drive_oauth.py` | 80-87, 251-305 | INU. |
| Drive embedded vault substitutes without token | `backend/drive/drive_oauth.py`; `backend/drive/drive_client.py` | 89-98, 346-363; 28-232 | SIM. |
| Drive execution engine checks before fetch | `backend/drive/drive_execution_engine.py` | 386-475 | INU live. |
| Drive preview fetches after DENY for most IDs | `backend/api/drive_routes.py`, `preview_file` | 248-292 | Confirmed critical bypass. |
| OAuth configuration rewrites `.env` without auth | `backend/api/drive_routes.py`, `configure_oauth` | 80-123 | Confirmed high-risk behavior; not invoked. |
| API Security uses separate grants | `backend/api_security/api_capability_service.py`, `ApiCapabilityService` | 48-183 | INU/volatile. |
| API grants fall back across agent identity | same, `evaluate_request` | 185-283, especially 203-215 | Confirmed high-risk logic. |
| API pipeline skips provider on DENY | `backend/api_security/api_execution_engine.py`, `execute_pipeline` | 76-212 | INU. |
| API audit “seal” is not chained/signed/durable | same | 329-386 | Confirmed limitation. |
| Minted API key is not verified on execution | `backend/api_security/routes.py`, `mint_api_key`, `execute_api_request` | 261-370 | Confirmed decorative control. |
| NEXUS aggregates SQLite/JSONL and has simulated mode | `backend/services/nexus_service.py` | 81-190, 541-583, 721-892 | PI/SIM. |
| Frontend shell uses hash navigation and defaults to Drive | `frontend/src/App.jsx` | active route/shell state | Static frontend audit. |
| Tasks/Agents contain browser simulation behavior | `frontend/src/pages/TasksPage.jsx`; `frontend/src/utils/agentSimulationEngine.js` | page and simulator bodies | PI/SIM. |
| Overview/Incidents mix live and fixtures | `frontend/src/pages/Dashboard.jsx`; `IncidentsPage.jsx` | data initialization/fetch sections | PI/SIM. |
| GitHub frontend silently falls back locally | `frontend/src/pages/GitHubStudioPage.jsx` | connection/plan/execution catch paths | SIM fallback. |
| Drive frontend can report connected on fetch failure | `frontend/src/pages/DriveStudioPage.jsx` | auth initialization catch path | Confirmed UI truthfulness risk. |
| Frontend has no auth header/route guard | `frontend/src/api/client.js`; `frontend/src/App.jsx` | 1-23 and route shell | Confirmed static. |
| 210 canonical JSON results exist | `results/experiments/*.json`; `results/metrics/all_runs.csv` | 210 rows/files | IV by read-only aggregation. |
| Experiment harness uses static mapper/recovery off | `experiments/experiment_runner.py`, `build_run_context` | 134-168 | Confirmed configuration mismatch. |
| Blocking aggregation defaults no-attempt scenario to 1.0 | `experiments/benchmark.py` | 80-103 | Confirmed construct-validity defect. |
| Revocation latency measures a later getter | scenario modules | cited in Deliverable 5 | Confirmed metric mismatch. |
| Overhead baseline is `_ = True` | `experiments/overhead_benchmark.py` | 27-69 | Confirmed invalid comparative baseline. |

## Verification record

Safe command executed: `python -m pytest -q -p no:cacheprovider tests/unit/test_dempster_shafer.py tests/unit/test_evidence_mapper.py tests/unit/test_policy_engine.py`; result: **16 passed in 0.10 s**. Capability tests were not rerun because capability operations invoke the global JSONL audit logger. Provider, database, Docker, and external-service tests were not run.
