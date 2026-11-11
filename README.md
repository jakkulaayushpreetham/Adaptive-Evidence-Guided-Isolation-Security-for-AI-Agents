# AEGIS-AI

### Adaptive Evidence-Guided Isolation Security for Autonomous AI Agents

> **A security control plane for governing what autonomous agents may do, where they may do it, and how their authority changes as evidence accumulates.**

[![Python](https://img.shields.io/badge/Backend-Python%20%2B%20FastAPI-0f172a?logo=python&logoColor=white)](#technology)
[![React](https://img.shields.io/badge/Console-React%20%2B%20Vite-0f172a?logo=react&logoColor=61dafb)](#command-center)
[![Security](https://img.shields.io/badge/Model-Capability--Based%20Security-0891b2)](#the-aegis-decision-loop)
[![Trust](https://img.shields.io/badge/Trust-Dempster--Shafer%20Fusion-7c3aed)](#evidence-guided-trust)

**AEGIS-AI turns an AI agent from an all-or-nothing actor into a continuously governed principal.** Every protected operation can be evaluated against a precise, task-scoped capability; every decision becomes evidence; and accumulated evidence can narrow or revoke authority before a risky action is dispatched.

It is a research-grade application security prototype and an operational command center for studying adaptive authorization, not a kernel, hypervisor, or system-wide mandatory access-control mechanism.

---

## Why AEGIS-AI

Modern agents can plan, call tools, access repositories, query cloud files, and invoke third-party APIs. Traditional authentication answers *who holds a credential?* AEGIS-AI adds the missing question:

> **Should this specific agent, for this specific task, perform this exact operation on this exact resource at this moment?**

The platform expresses that question as capability records, evaluates it before protected dispatch, and uses evidence-driven policy to reduce authority when behavior drifts from the approved task envelope.

| Challenge | AEGIS-AI response |
| --- | --- |
| Broad provider credentials | Exact agent, task, operation, resource, and expiry-bound capabilities |
| One-shot access decisions | Continuous trust state updated after every evaluated event |
| Opaque security controls | Human-readable decisions, evidence traces, policy transitions, and audit projections |
| Unsafe autonomous execution | Pre-dispatch mediation for supported GitHub, Drive, and API execution paths |
| Static policy | Adaptive restriction, revocation, and isolation requests triggered by evidence |

---

## The AEGIS Decision Loop

```mermaid
flowchart LR
    A[Agent / Operator Request] --> B[Capability Gate]
    B -->|Exact authority matches| C[ALLOW]
    B -->|Missing, expired, revoked, or out-of-scope| D[DENY]
    C --> E[Evidence Mapper]
    D --> E
    E --> F[Dempster-Shafer Trust Fusion]
    F --> G[Adaptive Policy Engine]
    G -->|NORMAL| H[Continue with bounded authority]
    G -->|RESTRICTED| I[Revoke high-risk capabilities]
    G -->|CRITICAL| J[Revoke all authority & request isolation]
    C --> K[Protected Provider Dispatch]
    F --> L[Forensic Timeline & Telemetry]
    G --> L
```

### 1. Constrain authority

Each capability is scoped to an `agent_id`, `task_id`, operation, normalized exact resource, lifecycle state, and optional expiration. The Reference Monitor matches all of those dimensions before returning an allow or deny decision.

### 2. Interpret the decision as evidence

Authorization outcomes are mapped into trust, suspicion, and uncertainty evidence. A normal action does not erase risk; a denial does not automatically imply maliciousness. Both are input to a transparent trust model.

### 3. Adapt policy, not just dashboards

The policy engine classifies the current posture as **NORMAL**, **RESTRICTED**, or **CRITICAL** using thresholds, conflict awareness, and hysteresis. A restricted posture removes high-risk authority; a critical posture removes all available capability authority and can request sandbox isolation when an isolation manager is configured.

### 4. Preserve a narrative

Security events, trust snapshots, policy transitions, revocations, and provider-execution outcomes are projected into SQLite, JSONL audit artifacts, and live telemetry for investigation and replay-oriented views.

---

## Core Security Model

### Capability-based reference monitoring

AEGIS-AI uses a server-side capability store rather than relying on broad provider credentials as authorization.

```text
ALLOW only if an ACTIVE capability matches:

  agent     = requesting agent
  task      = active task
  operation = requested operation
  resource  = exact normalized resource
  time      = before expiry
```

The monitor supports operations including `READ_FILE`, `WRITE_FILE`, `DATABASE_QUERY`, `NETWORK`, and `KEYSTORE_ACCESS`. Denials explicitly distinguish no authority, resource mismatch, expiry, and revocation.

### Evidence-guided trust

AEGIS-AI implements normalized Dempster-Shafer fusion over the frame `Θ = {Trusted, Untrusted}`:

```text
m(Trusted) + m(Untrusted) + m(Θ) = 1
```

`m(Θ)` retains uncertainty instead of forcing unsupported confidence. Fusion also surfaces conflict `K`, enabling the policy engine to treat sharply contradictory signals as a first-class security condition.

### Adaptive authority reduction

| Posture | Meaning | Enforcement response |
| --- | --- | --- |
| `NORMAL` | Evidence remains within policy tolerance | Preserve valid capability authority |
| `RESTRICTED` | Suspicion or conflict crosses a policy threshold | Revoke high-risk operations such as write, network, execution, delete, and keystore access |
| `CRITICAL` | Severe, repeated, or high-confidence adverse evidence | Revoke all available authority and request isolation |

Policy is deliberately explainable: thresholds and evidence mappings are engineering parameters, not claims of calibrated probability or intent detection.

---

## Command Center

The React command center makes governance legible to both security operators and researchers.

| Surface | What it provides |
| --- | --- |
| **Security Overview** | Live posture, belief-space visualization, trust trajectory, capability vault, audit stream, and kernel-style activity graph |
| **Tasks & Agents** | Task briefing, capability proposals, agent activity, execution planning, and approval-oriented workflows |
| **Scenario Lab** | Guided adversarial stories: benign work, prompt injection, stealth drift, and chaotic behavior |
| **GitHub Studio** | Repository-aware planning and capability-gated file operations before GitHub dispatch |
| **Drive Studio** | OAuth-backed Drive workflows, file-scoped planning, and governed execution paths |
| **API Security Center** | API capability grants, provider adapters, credential-vault concepts, dispatch provenance, and SSRF-oriented controls |
| **NEXUS** | Security graph, incident timeline, evidence relationships, and replay-focused analysis |
| **Sentinel / ATLAS-X** | Investigation-oriented copilot and research-assistance experiences with retrieval and multi-provider model fallbacks |

---

## Architecture

```mermaid
flowchart TB
  UI[React / Vite Command Center] --> API[FastAPI Control Plane]
  API --> TASK[Task & Agent Services]
  API --> GH[GitHub Studio]
  API --> DRIVE[Drive Studio]
  API --> APIS[API Security Center]
  API --> NX[NEXUS / Analytics / Copilot]

  TASK --> RT[Security Runtime]
  GH --> RT
  DRIVE --> RT
  RT --> RM[Reference Monitor]
  RM --> CAPS[(In-Memory Capability Store)]
  RT --> E[Evidence Mapper]
  E --> DS[D-S Fusion Engine]
  DS --> P[Adaptive Policy Engine]
  P --> R[Revocation Controller]
  RT --> DB[(SQLite Projections)]
  RT --> T[WebSocket Telemetry]

  GH --> GITHUB[GitHub REST]
  DRIVE --> GOOGLE[Google OAuth + Drive REST]
  APIS --> ADAPTERS[Provider-specific HTTP Adapters]
```

### Technology

- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy, SQLite, Uvicorn, `httpx`
- **Frontend:** React 18, Vite, Three.js / React Three Fiber, Recharts, Framer Motion, Lucide
- **Security runtime:** reference monitoring, task-scoped capabilities, Dempster-Shafer fusion, adaptive policy, revocation control
- **Integrations:** GitHub REST, Google OAuth 2.0 + Drive REST, generic HTTP provider adapters, selectable LLM providers
- **Observability:** SQLite projections, JSONL audit artifacts, WebSocket/SSE telemetry, reports and timeline views
- **Isolation research:** Docker SDK hooks and sandbox assets for environments that wire an isolation manager

---

## Protected Execution Paths

For supported execution engines, the critical invariant is simple:

```mermaid
sequenceDiagram
  participant A as Agent / Studio
  participant E as Execution Engine
  participant R as Security Runtime
  participant M as Reference Monitor
  participant P as External Provider

  A->>E: Request operation
  E->>R: Evaluate agent, task, operation, resource
  R->>M: Authorize exact capability
  M-->>R: ALLOW or DENY
  R-->>E: Decision + trust/policy effects
  alt ALLOW
    E->>P: Dispatch provider request
  else DENY
    E-->>A: Block without protected dispatch
  end
```

This design is demonstrated in the GitHub and Drive execution engines and the secure agent-tool flows. Provider adapters, demo fallbacks, and presentation surfaces have different coverage; see the limitations note below before treating the prototype as a deployment boundary.

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm

### 1. Start the security controller

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

The API is available at `http://127.0.0.1:8000`; verify the service with `GET /health`.

### 2. Start the command center

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Run the focused security-core tests

```powershell
pytest tests/unit/test_dempster_shafer.py tests/unit/test_evidence_mapper.py tests/unit/test_policy_engine.py
```

The repository also contains wider unit and integration suites. Some of those interact with persistent artifacts, network-capable adapters, or demo state; use an isolated development environment when running them.

---

## Configuration

AEGIS-AI reads configuration from environment variables. Common integration settings include:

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

Use local placeholders for development and keep secrets out of source control. The application can run its local demonstration and analysis experiences without configuring every external provider.

---

## Research Position & Security Boundaries

AEGIS-AI is strongest as an **application-level research prototype for pre-dispatch governance of supported agent operations**. It does not claim, and should not be deployed as, any of the following without further hardening:

- A kernel-level, hypervisor-level, or non-bypassable system-wide reference monitor
- A complete multi-tenant security boundary or authenticated production control plane
- Tamper-proof logging, formal verification, or cryptographic immutability of all artifacts
- A calibrated probability that an agent is malicious
- Universal provider mediation outside the paths that explicitly invoke the security runtime

Current enforcement state is process-resident, while SQLite and JSONL retain historical projections. Docker-based isolation is optional and requires an injected isolation manager. These boundaries are intentional areas for continued systems and security research—not marketing footnotes.

---

## Repository Map

```text
AEGIS-AI/
├── backend/
│   ├── capability/          # Capability records, scope and lifecycle
│   ├── reference_monitor/   # Exact-match authorization decisions
│   ├── trust_engine/        # Evidence mapping and D-S fusion
│   ├── policy/              # Thresholds, hysteresis and posture selection
│   ├── revocation/          # Authority reduction and isolation requests
│   ├── runtime/             # SecurityRuntime orchestration
│   ├── github/              # Governed GitHub planning/execution
│   ├── drive/               # OAuth and governed Drive execution
│   ├── api_security/        # API capability and provider-adapter subsystem
│   └── api/                 # FastAPI routes, telemetry and reports
├── frontend/                # React SOC / Command Center
├── agent/                   # Agent-side demonstration flows
├── experiments/             # Scenario and overhead research harnesses
├── tests/                   # Unit and integration coverage
├── research_audit/          # Evidence-backed technical audit and architecture notes
└── scripts/                 # Local development helpers
```

---

## Development Principles

1. **Least authority beats broad credentials.** Grant only the operation and resource required for the task.
2. **Deny before dispatch.** Provider calls should occur only after the protected runtime authorizes them.
3. **Keep uncertainty visible.** Trust is evidence, not a claim of omniscience.
4. **Make policy explainable.** Every change in authority should have a traceable reason.
5. **Treat observability as part of enforcement.** A decision without context is difficult to validate, improve, or defend.
6. **Be precise about boundaries.** A compelling security prototype earns trust by stating where its guarantees end.

---

## Documentation

The `research_audit/` directory contains a detailed implementation-grounded dossier, architecture diagrams, mathematical notes, experiment analysis, and a source-code evidence index. It is the recommended reference for research, evaluation, or extension work.

---

## License

No license is currently declared in this repository. All rights remain with the repository owner unless a license is added.
