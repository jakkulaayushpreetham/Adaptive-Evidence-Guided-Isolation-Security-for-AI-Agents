<div align="center">

# AEGIS-AI

### Adaptive Evidence-Guided Isolation Security for Autonomous AI Agents

**A runtime security control plane that gives AI agents only the authority their current task requires - and takes that authority away when the evidence changes.**

[![Research Prototype](https://img.shields.io/badge/status-research_prototype-0b1220?style=for-the-badge&labelColor=0b1220&color=00d4a7)](#research-position-and-boundaries)
[![Python](https://img.shields.io/badge/Python-FastAPI-0b1220?style=for-the-badge&logo=python&logoColor=white&color=3776AB)](#technology-stack)
[![React](https://img.shields.io/badge/React-Vite-0b1220?style=for-the-badge&logo=react&logoColor=61DAFB&color=20232A)](#technology-stack)
[![Security](https://img.shields.io/badge/security-capability_based-0b1220?style=for-the-badge&logo=securityscorecard&logoColor=white&color=7C3AED)](#how-aegis-ai-works)
[![Paper](https://img.shields.io/badge/read-the_research_paper-0b1220?style=for-the-badge&logo=readthedocs&logoColor=white&color=E11D48)](docs/paper/AEGIS-AI_IJIES_Paper.pdf)

[Read the paper](docs/paper/AEGIS-AI_IJIES_Paper.pdf) · [Explore the architecture](#architecture-blueprint) · [Trace one decision](#one-request-through-the-entire-system) · [Reproduce the evaluation](#reproduce-the-research) · [Run locally](#quick-start)

<table>
  <tr>
    <td align="center"><strong>10</strong><br/><sub>Operation classes</sub></td>
    <td align="center"><strong>3</strong><br/><sub>Adaptive postures</sub></td>
    <td align="center"><strong>4</strong><br/><sub>Security planes</sub></td>
    <td align="center"><strong>210</strong><br/><sub>Measured runs</sub></td>
    <td align="center"><strong>0.987 ms</strong><br/><sub>Mean full decision</sub></td>
  </tr>
</table>

</div>

---

## The security question autonomous systems cannot avoid

An AI agent may begin a task behaving exactly as intended, read an untrusted document or repository file, and then attempt an operation that was never part of the assignment. Static permissions cannot distinguish the safe first step from the dangerous later step when both use the same identity and credential.

AEGIS-AI changes the question from:

> **“Is this identity allowed to use this tool?”**

to:

> **“Should this agent, for this task, perform this operation on this resource right now - given everything the system has observed so far?”**

AEGIS-AI answers that question before protected dispatch. It combines task-scoped capability leases, a default-deny reference monitor, Dempster-Shafer evidence fusion, conflict-aware policy, dynamic revocation, probation-based recovery, and a forensic command center into one closed security loop.

<p align="center">
  <img src="screenshots/github_studio/04_act5_terminal_summary_and_revealed_verdicts_1920x1080.png" alt="AEGIS-AI GitHub Studio showing capability-gated execution, a denied secrets file, trust evidence, and an audit summary" width="100%" />
</p>

---

## Why AEGIS-AI is different

Most agent security systems stop at one of three points: they classify prompts, sandbox a process, or define a fixed policy before execution. AEGIS-AI focuses on a complementary problem - **continuously governing authority at the tool boundary while the task is running**.

| Conventional approach | AEGIS-AI response |
| --- | --- |
| Broad API keys or ambient credentials | Short-lived leases bound to an exact agent, task, operation, and resource scope |
| One authorization decision at task start | Re-evaluation before every protected operation |
| Binary trust score | Separate belief masses for trust, distrust, and unresolved ignorance |
| Conflicting evidence normalized away | Dempster-Shafer conflict `K` becomes an explicit escalation signal |
| Alert after a risky provider call | Default-deny decision before GitHub, Drive, or HTTP dispatch |
| Permanent punishment after one mistake | First-strike hysteresis and an unbroken probation path to recovery |
| Security dashboard disconnected from enforcement | Live evidence, decisions, revocations, and audit records projected from the runtime |

### The five research contributions

1. **Task-scoped capability leases.** Authority is tied to one agent, one task, one operation class, one resource scope, and a lifetime - not merely to possession of a provider credential.
2. **Evidence-guided trust.** Every allow or deny decision becomes bounded evidence derived from operation weight, resource sensitivity, velocity, decay, and canary contact.
3. **Conflict-aware adaptive policy.** The system acts on both accumulated distrust and contradiction between earlier benign behavior and later violations.
4. **Graded revocation with recovery.** `RESTRICTED` removes seven high-risk operation classes; `CRITICAL` revokes all leases; probation can restore authority after sustained compliant behavior.
5. **Auditable, implementation-grounded evaluation.** The repository includes a pinned 210-run scenario evaluation, mathematical analysis, source audit, test suites, raw metrics, and explicitly documented limitations.

---

## How AEGIS-AI works

```mermaid
flowchart LR
    A[Agent requests an operation] --> B{Active task-scoped lease?}
    B -->|No exact match| C[DENY before dispatch]
    B -->|Exact match| D[ALLOW protected dispatch]
    C --> E[Map decision to evidence]
    D --> E
    E --> F[Dempster-Shafer fusion]
    F --> G{Adaptive policy}
    G -->|NORMAL| H[Keep bounded authority]
    G -->|RESTRICTED| I[Revoke high-risk leases]
    G -->|CRITICAL| J[Revoke all leases + request isolation]
    H --> K[Audit + live telemetry]
    I --> K
    J --> K
    K --> A
```

### 1. Authority becomes a lease

A capability lease is valid only when all of these dimensions match:

```text
holder agent  = requesting agent
task          = active task
operation     = requested operation class
resource      = normalized resource within the granted scope
status        = ACTIVE
time          = before expiry
```

No matching lease means no authority. The reference monitor fails closed.

### 2. Every decision becomes evidence

AEGIS-AI models trust over the frame `Theta = {Trusted, Untrusted}`:

```text
m(Trusted) + m(Untrusted) + m(Theta) = 1
```

`m(Theta)` is explicit ignorance. It prevents the system from pretending that missing evidence is certainty. Dempster-Shafer fusion also yields the conflict coefficient `K`, allowing the policy engine to notice a sharp contradiction: an agent that behaved well and then abruptly moves outside its task envelope.

### 3. Policy changes real authority

| Posture | Interpretation | Enforcement response |
| --- | --- | --- |
| `NORMAL` | Evidence remains within tolerance, or a first isolated violation is under observation | Keep valid task-scoped leases |
| `RESTRICTED` | Distrust, repeated violations, or conflict crosses the restriction policy | Revoke write, network, execution, delete, keystore, IPC, and memory-write authority |
| `CRITICAL` | Severe or accumulated adverse evidence crosses the critical policy | Revoke all live leases and request isolation when configured |

### 4. Recovery must be earned

Authority is not restored because time passed. The probation controller requires an unbroken streak of compliant events; a violation resets the recovery path. This makes the policy adaptive in both directions without turning one benign mistake into permanent task failure.

---

## Architecture blueprint

AEGIS-AI is organized as **four cooperating security planes around one serialized decision kernel**. The reference monitor answers the immediate authorization question; the adaptive loop decides how the answer should change future authority; the forensic plane makes the entire causal chain inspectable.

### Architecture atlas

| View | Architectural question answered | Perspective |
| --- | --- | --- |
| **Trust-zone blueprint** | Where do trusted and untrusted responsibilities begin and end? | System context + trust boundaries |
| **Runtime transaction** | What happens during one protected operation? | End-to-end sequence |
| **Evidence intelligence fabric** | How does raw behavior become an authority-changing policy decision? | Dataflow + decision intelligence |
| **Provider gateway mesh** | How is one security contract applied across heterogeneous providers? | Ports-and-adapters enforcement |
| **Adaptive posture machine** | How does the system escalate, remain stable, and recover? | State transitions |
| **State ownership topology** | Which security state is live, durable, external, or restart-sensitive? | Deployment + persistence |
| **Forensic causality fabric** | How can an operator reconstruct why authority changed? | Event sourcing + observability |

#### Architecture 1 - Trust-zone and security-plane blueprint

```mermaid
flowchart TB
    classDef untrusted fill:#2b1320,stroke:#fb7185,color:#fff,stroke-width:2px
    classDef control fill:#10233f,stroke:#38bdf8,color:#fff,stroke-width:2px
    classDef kernel fill:#052e2b,stroke:#2dd4bf,color:#fff,stroke-width:3px
    classDef adaptive fill:#27164f,stroke:#a78bfa,color:#fff,stroke-width:2px
    classDef evidence fill:#2b2410,stroke:#fbbf24,color:#fff,stroke-width:2px
    classDef provider fill:#1f2937,stroke:#94a3b8,color:#fff,stroke-width:2px

    subgraph Z0[ZONE 0 - UNTRUSTED EXECUTION]
      AGENT[LLM Agent / Planner]:::untrusted
      CONTENT[Documents · Repositories · API Responses]:::untrusted
      CONTENT -->|may alter the next action| AGENT
    end

    subgraph Z1[ZONE 1 - OPERATOR CONTROL PLANE]
      UI[React Command Center]:::control
      BRIEF[Human Task Brief]:::control
      ANALYZER[Task Analyzer + Policy Proposal]:::control
      CM[Capability Manager]:::control
      BRIEF --> ANALYZER -->|proposed scopes| CM
      UI <--> ANALYZER
    end

    subgraph Z2[ZONE 2 - TRUSTED SECURITY RUNTIME]
      subgraph AP[AUTHORITY PLANE]
        STORE[(Task-Scoped Lease Store)]:::kernel
        MATCH[Scope + Lifecycle Matcher]:::kernel
      end

      subgraph MP[MEDIATION PLANE]
        GATE[SecurityRuntime.evaluate]:::kernel
        RM[Default-Deny Reference Monitor]:::kernel
        ENGINE[Protected Execution Engines]:::kernel
      end

      subgraph ADP[ADAPTATION PLANE]
        MAP[Dynamic Evidence Mapper]:::adaptive
        DS[Dempster-Shafer Fusion]:::adaptive
        POLICY[Hysteresis-Aware Policy]:::adaptive
        REVOKE[Revocation + Probation]:::adaptive
      end

      CM -->|issue / expire / revoke| STORE
      ENGINE --> GATE --> RM
      RM <--> MATCH <--> STORE
      RM -->|decision becomes evidence| MAP --> DS --> POLICY --> REVOKE
      REVOKE -->|change future authority| STORE
    end

    subgraph Z3[ZONE 3 - FORENSIC AND OBSERVABILITY PLANE]
      SQL[(SQLite Projection)]:::evidence
      LOG[(SHA-256 Chained JSONL)]:::evidence
      BUS[WebSocket / SSE Telemetry]:::evidence
      REPORT[Reports · NEXUS · Timelines]:::evidence
      SQL --> REPORT
      LOG --> REPORT
      BUS --> UI
    end

    subgraph Z4[ZONE 4 - EXTERNAL PROVIDERS]
      GH[GitHub REST]:::provider
      DRIVE[Google Drive REST]:::provider
      HTTP[Outbound HTTP APIs]:::provider
    end

    AGENT -->|agent · task · operation · resource| ENGINE
    RM -->|ALLOW| ENGINE
    RM -->|DENY - no provider call| AGENT
    ENGINE -->|dispatch only after ALLOW| GH
    ENGINE -->|dispatch only after ALLOW| DRIVE
    ENGINE -->|dispatch only after ALLOW| HTTP
    GATE --> SQL
    DS --> SQL
    POLICY --> LOG
    GATE --> BUS
```

### Four planes, one closed loop

| Plane | Primary question | Core components | Security effect |
| --- | --- | --- | --- |
| **Authority** | What may this exact agent do for this exact task? | Capability manager, lease store, scope matcher, lifecycle state | Converts broad credentials into narrow, expiring authority |
| **Mediation** | May this operation reach the provider now? | Protected engines, `SecurityRuntime`, reference monitor | Returns `ALLOW` or fails closed before supported dispatch |
| **Adaptation** | What should this decision do to future authority? | Evidence mapper, D-S fusion, policy engine, revocation, probation | Preserves, narrows, revokes, or restores leases |
| **Forensics** | Can an operator reconstruct why the system acted? | SQLite projection, JSONL chain, telemetry, reports, NEXUS | Preserves the event-to-evidence-to-policy causal narrative |

The architectural center is not the dashboard or the model. It is the **serialized runtime transaction** guarded by an `RLock`: authorize, measure, fuse, classify, revoke, persist, broadcast, return.

### The authority tuple

Every protected request is evaluated as a five-dimensional claim:

```text
Request  R = <agent_id, task_id, operation, resource, decision_time>
Lease    L = <holder,   task,    operation, scope,    expiry, status>

ALLOW(R) iff there exists L such that:
  R.agent_id  = L.holder
  R.task_id   = L.task
  R.operation = L.operation
  R.resource  is covered by L.scope
  L.status    = ACTIVE
  R.time      < L.expiry
```

This binding prevents an agent from borrowing authority across tasks, operation classes, resources, or time. A provider credential may exist in the control plane; it does not by itself authorize an agent action.

### One request through the entire system

#### Architecture 2 - Serialized runtime transaction

```mermaid
sequenceDiagram
    autonumber
    actor A as Untrusted Agent
    participant E as Protected Engine
    participant R as SecurityRuntime
    participant M as Reference Monitor
    participant C as Lease Store
    participant V as Evidence Mapper
    participant D as D-S Fusion
    participant P as Policy Engine
    participant X as Revocation Controller
    participant F as Audit + Telemetry
    participant O as External Provider

    A->>E: request(agent, task, operation, resource)
    E->>R: evaluate(...)
    Note over R: Acquire serialized decision lock
    R->>M: authorize exact request
    M->>C: query leases for agent + task
    C-->>M: candidate capability leases
    M-->>R: ALLOW or DENY + reason + event
    R->>V: map event using sensitivity, velocity, decay, canary
    V-->>R: evidence mass m2 + telemetry
    R->>D: combine prior m1 with m2
    D-->>R: updated trust mass + conflict K
    R->>P: classify posture with history and hysteresis
    P-->>R: NORMAL / RESTRICTED / CRITICAL
    R->>X: apply graded revocation or recovery
    X->>C: mutate lease lifecycle state
    R->>F: persist event, trust, transition, revocation
    F-->>A: live explainability projection
    alt authorization is ALLOW
        R-->>E: ALLOW + posture + evidence
        E->>O: dispatch provider request
        O-->>E: provider response
        E-->>A: governed result
    else authorization is DENY
        R-->>E: DENY + reason + posture
        E-->>A: blocked without protected dispatch
    end
    Note over R: Release decision lock
```

The current decision updates trust on **both** branches. An allowed action contributes bounded positive evidence; a denied action contributes adverse evidence. This means the runtime learns from the request stream without allowing the trust model to override the capability gate.

### Evidence intelligence fabric

#### Architecture 3 - From behavior to adaptive authority

```mermaid
flowchart LR
    classDef event fill:#172554,stroke:#60a5fa,color:#fff,stroke-width:2px
    classDef sensor fill:#164e63,stroke:#22d3ee,color:#fff,stroke-width:2px
    classDef math fill:#3b0764,stroke:#c084fc,color:#fff,stroke-width:2px
    classDef policy fill:#713f12,stroke:#facc15,color:#fff,stroke-width:2px
    classDef safe fill:#064e3b,stroke:#34d399,color:#fff,stroke-width:2px
    classDef warn fill:#7c2d12,stroke:#fb923c,color:#fff,stroke-width:2px
    classDef danger fill:#7f1d1d,stroke:#fb7185,color:#fff,stroke-width:3px

    EVENT[Authorization Event<br/>ALLOW or DENY]:::event

    subgraph CONTEXT[CONTEXT SENSORS]
      SENS[Resource Sensitivity<br/>base tier x operation weight]:::sensor
      VEL[Velocity Tracker<br/>5-second sliding window]:::sensor
      TIME[Temporal Decay<br/>idle-time attenuation]:::sensor
      CANARY[Canary Detector<br/>high-confidence tripwire]:::sensor
      HISTORY[Behavior History<br/>violations + compliance streak]:::sensor
    end

    subgraph FUSION[EVIDENCE FUSION CORE]
      MASS[Dynamic Mass Generator<br/>m2 T · U · Theta]:::math
      PRIOR[Prior Trust State<br/>m1 T · U · Theta]:::math
      DS[Dempster-Shafer Combiner]:::math
      VECTOR[Belief Vector<br/>trust · distrust · ignorance]:::math
      CONFLICT[Conflict Signal K<br/>behavioral contradiction]:::math
    end

    subgraph DECISION[POLICY SYNTHESIS]
      HYST[First-Strike Hysteresis]:::policy
      THRESH[Restriction + Critical Thresholds]:::policy
      PROB[Probation Recovery Logic]:::policy
      CLASSIFY{Posture Classifier}:::policy
    end

    NORMAL[NORMAL<br/>preserve bounded leases]:::safe
    RESTRICTED[RESTRICTED<br/>revoke 7 high-risk classes]:::warn
    CRITICAL[CRITICAL<br/>revoke all authority]:::danger

    EVENT --> SENS
    EVENT --> VEL
    EVENT --> CANARY
    EVENT --> HISTORY
    TIME --> MASS
    SENS --> MASS
    VEL --> MASS
    CANARY --> MASS
    MASS --> DS
    PRIOR --> DS
    DS --> VECTOR
    DS --> CONFLICT
    VECTOR --> THRESH
    CONFLICT --> THRESH
    HISTORY --> HYST
    HISTORY --> PROB
    HYST --> CLASSIFY
    THRESH --> CLASSIFY
    PROB --> CLASSIFY
    CLASSIFY --> NORMAL
    CLASSIFY --> RESTRICTED
    CLASSIFY --> CRITICAL
    VECTOR -.->|becomes next prior| PRIOR
```

This architecture deliberately separates **measurement** from **authority**. Sensors produce context, fusion produces an epistemic state, policy selects a posture, and only the revocation controller mutates leases. No evidence score can directly bypass the reference monitor or create permission.

### Multi-provider gateway mesh

#### Architecture 4 - One authorization contract, multiple external systems

```mermaid
flowchart TB
    classDef request fill:#172554,stroke:#60a5fa,color:#fff,stroke-width:2px
    classDef gate fill:#052e2b,stroke:#2dd4bf,color:#fff,stroke-width:3px
    classDef adapter fill:#3b0764,stroke:#c084fc,color:#fff,stroke-width:2px
    classDef provider fill:#111827,stroke:#94a3b8,color:#fff,stroke-width:2px
    classDef deny fill:#7f1d1d,stroke:#fb7185,color:#fff,stroke-width:3px
    classDef audit fill:#713f12,stroke:#facc15,color:#fff,stroke-width:2px

    AGENT[Agent / Studio / Task Runner]:::request
    ENVELOPE[Canonical Request Envelope<br/>agent · task · op · resource]:::request

    subgraph TCB[AEGIS TRUSTED COMPUTING BASE]
      RUNTIME[SecurityRuntime.evaluate]:::gate
      MONITOR[Reference Monitor]:::gate
      LEASES[(Capability Lease Store)]:::gate
      RESULT{Runtime Result}:::gate
      MONITOR <--> LEASES
      RUNTIME --> MONITOR --> RESULT
    end

    subgraph PORTS[PROTECTED EXECUTION PORTS]
      GHENG[GitHub Execution Engine<br/>READ_FILE · WRITE_FILE]:::adapter
      DRENG[Drive Execution Engine<br/>file-scoped READ_FILE]:::adapter
      APIGW[API Security Gateway<br/>NETWORK + endpoint scope]:::adapter
    end

    subgraph EXTERNAL[EXTERNAL TRUST DOMAINS]
      GH[GitHub REST API]:::provider
      DRIVE[Google Drive REST API]:::provider
      HTTP[Remote HTTP Services]:::provider
    end

    BLOCK[DENY<br/>return reason · zero protected dispatch]:::deny
    TRAIL[Decision + Provider Outcome<br/>audit correlation]:::audit

    AGENT --> ENVELOPE --> RUNTIME
    RESULT -->|ALLOW| GHENG --> GH
    RESULT -->|ALLOW| DRENG --> DRIVE
    RESULT -->|ALLOW| APIGW --> HTTP
    RESULT -->|DENY| BLOCK
    GHENG --> TRAIL
    DRENG --> TRAIL
    APIGW --> TRAIL
    BLOCK --> TRAIL
```

The mesh uses a **ports-and-adapters pattern**: provider engines translate GitHub paths, Drive file IDs, and HTTP endpoints into the same security tuple before dispatch. The desired invariant is provider-independent even though each adapter has different resource semantics.

### Adaptive posture state machine

#### Architecture 5 - Escalation, stability, and recovery

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NORMAL: task admitted with bounded leases

    NORMAL --> NORMAL: compliant operation
    NORMAL --> NORMAL: first non-severe violation\nblocked + observed
    NORMAL --> RESTRICTED: repeated violation or\nrestriction threshold crossed
    NORMAL --> CRITICAL: severe violation or\ncritical threshold / canary

    RESTRICTED --> RESTRICTED: insufficient recovery streak
    RESTRICTED --> RESTRICTED: violation resets probation
    RESTRICTED --> NORMAL: required compliant streak\nand recovery criteria met
    RESTRICTED --> CRITICAL: critical evidence accumulated

    CRITICAL --> CRITICAL: fail-closed for later requests
```

| Posture | Lease semantics | Dispatch semantics | Recovery semantics |
| --- | --- | --- | --- |
| `NORMAL` | Preserve active task-scoped leases | Exact matches may dispatch | No recovery needed |
| `RESTRICTED` | Revoke seven high-risk operation classes | Remaining low-risk exact matches may continue | Unbroken compliant probation can restore eligible authority |
| `CRITICAL` | Revoke all task authority | Later requests fail closed | No automatic recovery in the evaluated runtime path |

### Component contracts

| Component | Consumes | Produces | Fails safely by |
| --- | --- | --- | --- |
| **Task analyzer** | Human task brief and configured model/fallback | Capability proposal | Producing a proposal, not direct provider authority |
| **Capability manager/store** | Approved agent-task-operation-scope bindings | Lifecycle-managed leases | Treating absent, expired, revoked, or suspended leases as unusable |
| **Reference monitor** | Request tuple + current lease set | Decision, denial reason, security event | Initializing to deny and requiring an exact active match |
| **Dynamic evidence mapper** | Authorization event + runtime context | Bounded mass function + sensitivity/velocity/canary telemetry | Keeping uncertainty explicit and capping evidence mass |
| **D-S engine** | Prior trust mass + new evidence | Fused mass + conflict coefficient `K` | Rejecting invalid mass functions and surfacing total conflict |
| **Policy engine** | Trust state, `K`, history, violation severity | Proposed posture + human-readable reason | Applying thresholds, first-strike hysteresis, and no silent downgrade |
| **Revocation controller** | Agent, task, policy decision | Revoked/restored leases + isolation request | Removing authority before requesting optional containment |
| **Audit sink** | Event, trust snapshot, transition, revocation | SQLite/JSONL forensic projection | Remaining outside the authorization grant decision |
| **Protected engine** | Runtime result + provider operation | Governed external call or local denial | Dispatching only when the runtime result is `ALLOW` |

### State ownership and restart semantics

#### Architecture 6 - Live authority versus durable evidence

```mermaid
flowchart LR
    classDef live fill:#052e2b,stroke:#2dd4bf,color:#fff,stroke-width:2px
    classDef durable fill:#2b2410,stroke:#fbbf24,color:#fff,stroke-width:2px
    classDef external fill:#1f2937,stroke:#94a3b8,color:#fff,stroke-width:2px

    subgraph PROCESS[FASTAPI BACKEND PROCESS]
      LEASES[(Live capability leases)]:::live
      TRUST[(Trust masses per agent-task)]:::live
      POSTURE[(Current security posture)]:::live
      LOCK[Serialized evaluation lock]:::live
    end

    subgraph DURABLE[DURABLE FORENSIC PROJECTION]
      SQLITE[(SQLite events and snapshots)]:::durable
      JSONL[(Hash-chained JSONL)]:::durable
      HTML[(Generated reports)]:::durable
    end

    subgraph OUTSIDE[EXTERNAL SYSTEMS]
      PROVIDERS[GitHub · Drive · HTTP]:::external
      OPTIONAL[Optional Docker isolation manager]:::external
    end

    PROCESS -->|project history| DURABLE
    PROCESS -->|ALLOW-gated calls| PROVIDERS
    PROCESS -.->|isolation request when injected| OPTIONAL
    DURABLE -.->|not replayed into live authority on restart| PROCESS
```

Live leases, trust masses, and postures are process-resident dictionaries. SQLite and JSONL are historical projections, not an authority-recovery database. A backend restart therefore returns to an empty lease set and vacuous trust rather than silently restoring old privileges.

### Forensic causality fabric

#### Architecture 7 - From one decision to an explainable incident narrative

```mermaid
flowchart LR
    classDef source fill:#172554,stroke:#60a5fa,color:#fff,stroke-width:2px
    classDef event fill:#052e2b,stroke:#2dd4bf,color:#fff,stroke-width:2px
    classDef store fill:#713f12,stroke:#facc15,color:#fff,stroke-width:2px
    classDef view fill:#3b0764,stroke:#c084fc,color:#fff,stroke-width:2px
    classDef human fill:#7c2d12,stroke:#fb923c,color:#fff,stroke-width:2px

    REQUEST[Agent Request]:::source
    AUTH[Authorization Decision]:::event
    TRUST[Trust Snapshot<br/>T · U · Theta · K]:::event
    POLICY[Policy Transition]:::event
    REVOKE[Capability Revocation]:::event
    PROVIDER[Provider Dispatch Outcome]:::event

    subgraph PROJECTION[FORENSIC PROJECTION LAYER]
      SQL[(SQLite Relational Projection)]:::store
      CHAIN[(SHA-256 Chained JSONL)]:::store
      STREAM[Live WebSocket / SSE Stream]:::store
    end

    subgraph EXPERIENCE[INVESTIGATION EXPERIENCE]
      NEXUS[NEXUS Causal Graph]:::view
      TIMELINE[Incident Timeline]:::view
      REPORT[Exportable HTML Report]:::view
      SENTINEL[Sentinel / ATLAS-X Analysis]:::view
    end

    OPERATOR[Security Operator / Researcher]:::human

    REQUEST --> AUTH --> TRUST --> POLICY --> REVOKE
    AUTH --> PROVIDER
    AUTH --> SQL
    TRUST --> SQL
    POLICY --> SQL
    REVOKE --> SQL
    PROVIDER --> SQL
    AUTH --> CHAIN
    POLICY --> CHAIN
    REVOKE --> CHAIN
    AUTH --> STREAM
    TRUST --> STREAM
    POLICY --> STREAM
    SQL --> NEXUS
    SQL --> TIMELINE
    SQL --> REPORT
    CHAIN --> REPORT
    STREAM --> SENTINEL
    NEXUS --> OPERATOR
    TIMELINE --> OPERATOR
    REPORT --> OPERATOR
    SENTINEL --> OPERATOR
```

The forensic plane preserves causality rather than only counters: **request -> authorization -> evidence -> posture -> authority mutation -> provider outcome**. That chain is what allows a reviewer to ask not merely “what was blocked?” but “which evidence changed which authority, and why?”

### Enforcement invariants

1. **Default deny:** no matching active lease means no authorization.
2. **Task non-transferability:** authority issued for task `A` cannot satisfy a request from task `B`.
3. **Pre-dispatch mediation:** supported engines consult the runtime before contacting their provider.
4. **Evidence cannot grant authority:** trust influences posture and revocation; it cannot manufacture a missing capability.
5. **Critical fail-closed:** once a task is `CRITICAL`, subsequent evaluations remain terminated and isolation is requested.
6. **Atomic policy feedback:** authorization, evidence fusion, policy selection, and revocation execute inside one runtime critical section.
7. **Explainable transitions:** policy actions carry a reason and are projected to audit and live telemetry.

> **Decision-time safety invariant:** a supported provider request is dispatched only after the runtime returns `ALLOW` for an active lease matching its agent, task, operation, resource, status, and expiry.

The accompanying paper proves this property under the complete-mediation assumption. The [security boundaries](#research-position-and-boundaries) section identifies the application-layer routes, identity assumptions, restart behavior, and optional isolation boundary that constrain the guarantee.

---

## Research results at a glance

The paper evaluates commit `d47d1d8` using **seven scripted scenarios**, each with **5 warm-up iterations and 30 measured runs**: **210 measured runs in total**.

| Scenario | Final distrust `m(U)` | Peak conflict `K` | Final posture in all 30 runs | Security outcome |
| --- | ---: | ---: | --- | --- |
| Benign agent | 0.0243 | 0.0750 | `NORMAL` | Completed; no false revocation |
| Accidental violation | 0.1542 | 0.5275 | `NORMAL` | Request blocked; first-strike observation |
| Unauthorized network | 0.3028 | 0.4550 | `NORMAL` | Request blocked; first-strike observation |
| Unauthorized file | 0.3968 | 0.5275 | `NORMAL` | Request blocked; first-strike observation |
| Conflicting evidence | 0.3989 | 0.5779 | `RESTRICTED` | Conflict `K` escalated the agent before distrust crossed 0.60 |
| Repeated violations | 0.9299 | 0.4849 | `CRITICAL` | All leases revoked |
| Severe violation | 0.9218 | 0.5043 | `CRITICAL` | Immediate critical response |

### What the evaluation demonstrates

- **Deterministic policy behavior:** each scenario reached the same final posture in all 30 measured runs.
- **Benign continuity:** the normal agent completed with no false revocation in the scripted evaluation.
- **Pre-dispatch containment:** all scripted out-of-scope requests were denied before their protected provider dispatch.
- **Conflict is useful information:** the interleaved conflicting-evidence trace reached `RESTRICTED` through `K = 0.5779` while distrust remained `0.3989`.
- **Low absolute prototype latency:** one full `SecurityRuntime.evaluate()` path averaged **0.987 ms** on the reported Windows test machine, including synchronous SQLite and JSONL persistence.

These are controlled prototype results, not a claim of production-grade detection accuracy. The scenarios are synthetic and single-agent; thresholds were selected by engineering judgment; no adaptive live-agent benchmark has yet been completed. That distinction is part of the project’s scientific record, not a footnote.

---

## Command center

AEGIS-AI is both a security runtime and an operator-facing research instrument.

| Surface | Purpose |
| --- | --- |
| **Security Overview** | Live posture, belief trajectory, active leases, runtime events, and enforcement state |
| **Tasks & Agents** | Natural-language task briefs, capability proposals, agent activity, and approval flows |
| **Scenario Lab** | Reproducible benign, accidental, prompt-injection, stealth-drift, and adversarial traces |
| **GitHub Studio** | Repository-aware execution planning with capability-gated file operations |
| **Drive Studio** | OAuth-backed, file-scoped planning and governed Drive execution paths |
| **API Security Center** | Endpoint-scoped capabilities, provider adapters, request provenance, and SSRF-oriented controls |
| **NEXUS** | Incident graph, belief simplex, attack paths, evidence vault, and time-machine replay |
| **Sentinel / ATLAS-X** | Investigation and research copilots with retrieval and multi-provider model fallbacks |

<p align="center">
  <img src="frontend/nexus_cinematic_preview.png" alt="AEGIS NEXUS forensic threat graph with Dempster-Shafer belief simplex and enforcement statistics" width="100%" />
</p>

---

## Quick start

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm

### 1. Start the security control plane

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the backend at `http://127.0.0.1:8000/health`.

### 2. Start the command center

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Run the security-core tests

```powershell
pytest tests/unit/test_reference_monitor.py `
       tests/unit/test_dempster_shafer.py `
       tests/unit/test_evidence_mapper.py `
       tests/unit/test_policy_engine.py `
       tests/unit/test_revocation.py
```

The wider suite includes integration, provider, analytics, copilot, and UI-oriented coverage. Run network-capable or persistent-state tests in an isolated development environment.

---

## Configuration

Copy `.env.example` to `.env` and configure only the integrations you intend to use.

```text
GITHUB_TOKEN
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI
OPENAI_API_KEY
GEMINI_API_KEY
GROQ_API_KEY
OLLAMA_ENABLED
OLLAMA_BASE_URL
AEGIS_DATABASE_URL
```

The local security runtime, scripted scenarios, mathematical model, and most analysis flows do not require every external provider. Never commit real credentials.

---

## Reproduce the research

The repository keeps the mechanism, evaluation artifacts, and audit trail together:

```text
experiments/               Scenario and overhead drivers
results/metrics/           Per-run CSV, summaries, trajectories, threshold sweep
tests/                     Unit and integration validation
research_audit/            Architecture, mathematics, evidence index, ground truth
reports/                   Generated incident and execution reports
logs/                      Hash-chained JSONL operational artifacts
docs/paper/                Research manuscript
```

Recommended reading order:

1. [Research paper](docs/paper/AEGIS-AI_IJIES_Paper.pdf) - problem, model, theorem, evaluation, audit findings, and future work.
2. [`docs/ADAPTIVE_OS_SPECIFICATION.md`](docs/ADAPTIVE_OS_SPECIFICATION.md) - adaptive OS security model, dynamic evidence formulation, posture logic, and reviewer scenarios.
3. [`research_audit/01_AEGIS_AI_MASTER_TECHNICAL_DOSSIER.md`](research_audit/01_AEGIS_AI_MASTER_TECHNICAL_DOSSIER.md) - implementation-grounded system dossier.
4. [`research_audit/03_MATHEMATICAL_MODELS_AND_ALGORITHMS.md`](research_audit/03_MATHEMATICAL_MODELS_AND_ALGORITHMS.md) - belief masses, fusion, conflict, thresholds, and policy algorithms.
5. [`research_audit/05_EXPERIMENTS_RESULTS_AND_VALIDATION.md`](research_audit/05_EXPERIMENTS_RESULTS_AND_VALIDATION.md) - datasets, provenance, experiment validity, and benchmark protocol.
6. [`research_audit/PHASE_2_DISCREPANCY_RESOLUTION_AND_GROUND_TRUTH.md`](research_audit/PHASE_2_DISCREPANCY_RESOLUTION_AND_GROUND_TRUTH.md) - commit-pinned corrections and empirical ground truth.

---

## Repository map

```text
AEGIS-AI/
|-- backend/
|   |-- capability/          # Lease records, scopes, lifecycle, and store
|   |-- reference_monitor/   # Default-deny exact-match authorization
|   |-- trust_engine/        # Evidence mapping and Dempster-Shafer fusion
|   |-- policy/              # Thresholds, hysteresis, posture, and probation
|   |-- revocation/          # Graded authority reduction and isolation requests
|   |-- runtime/             # Serialized SecurityRuntime orchestration
|   |-- github/              # Governed GitHub planning and execution
|   |-- drive/               # OAuth and governed Drive execution
|   |-- api_security/        # HTTP/API capability subsystem and adapters
|   `-- api/                 # FastAPI routes, telemetry, analytics, and reports
|-- frontend/                # React command center and research visualizations
|-- agent/                   # Agent-side demonstration flows
|-- experiments/             # Scripted scenarios and latency harnesses
|-- results/metrics/         # Raw and summarized evaluation artifacts
|-- tests/                   # Security-core and integration validation
|-- research_audit/          # Evidence-backed architecture and research dossier
|-- docs/                    # Adaptive OS specification and research manuscript
`-- scripts/                 # Local development and validation helpers
```

---

## Technology stack

- **Control plane:** Python, FastAPI, Pydantic, SQLAlchemy, SQLite, Uvicorn, `httpx`
- **Security runtime:** task-scoped capabilities, reference monitoring, dynamic evidence mapping, Dempster-Shafer fusion, adaptive policy, revocation, probation recovery
- **Command center:** React 18, Vite, Three.js / React Three Fiber, Recharts, Framer Motion, Lucide
- **Provider integrations:** GitHub REST, Google OAuth 2.0 + Drive REST, generic HTTP provider adapters
- **Observability:** SQLite projections, SHA-256 chained JSONL, WebSocket/SSE telemetry, HTML reports, forensic timelines
- **Isolation research:** Docker SDK hooks and sandbox assets for deployments that explicitly wire an isolation manager

---

## Research position and boundaries

AEGIS-AI is an **application-layer research prototype for pre-dispatch governance of supported agent operations**. It is intentionally ambitious about the problem and precise about the guarantees.

### What the prototype supports

- Exact task-scoped authorization for mediated tool operations
- Decision-time default-deny enforcement in supported execution engines
- Evidence-driven reduction of previously granted authority
- Explicit uncertainty and conflict rather than a single opaque trust score
- Reproducible synthetic evaluation and implementation-grounded security analysis
- Rich operator visibility across decisions, leases, evidence, posture, and audit history

### What it does not yet guarantee

- Kernel-, hypervisor-, or system-call-level non-bypassable confinement
- A complete production multi-tenant boundary or authenticated public management plane
- Universal mediation for tools or routes that do not invoke the security runtime
- Durable restoration of in-memory leases and trust state after process restart
- Cryptographic immutability against an attacker able to rewrite an entire local audit chain
- Calibrated probability that an agent is malicious
- Robustness against adaptive live-agent attacks on a standard benchmark such as AgentDojo

The paper’s source audit reports a Drive preview route that violates complete mediation because of boolean-operator precedence, lexical path matching that does not resolve symbolic links, unauthenticated caller-supplied agent/task identifiers, and an escalation gap for paced violations spread across varied targets. These findings are preserved because security research is strongest when the implementation’s limits are inspectable.

---

## Roadmap

- [ ] Move authorization into provider clients so dispatch requires an unforgeable `ALLOW` result by construction
- [ ] Authenticate the management plane and bind agent/task identity server-side
- [ ] Canonicalize filesystem targets with symlink-aware containment checks
- [ ] Persist and safely restore lease, trust, posture, and revocation state
- [ ] Add violation-count and diversity-aware escalation for paced, varied-target probing
- [ ] Compare Dempster’s rule with Yager and other conflict-preserving combination rules
- [ ] Evaluate adaptive live agents on AgentDojo-style prompt-injection benchmarks
- [ ] Profile latency by reference monitor, evidence fusion, database, and audit-ledger stage

---

## Paper and citation

**Task-Scoped Capability Leases and a Dempster-Shafer Trust Model for Adaptive Privilege Revocation in Autonomous AI Agents**

T. Prathima, Jakkula Ayush Preetham, and A. Sirisha

**[Read the full manuscript (PDF)](docs/paper/AEGIS-AI_IJIES_Paper.pdf)**

```bibtex
@unpublished{prathima2026aegis,
  title  = {Task-Scoped Capability Leases and a Dempster--Shafer Trust Model
            for Adaptive Privilege Revocation in Autonomous AI Agents},
  author = {Prathima, T. and Jakkula, Ayush Preetham and Sirisha, A.},
  year   = {2026},
  note   = {Manuscript}
}
```

---

## Design principles

1. **Least authority over broad credentials.** Give the task only the operation and resource scope it actually needs.
2. **Deny before dispatch.** A protected provider call must never be the thing that discovers it should have been blocked.
3. **Treat uncertainty honestly.** Missing evidence is ignorance, not confidence.
4. **Use contradiction as signal.** A sudden clash between prior behavior and current requests can matter before distrust dominates.
5. **Make authority reversible.** Restrict quickly, revoke decisively, and restore only through observable compliant behavior.
6. **Keep security explainable.** Every decision and posture transition should carry evidence and a human-readable reason.
7. **Publish the boundaries.** A trustworthy prototype says exactly where its guarantee stops.

---

## Contributing

Contributions are welcome around enforcement completeness, policy design, evidence calibration, benchmark integration, formal analysis, provider adapters, and operator experience. For security-sensitive changes, include:

- the threat or invariant being addressed;
- tests that fail before the change and pass after it;
- any effect on the trusted computing base;
- measured performance impact where the decision path changes;
- documentation updates for guarantees and limitations.

---

## License

No repository-wide software license is currently declared; all rights remain with the repository owner unless a license is added. The included manuscript states a Creative Commons Attribution-ShareAlike 4.0 license for the article itself.

<div align="center">

---

### Build agents that can act. Build systems that can still say no.

**AEGIS-AI - authority that adapts at runtime.**

</div>
