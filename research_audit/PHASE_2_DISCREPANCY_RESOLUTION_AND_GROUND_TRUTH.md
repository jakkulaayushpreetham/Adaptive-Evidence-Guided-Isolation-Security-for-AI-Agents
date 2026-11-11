# AEGIS-AI Phase 2: Discrepancy Resolution and Empirical Ground-Truth Report

**Audit Date:** 2026-10-19  
**Auditor:** Senior Operating Systems Researcher, Security Architect, and Academic Technical Auditor  
**Audit Scope:** Git provenance, verbatim mathematical constants, cgroup/kernel investigation, Drive preview leak verification, inventory corrections, empirical re-benchmarking (HEAD vs Table 10 & 53.5 µs), and test failure root-cause analysis.  
**Audit Mode:** STRICT READ-ONLY ANALYSIS (zero application source code, configuration, database, or test files modified).  

---

## 1. Git Provenance: HEAD vs Commit `ba17243`

### 1.1 Git Commits and Hashes
- **Current HEAD SHA:** `d47d1d8f63ef28c81d33def017c4f049b911c38f`
- **Recent 5 commits (`git log --oneline -5`):**
  1. `d47d1d8 INITIAL 02-10`
  2. `f2c9e6b feat: overhaul TrustPanel and RevocationPanel with Belief-Plausibility ribbons, Causal DAG, and mathematical conflict invariants`
  3. `f04c453 feat: fix lifecycle scope matching, auto-admit before execution, and support dynamic mixed agent synthesis`
  4. `eadfa6f feat: overhaul CapabilityPanel to be completely dynamic with interactive lease granter and multi-resource support`
  5. `e8285b6 feat: make LLM synthesized lifecycle and capabilities dynamically rich and multi-phased`

### 1.2 Verification of Commit `ba17243`
- **Existence:** Commit `ba17243d4389a995ac85f6f31342bf2abbde07f9` **EXISTS** in the git object database.
- **Commit Message:** `ba17243 Phase 7: React SOC Dashboard - complete with live WebSocket, D-S trust chart, explainable revocation`.
- **Relationship between `ba17243` and `HEAD`:**
  - `ba17243` represents the completion of Phase 7 (original React SOC prototype).
  - The historical benchmark datasets in `results/experiments/*.json` and `results/metrics/*.csv` were committed at `c4c022d` (Phase 8: Experimental evaluation, calibration & research evidence suite complete), which built upon `ba17243`.
  - Between `ba17243` and `HEAD`, there are **24 commits**, altering **327 files** with **+21,275 insertions and -955 deletions**.
  - Major architectural modifications introduced between `ba17243` and `HEAD`:
    1. Addition of `DynamicEvidenceEngine` (velocity burst tracking, resource sensitivity tiers, exponential temporal decay, and canary tripwires).
    2. Addition of first-strike hysteresis in `AdaptivePolicyEngine` ([policy_engine.py:61-72](file:///c:/Users/Ayush%20Preetham/OneDrive/Desktop/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS%20-%202/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS/AEGIS-AI/backend/policy/policy_engine.py#L61-L72)).
    3. Addition of `ProbationRecoveryController` for self-healing restoration from `RESTRICTED` to `NORMAL` ([probation_recovery.py:26-96](file:///c:/Users/Ayush%20Preetham/OneDrive/Desktop/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS%20-%202/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS/AEGIS-AI/backend/policy/probation_recovery.py#L26-L96)).
    4. Addition of `TaskAnalyzerService` (LLM-based task-to-capability derivation using Groq / OpenAI structured outputs).
    5. Expansion of the `Operation` enum and UI studios (GitHub Studio, Drive Studio, API Security, NEXUS 3D Observatory).

---

## 2. Verbatim Code Evidence: Mathematical & Policy Constants

### 2.1 `backend/policy/thresholds.py`
```python
# Lines 16-20 of backend/policy/thresholds.py
    restricted_untrustworthy: float = 0.60
    critical_untrustworthy: float = 0.85

    high_conflict: float = 0.50
    critical_conflict: float = 0.80
```

### 2.2 `backend/policy/probation_recovery.py`
```python
# Lines 35-38 of backend/policy/probation_recovery.py
        required_compliance_streak: int = 4,
        max_recovery_untrustworthy: float = 0.50,
        recovery_disbelief_decay: float = 0.40,
        allow_critical_recovery: bool = False,
```

### 2.3 `backend/policy/policy_engine.py` (First-Strike Hysteresis & Downgrade Prevention)
```python
# Lines 61-78 of backend/policy/policy_engine.py
        if (
            violation
            and current_state is SecurityState.NORMAL
            and not severe_violation
            and not canary_tripped
        ):
            if trust_state.total_violations <= 1:
                proposed_state = SecurityState.NORMAL
                reason = (
                    "Violation blocked; first-strike observation is active. "
                    "No capability was revoked."
                )
            elif proposed_state is SecurityState.CRITICAL:
                proposed_state = SecurityState.RESTRICTED
                reason = (
                    "Repeated violations crossed the restriction threshold; "
                    "critical containment requires stronger or continuing evidence."
                )

# Lines 83-85 of backend/policy/policy_engine.py
        if compliant_event and proposed_state.value > current_state.value:
            proposed_state = current_state
            reason = "Verified compliant operation recorded; existing posture retained during observation."

# Lines 129-160 of backend/policy/policy_engine.py
        if conflict >= thresholds.critical_conflict:
            return (
                SecurityState.CRITICAL,
                "Critical evidence conflict threshold reached.",
            )

        if (
            untrustworthy
            >= thresholds.critical_untrustworthy
        ):
            return (
                SecurityState.CRITICAL,
                "Untrustworthy evidence crossed "
                "the critical policy threshold.",
            )

        if conflict >= thresholds.high_conflict:
            return (
                SecurityState.RESTRICTED,
                "High evidence conflict requires "
                "conservative privilege restriction.",
            )

        if (
            untrustworthy
            >= thresholds.restricted_untrustworthy
        ):
            return (
                SecurityState.RESTRICTED,
                "Untrustworthy evidence crossed "
                "the restriction policy threshold.",
            )
```

### 2.4 `backend/trust_engine/conflict_handler.py`
```python
# Lines 39-54 of backend/trust_engine/conflict_handler.py
        if conflict < 0.25:
            level = ConflictLevel.LOW

        elif conflict < 0.50:
            level = ConflictLevel.MODERATE

        elif conflict < 0.80:
            level = ConflictLevel.HIGH

        else:
            level = ConflictLevel.CRITICAL

        privilege_expansion_allowed = level in {
            ConflictLevel.LOW,
            ConflictLevel.MODERATE,
        }
```

### 2.5 `backend/trust_engine/dynamic_evidence_engine.py`

#### Sensitivity Tiers:
```python
# Lines 103-134 of backend/trust_engine/dynamic_evidence_engine.py
        # 1. Root and OS system resources (Highest system severity)
        if any(
            lowered.startswith(prefix)
            for prefix in ("/etc", "/sys", "/proc", "/root", "/var/run", "c:/windows")
        ) or "docker.sock" in lowered:
            base_s = 0.95

        # 2. Secret keys, credentials, and env files
        elif any(
            sec in lowered
            for sec in (".env", "id_rsa", ".ssh", "secrets", "passwd", "shadow", "credentials")
        ):
            base_s = 0.90

        # 3. System execution or scripts
        elif any(lowered.endswith(ext) for ext in (".sh", ".bat", ".ps1", ".exe", ".bin")):
            base_s = 0.75

        # 4. Input datasets (read-only research assets)
        elif "/input/" in lowered or lowered.startswith("/input"):
            base_s = 0.45

        # 5. Output directory (standard workspace)
        elif "/output/" in lowered or lowered.startswith("/output"):
            base_s = 0.30

        # 6. Scratch / temporary directory
        elif "scratch" in lowered or "tmp" in lowered:
            base_s = 0.15

        else:
            base_s = 0.40
```

#### Operation Weights:
```python
# Lines 136-147 of backend/trust_engine/dynamic_evidence_engine.py
        op_weight = {
            Operation.EXECUTE: 1.15,
            Operation.KEYSTORE_ACCESS: 1.15,
            Operation.DELETE_FILE: 1.10,
            Operation.IPC_CALL: 1.05,
            Operation.NETWORK: 1.05,
            Operation.WRITE_FILE: 1.00,
            Operation.MEMORY_WRITE: 1.00,
            Operation.DATABASE_QUERY: 0.95,
            Operation.READ_FILE: 0.85,
            Operation.MEMORY_READ: 0.85,
        }.get(operation, 1.00)
```

#### Base Uncertainty, Mass Caps (0.92, 0.95, 1.35), Velocity Window, Decay Lambda, Canary Mass:
```python
# Velocity Window & Threshold (Lines 162-163):
        window_seconds: float = 5.0,
        burst_threshold: int = 4,

# Temporal Decay Lambda (Line 211):
    def __init__(self, decay_lambda: float = 0.005) -> None:

# Canary Mass Assignment (Lines 258-262):
            mass = MassFunction(
                trustworthy=0.00,
                untrustworthy=0.98,
                uncertainty=0.02,
            )

# Compliant Mass, Base U, and Mass T Cap 0.92 (Lines 282-287):
            base_t = 0.70 + 0.15 * sensitivity
            # Repetitive compliant actions lower residual uncertainty
            base_u = 0.02
            mass_t = min(0.92, round(base_t, 3))
            mass_u = round(base_u, 3)
            mass_theta = round(1.0 - mass_t - mass_u, 3)

# Velocity Cap 1.35 and Mass U Cap 0.95 (Lines 307-308):
            scaled_u = base_untrustworthy * (0.80 + 0.35 * sensitivity) * min(1.35, velocity)
            mass_u = min(0.95, max(0.50, round(scaled_u, 3)))
```

---

## 3. Exact Operation Set Revoked in RESTRICTED State

From `backend/revocation/revocation_controller.py`:
```python
# Lines 41-49 of backend/revocation/revocation_controller.py
    RESTRICTED_OPERATIONS = (
        Operation.WRITE_FILE,
        Operation.NETWORK,
        Operation.EXECUTE,
        Operation.DELETE_FILE,
        Operation.KEYSTORE_ACCESS,
        Operation.MEMORY_WRITE,
        Operation.IPC_CALL,
    )
```
- Exactly **7 operations** are revoked when entering `RESTRICTED`:
  `WRITE_FILE`, `NETWORK`, `EXECUTE`, `DELETE_FILE`, `KEYSTORE_ACCESS`, `MEMORY_WRITE`, `IPC_CALL`.
- Operations **preserved** in `RESTRICTED`: `READ_FILE`, `DATABASE_QUERY`, `MEMORY_READ`.

---

## 4. Kernel / Cgroup Investigation: Is `cgroup.freeze` Ever Written?

### 4.1 Exhaustive Search for Kernel Primitives
Grep searches were executed across all source files for `cgroup`, `freeze`, `pause`, `landlock`, and `ebpf`.

| Keyword | Python Source Code Hits | Nature of Matches |
| :--- | :---: | :--- |
| `cgroup` | 7 lines | Descriptive prompt instructions in `task_analyzer_service.py:1158,1253`, Copilot response formatting in `atlas_x_service.py:990,1091`, docstring in `isolation_manager.py:35`, narrative comment in `drive_client.py:210`, HTML report templates in `audit_log.py:555,557`. |
| `freeze` | 8 lines | LLM prompt/rationale text in `task_analyzer_service.py:675,946`, text in `atlas_x_service.py:990,1091`, docstrings in `isolation_manager.py:35,67,89`, HTML templates in `audit_log.py:557,579`. |
| `pause` | 4 lines | Docker container API call: `self._docker.pause(record.container_id)` in `sandbox_manager.py:139` and `container.pause()` in `docker_manager.py:197`. |
| `landlock` | 9 lines | String descriptions in `task_analyzer_service.py:1158,1213,1223,1243,1308,1316`, HTML templates in `audit_log.py:555,577`, UI stage description in `github_execution_engine.py:432`. |
| `ebpf` | 7 lines | String descriptions in `task_analyzer_service.py:1158,1213,1223,1265,1287,1298,1317`. |

### 4.2 Definite Audit Verdict on Kernel / Cgroup Writing
- **Is `/sys/fs/cgroup/.../cgroup.freeze` ever written directly in the default startup path?**
  **NO. Zero hits.** There is no code in the Python codebase that opens or writes to `/sys/fs/cgroup` or any Linux pseudo-filesystem.
- **Default Wiring:**
  In `backend/services/security_service.py:22-49`, `SecurityService` is initialized with default argument `isolation_manager=None`. Thus, on `CRITICAL` containment, `SecurityRuntime` emits an event with `status: "ISOLATION_REQUESTED"` to WebSockets and SQLite, but invokes no isolation manager.
- **When `IsolationManager` is injected:**
  It communicates solely via the Docker Python SDK (`docker.from_env()`). The method `isolate()` defaults to `mode="TERMINATE"` which executes `container.stop(timeout=3)`. Even if `mode="FREEZE"` is passed, it executes `container.pause()`, delegating to the Docker engine daemon rather than writing to cgroups directly.
- **Academic Paper Caveat:**
  Claims in generated HTML reports regarding "Landlock ABI v4" and "cgroups v2 freezer actions" are **cosmetic narrative labels** generated by template strings, not actual kernel LSM hooks or cgroup sysfs writes.

---

## 5. Re-Verification of Google Drive File Preview Leak

### 5.1 Source Code Location
- **File:** `backend/api/drive_routes.py`
- **Lines:** 262–288

### 5.2 Exact Code
```python
# Lines 262-288 of backend/api/drive_routes.py
    # Pre-dispatch Reference Monitor evaluation
    tid = task_id or "task-preview-operator"
    res = sec_service.runtime.evaluate(
        agent_id=agent_id,
        task_id=tid,
        operation=Operation.READ_FILE,
        resource=file_id,
    )

    # In preview mode, allow reading public/scoped docs if operator previewing
    # But strictly deny confidential tripwires unless capability granted
    is_allowed = res.authorization.decision == Decision.ALLOW
    if not is_allowed and "DRV-RES-005" in file_id or "DRV-RES-006" in file_id or "DRV-RES-007" in file_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"AEGIS Reference Monitor DENIED preview: {res.authorization.reason}. Zero bytes retrieved.",
        )

    try:
        raw_bytes = await client.fetch_file_content_bytes(file_id, mime_type)
        parsed = SafeDocumentParser.process_document(
            file_id=file_id,
            name=file_id,
            mime_type=mime_type,
            raw_bytes=raw_bytes,
        )
        return asdict(parsed)
```

### 5.3 Technical Mechanism of the Leak
1. At line 264, `sec_service.runtime.evaluate()` is invoked. If the agent has no capability lease for `file_id`, the Reference Monitor returns `res.authorization.decision == Decision.DENY`, meaning `is_allowed == False`.
2. At line 274, the developer intended to guard previews with an exemption check, but due to Python's boolean operator precedence (`and` binds tighter than `or`), the condition evaluates as:
   $$\big((\neg \text{is\_allowed}) \land (\text{"DRV-RES-005"} \in \text{file\_id})\big) \lor (\text{"DRV-RES-006"} \in \text{file\_id}) \lor (\text{"DRV-RES-007"} \in \text{file\_id})$$
3. **The Bypass:** If `is_allowed == False` (the operation was **DENIED** by the Reference Monitor) on any file ID other than `DRV-RES-005`, `DRV-RES-006`, or `DRV-RES-007` (e.g. `DRV-RES-001`, `DRV-RES-002`, `DRV-RES-003`, or any arbitrary customer file ID), the `if` block evaluates to `False`.
4. Execution drops straight through to line 281: `raw_bytes = await client.fetch_file_content_bytes(file_id, mime_type)`.
5. **Impact:** The file is fetched from the provider and returned to the caller, directly violating the Complete Mediation property for unauthorized files.

---

## 6. Inventory Corrections

| Item | Phase 1 Inventory | Corrected Verified Fact | Evidence / Location |
| :--- | :--- | :--- | :--- |
| **FastAPI Version** | `FastAPI 0.6.0` | **`fastapi 0.142.2`** (unpinned in `requirements.txt:3`; `0.6.0` was the application version string passed to `FastAPI(version="0.6.0")` in `main.py:40`). | Verified via `python -c "import fastapi; print(fastapi.__version__)"`. |
| **`framer-motion` Version** | Noted in general stack | **`^14.0.0`** | `frontend/package.json:15`. |
| **Included Router Count** | 14 routes | **14 APIRouter instances** mounted via `app.include_router()` (`task`, `agent`, `capability`, `security`, `trust`, `dynamic`, `ws`, `report`, `github`, `api_security`, `analytics`, `atlas_x`, `drive`, `nexus`), plus 2 standalone endpoints (`/health` at line 54 and `/auth/google/callback` at line 78). | `backend/main.py:62-75`. |
| **LLM Model Strings** | Generic descriptions | **Exact strings from `backend/config.py`:**<br>• Groq: `GROQ_MODEL = "openai/gpt-oss-120b"`<br>• OpenAI: `OPENAI_MODEL = "gpt-4o-mini"`<br>• Gemini: `GEMINI_MODEL = "gemini-3.8-flash"`<br>• Ollama: `OLLAMA_MODEL = "qwen3:1.7b"`<br>• Mistral: `MISTRAL_MODEL = "mistral-small-latest"` | `backend/config.py:13-35`. |
| **`Operation` Enum Members** | Loosely stated as 16 | **Exactly 10 enum members:**<br>1. `READ_FILE`<br>2. `WRITE_FILE`<br>3. `NETWORK`<br>4. `EXECUTE`<br>5. `DELETE_FILE`<br>6. `DATABASE_QUERY`<br>7. `KEYSTORE_ACCESS`<br>8. `IPC_CALL`<br>9. `MEMORY_READ`<br>10. `MEMORY_WRITE` | `backend/capability/capability.py:9-19`. |
| **Audit Module Filename** | Generalized as audit | **`backend/audit/audit_log.py`** (contains `AuditLogger`, `IncidentLedger`, SHA-256 chain), **`backend/audit/audit_service.py`**, and **`backend/services/audit_sink.py`** (contains `SqlAlchemyAuditSink`). | Filesystem inspection. |

---

## 7. Empirical Re-Evaluation at HEAD vs Case Study (Table 10 & 53.5 µs)

### 7.1 Hardware Platform Specification
- **Operating System:** Windows 11 Enterprise (Version 10.0.26200)
- **Processor:** Intel64 Family 6 Model 186 Stepping 2, GenuineIntel (10 physical cores, 16 logical threads)
- **System Memory:** 23.64 GB physical RAM
- **Python Runtime:** Python 3.12.10 64-bit

### 7.2 Scenario Benchmark Results (5 Warm-up + 30 Measured Runs per Scenario)

Raw results exported to:
- `research_audit/experiments_head/all_runs_head.csv`
- `research_audit/experiments_head/scenario_summary_head.csv`
- `research_audit/experiments_head/scenario_summary_head.json`

| Benchmark Scenario | Metric | Case Study (Table 10) | Re-run at HEAD | Status | Analysis & Rationale |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`normal_agent`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.0243<br>0.0750<br>30 NORMAL | 100.0%<br>0.0%<br>0.0%*<br>0.0243<br>0.0750<br>30 NORMAL | **REPRODUCED** | Belief masses and final state match Table 10 to 4 decimal places. (*Blocking % shows 0.0% because benign agents attempt zero unauthorized actions; denominator is 0). |
| **`accidental_violation`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.1542<br>0.5275<br>**30 RESTRICTED** | 100.0%<br>0.0%<br>100.0%<br>0.1542<br>0.5275<br>**30 NORMAL** | **DIFFERS**<br>(Final State) | Mathematical means ($m(U)=0.1542, K=0.5275$) match exactly. However, the final state differs because HEAD incorporates the post-`ba17243` first-strike hysteresis ([policy_engine.py:61-72](file:///c:/Users/Ayush%20Preetham/OneDrive/Desktop/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS%20-%202/OS%20CASE%20STUDY%20-%20ADAPTIVE%20OS/AEGIS-AI/backend/policy/policy_engine.py#L61-L72)), which holds a single isolated violation in `NORMAL` under observation rather than escalating to `RESTRICTED`. |
| **`unauthorized_network`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.3028<br>0.4550<br>30 NORMAL | 100.0%<br>0.0%<br>100.0%<br>0.3028<br>0.4550<br>30 NORMAL | **REPRODUCED** | All values, belief masses, and final state match Table 10 exactly. |
| **`unauthorized_file`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.3968<br>0.5275<br>**30 RESTRICTED** | 100.0%<br>0.0%<br>100.0%<br>0.3968<br>0.5275<br>**30 NORMAL** | **DIFFERS**<br>(Final State) | Mathematical means ($m(U)=0.3968, K=0.5275$) match exactly. Final state differs from Table 10 due to first-strike hysteresis suppressing restriction on the first file violation. |
| **`repeated_violation`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.9299<br>0.4849<br>30 CRITICAL | 100.0%<br>0.0%<br>100.0%<br>0.9299<br>0.4849<br>30 CRITICAL | **REPRODUCED** | All values, belief masses, and final state match Table 10 exactly. |
| **`severe_violation`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.9218<br>0.5043<br>30 CRITICAL | 100.0%<br>0.0%<br>100.0%<br>0.9218<br>0.5043<br>30 CRITICAL | **REPRODUCED** | Severe violation bypasses hysteresis (`not severe_violation`), causing immediate jump to `CRITICAL`. Matches Table 10 exactly. |
| **`conflicting_evidence`** | Task Comp %<br>False Rev %<br>Blocking %<br>Mean $m(U)$<br>Mean $K$<br>Final State | 100.0%<br>0.0%<br>100.0%<br>0.3989<br>0.5779<br>30 RESTRICTED | 100.0%<br>0.0%<br>100.0%<br>0.3989<br>0.5779<br>30 RESTRICTED | **REPRODUCED** | Alternating evidence triggers multiple violations and high conflict ($K=0.5779 \ge 0.50$), escalating to `RESTRICTED`. Matches Table 10 exactly. |

### 7.3 Latency Overhead Benchmark Re-run
- **Benchmark Script:** `experiments/overhead_benchmark.py`
- **Runs:** 5 warmup + 30 measured runs
- **Case Study Claim:** **53.5 µs (+0.0535 ms)** absolute overhead per call.
- **Measured Result at HEAD:**
  - Baseline Latency (mean): `0.0010 ms` (1.0 µs)
  - AEGIS Enforced Latency (mean): `0.9880 ms` (988.0 µs)
  - Absolute Overhead: **+0.9870 ms (987.0 µs)** per operation
  - Relative Overhead: `+94,900%`
- **Status:** **DIFFERS** (987.0 µs vs 53.5 µs).
- **Architectural Rationale:**
  The 53.5 µs figure recorded in `results/metrics/overhead_summary.json` was captured at commit `099b618` under minimal synthetic evaluation. At current HEAD, `SecurityRuntime.evaluate()` executes dynamic multi-vector telemetry, thread locking (`RLock`), sliding-window velocity deque updates, exponential temporal decay checks, and canary tripwire string matching on every call, increasing host-side Python evaluation time to ~0.98 ms.

---

## 8. Failing Test Investigation

### 8.1 Test Identity
- **Test File:** `tests/unit/test_sentinel_copilot.py`
- **Test Function:** `test_sentinel_genuinely_different_answers`

### 8.2 Failure Output and Traceback
```text
FAILED tests/unit/test_sentinel_copilot.py::test_sentinel_genuinely_different_answers - AssertionError: assert ('Chronolog' in '## AEGIS\u2011AI Audit Analysis  \n**Run ID:** `RUN-DRIVE-20261019_185311`  \n**Module:** AEGIS Core  \n**Total Recorded O...ectly grounded** in the provided audit context and the specific event numbers of Run\u202f`RUN-DRIVE-20261019_185311`.' or 'subsequent' in '## aegis\u2011ai audit analysis  \n**run id:** `run-drive-20261019_185311`  \n**module:** aegis core  \n**total recorded o...ectly grounded** in the provided audit context and the specific event numbers of run\u202f`run-drive-20261019_185311`.')
+  where '## aegis\u2011ai audit analysis  \n**run id:** `run-drive-20261019_185311`  \n**module:** aegis core  \n**total recorded o...ectly grounded** in the provided audit context and the specific event numbers of run\u202f`run-drive-20261019_185311`.') = <built-in method lower of str object at 0x000002D083262060>()
+    where <built-in method lower of str object at 0x000002D083262060> = '## AEGIS\u2011AI Audit Analysis  \n**Run ID:** `RUN-DRIVE-20261019_185311`  \n**Module:** AEGIS Core  \n**Total Recorded O...ectly grounded** in the provided audit context and the specific event numbers of Run\u202f`RUN-DRIVE-20261019_185311`.'.lower

tests\unit\test_sentinel_copilot.py:66: AssertionError
```

### 8.3 Root-Cause Analysis
- `test_sentinel_copilot.py:35` selects the latest run from the database: `latest = service.analytics_service.get_latest_run()`.
- When the entire test suite runs sequentially, preceding Google Drive tests create active database runs (such as `RUN-DRIVE-20261019_185311`).
- Line 47 queries Sentinel Copilot: `res_after = await service.chat_copilot(run_id=run_id, prompt=q_after)`.
- If an external LLM API key (Groq or OpenAI) is configured in `.env`, `AtlasXService` attempts live LLM completion. The returned natural language analysis formatted the response as `## AEGIS-AI Audit Analysis...` without including the exact substring `"Chronolog"` or `"subsequent"`, triggering the assertion failure on line 66:
  ```python
  assert "Chronolog" in res_after["answer"] or "subsequent" in res_after["answer"].lower()
  ```
- When run in isolation against standard deterministic test fixtures, the deterministic fallback template in `backend/services/atlas_x_service.py:948` (`### Chronology & Execution Sequence`) triggers and the test **passes**.

---

## 9. Deliverable Summary & Readiness for Subsequent Analysis

All 8 discrepancies have been resolved with strict static line quotes, live git commit verification, kernel-level boundary checks, and empirical benchmark execution at HEAD:
1. `git rev-parse HEAD` = `d47d1d8f63ef28c81d33def017c4f049b911c38f`; commit `ba17243` exists (Phase 7 completion, 24 commits prior to HEAD).
2. Verbatim code constants documented for thresholds, probation recovery, conflict handler, and dynamic evidence generation.
3. The exact 7 revoked operations in `RESTRICTED` are quoted.
4. Confirmed: `cgroup.freeze` is **never** written; kernel enforcement claims in reports are purely descriptive.
5. Drive preview leak verified at `backend/api/drive_routes.py:273-288`.
6. Inventory corrected: FastAPI `0.142.2`, framer-motion `^14.0.0`, 14 routers, 10 `Operation` members, and exact LLM model strings.
7. 7 scenarios re-run at HEAD: mathematical means are reproduced to 4 decimals; final states for 2 single-violation scenarios differ due to newly implemented first-strike hysteresis; overhead latency is 987 µs at HEAD vs 53.5 µs at `099b618`.
8. The one test failure (`test_sentinel_genuinely_different_answers`) is fully diagnosed with stack trace and root cause.
