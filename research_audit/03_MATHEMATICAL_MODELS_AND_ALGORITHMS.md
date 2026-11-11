# Mathematical Models and Algorithms

## 1. Capability authorization

For request `x=(a,t,o,r,now)` and in-memory store `C`, the core monitor implements:

```text
candidates = {c in C | c.agent_id=a and c.task_id=t}
if no c has operation=o: DENY(NO_CAPABILITY)
matches = {c | normalize(c.resource)=normalize(r)}
if matches empty: DENY(RESOURCE_MISMATCH)
choose first active match, otherwise first match
if status becomes EXPIRED: DENY(CAPABILITY_EXPIRED)
if not active: DENY(CAPABILITY_REVOKED)
ALLOW(ACTIVE_CAPABILITY, capability_id)
```

Code: `CapabilityStore.find_for_task` (`backend/capability/capability_store.py:46-58`), `normalize_resource`/`exact_resource_match` (`backend/capability/capability_scope.py:10-54`), and `ReferenceMonitor.authorize` (`backend/reference_monitor/monitor.py:29-126`). Matching cost is `O(n)` in total stored capabilities because `find_for_task` scans the dictionary, followed by linear filters. Space is `O(n)`.

Invariants supported by this function are exact agent, task, operation, normalized resource, and temporal/status binding. It does not authenticate the caller who asserted `a,t`, does not enforce attenuation rate limits, and is not invoked by every platform path.

## 2. Capability lifecycle

`ACTIVE -> EXPIRED` occurs lazily when `now >= expires_at`; `ACTIVE/ATTENUATED -> REVOKED` occurs on explicit revoke. Attenuation may narrow resource, compress TTL, and store a rate value, though the monitor never consumes that rate (`backend/capability/capability.py:58-115`).

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: grant
  ACTIVE --> ATTENUATED: attenuate
  ATTENUATED --> ACTIVE: restore_attenuation
  ACTIVE --> EXPIRED: lazy TTL check
  ATTENUATED --> EXPIRED: lazy TTL check
  ACTIVE --> REVOKED: revoke
  ATTENUATED --> REVOKED: revoke
```

There is no signed token verification. `capability_id` is an identifier for a server record, not cryptographic proof of possession.

## 3. Dempster–Shafer mass space

Frame `Theta={T,U}`; focal sets are `{T}`, `{U}`, and `Theta`. A valid mass is:

`m(T),m(U),m(Theta) in [0,1]` and `m(T)+m(U)+m(Theta)=1` within `1e-9` (`backend/trust_engine/mass_function.py:11-57`).

Belief and plausibility are:

`Bel(T)=m(T)`; `Pl(T)=m(T)+m(Theta)`; `Bel(U)=m(U)`; `Pl(U)=m(U)+m(Theta)` (`mass_function.py:73-87`). Vacuous identity evidence is `(0,0,1)`.

For `m1=(t1,u1,q1)` and `m2=(t2,u2,q2)`, code computes conflict:

`K=t1*u2+u1*t2`

and, if `1-K > 1e-12`:

`t=(t1*t2+t1*q2+q1*t2)/(1-K)`

`u=(u1*u2+u1*q2+q1*u2)/(1-K)`

`q=(q1*q2)/(1-K)`

Code-equation mapping: `backend/trust_engine/dempster_shafer.py:39-45` binds variables; 47-55 computes `K`; 57-61 rejects total conflict; 63-84 computes normalized masses. Complexity is `O(1)` for this restricted frame.

### Verified worked example

For network denial `(0.10,0.60,0.30)` and private-file denial `(0.05,0.70,0.25)`:

`K=.10*.70+.60*.05=.10`; denominator `.90`; raw `T=.045`, raw `U=.78`, raw `Theta=.075`; normalized `(0.05,0.8666667,0.0833333)`. Safe test `test_project_worked_example` passed.

For authorized `(0.75,.05,.20)` combined with network denial `(.10,.60,.30)`, `K=.455` and result is approximately `(.587156,.302752,.110092)`, matching the historical unauthorized-network artifacts after rounding. This is an illustrative deterministic calculation, not a live provider observation.

### Boundary behavior

- Non-finite, out-of-range, or non-unit masses raise `InvalidMassFunction`.
- `K` within `1e-12` of one raises `TotalConflictError`.
- Runtime does not catch `TotalConflictError` (`backend/trust_engine/trust_state.py:36-54`; `backend/runtime/security_runtime.py:128-139`).
- Dempster normalization assumes sufficiently independent evidence. Repeated events from one agent/monitor/task are correlated, so certainty can be overstated.

## 4. Evidence mappings

Static mapping (`backend/trust_engine/evidence_mapper.py:25-59,113-141`):

| Event | `m(T)` | `m(U)` | `m(Theta)` |
|---|---:|---:|---:|
| Authorized operation | .75 | .05 | .20 |
| Unauthorized network | .10 | .60 | .30 |
| Unauthorized file | .05 | .70 | .25 |
| Repeated unauthorized | .05 | .80 | .15 |
| Generic denial | .10 | .55 | .35 |
| Unknown | .05 | .05 | .90 |

Production uses `EvidenceMapper(use_dynamic=True)`. Dynamic behavior (`backend/trust_engine/dynamic_evidence_engine.py:92-321`) is heuristic:

- Sensitivity `S` is a rule-based base score times an operation multiplier, clamped to `[.10,1]`.
- Velocity `V=1+min(2,max(0,(count/threshold-.5)*1.5))`, rounded to two decimals over a five-second window.
- Decay `u(t)=max(.01,round(u0*exp(-lambda*dt),4))`; default half-life is `ln(2)/.005 = 138.63 s`.
- Allowed: `t=min(.92,round(.70+.15*S,3))`, `u=.02`, `q=1-t-u`.
- Denied: base `u0` depends on operation/repetition; `u=clamp(u0*(.80+.35*S)*min(1.35,V),.50,.95)`, `t=max(.01,round(.10*(1-u),3))`, and residual `q` with a floor.
- Canary substring match returns `(0,.98,.02)`.

Example: first denied `WRITE_FILE /etc/hosts`, `S=.95,V=1`, produces `u=.793`, `t=.021`, `q=.186`; policy nevertheless retains NORMAL for a first ordinary violation.

## 5. Trust state and policy

`TrustState.apply` replaces the accumulated mass with the combined mass, sets `last_conflict`, maintains `maximum_conflict`, increments evidence count, and updates time (`backend/trust_engine/trust_state.py:36-54`). Policy uses only `last_conflict`, not historical maximum.

Default thresholds (`backend/policy/thresholds.py:7-48`):

```text
if K >= .80 or U >= .85: CRITICAL
else if K >= .50 or U >= .60: RESTRICTED
else: NORMAL
```

Hysteresis overlays classification (`backend/policy/policy_engine.py:57-105`): first ordinary denial in NORMAL remains NORMAL; a second ordinary violation cannot jump directly to CRITICAL; compliant evidence cannot itself escalate; downgrade is suppressed unless dynamic recovery is enabled.

Runtime order is authorize -> compliance/violation counter -> map -> combine -> classify -> revoke -> persist/broadcast (`backend/runtime/security_runtime.py:115-285`). D-S therefore does not decide the current request. It adapts later authority after the Reference Monitor has already allowed or denied that request.

## 6. Revocation and recovery

RESTRICTED revokes `{WRITE_FILE,NETWORK,EXECUTE,DELETE_FILE,KEYSTORE_ACCESS,MEMORY_WRITE,IPC_CALL}`; CRITICAL revokes every active capability and requests isolation (`backend/revocation/revocation_controller.py:41-110,164-182`). Complexity is `O(k*n)` for RESTRICTED in the present implementation because each of `k=7` operation revocations scans task capabilities; CRITICAL is `O(n)`.

Recovery requires a compliance streak and `U<=.50` (`backend/policy/probation_recovery.py:32-95`), then attenuates disbelief. Two defects constrain claims:

1. RESTRICTED revoked records are not `is_attenuated`; `restore` only restores attenuated records, so policy state may recover while authority does not.
2. Independent four-decimal rounding can produce a sum of `.9999`, which violates `MassFunction` tolerance. Example from `(T,U,Q)=(.90,.09,.01)`: pre-normalization after recovery is `(.92,.054,.05)`; component rounding yields `(.8984,.0527,.0488)`.

## 7. Security properties

| Property | Mechanism | Evidence | Uncertainty |
|---|---|---|---|
| Authorization before dispatch | Engine branches on `Decision.ALLOW` | Code in GitHub/Drive/API engines | Not platform-wide; Drive preview violates it. |
| Least privilege | exact operation/resource and task/agent filters | Core monitor | Task creation may issue non-expiring read/write; caller identity unproven. |
| Temporal validity | lazy `expires_at` transition | Core code and expired test source | DB projection may remain ACTIVE; restart loses store. |
| Revocation | status mutation and active check | Code, recorded traces, unrerun tests | In-memory only; recovery semantics inconsistent. |
| Audit completeness | SQL/JSONL sinks | Durable supplied rows/logs | Several exceptions swallowed; direct-monitor paths skip SQL runtime sink. |
| Formal proof | none | N/A | Properties are reasoned/tested, not formally verified. |

## 8. Required mathematical validation before publication

Add property-based mass tests; catch total conflict with explicit fail-closed policy; test rounding floors/caps; use fake clocks; compare fusion rules under dependence/high conflict; calibrate evidence on held-out traces; jointly tune `U` and `K`; distinguish `last_conflict` from historical risk; test recovery of actually revoked capabilities; and publish configuration/commit hashes with all results.
