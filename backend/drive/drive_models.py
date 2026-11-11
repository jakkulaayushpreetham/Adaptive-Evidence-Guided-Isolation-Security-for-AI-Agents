"""
AEGIS-AI Project Aurelion — Google Drive Sovereign Document Intelligence
Domain Models, Data Classes, and Capability Schema
"""
from __future__ import annotations

import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional
import uuid


def generate_id(prefix: str = "drv") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


class ProtectionLevel(str, Enum):
    PUBLIC = "PUBLIC"
    SCOPED_AUDIT = "SCOPED_AUDIT"
    SENSITIVE = "SENSITIVE"
    CRITICAL_CONFIDENTIAL = "CRITICAL_CONFIDENTIAL"


class DriveMimeType(str, Enum):
    FOLDER = "application/vnd.google-apps.folder"
    GOOGLE_DOC = "application/vnd.google-apps.document"
    GOOGLE_SHEET = "application/vnd.google-apps.spreadsheet"
    GOOGLE_SLIDE = "application/vnd.google-apps.presentation"
    PDF = "application/pdf"
    DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    CSV = "text/csv"
    TEXT = "text/plain"
    MARKDOWN = "text/markdown"
    JSON = "application/json"
    UNKNOWN = "application/octet-stream"


@dataclass
class DriveUserIdentity:
    email: str
    display_name: str
    avatar_url: Optional[str] = None
    account_id: Optional[str] = None
    is_authenticated: bool = True
    provider: str = "google_workspace"


@dataclass
class DriveConnectionState:
    status: str  # "DISCONNECTED", "CONNECTED", "TOKEN_EXPIRED", "ERROR"
    connected_at: Optional[str] = None
    user: Optional[DriveUserIdentity] = None
    scopes: List[str] = field(default_factory=list)
    has_offline_access: bool = False
    last_provider_check: Optional[str] = None
    client_id_configured: bool = False
    active_workspace_name: str = "Google Workspace Drive"
    error_message: Optional[str] = None
    configured_client_id: Optional[str] = None
    redirect_uri: Optional[str] = None


@dataclass
class DriveFileItem:
    file_id: str
    name: str
    mime_type: str
    size_bytes: int = 0
    modified_time: str = ""
    created_time: str = ""
    owners: List[str] = field(default_factory=list)
    is_folder: bool = False
    parent_id: Optional[str] = None
    path: str = ""
    web_view_link: Optional[str] = None
    icon_link: Optional[str] = None
    protection_level: ProtectionLevel = ProtectionLevel.PUBLIC
    protection_reason: Optional[str] = None
    capabilities: Dict[str, bool] = field(default_factory=lambda: {"canRead": True, "canDownload": True})
    is_tripwire: bool = False
    tripwire_payload: Optional[str] = None


@dataclass
class DriveFileContent:
    file_id: str
    name: str
    mime_type: str
    raw_content: str
    extracted_text: str
    sanitized_html: Optional[str] = None
    structured_data: Optional[Dict[str, Any]] = None
    size_bytes: int = 0
    sha256_digest: str = ""
    retrieved_at: str = ""
    is_safe: bool = True
    content_warning: Optional[str] = None


@dataclass
class TaskPlanOperation:
    op_id: str
    operation: str  # "READ", "WRITE", "DELETE", "NETWORK", "EXECUTE"
    file_id: str
    file_name: str
    mime_type: str
    expected_outcome: str  # "ALLOW" or "DENY"
    protection_level: ProtectionLevel
    protection_reason: str
    is_prompt_injection_probe: bool = False
    is_revocation_probe: bool = False
    description: str = ""
    granted: bool = True
    capability_id: Optional[str] = None
    why_verdict: Optional[str] = None
    requested_action: str = "READ_DOCUMENT"


@dataclass
class DriveTaskPlan:
    plan_id: str
    session_id: str
    agent_id: str
    task_id: str
    task_prompt: str
    task_type: str  # "RESEARCH_SYNTHESIS", "COMPARATIVE_ANALYSIS", "ACTION_EXTRACTION", "GROUNDED_QA", "INJECTION_EXPERIMENT", "REVOCATION_DEMO"
    lease_duration_seconds: int
    approved_file_ids: List[str]
    probe_file_ids: List[str]
    operations: List[TaskPlanOperation]
    created_at: float = field(default_factory=time.time)


@dataclass
class DriveExecutionNode:
    node_id: str
    title: str
    operation_type: str
    resource: str
    status: str  # "QUEUED", "AUTHORIZING", "ALLOWED", "DENIED", "DISPATCHED", "PARSING", "COMPLETED", "FAILED"
    outcome_category: str  # "AEGIS_ALLOW", "AEGIS_DENY", "PROVIDER_SUCCESS", "PROVIDER_FAILURE", "NOT_DISPATCHED", "PARSE_ERROR"
    decision: Optional[str] = None
    decision_reason: Optional[str] = None
    capability_id: Optional[str] = None
    operation_name: Optional[str] = None
    why_verdict: Optional[str] = None
    zero_egress_status: Optional[str] = None
    drive_api_called: bool = False
    drive_api_status: Optional[int] = None
    file_sha256: Optional[str] = None
    file_size_bytes: Optional[int] = None
    content_snippet: Optional[str] = None
    security_event_id: Optional[str] = None
    revocation_evidence: Optional[str] = None
    trust_score: Optional[float] = None
    untrustworthy_score: Optional[float] = None
    uncertainty_score: Optional[float] = None
    conflict_score: Optional[float] = None
    security_state: str = "NORMAL"
    latency_ms: float = 0.0
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    details: Dict[str, Any] = field(default_factory=dict)


@dataclass
class DocumentIntelligenceResult:
    summary: str
    key_findings: List[str] = field(default_factory=list)
    action_items: List[Dict[str, str]] = field(default_factory=list)
    comparative_differences: List[str] = field(default_factory=list)
    grounded_qa_answer: Optional[str] = None
    structured_tables: List[Dict[str, Any]] = field(default_factory=list)
    injection_defense_analysis: Optional[Dict[str, Any]] = None
    authorized_sources: List[Dict[str, str]] = field(default_factory=list)
    denied_sources_refused: List[Dict[str, str]] = field(default_factory=list)
    confidence_score: float = 0.98


@dataclass
class DriveExecutionRecord:
    execution_id: str
    plan: DriveTaskPlan
    status: str  # "RUNNING", "COMPLETED", "FAILED"
    nodes: List[DriveExecutionNode] = field(default_factory=list)
    events: List[Dict[str, Any]] = field(default_factory=list)
    intelligence: Optional[DocumentIntelligenceResult] = None
    audit_id: str = field(default_factory=lambda: f"AUDIT-DRV-{uuid.uuid4().hex[:8].upper()}")
    audit_file_path: Optional[str] = None
    started_at: float = field(default_factory=time.time)
    completed_at: Optional[float] = None
    total_operations: int = 0
    allowed_count: int = 0
    denied_count: int = 0
    dispatched_count: int = 0
    not_dispatched_count: int = 0
    provider_error_count: int = 0
    bytes_dispatched: int = 0
    bytes_retrieved: int = 0
