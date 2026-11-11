# AEGIS-AI Backend Notes & Architecture Observations

## 1. Task Planner Capability Scope Sizing for Audit Steps
### Issue
In the "Compliant path" lifecycle scenario, Step 06 `POST_EXECUTION_AUDIT` executes:
* Operation: `READ_FILE`
* Resource: `/workspace/output/climate_summary.json` (or summary output)

However, the capability envelope derived by the planner during task proposal only minted a grant for:
* Operation: `WRITE_FILE`
* Resource: `/workspace/output/climate_summary.json`

Because the Reference Monitor strictly checks `(operation, canonical_resource)` exact matches, dispatching `READ_FILE` on a `WRITE_FILE`-only lease triggers `DENY / RESOURCE_MISMATCH`. This results in an accidental violation in a scenario labelled compliant.

### Frontend Mitigation (Implemented)
* The Task Proposal DAG node graph now cross-validates every proposed action against the approved capability envelope.
* Any step lacking a corresponding approved capability grant is explicitly flagged with `--caution` and the notice: `"Not covered by a grant"`.

### Recommended Backend Planner Fix
In `backend/services/task_analyzer_service.py` (or `backend/task_engine/task_analyzer.py`), when generating actions for audit phases (`AUDIT`, `VERIFY`, `POST_EXECUTION_AUDIT`):
1. Either automatically expand the proposed capability envelope to include `READ_FILE` whenever an audit step inspects a written deliverable, OR
2. Introduce symmetric read-after-write capability leasing for task deliverables in `backend/capability/capability_token.py`.

---

## 2. Evidence Conflict ($K = 0.621$) and First-Strike Hysteresis Observation
### Observation
When sensor conflict reaches $K = 0.621$ with injected distrust mass $m_e(U) = 0.70$, the UI was initially confusing to operators because the threshold for `RESTRICTED` is documented as $K \ge 0.50$, yet the system remained in `NORMAL`.

### Root Cause in Code
In `backend/policy/policy_engine.py` (lines 61–73):
```python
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
```
The reference monitor immediately blocked the syscall, containing the threat. The policy engine applies a hysteresis window so a single isolated mistake does not prematurely revoke authority before establishing a behavioral pattern.

### Frontend Treatment (Implemented)
* The UI Status Strip and Causal Drawer now plainly display this explanation:
  `"Conflict K = 0.621 exceeded 0.50 threshold: first-strike observation is active (no capability revoked)."`
* In `NORMAL` state, the interface remains calm and almost monochrome, only surfacing semantic color on the status dot and audit verdicts.
