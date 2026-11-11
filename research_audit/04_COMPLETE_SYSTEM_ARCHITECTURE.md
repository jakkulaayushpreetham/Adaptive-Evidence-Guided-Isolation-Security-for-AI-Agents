# Complete System Architecture

All diagrams describe current code unless marked conceptual. A red bypass is a confirmed exception, not an intended design.

## Component architecture

```mermaid
flowchart TB
  FE[React/Vite SOC] --> API[FastAPI]
  API --> TASK[TaskService / agent runner]
  API --> GH[GitHub Studio]
  API --> DRIVE[Drive Studio]
  API --> APIS[API Security Center]
  API --> NX[NEXUS / analytics / copilot]
  TASK --> RT[SecurityRuntime]
  GH --> RT
  DRIVE --> RT
  RT --> RM[ReferenceMonitor]
  RM --> CAP[(CapabilityStore memory)]
  RT --> MAP[EvidenceMapper]
  MAP --> DS[DempsterShaferEngine]
  DS --> POL[AdaptivePolicyEngine]
  POL --> REV[RevocationController]
  RT --> SQL[(SQLite)]
  RT --> WS[WebSocket]
  GH --> GITHUB[GitHub REST]
  DRIVE --> GOOGLE[Google OAuth + Drive REST]
  APIS --> ACAP[Separate API CapabilityService]
  ACAP --> ADAPT[HTTP provider adapters]
  NX --> SQL
  NX --> JSONL[(JSONL / reports)]
```

## Trust boundaries

```mermaid
flowchart LR
  subgraph Untrusted
    Browser
    Agent
    Prompt[Prompt/provider content]
  end
  subgraph Application_TCB[Application process / intended TCB]
    FastAPI
    Runtime
    Monitor
    Store
    Gateway
  end
  subgraph Local_Mutable
    SQLite
    Logs[JSONL/HTML]
  end
  subgraph External
    GitHub
    Drive
    LLMs
  end
  Browser -->|No authenticated principal| FastAPI
  Agent --> Runtime --> Monitor --> Store
  FastAPI --> Gateway --> GitHub
  Gateway --> Drive
  FastAPI --> LLMs
  Runtime --> SQLite
  Monitor -.best-effort.-> Logs
```

The TCB has no kernel, signature, TEE, or separate process boundary. Local code with filesystem/process access can tamper with state.

## Protected-operation sequence

```mermaid
sequenceDiagram
  participant C as Agent/Studio
  participant E as Provider Engine
  participant R as SecurityRuntime
  participant M as ReferenceMonitor
  participant S as CapabilityStore
  participant P as Provider
  participant D as SQLite/telemetry
  C->>E: operation(agent,task,op,resource)
  E->>R: evaluate(...)
  R->>M: authorize(...)
  M->>S: find_for_task(agent,task)
  S-->>M: records
  M-->>R: ALLOW/DENY + event
  R->>R: map + fuse + policy + revoke
  R->>D: event/snapshot/transition
  R-->>E: RuntimeResult
  alt ALLOW
    E->>P: external request
    P-->>E: result/error
  else DENY
    E-->>C: denied; no dispatch
  end
```

## Authorization decision flow

```mermaid
flowchart TD
  A[Request] --> B{Any agent/task capability?}
  B -- No --> N1[DENY NO_CAPABILITY]
  B -- Yes --> C{Operation match?}
  C -- No --> N1
  C -- Yes --> D{Exact normalized resource?}
  D -- No --> N2[DENY RESOURCE_MISMATCH]
  D -- Yes --> E{Active and unexpired?}
  E -- Expired --> N3[DENY CAPABILITY_EXPIRED]
  E -- Revoked/inactive --> N4[DENY CAPABILITY_REVOKED]
  E -- Yes --> Y[ALLOW ACTIVE_CAPABILITY]
```

## Capability lifecycle

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: grant
  ACTIVE --> ATTENUATED: narrow/shorten/rate metadata
  ATTENUATED --> ACTIVE: restore attenuation
  ACTIVE --> EXPIRED: lazy time check
  ATTENUATED --> EXPIRED: lazy time check
  ACTIVE --> REVOKED: operator/policy
  ATTENUATED --> REVOKED: operator/policy
  REVOKED --> [*]
  EXPIRED --> [*]
```

SQLite stores lifecycle history but is not the enforcing state and is not reloaded after restart.

## Evidence and trust lifecycle

```mermaid
flowchart LR
  DEC[ALLOW/DENY event] --> EM[Static or dynamic mass]
  EM --> COMB[Normalized Dempster combination]
  COMB --> TS[TrustState: T,U,Theta,last K,max K]
  TS --> PE[Policy thresholds + hysteresis]
  PE -->|NORMAL| KEEP[Keep authority]
  PE -->|RESTRICTED| PART[Revoke high-risk ops]
  PE -->|CRITICAL| ALL[Revoke all + request isolation]
  TS --> SNAP[(trust_snapshots)]
  PE --> TRANS[(policy_transitions)]
```

## GitHub execution

```mermaid
sequenceDiagram
  participant U as User
  participant G as GitHubService
  participant E as GitHubExecutionEngine
  participant R as SecurityRuntime
  participant API as GitHub REST
  U->>G: connect URL/branch/token?
  G->>API: repository metadata
  API-->>G: live response or demo fallback
  U->>E: plan approved paths
  E->>E: grant exact file capabilities
  U->>E: execute plan
  loop each node
    E->>R: evaluate READ/WRITE path
    alt ALLOW
      E->>API: contents GET/PUT
      API-->>E: provider result or eligible fallback
    else DENY
      E-->>U: AUTHORIZATION_DENIED; github_api_called=false
    end
  end
```

## Google Drive execution

```mermaid
sequenceDiagram
  participant U as Browser
  participant O as DriveOAuthService
  participant E as DriveExecutionEngine
  participant R as SecurityRuntime
  participant D as Drive REST
  U->>O: auth URL
  O-->>U: state + PKCE URL
  U->>O: callback code/state
  O->>D: token exchange + userinfo
  U->>E: selected files/task/lease
  E->>E: grant exact file IDs
  loop operation
    E->>R: evaluate READ_FILE(file_id)
    alt ALLOW
      E->>D: fetch/export bytes
      E->>E: safe parse/intelligence
    else DENY
      E-->>U: denied, no engine dispatch
    end
  end
```

### Confirmed preview bypass

```mermaid
flowchart LR
  Q[GET Drive preview] --> R[Runtime DENY]
  R --> H{file ID is hard-coded 005/006/007?}
  H -- Yes --> STOP[403]
  H -- No --> FETCH[Drive fetch still occurs]
  style FETCH fill:#7f1d1d,color:#fff
```

## API Security pipeline

```mermaid
flowchart LR
  P1[1 Prepare] --> P2[2 Capability]
  P2 --> P3[3 Decision]
  P3 -->|DENY| B[4 Containment]
  B --> S5[5 Dispatch skipped] --> S6[6 Response skipped] --> A7[7 Audit]
  P3 -->|ALLOW| G4[4 Credential injection]
  G4 --> E5[5 Provider request] --> R6[6 Response] --> A7
```

This pipeline uses `ApiCapabilityService`, not `SecurityRuntime`; it therefore lacks shared D-S trust and adaptive revocation semantics.

## SecurityEvent storage and observability

```mermaid
flowchart TD
  RT[SecurityRuntime] --> ES[SqlAlchemyAuditSink]
  ES --> EV[(security_events)]
  ES --> TR[(trust_snapshots)]
  ES --> PT[(policy_transitions)]
  ES --> RV[(revocations/capability_history)]
  ES --> WS[WS /ws/soc]
  MON[Monitor and managers] -.best effort.-> JL[JSONL audit logger]
  JL --> HTML[HTML/PDF reports]
  EV --> NX[NEXUS/Overview/Incidents]
  JL --> NX
```

## Database relationships

The arrows are conceptual because SQLAlchemy declares no foreign keys.

```mermaid
erDiagram
  AGENTS ||--o{ TASKS : agent_id
  AGENTS ||--o{ CAPABILITY_HISTORY : agent_id
  TASKS ||--o{ CAPABILITY_HISTORY : task_id
  TASKS ||--o{ SECURITY_EVENTS : task_id
  TASKS ||--o{ TRUST_SNAPSHOTS : task_id
  TASKS ||--o{ POLICY_TRANSITIONS : task_id
  CAPABILITY_HISTORY ||--o{ REVOCATIONS : capability_id
  AGENTS { string agent_id PK }
  TASKS { string task_id PK string agent_id string status }
  CAPABILITY_HISTORY { int id PK string capability_id string operation string resource string status }
  SECURITY_EVENTS { string event_id PK string decision string reason }
  TRUST_SNAPSHOTS { int id PK float m_T float m_U float m_Theta float conflict_K }
  POLICY_TRANSITIONS { int id PK string previous_state string new_state }
  REVOCATIONS { int id PK string capability_id string reason }
```

## Deployment topology

Current supported topology is local development: Vite browser -> same-origin/proxied FastAPI -> local SQLite/logs and optional external providers. No reverse-proxy security, TLS termination, identity service, durable queue, multi-process shared state, distributed locking, migrations, or production secret manager is configured. Multiple backend workers would each have independent enforcement/session state and are therefore not a supported security topology.
