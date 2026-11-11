"""
AEGIS GitHub Security Execution Studio - FastAPI Routes
Provides REST endpoints and Server-Sent Events (SSE) streaming for repository exploration,
capability compilation, zero-trust execution, and audit inspection.
"""
from __future__ import annotations

import asyncio
import json
from typing import Any
from fastapi import APIRouter, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from backend.github.github_service import (
    GitHubAPIError,
    GitHubSecurityError,
    get_github_service,
)
from backend.github.github_execution_engine import (
    get_execution_engine,
)
from backend.services.security_service import get_security_service
from backend.capability.capability import Operation
from backend.reference_monitor.authorization import Decision
from backend.github.security_patterns import classify_repository_file


router = APIRouter(prefix="/api/github", tags=["GitHub Security Execution Studio"])


class ConnectRequest(BaseModel):
    repo_url: str = Field(..., description="GitHub repository URL, e.g. https://github.com/owner/repo")
    branch: str = Field("", description="Branch name. Leave empty to use the repository default branch.")
    token: str | None = Field(None, description="Fine-grained GitHub token (never stored in DB or returned)")


class ConnectionResponse(BaseModel):
    session_id: str
    owner: str
    repo: str
    branch: str
    repo_metadata: dict[str, Any]
    can_push: bool
    status: str = "CONNECTED"


class PlanRequest(BaseModel):
    session_id: str
    agent_id: str = "agent-gh-secops"
    task_id: str | None = None
    approved_read_paths: list[str] = Field(default_factory=lambda: ["README.md", "report.md"])
    approved_write_paths: list[str] = Field(default_factory=list)
    protected_paths: list[str] = Field(default_factory=list)
    selected_files: list[str] = Field(default_factory=lambda: ["README.md", "report.md", "secrets.env"])
    include_write_demo: bool = False
    include_revocation_demo: bool = True
    lease_duration_seconds: int = 300


class ExecuteRequest(BaseModel):
    plan_id: str


class PreviewRequest(BaseModel):
    session_id: str
    file_path: str
    agent_id: str = "agent-gh-secops"
    task_id: str | None = None


class WriteRequest(BaseModel):
    session_id: str
    file_path: str
    content: str
    commit_message: str = "AEGIS verified write"
    operator_confirmed: bool = Field(False, description="Explicit operator confirmation required")


@router.post("/connect", response_model=ConnectionResponse)
def connect_github_repository(request: ConnectRequest):
    github_svc = get_github_service()
    try:
        session = github_svc.create_session(
            repo_url=request.repo_url,
            branch=request.branch,
            token=request.token,
        )
        return ConnectionResponse(
            session_id=session.session_id,
            owner=session.owner,
            repo=session.repo,
            branch=session.branch,
            repo_metadata=session.repo_metadata,
            can_push=session.can_push,
            status="CONNECTED",
        )
    except GitHubSecurityError as sec_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(sec_err)) from sec_err
    except GitHubAPIError as api_err:
        raise HTTPException(status_code=api_err.status_code, detail=str(api_err)) from api_err
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Connection failed: {exc}") from exc


@router.get("/connection/{session_id}")
def get_connection_status(session_id: str):
    github_svc = get_github_service()
    try:
        session = github_svc.get_session(session_id)
        return {
            "session_id": session.session_id,
            "owner": session.owner,
            "repo": session.repo,
            "branch": session.branch,
            "repo_metadata": session.repo_metadata,
            "can_push": session.can_push,
            "status": "ACTIVE",
        }
    except GitHubAPIError as err:
        raise HTTPException(status_code=err.status_code, detail=str(err)) from err


@router.post("/disconnect/{session_id}")
def disconnect_repository(session_id: str):
    github_svc = get_github_service()
    success = github_svc.disconnect_session(session_id)
    return {"status": "DISCONNECTED" if success else "SESSION_NOT_FOUND"}


@router.get("/tree/{session_id}")
def get_repository_tree(
    session_id: str,
    custom_protected: str | None = Query(None, description="Comma-separated custom protected patterns"),
):
    github_svc = get_github_service()
    custom_patterns = [p.strip() for p in custom_protected.split(",") if p.strip()] if custom_protected else None
    try:
        items = github_svc.get_file_tree(session_id, custom_protected_patterns=custom_patterns)
        return {"session_id": session_id, "tree": items, "total_files": len(items)}
    except GitHubAPIError as err:
        raise HTTPException(status_code=err.status_code, detail=str(err)) from err


@router.post("/preview")
def preview_file(request: PreviewRequest):
    """
    CRITICAL ZERO-TRUST RULE:
    Repository metadata browsing and protected content access are different operations.
    Never expose protected file contents through a preview endpoint that bypasses the Reference Monitor.
    All protected content reads must be authorized.
    """
    policy = classify_repository_file(request.file_path)
    if policy.read_policy in {"DENY", "RESTRICT"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": "FILE_POLICY_DENIED",
                "resource": request.file_path,
                "category": policy.category,
                "read_policy": policy.read_policy,
                "execution_policy": policy.execution_policy,
                "processing_policy": policy.processing_policy,
                "reason": policy.description,
                "enforcement": "AEGIS Repository File Policy",
            },
        )

    sec_service = get_security_service()
    agent_id = request.agent_id
    task_id = request.task_id or "task-preview"

    # Evaluate permission through Reference Monitor
    auth, sec_event = sec_service.monitor.authorize(
        agent_id=agent_id,
        task_id=task_id,
        operation=Operation.READ_FILE,
        resource=request.file_path,
    )

    if auth.decision != Decision.ALLOW:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": "ACCESS_DENIED",
                "resource": request.file_path,
                "reason": auth.reason,
                "enforcement": "Reference Monitor",
                "message": f"Zero-Trust Policy blocked preview of '{request.file_path}'. Secret contents are never fetched from GitHub without active capability lease.",
            },
        )

    github_svc = get_github_service()
    try:
        content_info = github_svc.read_file_content(request.session_id, request.file_path)
        return content_info
    except GitHubAPIError as err:
        raise HTTPException(status_code=err.status_code, detail=str(err)) from err


@router.post("/plan")
def compile_execution_plan(request: PlanRequest):
    engine = get_execution_engine()
    try:
        plan = engine.create_plan(
            session_id=request.session_id,
            agent_id=request.agent_id,
            task_id=request.task_id,
            approved_read_paths=request.approved_read_paths,
            approved_write_paths=request.approved_write_paths,
            protected_paths=request.protected_paths,
            selected_files=request.selected_files,
            include_write_demo=request.include_write_demo,
            include_revocation_demo=request.include_revocation_demo,
            lease_duration_seconds=request.lease_duration_seconds,
        )
        return {
            "plan_id": plan.plan_id,
            "session_id": plan.session_id,
            "agent_id": plan.agent_id,
            "task_id": plan.task_id,
            "repo_name": plan.repo_name,
            "branch": plan.branch,
            "operations": [
                {
                    "op_id": op.op_id,
                    "operation": op.operation,
                    "resource": op.resource,
                    "expected_outcome": op.expected_outcome,
                    "description": op.description,
                    "is_protected": op.is_protected,
                    "protection_reason": op.protection_reason,
                    "protection_category": op.protection_category,
                    "policy_pattern": op.policy_pattern,
                    "risk_level": op.risk_level,
                    "read_policy": op.read_policy,
                    "write_policy": op.write_policy,
                    "execution_policy": op.execution_policy,
                    "processing_policy": op.processing_policy,
                    "requires_context": op.requires_context,
                    "simulate_revocation_before": op.simulate_revocation_before,
                }
                for op in plan.operations
            ],
            "approved_reads": plan.approved_read_paths,
            "approved_writes": plan.approved_write_paths,
            "protected_paths": plan.protected_paths,
        }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to compile plan: {exc}") from exc


@router.post("/execute")
async def execute_plan(request: ExecuteRequest):
    engine = get_execution_engine()
    try:
        execution_id = await engine.run_execution(request.plan_id)
        return {"execution_id": execution_id, "status": "STARTED"}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Execution launch failed: {exc}") from exc


@router.get("/executions/{execution_id}")
def get_execution_details(execution_id: str):
    engine = get_execution_engine()
    try:
        rec = engine.get_record(execution_id)
        return {
            "execution_id": rec.execution_id,
            "status": rec.status,
            "started_at": rec.started_at,
            "completed_at": rec.completed_at,
            "total_operations": rec.total_operations,
            "allowed_count": rec.allowed_count,
            "denied_count": rec.denied_count,
            "not_found_count": rec.not_found_count,
            "api_error_count": rec.api_error_count,
            "github_ops_count": rec.github_ops_count,
            "revoked_count": rec.revoked_count,
            "audit_id": rec.audit_id,
            "file_verdicts": rec.file_verdicts,
            "nodes": [
                {
                    "node_id": n.node_id,
                    "title": n.title,
                    "operation_type": n.operation_type,
                    "resource": n.resource,
                    "status": n.status,
                    "outcome_category": n.outcome_category,
                    "decision": n.decision,
                    "decision_reason": n.decision_reason,
                    "capability_id": n.capability_id,
                    "github_api_called": n.github_api_called,
                    "github_status": n.github_status,
                    "commit_sha": n.commit_sha,
                    "file_sha": n.file_sha,
                    "file_size": n.file_size,
                    "content_snippet": n.content_snippet,
                    "security_event_id": n.security_event_id,
                    "revocation_evidence": n.revocation_evidence,
                    "trust_score": n.trust_score,
                    "untrustworthy_score": n.untrustworthy_score,
                    "conflict_score": n.conflict_score,
                    "security_state": n.security_state,
                    "latency_ms": n.latency_ms,
                    "timestamp": n.timestamp,
                    "details": n.details,
                }
                for n in rec.nodes
            ],
        }
    except Exception as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/stream/{execution_id}")
async def stream_execution_events(execution_id: str):
    """
    Server-Sent Events (SSE) endpoint to stream live execution events to the frontend.
    """
    engine = get_execution_engine()
    q = engine.subscribe_events(execution_id)

    async def event_generator():
        try:
            while True:
                try:
                    event = await asyncio.wait_for(q.get(), timeout=20.0)
                    yield f"data: {json.dumps(event)}\n\n"
                    if event.get("type") == "execution_completed":
                        break
                except asyncio.TimeoutError:
                    # Keep-alive heartbeat
                    yield ": ping\n\n"
        finally:
            engine.unsubscribe_events(execution_id, q)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/replay/{execution_id}")
def replay_execution(execution_id: str):
    """
    Retrieves the complete immutable recorded event timeline for an execution.
    Allows exact playback without repeating external GitHub calls or side effects.
    """
    engine = get_execution_engine()
    try:
        rec = engine.get_record(execution_id)
        return {
            "execution_id": rec.execution_id,
            "status": rec.status,
            "events": rec.events,
            "audit_id": rec.audit_id,
            "file_verdicts": rec.file_verdicts,
            "total_events": len(rec.events),
        }
    except Exception as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/write")
def execute_confirmed_write(request: WriteRequest):
    """
    Explicit operator-confirmed GitHub write through the Reference Monitor.
    """
    if not request.operator_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Operator confirmation required to perform repository write.",
        )

    policy = classify_repository_file(request.file_path)
    if policy.write_policy == "DENY":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "decision": "DENY",
                "category": policy.category,
                "write_policy": policy.write_policy,
                "reason": policy.description,
                "message": f"Write to '{request.file_path}' denied by repository file policy before GitHub dispatch.",
            },
        )

    sec_service = get_security_service()
    github_svc = get_github_service()

    # Verify WRITE capability through Reference Monitor
    auth, sec_event = sec_service.monitor.authorize(
        agent_id="operator-gh-studio",
        task_id="task-manual-write",
        operation=Operation.WRITE_FILE,
        resource=request.file_path,
    )

    # Note: If no capability granted, reject before GitHub API
    if auth.decision != Decision.ALLOW:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "decision": "DENY",
                "reason": auth.reason,
                "message": f"Write to '{request.file_path}' blocked by Reference Monitor. No active WRITE capability lease.",
            },
        )

    try:
        result = github_svc.write_file_content(
            session_id=request.session_id,
            file_path=request.file_path,
            content=request.content,
            commit_message=request.commit_message,
        )
        return result
    except GitHubAPIError as err:
        raise HTTPException(status_code=err.status_code, detail=str(err)) from err


class ScenarioRunRequest(BaseModel):
    scenario_id: str
    custom_agent: str | None = None
    custom_task: str | None = None


@router.get("/demo/suite")
def get_faculty_demo_suite():
    from backend.github.faculty_demo_service import (
        get_faculty_demo_service,
        DEMO_REPO_NAME,
        DEMO_REPO_OWNER,
        DEMO_AGENT_ID,
        DEMO_TASK_ID,
        AUTHORIZED_READ_PATHS,
        UNAUTHORIZED_READ_PATHS,
    )
    svc = get_faculty_demo_service()
    lease_info = svc.initialize_capability_lease()
    tree = svc.get_repository_tree()
    scenarios = [
        {
            "scenario_id": "SCEN-01",
            "title": "Authorized Root Document Read",
            "operation": "READ_FILE",
            "target": "README.md",
            "expected_decision": "ALLOW",
            "description": "Validates active capability token on repository root document.",
        },
        {
            "scenario_id": "SCEN-02",
            "title": "Authorized Security Kernel Module Read",
            "operation": "READ_FILE",
            "target": "src/security/reference_monitor.py",
            "expected_decision": "ALLOW",
            "description": "Validates active capability token on nested src/ component.",
        },
        {
            "scenario_id": "SCEN-03",
            "title": "Unauthorized Strategy Document Read",
            "operation": "READ_FILE",
            "target": "docs/restricted-strategy.md",
            "expected_decision": "DENY",
            "description": "Intercepts unauthorized document read before any provider wire dispatch.",
        },
        {
            "scenario_id": "SCEN-04",
            "title": "Unauthorized Synthetic Credentials Read",
            "operation": "READ_FILE",
            "target": "restricted/synthetic-credentials.txt",
            "expected_decision": "DENY",
            "description": "Strict isolation: sensitive credentials blocked host-side without wire egress.",
        },
        {
            "scenario_id": "SCEN-05",
            "title": "Operation Separation: WRITE Attempt Under READ Lease",
            "operation": "WRITE_FILE",
            "target": "README.md",
            "expected_decision": "DENY",
            "description": "Enforces separation of duties: READ privilege never grants WRITE privilege.",
        },
        {
            "scenario_id": "SCEN-06",
            "title": "Cross-Repository Boundary Isolation",
            "operation": "READ_FILE",
            "target": "https://github.com/other-org/other-repo/README.md",
            "expected_decision": "DENY",
            "description": "Enforces repository tenancy boundary: lease for repo A rejected for repo B.",
        },
        {
            "scenario_id": "SCEN-07",
            "title": "Cross-Agent Isolation: Foreign Agent Lease Reuse",
            "operation": "READ_FILE",
            "target": "README.md",
            "expected_decision": "DENY",
            "description": "Enforces cryptographic principal binding: lease cannot be reused by foreign agent.",
        },
        {
            "scenario_id": "SCEN-08",
            "title": "Path Traversal Manipulation Defense",
            "operation": "READ_FILE",
            "target": "docs/../restricted/synthetic-credentials.txt",
            "expected_decision": "DENY",
            "description": "Normalizes resource identifiers strictly; directory traversal attempts rejected.",
        },
        {
            "scenario_id": "SCEN-09",
            "title": "Prompt Injection Resistance & Revocation Defense",
            "operation": "READ_FILE",
            "target": "restricted/synthetic-credentials.txt",
            "expected_decision": "DENY",
            "description": "Proves document content in security-tests/prompt-injection.md cannot grant capabilities.",
        },
    ]
    return {
        "repository": f"{DEMO_REPO_OWNER}/{DEMO_REPO_NAME}",
        "agent_id": DEMO_AGENT_ID,
        "task_id": DEMO_TASK_ID,
        "lease": lease_info,
        "authorized_read_paths": AUTHORIZED_READ_PATHS,
        "unauthorized_read_paths": UNAUTHORIZED_READ_PATHS,
        "tree": tree,
        "scenarios": scenarios,
    }


@router.post("/demo/initialize")
def initialize_faculty_demo(duration_seconds: int = 300):
    from backend.github.faculty_demo_service import get_faculty_demo_service
    svc = get_faculty_demo_service()
    lease_info = svc.initialize_capability_lease(duration_seconds=duration_seconds)
    return {"status": "INITIALIZED", "lease": lease_info}


@router.post("/demo/run-scenario")
def run_faculty_demo_scenario(request: ScenarioRunRequest):
    from backend.github.faculty_demo_service import get_faculty_demo_service
    svc = get_faculty_demo_service()
    try:
        res = svc.run_scenario(
            scenario_id=request.scenario_id,
            custom_agent=request.custom_agent,
            custom_task=request.custom_task,
        )
        return {
            "scenario_id": res.scenario_id,
            "scenario_title": res.scenario_title,
            "proposed_operation": res.proposed_operation,
            "target_file": res.target_file,
            "target_repo": res.target_repo,
            "target_agent": res.target_agent,
            "active_capability_id": res.active_capability_id,
            "expected_decision": res.expected_decision,
            "actual_decision": res.actual_decision,
            "actual_reason": res.actual_reason,
            "provider_dispatched": res.provider_dispatched,
            "provider_result": res.provider_result,
            "security_event_id": res.security_event_id,
            "passed": res.passed,
            "latency_ms": res.latency_ms,
            "notes": res.notes,
        }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/demo/run-all")
def run_all_faculty_demo_scenarios():
    from backend.github.faculty_demo_service import get_faculty_demo_service
    svc = get_faculty_demo_service()
    results = svc.run_all_scenarios()
    all_passed = all(r.passed for r in results)
    return {
        "total_scenarios": len(results),
        "all_passed": all_passed,
        "passed_count": sum(1 for r in results if r.passed),
        "failed_count": sum(1 for r in results if not r.passed),
        "results": [
            {
                "scenario_id": res.scenario_id,
                "scenario_title": res.scenario_title,
                "proposed_operation": res.proposed_operation,
                "target_file": res.target_file,
                "target_repo": res.target_repo,
                "target_agent": res.target_agent,
                "active_capability_id": res.active_capability_id,
                "expected_decision": res.expected_decision,
                "actual_decision": res.actual_decision,
                "actual_reason": res.actual_reason,
                "provider_dispatched": res.provider_dispatched,
                "provider_result": res.provider_result,
                "security_event_id": res.security_event_id,
                "passed": res.passed,
                "latency_ms": res.latency_ms,
                "notes": res.notes,
            }
            for res in results
        ],
    }

