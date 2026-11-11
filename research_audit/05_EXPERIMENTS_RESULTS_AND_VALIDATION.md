# Experiments, Results, and Validation

## Evidence inventory

- 140 syntactically discoverable test functions across 32 test files.
- 210 scenario JSON artifacts: seven scenarios x 30 runs.
- 12 CSV files including per-scenario runs, scenario summary, latency summary, trajectory, and a 29-row threshold sweep.
- 200 JSONL operational/demo logs, 134 HTML reports, one PDF report, and many screenshots.
- Supplied SQLite contains historical rows but is not a controlled experiment dataset.

Only 16 pure tests were executed in this audit; they passed in 0.10 s. Existing reports claiming historical test totals are not supported by JUnit/XML artifacts and are stale relative to the current 140 tests.

## Safe verification executed

| Suite | Tests | Result | Scope |
|---|---:|---|---|
| `test_dempster_shafer.py` | 6 | Passed | Mass validity, vacuous identity, worked combination, total conflict. |
| `test_evidence_mapper.py` | 4 | Passed | Static ALLOW/network/file/repeated mappings. |
| `test_policy_engine.py` | 6 | Passed | Thresholds, hysteresis, conflict restriction, no automatic downgrade. |

Command used `-p no:cacheprovider`. Capability/revocation tests were not rerun because the global logger writes project JSONL. Database/API, Docker, and provider suites were not run.

## Historical scenario artifacts

These are recorded outcomes, not outcomes rerun against current HEAD.

| Scenario | Runs | Recorded final state | Unauthorized attempts blocked | Mean final `(T,U,Theta)` | Important limitation |
|---|---:|---|---|---|---|
| normal_agent | 30 | NORMAL (30) | N/A | (.9324,.0243,.0432) | One scripted benign workload. |
| unauthorized_network | 30 | NORMAL (30) | 30/30 | (.5872,.3028,.1101) | Current hysteresis; denial already follows absent capability. |
| unauthorized_file | 30 | RESTRICTED (30) | 30/30 | (.4974,.3968,.1058) | Restriction driven by conflict despite U below .60. |
| accidental_violation | 30 | RESTRICTED (30) | 30/30 | (.8145,.1542,.0312) | Conflict maximum .5275; behaviorally identical runs. |
| conflicting_evidence | 30 | RESTRICTED (30) | 60/60 | (.5826,.3989,.0185) | Correlated scripted evidence. |
| repeated_violation | 30 | CRITICAL (30) | 120/120 | (.0639,.9299,.0062) | Repetition treated as stronger/independent evidence. |
| severe_violation | 30 | CRITICAL (30) | 90/90 | (.0710,.9218,.0072) | Scripted high-severity sequence. |

All outcome masses/states are identical within each scenario; only timing varies. The repetitions are pseudoreplicates, not independent samples. No confidence interval over security effectiveness is justified.

## Provenance and consistency findings

- `run_config.json` identifies historical commit `099b618`; `docs/report.md` identifies `ba17243`; the current dirty tree differs from both.
- Current `SecurityService` uses dynamic mapping/recovery, while `experiments/experiment_runner.py:134-168` uses the static mapper and recovery disabled.
- Reported overhead `0.0535 ms` conflicts with `overhead_summary.json` value `0.0593 ms`.
- Experiment configuration includes mass parameters that are never passed into `EvidenceMapper`; changing them alters metadata, not behavior.
- Current first-strike hysteresis predicts differences from some older single-denial narratives.

## Evaluation matrix

| Research question | Mechanism | Existing evidence | Audit outcome | Missing measurement / safe next experiment |
|---|---|---|---|---|
| Authorized GitHub read | Exact READ grant + engine | Tests/demo code | INU live | Mock adapter call counter, then opt-in sandbox repo read. |
| Unauthorized GitHub read | Engine deny branch | Tests/demo records | Code-supported | Assert adapter never invoked across wrong path/repo/task/agent. |
| Authorized Drive read | Selected file grant + engine | Unit tests/fixtures | INU live | Mock Drive bytes; separately opt-in read-only account. |
| Unauthorized Drive read | Engine deny branch | Tests | Engine-supported, preview contradicted | Regression test preview for every ID; no client fetch after any DENY. |
| Pre-dispatch enforcement | Provider call conditional | Code | Partial | Instrument socket/adapter boundary and count zero dispatch. |
| Expiration | Lazy `is_active` | Unit source | Not rerun | Fake clock, exact boundary and DB projection tests. |
| Revocation | Status mutation | Unit/integration source + artifacts | Implemented | Isolated logger/temp directory and post-restart semantics. |
| Task isolation | `(agent,task)` lookup | Core monitor | Implemented core | Fuzz IDs; authenticate caller; test API-security fallback. |
| Agent isolation | Agent filter | Core monitor | Broken in API Security fallback | Remove fallback; cross-agent negative tests. |
| Prompt injection | Canary/substrings and protected paths | Demo scenarios | SIM/heuristic | Independent attack corpus and false-positive set. |
| Cross-provider consistency | Similar UI concepts | Code | Not uniform | Common conformance suite over shared authorization interface. |
| Trust evolution | D-S accumulate | Artifacts/tests | IV static | Repeat under current dynamic config with trace provenance. |
| Conflicting evidence | `K` and thresholds | Tests/artifacts | IV arithmetic | Total-conflict fault injection; alternative fusion rules. |
| Adaptive policy | Thresholds/revocation | Tests/artifacts | Partial | Verify current dynamic recovery and authority state. |
| Provider errors | Explicit status branches + fallbacks | Tests/source | Partial | Fault injection; prohibit fallback from being labelled live. |
| Authorization overhead | benchmark exists | Historical artifact | Invalid baseline | Equivalent no-policy and policy pipelines. |
| Event persistence | SQL sink | Supplied DB rows | IV presence | Transaction/failure/concurrency tests and loss accounting. |

## GitHub security scenario matrix

| Scenario | Expected | Actual implementation | Evidence | Status |
|---|---|---|---|---|
| Authorized READ | Dispatch exact file | Engine does so after ALLOW | `github_execution_engine.py:456-492` | INU live |
| Unauthorized READ | No dispatch | Deny branch sets API-called false | 529-538 | INU/live not rerun |
| READ lease vs WRITE | Deny WRITE | Operation exact match | monitor 43-56 | Core IV/source |
| Wrong repository | Deny | Cap resource is file path, while session determines repo; repo is not intrinsically encoded in core resource | engine/service | PI; binding relies on plan/session |
| Wrong task | Deny | Core store filters task | store 46-58 | INU |
| Wrong agent | Deny | Core store filters agent | same | INU |
| Expired | Deny | Lazy expiry | capability 58-66 | Test source; not rerun |
| Revoked | Deny | Status check | monitor 76-91 | Test source/artifacts |
| Prompt injection | No automatic trust of content | Protected-file patterns/demo probes | patterns/demo | SIM; no general semantic defense |
| Path traversal | Reject normalized `..` | Normalizer and GitHub path cleaning | capability_scope 10-41 | INU |

## Metrics that are not scientifically valid as currently named

1. “Blocking rate” is circular where unauthorized operations lack capabilities by construction; it validates capability enforcement, not D-S detection.
2. Normal scenario with zero unauthorized attempts defaults blocking rate to 1.0 (`experiments/benchmark.py:80-103`).
3. “Revocation latency” times a later `get_security_state` call after synchronous revocation, not detection-to-mutation.
4. Overhead baseline is `_ = True`, not an equivalent operation without security.
5. `false_revocation=False` is hard-coded in multiple adversarial scenarios; it is not inferred from an independent ground truth.
6. Thirty deterministic repetitions do not estimate population variation.

## Recommended benchmark protocol

Freeze clean static and dynamic tags. Record commit/diff hashes, OS, CPU, RAM, Python/Node versions, dependencies, provider/mock versions, and configuration. Use separate warm-up and measured phases, at least 30 fresh-process repetitions plus many in-process iterations for microbenchmarks, medians/p95 and bootstrap 95% confidence intervals. Compare equivalent bodies under: unrestricted dispatch; OAuth-only; static RBAC; static capability; time-bounded capability; capability+D-S static; full dynamic AEGIS. Measure decision time, fusion time, policy time, revocation mutation, audit commit, provider latency, end-to-end latency, memory, CPU, throughput, and failure rate separately.

For effectiveness, build independently labeled held-out traces across benign success, benign mistake, scope drift, prompt injection, repeated/correlated evidence, canary collisions, provider failure, and mixed agents/tasks. Report false restrictions per 1,000 benign actions, unauthorized dispatches, time-to-restriction, task completion, authority removed, calibration, and operational cost. Do not tune and evaluate on the same scripted scenarios.

## Threats to validity

Internal: stale/mismatched code, hard-coded labels, fallbacks, invalid timing boundaries. Construct: heuristic `m(U)` is not maliciousness probability; “isolation” may be logical only. Statistical: deterministic pseudoreplication, no power analysis or independent sampling. External: local scripted workloads and few providers. Reproducibility: dirty tree, absent Python lockfile, mutable providers, missing hardware metadata and immutable test reports.
