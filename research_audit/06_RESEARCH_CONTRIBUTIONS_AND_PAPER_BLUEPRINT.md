# Research Contributions and Paper Blueprint

## Recommended title

**AEGIS-AI: An Application-Level Reference-Mediation Prototype for Task-Scoped Autonomous-Agent Capabilities and Evidence-Guided Revocation**

Avoid “operating system kernel,” “formally verified,” “non-bypassable,” “production-grade,” and “zero-trust guarantee” in the title.

## Contribution matrix

| Potential contribution | Implementation evidence | Principle | Significance | Limitation | Validation |
|---|---|---|---|---|---|
| Task-scoped capability leases | `Capability`, manager/store, exact matcher | Least privilege, temporal authority | Concrete agent/task/op/resource binding | Volatile records; caller identity unauthenticated | Core tests/source; expiry not rerun |
| Pre-dispatch provider mediation | GitHub/Drive engines | Complete mediation | Shows provider credentials can be withheld after denial | Drive preview bypass; metadata/control paths differ | Code-supported, live providers not audited |
| D-S uncertainty representation | mass/combination/trust modules | Explicit uncertainty/conflict | Separates disbelief and ignorance | Independence/calibration unvalidated | 16 safe tests + deterministic artifacts |
| Evidence-guided authority reduction | runtime/policy/revocation | Adaptive least privilege | Denials can remove previously granted authority | Evidence acts after current denial; recovery mismatch | Source/artifacts; current config not rerun |
| Multi-provider governance | GitHub, Drive, API gateway | Uniform policy aspiration | Demonstrates heterogeneous resource forms | API gateway uses separate semantics/store | Partial |
| Auditable decision lifecycle | SQLite, JSONL, WS/SSE, NEXUS | Accountability | Rich explainability and replay surfaces | Logs can be omitted/tampered; split stores | Durable rows/artifacts exist |
| GitHub file-level controls | execution plans and exact paths | Object-level access | Useful demonstrator | Repo binding partly external to resource string; fallbacks | Partial/live unverified |
| Drive document-level controls | file-ID grants and OAuth | Document-scoped authorization | Separates account connection from task authority | Preview bypass blocks broad guarantee | Engine partial; live unverified |

These are engineering/research-prototype contributions. A literature review is required to determine novelty. Do not claim first-of-kind status.

## Research questions

1. RQ1: For operations routed through a protected provider engine, do exact task-scoped capabilities prevent out-of-scope dispatch before credential use?
2. RQ2: How does normalized D-S fusion represent uncertainty and conflict across benign, accidental, and adversarial agent traces?
3. RQ3: What additional security benefit and benign-task cost does evidence-guided revocation provide beyond static capability checks?
4. RQ4: Can one authorization contract provide consistent semantics across GitHub paths, Drive file IDs, and HTTP endpoints?
5. RQ5: What latency, throughput, and persistence overhead does application mediation add at each pipeline stage?
6. RQ6: How robust are trust and recovery decisions to correlated evidence, high conflict, threshold changes, and provider failures?

Testable hypotheses must be conditional and prospective. Example: “Within the instrumented engines and held-out workload, AEGIS will reduce unauthorized provider dispatch relative to OAuth-only access.” Do not state the result until measured.

## Paper blueprint

### Abstract

State the autonomous-agent authority problem, application-level design, restricted binary D-S model, implementation scope, and exact evaluated artifacts. Report only rerun measurements. Explicitly say it is not kernel enforcement and note any remaining bypass. **Cannot currently include generalized effectiveness or performance numbers.**

### 1. Introduction

Explain why authentication/OAuth does not provide per-task least privilege, why agents are confused-deputy risks, and why pre-dispatch mediation matters. Present contributions as a prototype integration and experimental framework.

### 2. Problem formulation

Define principals, tasks, capabilities, protected resources, provider credentials, authorization decisions, and trust state. Separate current-request authorization from post-decision adaptive policy.

### 3. Related work topics

Search: capability-based security (Dennis/Van Horn, object capabilities), reference monitors, language/runtime sandboxes, OAuth delegated authorization, agent tool security, prompt injection, adaptive access control, trust management, Dempster–Shafer evidence fusion, moving-target/zero-trust authorization, audit provenance, Linux LSM/eBPF/seccomp, confused deputy, multi-cloud policy enforcement. Verify every citation; do not invent authors/DOIs.

### 4. Threat model

Include malicious/compromised agent, excessive provider credential, scope drift, cross-task/agent reuse, expiry/revocation bypass, path substitution, prompt injection, malicious provider content, exfiltration, audit omission, and provider error. State that an attacker controlling the host/application/database is out of scope for current enforcement. Acknowledge unauthenticated control plane as a present implementation gap, not an assumption to hide.

### 5. Architecture

Use Deliverable 4 diagrams. Describe the core runtime and separate provider subsystems. Identify memory versus durable state and the actual trust boundary.

### 6. Capability authorization

Present the exact schema and algorithm from Deliverable 3. State that capabilities are server records, not signed bearer tokens. Discuss exact matching, TTL, revocation, and complexity.

### 7. Evidence-guided trust

Present the implemented formulas, static/dynamic mappings, thresholds, hysteresis, and independence caveat. Distinguish D-S mass from probability. Document total-conflict and recovery-rounding risks.

### 8. Adaptive enforcement

Explain RESTRICTED/CRITICAL revocation sets, logical versus physical isolation, persistence, and recovery mismatch. Do not claim self-healing restoration until fixed and validated.

### 9. Provider implementations

Separate GitHub engine, Drive engine/OAuth, generic API gateway, and UI demo/fallback behavior. Explicitly distinguish authorization ALLOW from provider success and real data from fallback.

### 10. Experimental methodology

Do not reuse the historical artifact set as the sole evaluation. Freeze a clean commit, run capability-only and adaptive variants, use independently labeled held-out traces, instrument provider-call boundaries, and use equivalent performance baselines. Include environment, sample sizes, warm-up, distributions, confidence intervals, and failure injection.

### 11. Results

**Not ready for a definitive paper.** May describe the supplied historical artifacts as preliminary prototype evidence, clearly dated/configured. Replace with current reruns before submission. Report zero-dispatch assertions, false restriction/task completion, authority reduction, calibration, latency components, and failures.

### 12. Security discussion

Evaluate classic reference-monitor properties, control-plane identity, restart semantics, log integrity, provider fallbacks, prompt injection, and D-S dependence. Include the Drive preview bypass until resolved and retested.

### 13. Limitations and validity

Use Deliverables 5 and 7. Emphasize application-level boundary, limited providers, heuristic masses/thresholds, deterministic scripts, unverified physical isolation, and dirty/stale provenance.

### 14. Future work

Authenticated operators/agents; one shared capability contract; durable transactional state; secure secret storage; redirect allowlists; mandatory provider mediation; signed/auditable records; formal model/model checking; calibrated evidence/reliability discounting; alternative fusion rules; adversarial corpus; kernel/sandbox enforcement; distributed-safe state.

### 15. Conclusion

Conclude only that the repository demonstrates a substantive application-level prototype and exposes a reproducible path to evaluating task-scoped agent authority. Do not claim broad security effectiveness without the recommended experiments.

## Claims that can be made now

- The core monitor uses exact agent/task/operation/resource records and checks status/expiration.
- The binary normalized D-S calculation matches its stated equations and passed pure unit tests.
- The runtime links authorization events to policy and in-memory authority removal.
- GitHub and Drive execution engines place an authorization decision before their content provider calls.
- Durable event/trust/revocation projections and historical experiment artifacts exist.

## Claims that cannot be made now

- All operations are non-bypassably mediated.
- The system is an OS kernel or tamper-resistant monitor.
- OAuth/Drive/GitHub enforcement was verified live by this audit.
- Audit logs are cryptographically immutable.
- D-S values are calibrated maliciousness probabilities.
- AEGIS outperforms RBAC, capabilities, OAuth-only, or other baselines.
- False-positive/detection/latency rates generalize beyond scripts.
- CRITICAL always physically isolates a container.
- Recovery safely restores least privilege.
