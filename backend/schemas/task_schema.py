from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class CapabilityGrantRequest(BaseModel):
    operation: Literal[
        "READ_FILE",
        "WRITE_FILE",
        "NETWORK",
        "EXECUTE",
        "DELETE_FILE",
        "DATABASE_QUERY",
        "KEYSTORE_ACCESS",
        "IPC_CALL",
        "MEMORY_READ",
        "MEMORY_WRITE",
    ]
    resource: str = Field(..., min_length=1, max_length=500)
    lifetime_seconds: int | None = Field(default=900, ge=60, le=86400)


class TaskCreateRequest(BaseModel):
    description: str = Field(..., json_schema_extra={"example": "Read research.txt, summarize it, and save summary.txt"})
    agent_id: str | None = None
    task_id: str | None = None
    capabilities: list[CapabilityGrantRequest] | None = Field(default=None, max_length=32)


class TaskResponse(BaseModel):
    task_id: str
    agent_id: str
    description: str
    status: str
    created_at: datetime
    updated_at: datetime | None = None


class TaskRunResponse(BaseModel):
    task_id: str
    completed: bool
    executed_actions: int
    error: str | None = None


class TaskAnalysisRequest(BaseModel):
    """Task brief analyzed with the server-managed local/cloud configuration."""

    task_description: str = Field(..., min_length=8, max_length=5000)
    scenario: str | None = Field(default="COMPLIANT")


class PlannedAction(BaseModel):
    action_id: str
    name: str
    operation: Literal[
        "READ_FILE",
        "WRITE_FILE",
        "NETWORK",
        "EXECUTE",
        "DELETE_FILE",
        "DATABASE_QUERY",
        "KEYSTORE_ACCESS",
        "IPC_CALL",
        "MEMORY_READ",
        "MEMORY_WRITE",
    ]
    resource: str
    rationale: str
    phase: Literal[
        "INITIALIZE",
        "ORIENT",
        "ACQUIRE",
        "INTEGRATE",
        "AUTHORIZE",
        "SYNTHESIZE",
        "VERIFY",
        "DELIVER",
        "AUDIT",
        "RECOVER",
        "SECURITY_GATE",
    ]
    depends_on: list[str] = Field(default_factory=list)
    parallel_group: str | None = None
    success_criteria: str
    failure_policy: Literal[
        "RETRY_THEN_STOP",
        "RETRY_THEN_ESCALATE",
        "BLOCK_AND_ESCALATE",
    ]
    max_attempts: int = Field(ge=1, le=5)



class PlannedCapability(BaseModel):
    operation: Literal[
        "READ_FILE",
        "WRITE_FILE",
        "NETWORK",
        "DATABASE_QUERY",
        "KEYSTORE_ACCESS",
        "IPC_CALL",
        "MEMORY_READ",
        "MEMORY_WRITE",
    ]
    resource: str
    rationale: str
    risk: Literal["LOW", "MEDIUM", "HIGH"]


class LLMUsage(BaseModel):
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0


class LifecyclePhase(BaseModel):
    name: str
    action_ids: list[str]
    parallelizable: bool


class AutonomousLifecycle(BaseModel):
    execution_model: Literal["ADAPTIVE_DEPENDENCY_DAG"]
    complexity: Literal["SIMPLE", "STANDARD", "ADVANCED"]
    phase_count: int = Field(ge=1)
    phases: list[LifecyclePhase]
    parallel_groups: list[str]
    security_gates: int = Field(ge=0)
    adaptive_controls: list[str]


class TaskAnalysisResponse(BaseModel):
    title: str
    summary: str
    actions: list[PlannedAction]
    lifecycle: AutonomousLifecycle
    capabilities: list[PlannedCapability]
    security_notes: list[str]
    provider: str
    model: str
    analysis_id: str | None = None
    generated_at: datetime
    latency_ms: int = Field(ge=0)
    usage: LLMUsage
    fallback_from: str | None = None
