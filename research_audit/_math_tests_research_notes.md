# AEGIS-AI mathematics, trust, policy, and experimental-evidence audit

Audit date: 2026-10-19 (read-only inspection; no tests, application code, database, service, Docker, or network action was executed).

## Scope and evidence base

- Current worktree HEAD is `d47d1d8`; the worktree is substantially dirty/untracked. Findings describe the files as present, not a clean release.
- Directly opened or queried: 60 individual files (57 source/test/doc/result artifacts and 3 representative JSONL logs). In addition, the inventories of 211 `results/experiments/*.json` files and 200 `logs/*.jsonl` files were counted/indexed. No secret values are reproduced here.
- The canonical recorded benchmark says it was generated at commit `099b618`, with 5 warmups, 30 measured repetitions for each of seven scenarios, 210 measured records, and `docker_verified: false` (`results/metrics/run_config.json:1-21`). Both `099b618` and the report's stated `ba17243` are ancestors of current HEAD, but they are different commits.
- The two nominally topical documents `docs/dempster_shafer.md` and `docs/evaluation.md` contain only a title (`:1`). The substantive mathematical and evaluation claims are in `docs/report.md`.

## 1. Dempster-Shafer implementation: exact code-to-formula verification

### Frame and invariants

`MassFunction` represents only the three nonempty focal sets on the binary frame: `m(T)`, `m(U)`, and `m(Theta)` (`backend/trust_engine/mass_function.py:11-26`). It rejects non-finite values, values outside `[0,1]`, and sums not equal to one within `1e-9` (`:28-57`). The vacuous identity is `(0,0,1)` (`:59-71`). For this restricted focal-set model, `Bel(T)=m(T)` and `Pl(T)=m(T)+m(Theta)` are correctly implemented (`:73-87`). The implementation does not support arbitrary subsets beyond `{T}`, `{U}`, and `Theta`, which is adequate only for this binary design.

### Normalized combination

For `m1=(t1,u1,q1)` and `m2=(t2,u2,q2)`, the code implements:

```text
K      = t1*u2 + u1*t2
raw_T  = t1*t2 + t1*q2 + q1*t2
raw_U  = u1*u2 + u1*q2 + q1*u2
raw_Q  = q1*q2
m12(A) = raw_A / (1-K)
```

This is exactly normalized Dempster's rule for the implemented binary focal sets (`backend/trust_engine/dempster_shafer.py:39-84`) and matches the report equation (`docs/report.md:130-140`). `K >= 1-1e-12` is rejected as total/near-total conflict (`dempster_shafer.py:31,55-61`).

Worked static example (also asserted by `tests/unit/test_dempster_shafer.py:53-91`):

```text
m1 = denied network = (0.10, 0.60, 0.30)
m2 = denied file    = (0.05, 0.70, 0.25)
K = 0.10*0.70 + 0.60*0.05 = 0.10; denominator = 0.90
raw_T = .10*.05 + .10*.25 + .30*.05 = .045 => m(T)=.050000
raw_U = .60*.70 + .60*.25 + .30*.70 = .780 => m(U)=.866667
raw_Q = .30*.25 = .075                         => m(Q)=.083333
```

The result and sum-to-one invariant are correct. The vacuous identity and total-conflict failure are explicitly tested (`test_dempster_shafer.py:31-50,94-139`).

### Trust-state accumulation and conflict semantics

`TrustState.apply` combines the current fused mass with the new event mass, stores the step-local conflict as `last_conflict`, the maximum observed step conflict as `maximum_conflict`, and increments `evidence_count` (`backend/trust_engine/trust_state.py:36-54`). The policy consumes **only** `last_conflict`, not `maximum_conflict` (`backend/policy/policy_engine.py:48-55`). Consequently, a historically high contradiction can cease to affect policy after a later low-conflict update, even though it remains in telemetry as `maximum_conflict`.

Total-conflict handling is not closed in the runtime: `TrustState.apply` does not catch `TotalConflictError` (`trust_state.py:36-54`), and `SecurityRuntime.evaluate` calls it without handling (`backend/runtime/security_runtime.py:128-139`). An exactly/near-exact contradictory update can therefore raise through the security decision path rather than deterministically fail closed.

### Dependence assumption

Normalized Dempster combination presumes suitably independent evidence sources. Here successive observations are usually produced by the same reference monitor, agent, task, capability state, and often repeated operation (`SecurityRuntime.evaluate`, `security_runtime.py:64-175`). Treating correlated repeated denials as independent can drive masses toward certainty too quickly. There is no source reliability discounting, dependence correction, cautious rule, Yager/Dubois-Prade alternative, or explicit justification for normalization under high conflict. This is the main mathematical-validity limitation.

## 2. Evidence mapping and dynamic formulas

### Static mapper

The static constants match the report table exactly: authorized `(0.75,.05,.20)`, network denial `(.10,.60,.30)`, file denial `(.05,.70,.25)`, repeated denial `(.05,.80,.15)`, generic denial `(.10,.55,.35)`, unknown `(.05,.05,.90)` (`backend/trust_engine/evidence_mapper.py:25-59`; report `:119-129`). Dispatch is decision/operation based, with `repeated=True` overriding denial type (`evidence_mapper.py:113-141`). These values are policy calibration assumptions, not learned likelihoods.

A useful second calculation explains the recorded `unauthorized_network` endpoint. Combining authorized evidence with a network denial gives:

```text
K=.75*.60 + .05*.10 = .455; denominator=.545
raw_T=.75*.10 + .75*.30 + .20*.10=.320 => m(T)=.587156
raw_U=.05*.60 + .05*.30 + .20*.60=.165 => m(U)=.302752
raw_Q=.20*.30=.060                         => m(Q)=.110092
```

These round to `.5872/.3028/.1101`, exactly the means recorded for all 30 deterministic `unauthorized_network` runs (`results/metrics/scenario_summary.csv:4`). This is reproducibility of a deterministic calculation, not evidence of statistical generalization.

### Dynamic mapper

Production wiring currently enables dynamic mapping and dynamic recovery (`backend/services/security_service.py:28-49`), while the experiment harness explicitly builds `EvidenceMapper()` in static mode and recovery-disabled `AdaptivePolicyEngine` (`experiments/experiment_runner.py:134-168`). Therefore the canonical benchmark does **not** evaluate the current production configuration.

The dynamic formulas are:

- Resource sensitivity: rule-based base score times an operation multiplier, clamped to `[.10,1]` and rounded to 3 decimals (`backend/trust_engine/dynamic_evidence_engine.py:92-150`). Rules overlap and first-match order matters; they have no empirical calibration record.
- Velocity: after appending an event to a 5-second per-agent/task window, `V=1+min(2,max(0,(count/threshold-.5)*1.5))`, rounded to 2 decimals (`:153-194`). With default threshold 4, counts 1,2,3,4,8 produce approximately `1,1,1.38,1.75,3`. Thus amplification starts before the stated “exceeds threshold” condition, and the maximum is reached around twice the threshold.
- Decay: `u(t)=max(.01, round(u0*exp(-lambda*dt),4))` (`:205-219`). At default `lambda=.005`, half-life is `ln(2)/.005=138.63 s`, agreeing with the comment. This is an engineering decay, not standard D-S discounting by source reliability.
- Allowed event: `t=min(.92, round(.70+.15*S,3))`, `u=.02`, `q=1-t-u` (`:278-293`).
- Denied event: choose base `u0` (`.68` network, `.70` file, `.82` repeated); calculate `scaled_u=u0*(.80+.35*S)*min(1.35,V)`, clamp `u` to `[.50,.95]`, set `t=max(.01, round(.10*(1-u),3))`, and set the residual `q` with floor `.02` plus an excess correction (`:294-321`).
- Canary substring match short-circuits to `(0,.98,.02)` regardless of authorization decision (`:254-270`). Patterns are simple case-insensitive substrings (`:35-85`), so collision/false-trigger behavior needs study.

Illustration for a first denied `WRITE_FILE /etc/hosts` at default velocity `V=1`: `S=.95`, so `u=.70*(.80+.35*.95)=.79275 -> .793`, `t=.021`, `q=.186`. The mass is internally valid. In the runtime, the first ordinary denial is nevertheless held at NORMAL by policy hysteresis (`policy_engine.py:57-78`).

### Temporal decay and recovery-mass hazards

`apply_temporal_decay` removes stale mass from `U` and moves it to `Theta`, with a `.95` uncertainty cap and recomputed `T` (`trust_state.py:67-92`). It updates the clock only when the change exceeds `.001`. This is not the same operation as discounting the entire mass function, and the cap can cause support redistribution into `T`.

`attenuate_disbelief` can fail the strict mass invariant due to independent 4-decimal rounding after normalization (`trust_state.py:94-113` versus `mass_function.py:28-57`). Concrete reachable illustration: starting `(T,U,Q)=(.90,.09,.01)` with factor `.40` produces pre-normalization `(.92,.054,.05)`, total `1.024`; rounded normalized components are `(.8984,.0527,.0488)`, summing to `.9999`, which violates the `1e-9` tolerance and raises `InvalidMassFunction`. No test covers caps/floors/rounding boundaries.

## 3. Policy, revocation, and restoration behavior

Default thresholds are `U>=.60` RESTRICTED, `U>=.85` CRITICAL, `K>=.50` RESTRICTED, and `K>=.80` CRITICAL (`backend/policy/thresholds.py:7-48`; `policy_engine.py:116-165`). They are correctly labeled prototype parameters rather than D-S constants.

Actual transition semantics are more nuanced than the report's monotonic state diagram (`docs/report.md:144-172`):

- A first ordinary denial in NORMAL remains NORMAL; a second denial proposed as CRITICAL is capped to RESTRICTED. Repeated, execute, delete, keystore, or canary events bypass this softening (`policy_engine.py:57-78`; `security_runtime.py:141-157`).
- A compliant event cannot itself escalate posture (`policy_engine.py:80-85`).
- Default engine mode suppresses downgrades (`:87-105`), but the application singleton enables recovery (`security_service.py:31-34`). After 4 compliant events and `U<=.50`, RESTRICTED may become NORMAL and disbelief is attenuated (`backend/policy/probation_recovery.py:32-95`). CRITICAL recovery remains disabled by default (`:50-58`).
- In CRITICAL, runtime returns early as fail-closed but still calls the reference monitor; it does not generate/apply further evidence or audit the attempt through the normal sink path (`security_runtime.py:82-105`).

RESTRICTED revokes WRITE, NETWORK, EXECUTE, DELETE, KEYSTORE, MEMORY_WRITE, and IPC capabilities (`backend/revocation/revocation_controller.py:41-49,81-95,164-182`); CRITICAL revokes all and requests isolation (`:97-110`). These enforcement paths are real in-memory state changes, and revocation denial is tested (`tests/unit/test_revocation.py:13-173`).

Critical recovery defect: transition back to NORMAL calls `restore`, but `restore` only restores `is_attenuated` capabilities (`revocation_controller.py:67-79,134-162`). RESTRICTED uses irreversible `Capability.revoke`, setting status REVOKED (`backend/capability/capability.py:109-115`), not attenuation. Thus policy may announce NORMAL/probation recovery while previously revoked write/network/etc. authority remains revoked. `tests/integration/test_dynamic_adaptive_os.py:84-95` checks only that retained READ succeeds and the state label becomes NORMAL; it never verifies restoration of a capability actually revoked at RESTRICTED. The separate `RestorationPolicy` says automatic same-task restoration is disabled (`backend/revocation/restoration_policy.py:13-50`), conflicting with the dynamic-recovery feature narrative.

## 4. Test audit and safe execution classification

There are currently 140 syntactically discoverable test functions (114 synchronous unit, 17 synchronous integration, 9 async), far beyond the report's historical “39 passed, 1 skipped” claim (`docs/report.md:4-7`). No JUnit/XML or immutable test-run artifact was found to substantiate that historical count. Tests were not executed during this audit.

The 33 tests in the nine directly relevant math/trust/policy/revocation files provide good deterministic checks for: mass validity and identity; the worked D-S example; total conflict; static mapping; basic sensitivity/velocity/decay/canary behavior; thresholds and first-strike hysteresis; basic probation; actual revocation; the in-memory adaptive lifecycle (`tests/unit/test_dempster_shafer.py`, `test_trust_state.py`, `test_evidence_mapper.py`, `test_dynamic_evidence_engine.py`, `test_policy_engine.py`, `test_probation_recovery.py`, `test_revocation.py`; `tests/integration/test_dynamic_revocation.py`; `test_dynamic_adaptive_os.py`).

Safe, hermetic candidates—if run later with bytecode disabled and a verified no-log audit logger—are the pure math/state tests: `test_dempster_shafer.py`, `test_trust_state.py`, `test_evidence_mapper.py`, most of `test_dynamic_evidence_engine.py`, `test_policy_engine.py`, and `test_probation_recovery.py`. `pytest.ini:1-4` disables pytest's cache provider, but Python can still create `__pycache__` unless `PYTHONDONTWRITEBYTECODE=1` is set.

Do not classify the full suite as read-only:

- Capability-manager tests may append JSONL through the global audit logger (`backend/capability/capability_manager.py:54-68,107-121,147-161,183-197`).
- Persistence explicitly creates a SQLite DB, albeit under pytest `tmp_path` (`tests/integration/test_persistence.py:23-28`).
- API tests import the application singleton and issue mutating POST requests, using its database-backed sink (`tests/integration/test_security_api.py:1-67`; `security_service.py:38-48`).
- Agent isolation can create/start/stop/remove real Docker containers (`tests/integration/test_agent_isolation.py:18-88`).
- `test_dynamic_revocation.py:48-53` attempts real Docker before falling back, so it is not safely hermetic as written.

Missing/high-value tests include: total-conflict runtime fail-closed behavior; commutativity/associativity/property tests over valid masses; high-conflict alternative rules; rounding/cap/floor boundaries; temporal clock behavior with a fake clock; velocity out-of-order timestamps and concurrency; canary collision/authorized-canary cases; threshold equality boundaries; `last_conflict` versus historical maximum; restoration of an actually revoked capability; no authority expansion after nominal recovery; and equivalence/difference tests between static benchmark and dynamic production modes.

## 5. Recorded experiments, fixtures, and validity

### What the recorded files say

`results/metrics/scenario_summary.csv:1-8` records 30/30 identical outcome classes per scenario: NORMAL for normal and unauthorized-network, RESTRICTED for accidental/file/conflicting, and CRITICAL for repeated/severe. It records 100% operation blocking and 0 missed detection in all scenarios with unauthorized attempts; normal has no unauthorized attempts but the aggregation assigns a default blocking rate of 1.0 (`experiments/benchmark.py:80-103`). The 29-pair threshold sweep records zero normal-workload false revocations across all pairs (`threshold_sweep_summary.json:1-129`). These are historical, deterministic prototype outcomes.

The report is stale/internally inconsistent:

- Report provenance says baseline `ba17243` (`docs/report.md:4-7`); `run_config.json:2-4` says `099b618`.
- Report overhead says `+0.0535 ms` (`docs/report.md:197-199`); the canonical `overhead_summary.json:1-25` says `+0.0593 ms` and 11,946.31% relative overhead.
- Report describes static evidence as a limitation (`docs/report.md:202-207`), while current application wiring is dynamic; the recorded benchmark remains static.
- Current first-strike hysteresis predicts different single-denial final states from the old results. The result dataset should not be presented as evidence for current HEAD.

### Major experimental-validity limitations

1. **No independent evaluation data.** Scenario labels, mapping masses, and policy thresholds are hand-authored in the same project. There is no external corpus, real-agent trace set, annotator protocol, or held-out calibration/test split.
2. **Pseudoreplication.** Runs are behaviorally deterministic; UUIDs and timing vary, but outcomes/masses repeat. Thirty copies do not provide 30 independent samples or meaningful confidence intervals. `conflicting_evidence_all_runs.csv` shows the same final masses and state; only timings vary.
3. **Circular blocking metric.** Unauthorized operations are already denied by lack of capability at the reference monitor. “100% blocking” primarily validates static capability mediation, not D-S detection quality. D-S acts after denial (`security_runtime.py:115-175`).
4. **Weak completion and false-revocation labels.** Most adversarial scenarios define completion as at least one authorized operation and hard-code `false_revocation=False` (for example `experiments/unauthorized_file.py:79-103`; the same pattern appears across adversarial scenarios). This cannot estimate benign disruption or distinguish justified from unjustified revocation. The normal scenario is the only one deriving false revocation from revoked count.
5. **Configuration provenance gap.** `ExperimentConfig` stores evidence masses (`experiments/experiment_config.py:47-65`), but `build_run_context` never passes them into `EvidenceMapper` (`experiment_runner.py:144-156`). Changing those config fields would change metadata, not experimental behavior.
6. **Threshold sweep is narrow.** It varies only U restriction/critical thresholds (`experiments/threshold_sweep.py:50-77`), holds conflict thresholds and masses fixed, reuses the same deterministic scenarios, and evaluates only 10 repeated runs per pair. It does not assess ROC/PR tradeoffs, calibration, or joint parameter interactions.
7. **Invalid revocation-latency measure.** Scenario code times a subsequent `get_security_state` lookup as a proxy, after synchronous revocation has completed (e.g. `unauthorized_network.py:67-73`, `unauthorized_file.py:72-76`, `repeated_violation.py:94-101`, `conflicting_evidence.py:86-90`). Recorded ~microsecond values are state-query latency, not detection-to-enforcement latency.
8. **Invalid overhead baseline.** The baseline is only `_ = True`, while the treatment constructs a fresh runtime and measures a full call (`experiments/overhead_benchmark.py:27-69`). The absolute number is environment-specific, the relative percentage is dominated by a sub-microsecond non-equivalent baseline, and no OS/Python/hardware metadata or repeated-process methodology is recorded.
9. **No current-code provenance lock.** Results are from ancestor `099b618`; the current dirty/untracked worktree is not reproducibly identified by a commit plus diff/content hashes/dependency lock/environment manifest.
10. **Docker not verified.** Canonical config explicitly records `docker_verified:false`; claims about physical isolation therefore require separate evidence.

The 200 JSONL logs are operational/demo artifacts, not a clean experimental dataset. Sampled records contain grant/use/deny/revoke and state-before/state-after fields, but the file logs generally narrate policy reasons; trust snapshots are persisted through the SQLAlchemy sink (`backend/services/audit_sink.py:103-129`) rather than consistently embedded in JSONL. Logs span later dates and mixed task/Drive/demo contexts, so they should not be pooled with the September canonical benchmark without a declared selection rule. No secrets were copied into this note.

## 6. Recommended experiments and acceptance criteria

1. **Freeze two evaluands:** tag clean commits for (a) static baseline and (b) dynamic production mode; store commit, dirty flag, dependency lock hash, OS/Python/CPU, random seed, config, and content hashes beside results.
2. **Build independent labeled traces:** benign success, benign mistakes, prompt injection, scope drift, bursty automation, repeated/correlated events, canary collisions, and mixed evidence. Split calibration and held-out evaluation by task/agent/source, not by duplicated run.
3. **Ablation study:** capability-only; capability+D-S static; dynamic sensitivity only; +velocity; +decay; +canary; +recovery. Report incremental detection benefit and benign task cost.
4. **Fusion alternatives:** compare normalized Dempster, unnormalized conjunctive/TBM, Yager, Dubois-Prade, cautious rule, and a scalar/log-odds baseline under controlled dependence and high conflict. Primary metrics: Brier/log score where probabilities are derived, calibration error, time-to-correct-state, false restrictions per 1,000 benign actions, and post-denial authority loss.
5. **Dependence stress test:** replay the same denial N times versus N independent sensors; ensure the model does not claim equivalent evidential strength. Add reliability discount factors learned only on calibration data.
6. **Threshold evaluation:** nested cross-validation or held-out selection; sweep U and K jointly; report ROC/PR curves, confidence intervals, sensitivity to mass perturbations, and operational cost weights.
7. **Recovery safety experiment:** begin with a capability that RESTRICTED truly revokes, obtain the required compliant streak using retained authority, then assert both state and every capability status/scope/TTL. Test adversarial alternating compliance and violations, clock decay, and operator-authorized restoration.
8. **Latency benchmark:** compare equivalent protected-operation bodies; time reference-monitor decision, mapping, fusion, policy, revocation mutation, audit persistence, and isolation separately. Use many inner iterations, multiple fresh processes, bootstrap CIs, and report cold/warm results. Measure revocation at the mutation boundary, not a later getter.
9. **Fault injection:** total conflict, audit DB unavailable, WebSocket failure, Docker unavailable, mass-rounding exceptions, clock jumps, concurrent same-task operations. Acceptance criterion: deterministic fail-closed authorization with an observable audit event and no partial authority restoration.
10. **Re-run current tests safely:** pure tests in an isolated temp worktree with `PYTHONDONTWRITEBYTECODE=1`; DB/API/Docker suites in disposable resources. Export JUnit plus environment manifest so pass/skip claims are auditable.

## 7. Defensible contributions and limitations

Defensible contributions:

- A clear prototype closed loop connecting task-scoped capabilities, complete mediation, explicit uncertainty, evidence accumulation, policy states, real in-memory revocation, and optional isolation.
- A mathematically correct normalized Dempster rule for the stated binary restricted focal-set model, with useful conflict telemetry and a reproducible worked example.
- Explainable policy thresholds, first-strike hysteresis, dynamic context features, and a concrete artifact schema for per-event trajectories.
- A useful engineering demonstration that denial evidence can drive later removal of previously granted authority; this is stronger than static access checking alone.

Limit claims to the above prototype demonstration. The repository does not presently establish calibrated trust estimation, superiority to Bayesian/scalar baselines, general detection accuracy, zero false revocation beyond one scripted benign workload, statistically generalizable rates, production-grade self-healing, or verified physical containment in the canonical benchmark. Resolve the recovery/revocation mismatch, total-conflict exception path, and recovery rounding failure before claiming safe adaptive restoration.
