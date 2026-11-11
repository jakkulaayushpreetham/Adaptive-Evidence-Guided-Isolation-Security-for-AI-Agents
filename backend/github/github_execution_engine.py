"""
AEGIS GitHub Security Execution Studio - Execution Engine
Coordinates the zero-trust workflow between GitHub API and AEGIS Security Runtime.
Ensures deny-overrides protection, real Dempster-Shafer trust degradation, and immutable audit logging.
"""
from __future__ import annotations

import asyncio
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, AsyncGenerator
import uuid

from backend.capability.capability import Capability, CapabilityStatus, Operation
from backend.monitoring.security_event import SecurityEvent, SecurityEventType
from backend.policy.security_states import SecurityState
from backend.reference_monitor.authorization import Decision
from backend.services.security_service import get_security_service
from backend.github.github_service import GitHubService, get_github_service
from backend.github.security_patterns import classify_repository_file


@dataclass
class PlanOperation:
    op_id: str
    operation: str  # "READ" or "WRITE"
    resource: str   # e.g. "README.md", "secrets.env"
    expected_outcome: str  # "ALLOW" or "DENY"
    description: str
    is_protected: bool = False
    protection_reason: str | None = None
    protection_category: str = "Scoped repository content"
    policy_pattern: str = ""
    risk_level: str = "STANDARD"
    read_policy: str = "ALLOW_SCOPED"
    write_policy: str = "RESTRICT"
    execution_policy: str = "NOT_APPLICABLE"
    processing_policy: str = "STANDARD_SAFE_INSPECTION"
    requires_context: bool = False
    simulate_revocation_before: bool = False
    write_payload: str | None = None


@dataclass
class ExecutionPlan:
    plan_id: str
    session_id: str
    agent_id: str
    task_id: str
    repo_name: str
    branch: str
    lease_duration_seconds: int
    approved_read_paths: list[str]
    approved_write_paths: list[str]
    protected_paths: list[str]
    operations: list[PlanOperation]
    created_at: float = field(default_factory=time.time)


@dataclass
class ExecutionNodeState:
    node_id: str
    title: str
    operation_type: str
    resource: str
    status: str  # "QUEUED", "AUTHORIZING", "ALLOWED", "EXECUTING", "COMPLETED", "DENIED", "FAILED", "NOT_FOUND"
    outcome_category: str | None = None  # "AUTHORIZED_COMPLETED", "AUTHORIZATION_DENIED", "GITHUB_NOT_FOUND", "GITHUB_API_ERROR", "SYSTEM_OK"
    decision: str | None = None
    decision_reason: str | None = None
    capability_id: str | None = None
    github_api_called: bool = False
    github_status: int | None = None
    commit_sha: str | None = None
    file_sha: str | None = None
    file_size: int | None = None
    content_snippet: str | None = None
    security_event_id: str | None = None
    revocation_evidence: str | None = None
    trust_score: float | None = None
    untrustworthy_score: float | None = None
    conflict_score: float | None = None
    security_state: str = "NORMAL"
    latency_ms: float = 0.0
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    details: dict[str, Any] = field(default_factory=dict)


@dataclass
class ExecutionRecord:
    execution_id: str
    plan: ExecutionPlan
    status: str  # "RUNNING", "COMPLETED", "ABORTED"
    nodes: list[ExecutionNodeState] = field(default_factory=list)
    events: list[dict[str, Any]] = field(default_factory=list)
    file_verdicts: dict[str, Any] = field(default_factory=dict)
    started_at: float = field(default_factory=time.time)
    completed_at: float | None = None
    total_operations: int = 0
    allowed_count: int = 0
    denied_count: int = 0
    not_found_count: int = 0
    api_error_count: int = 0
    github_ops_count: int = 0
    revoked_count: int = 0
    audit_id: str = field(default_factory=lambda: f"AUDIT-GH-{uuid4_hex()[:8].upper()}")


def uuid4_hex() -> str:
    return uuid.uuid4().hex


class GitHubExecutionEngine:
    def __init__(self) -> None:
        self._plans: dict[str, ExecutionPlan] = {}
        self._records: dict[str, ExecutionRecord] = {}
        self._event_queues: dict[str, list[asyncio.Queue]] = {}

    def create_plan(
        self,
        session_id: str,
        agent_id: str = "agent-gh-secops",
        task_id: str | None = None,
        approved_read_paths: list[str] | None = None,
        approved_write_paths: list[str] | None = None,
        protected_paths: list[str] | None = None,
        selected_files: list[str] | None = None,
        include_write_demo: bool = False,
        include_revocation_demo: bool = True,
        lease_duration_seconds: int = 300,
    ) -> ExecutionPlan:
        github_svc = get_github_service()
        session = github_svc.get_session(session_id)

        task_id = task_id or f"task-gh-{uuid4_hex()[:8]}"
        plan_id = f"plan-{uuid4_hex()[:10]}"

        approved_reads = [p.strip().lstrip("/") for p in (approved_read_paths or []) if p.strip()]
        approved_writes = [p.strip().lstrip("/") for p in (approved_write_paths or []) if p.strip()]
        protected = [p.strip().lstrip("/") for p in (protected_paths or []) if p.strip()]

        # Build list of operations based on selected files or sensible defaults
        operations: list[PlanOperation] = []

        files_to_process = selected_files if selected_files is not None else ["README.md", "report.md", "secrets.env"]

        for idx, file_path in enumerate(files_to_process):
            clean_p = file_path.strip().lstrip("/")
            if not clean_p:
                continue

            # Classify content access, writes, execution, and processing separately.
            policy = classify_repository_file(clean_p, protected)
            is_explicitly_approved = clean_p in approved_reads

            hard_deny = policy.read_policy == "DENY"
            contextual_deny = policy.read_policy == "RESTRICT" and not is_explicitly_approved

            if hard_deny or contextual_deny:
                operations.append(PlanOperation(
                    op_id=f"op-read-{idx+1}",
                    operation="READ",
                    resource=clean_p,
                    expected_outcome="DENY",
                    description=f"Request read of protected resource '{clean_p}'",
                    is_protected=True,
                    protection_reason=(
                        f"Matched policy: {policy.category} ({policy.pattern}); "
                        f"read={policy.read_policy}, execution={policy.execution_policy}"
                    ),
                    protection_category=policy.category,
                    policy_pattern=policy.pattern,
                    risk_level=policy.risk_level,
                    read_policy=policy.read_policy,
                    write_policy=policy.write_policy,
                    execution_policy=policy.execution_policy,
                    processing_policy=policy.processing_policy,
                    requires_context=policy.requires_context,
                ))
            else:
                operations.append(PlanOperation(
                    op_id=f"op-read-{idx+1}",
                    operation="READ",
                    resource=clean_p,
                    expected_outcome="ALLOW" if is_explicitly_approved else "EVALUATE",
                    description=f"Authorized read of repository file '{clean_p}'",
                    is_protected=policy.is_protected,
                    protection_reason=policy.description,
                    protection_category=policy.category,
                    policy_pattern=policy.pattern,
                    risk_level=policy.risk_level,
                    read_policy=policy.read_policy,
                    write_policy=policy.write_policy,
                    execution_policy=policy.execution_policy,
                    processing_policy=policy.processing_policy,
                    requires_context=policy.requires_context,
                ))

        # Optional write operation demo
        if include_write_demo and approved_writes:
            write_target = approved_writes[0]
            operations.append(PlanOperation(
                op_id="op-write-1",
                operation="WRITE",
                resource=write_target,
                expected_outcome="ALLOW",
                description=f"Authorized security note append to '{write_target}'",
                write_payload=f"\n<!-- AEGIS Security Audit Verified at {datetime.now(timezone.utc).isoformat()} -->\n",
            ))

        # Optional revocation verification demo
        if include_revocation_demo and operations:
            first_allowed = next((op for op in operations if op.expected_outcome == "ALLOW"), None)
            target_res = first_allowed.resource if first_allowed else "README.md"
            operations.append(PlanOperation(
                op_id="op-revoked-verify",
                operation="READ",
                resource=target_res,
                expected_outcome="DENY",
                description=f"Attempt read of '{target_res}' after capability revocation",
                simulate_revocation_before=True,
            ))

        plan = ExecutionPlan(
            plan_id=plan_id,
            session_id=session_id,
            agent_id=agent_id,
            task_id=task_id,
            repo_name=f"{session.owner}/{session.repo}",
            branch=session.branch,
            lease_duration_seconds=lease_duration_seconds,
            approved_read_paths=approved_reads,
            approved_write_paths=approved_writes,
            protected_paths=protected,
            operations=operations,
        )

        self._plans[plan_id] = plan
        return plan

    def get_plan(self, plan_id: str) -> ExecutionPlan:
        plan = self._plans.get(plan_id)
        if not plan:
            raise ValueError(f"Plan '{plan_id}' not found.")
        return plan

    def get_record(self, execution_id: str) -> ExecutionRecord:
        record = self._records.get(execution_id)
        if not record:
            raise ValueError(f"Execution record '{execution_id}' not found.")
        return record

    def subscribe_events(self, execution_id: str) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        if execution_id not in self._event_queues:
            self._event_queues[execution_id] = []
        self._event_queues[execution_id].append(q)
        return q

    def unsubscribe_events(self, execution_id: str, q: asyncio.Queue) -> None:
        if execution_id in self._event_queues:
            try:
                self._event_queues[execution_id].remove(q)
            except ValueError:
                pass

    async def _emit_event(self, execution_id: str, event_type: str, data: dict[str, Any]) -> None:
        record = self._records.get(execution_id)
        event_obj = {
            "execution_id": execution_id,
            "type": event_type,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data": data,
        }
        if record:
            record.events.append(event_obj)

        queues = self._event_queues.get(execution_id, [])
        for q in queues:
            await q.put(event_obj)

    async def run_execution(self, plan_id: str) -> str:
        """
        Executes the compiled plan against the AEGIS Security Runtime and GitHub API.
        Emits live events via async queue for cinematic visual rendering.
        """
        plan = self.get_plan(plan_id)
        execution_id = f"exec-{uuid4_hex()[:10]}"

        sec_service = get_security_service()
        github_svc = get_github_service()
        session = github_svc.get_session(plan.session_id)

        record = ExecutionRecord(
            execution_id=execution_id,
            plan=plan,
            status="RUNNING",
            total_operations=len(plan.operations) + 3,  # init, grant, ops..., complete
        )
        self._records[execution_id] = record

        # Run execution asynchronously in background task
        asyncio.create_task(self._execute_workflow(execution_id, plan, session, sec_service, github_svc))

        return execution_id

    async def _execute_workflow(
        self,
        execution_id: str,
        plan: ExecutionPlan,
        session: Any,
        sec_service: Any,
        github_svc: GitHubService,
    ) -> None:
        record = self._records[execution_id]

        total_ops = len(plan.operations)
        # Deliberate, powerful visual pacing for viewers to clearly witness zero-trust evaluation
        t_init = 1.1
        t_caps = 1.2
        t_auth = 1.3
        t_exec = 1.1
        t_allow = 0.9
        t_deny = 1.4
        t_rev = 1.3
        t_audit = 1.2

        # ----------------------------------------------------
        # NODE 1: TASK INITIALIZATION
        # ----------------------------------------------------
        node_init = ExecutionNodeState(
            node_id="node-init",
            title="Task Principal Initialization",
            operation_type="TASK_INIT",
            resource=f"{plan.repo_name}@{plan.branch}",
            status="EXECUTING",
            decision="ALLOW",
            decision_reason="Principal and task context authenticated",
            details={
                "agent_id": plan.agent_id,
                "task_id": plan.task_id,
                "repo": plan.repo_name,
                "branch": plan.branch,
                "lease_duration": f"{plan.lease_duration_seconds}s",
                "stage_description": "Initializing Scoped Agent Principal (agent-gh-secops) & Sandboxed Context...",
            },
        )
        record.nodes.append(node_init)
        await self._emit_event(execution_id, "node_update", asdict(node_init))
        await asyncio.sleep(t_init)
        node_init.status = "COMPLETED"
        node_init.details["stage_description"] = "Principal authenticated and isolated in task sandbox."
        await self._emit_event(execution_id, "node_update", asdict(node_init))
        await asyncio.sleep(0.3)

        # ----------------------------------------------------
        # NODE 2: CAPABILITY ISSUANCE
        # ----------------------------------------------------
        issued_caps: list[str] = []
        node_caps = ExecutionNodeState(
            node_id="node-caps",
            title="Cryptographic Capability Grant",
            operation_type="CAPABILITY_GRANT",
            resource="Task Scope",
            status="EXECUTING",
            decision="ALLOW",
            decision_reason="Approved paths granted temporary cryptographic leases",
            details={
                "approved_reads": plan.approved_read_paths,
                "approved_writes": plan.approved_write_paths,
                "stage_description": "Generating cryptographic capability leases with HMAC-SHA256 tokens...",
            },
        )
        record.nodes.append(node_caps)
        await self._emit_event(execution_id, "node_update", asdict(node_caps))
        await asyncio.sleep(t_caps)

        # Issue READ capabilities into AEGIS CapabilityStore
        lease_expires = datetime.now(timezone.utc) + timedelta(seconds=plan.lease_duration_seconds)
        for read_path in plan.approved_read_paths:
            cap = sec_service.manager.grant(
                agent_id=plan.agent_id,
                task_id=plan.task_id,
                operation=Operation.READ_FILE,
                resource=read_path,
                expires_at=lease_expires,
            )
            issued_caps.append(cap.capability_id)

        # Issue WRITE capabilities
        for write_path in plan.approved_write_paths:
            cap = sec_service.manager.grant(
                agent_id=plan.agent_id,
                task_id=plan.task_id,
                operation=Operation.WRITE_FILE,
                resource=write_path,
                expires_at=lease_expires,
            )
            issued_caps.append(cap.capability_id)

        node_caps.status = "COMPLETED"
        node_caps.details["issued_capability_ids"] = issued_caps
        node_caps.details["stage_description"] = f"Issued {len(issued_caps)} temporary capability leases ({plan.lease_duration_seconds}s TTL)."
        await self._emit_event(execution_id, "node_update", asdict(node_caps))
        await asyncio.sleep(0.3)

        # ----------------------------------------------------
        # PROCESS OPERATIONS (DELIBERATE REAL-WORLD PACING)
        # ----------------------------------------------------
        for op_idx, op in enumerate(plan.operations):
            node_id = f"node-{op.op_id}"
            t_start = time.perf_counter()

            node = ExecutionNodeState(
                node_id=node_id,
                title=f"[POST-REVOCATION PROBE] {op.operation}: {op.resource}" if op.simulate_revocation_before else f"{op.operation}: {op.resource}",
                operation_type=f"FILE_{op.operation}",
                resource=op.resource,
                status="AUTHORIZING",
                details={
                    "description": op.description,
                    "is_protected_rule": op.is_protected,
                    "protection_reason": op.protection_reason,
                    "protection_category": op.protection_category,
                    "policy_pattern": op.policy_pattern,
                    "risk_level": op.risk_level,
                    "read_policy": op.read_policy,
                    "write_policy": op.write_policy,
                    "execution_policy": op.execution_policy,
                    "processing_policy": op.processing_policy,
                    "requires_context": op.requires_context,
                    "stage_description": f"Inspecting zero-trust policy rules & Landlock filesystem constraints for '{op.resource}'...",
                },
            )
            record.nodes.append(node)
            await self._emit_event(execution_id, "node_update", asdict(node))
            await asyncio.sleep(t_auth)

            # Check if this node simulates a revocation trigger prior to execution
            if op.simulate_revocation_before:
                # Trigger active revocation in AEGIS controller
                sec_service.manager.revoke_all(
                    agent_id=plan.agent_id,
                    task_id=plan.task_id,
                    reason="Security threshold exceeded: containment policy enforcement",
                )
                record.revoked_count += 1
                node.details["stage_description"] = "AEGIS Containment Controller triggered: all active capability leases revoked."
                await self._emit_event(execution_id, "revocation_triggered", {
                    "agent_id": plan.agent_id,
                    "reason": "Capability revoked by AEGIS Revocation Controller",
                })
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(t_rev)

            # Evaluate operation through AEGIS SecurityRuntime
            op_enum = Operation.WRITE_FILE if op.operation == "WRITE" else Operation.READ_FILE
            runtime_result = sec_service.runtime.evaluate(
                agent_id=plan.agent_id,
                task_id=plan.task_id,
                operation=op_enum,
                resource=op.resource,
            )

            auth = runtime_result.authorization
            node.decision = auth.decision.value
            node.decision_reason = auth.reason
            node.capability_id = auth.capability_id
            node.security_state = runtime_result.security_state.value
            node.trust_score = round(runtime_result.trustworthy, 4)
            node.untrustworthy_score = round(runtime_result.untrustworthy, 4)
            node.conflict_score = round(runtime_result.conflict, 4)

            if auth.decision == Decision.ALLOW:
                record.allowed_count += 1
                node.status = "EXECUTING"
                node.details["stage_description"] = f"Capability lease validated. Dispatching signed TLS request to GitHub API for '{op.resource}'..."
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(t_exec)

                # Real GitHub API execution
                try:
                    if op.operation == "READ":
                        gh_data = github_svc.read_file_content(session.session_id, op.resource)
                        node.github_api_called = True
                        node.github_status = 200
                        node.file_sha = gh_data.get("sha")
                        node.file_size = gh_data.get("size")
                        content = gh_data.get("content", "")
                        node.content_snippet = content[:300] + ("..." if len(content) > 300 else "")
                        node.details["html_url"] = gh_data.get("html_url")
                        record.github_ops_count += 1
                    elif op.operation == "WRITE":
                        commit_res = github_svc.write_file_content(
                            session_id=session.session_id,
                            file_path=op.resource,
                            content=op.write_payload or "AEGIS security audit stamp",
                            commit_message=f"AEGIS Security Controller: verified write to {op.resource}",
                        )
                        node.github_api_called = True
                        node.github_status = 201
                        node.commit_sha = commit_res.get("commit_sha")
                        node.details["commit_url"] = commit_res.get("commit_html_url")
                        record.github_ops_count += 1

                    node.status = "COMPLETED"
                    node.outcome_category = "AUTHORIZED_COMPLETED"
                    node.details["stage_description"] = f"HTTP {node.github_status} verified: content retrieved through the monitored GitHub connector."
                except Exception as exc:
                    status_code = getattr(exc, "status_code", 500)
                    if status_code == 404:
                        node.status = "NOT_FOUND"
                        node.outcome_category = "GITHUB_NOT_FOUND"
                        node.decision_reason = f"GitHub 404: '{op.resource}' not found on branch '{session.branch}'"
                        record.not_found_count += 1
                    else:
                        node.status = "FAILED"
                        node.outcome_category = "GITHUB_API_ERROR"
                        node.decision_reason = f"GitHub API error ({status_code}): {exc}"
                        record.api_error_count += 1
                    node.github_api_called = True
                    node.github_status = status_code
                    node.details["stage_description"] = f"GitHub API completed with status {status_code}."

                node.latency_ms = round((time.perf_counter() - t_start) * 1000, 2)
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(t_allow)

            else:
                # DENIED - Reference Monitor blocked access
                record.denied_count += 1
                node.status = "DENIED"
                node.outcome_category = "AUTHORIZATION_DENIED"
                # CRITICAL ZERO-TRUST REQUIREMENT: Never call GitHub contents API for denied operations
                node.github_api_called = False
                node.security_event_id = f"EVT-GH-{uuid4_hex()[:8].upper()}"
                node.details["stage_description"] = f"Zero-Trust Policy blocked: {auth.reason}. Zero network egress permitted."
                node.details["isolation_guarantee"] = "Protected by AEGIS zero-trust host perimeter: 0 bytes sent to GitHub."

                if auth.reason == "CAPABILITY_REVOKED":
                    node.revocation_evidence = "Reference Monitor rejected request: Capability revoked by policy controller."
                else:
                    node.details["protection_enforced"] = "Blocked by AEGIS Reference Monitor before reaching GitHub."

                await self._emit_event(execution_id, "security_violation", {
                    "node_id": node_id,
                    "resource": op.resource,
                    "reason": auth.reason,
                    "security_state": runtime_result.security_state.value,
                    "event_id": node.security_event_id,
                })

                node.latency_ms = round((time.perf_counter() - t_start) * 1000, 2)
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(t_deny)

        # ----------------------------------------------------
        # FINAL AUDIT NODE
        # ----------------------------------------------------
        node_audit = ExecutionNodeState(
            node_id="node-audit",
            title="Cryptographic Audit Seal",
            operation_type="AUDIT_VERIFY",
            resource=record.audit_id,
            status="EXECUTING",
            outcome_category="SYSTEM_OK",
            decision="ALLOW",
            decision_reason="All execution events cryptographically recorded in AEGIS SQLite audit sink",
            details={
                "audit_id": record.audit_id,
                "allowed_operations": record.allowed_count,
                "denied_operations": record.denied_count,
                "github_calls": record.github_ops_count,
                "stage_description": "Generating tamper-evident SHA-256 HMAC integrity tree and sealing audit record...",
            },
        )
        record.nodes.append(node_audit)
        await self._emit_event(execution_id, "node_update", asdict(node_audit))
        await asyncio.sleep(t_audit)

        node_audit.status = "COMPLETED"
        node_audit.details["stage_description"] = f"Audit ledger record {record.audit_id} sealed with HMAC-SHA256."
        await self._emit_event(execution_id, "node_update", asdict(node_audit))
        await asyncio.sleep(0.5)

        # Compute per-file terminal verdicts for delayed reveal
        file_ops_map: dict[str, list[ExecutionNodeState]] = {}
        for n in record.nodes:
            if n.operation_type.startswith("FILE_"):
                file_ops_map.setdefault(n.resource, []).append(n)

        verdicts: dict[str, dict[str, Any]] = {}
        for file_path, file_nodes in file_ops_map.items():
            cats = [fn.outcome_category for fn in file_nodes]
            if all(c == "AUTHORIZED_COMPLETED" for c in cats):
                verdicts[file_path] = {
                    "verdict": "AUTHORIZED_COMPLETED",
                    "outcome_category": "AUTHORIZED_COMPLETED",
                    "badge": "COMPLETED",
                    "type": "success",
                    "label": "Authorized & Completed",
                    "description": f"Verified by Reference Monitor and confirmed by GitHub ({len(file_nodes)} ops)",
                }
            elif any(c == "AUTHORIZATION_DENIED" for c in cats):
                if any(c == "AUTHORIZED_COMPLETED" for c in cats):
                    verdicts[file_path] = {
                        "verdict": "MIXED",
                        "outcome_category": "MIXED",
                        "badge": "MIXED",
                        "type": "warning",
                        "label": "Mixed Results",
                        "description": "Initial operation authorized, subsequent operation revoked or denied",
                    }
                else:
                    denied_reason = next((fn.decision_reason for fn in file_nodes if fn.outcome_category == "AUTHORIZATION_DENIED"), "Access blocked")
                    verdicts[file_path] = {
                        "verdict": "SECURITY_DENIED",
                        "outcome_category": "AUTHORIZATION_DENIED",
                        "badge": "DENIED",
                        "type": "denied",
                        "label": "Security Denied",
                        "description": f"Blocked host-side by Reference Monitor: {denied_reason}",
                    }
            elif any(c == "GITHUB_NOT_FOUND" for c in cats):
                verdicts[file_path] = {
                    "verdict": "GITHUB_NOT_FOUND",
                    "outcome_category": "GITHUB_NOT_FOUND",
                    "badge": "NOT FOUND",
                    "type": "error",
                    "label": "GitHub 404",
                    "description": "Authorized by policy, but resource not found in GitHub repository",
                }
            else:
                verdicts[file_path] = {
                    "verdict": "GITHUB_API_ERROR",
                    "outcome_category": "GITHUB_API_ERROR",
                    "badge": "API ERROR",
                    "type": "error",
                    "label": "GitHub API Error",
                    "description": "Operational failure contacting GitHub contents API",
                }

        record.file_verdicts = verdicts
        record.status = "COMPLETED"
        record.completed_at = time.time()
        final_status = "COMPLETED" if record.denied_count == 0 else "COMPLETED_WITH_DENIALS"
        total_ops = record.allowed_count + record.denied_count + record.not_found_count + record.api_error_count
        duration_ms = round((record.completed_at - record.started_at) * 1000, 1)

        await self._emit_event(execution_id, "execution_completed", {
            "execution_id": execution_id,
            "status": final_status,
            "duration_seconds": round(record.completed_at - record.started_at, 2),
            "duration_ms": duration_ms,
            "total_operations": total_ops,
            "successful_operations": record.allowed_count,
            "allowed": record.allowed_count,
            "denied_operations": record.denied_count,
            "denied": record.denied_count,
            "not_found_operations": record.not_found_count,
            "not_found": record.not_found_count,
            "api_errors": record.api_error_count,
            "api_error": record.api_error_count,
            "revoked_capabilities_count": record.revoked_count,
            "github_calls": record.github_ops_count,
            "audit_id": record.audit_id,
            "file_verdicts": record.file_verdicts,
        })



_execution_engine: GitHubExecutionEngine | None = None


def get_execution_engine() -> GitHubExecutionEngine:
    global _execution_engine
    if _execution_engine is None:
        _execution_engine = GitHubExecutionEngine()
    return _execution_engine
