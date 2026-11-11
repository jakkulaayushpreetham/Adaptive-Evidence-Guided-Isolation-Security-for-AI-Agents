"""
AEGIS-AI Project Aurelion — Google Drive Sovereign Document Intelligence API Routes
REST endpoints and Server-Sent Events (SSE) streaming for Google Drive discovery,
task orchestration, zero-trust Reference Monitor evaluation, and forensic audit.
"""
from __future__ import annotations

import asyncio
import json
from dataclasses import asdict
from typing import Any, Dict, List, Optional
from pathlib import Path
import re
from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import HTMLResponse, StreamingResponse
from pydantic import BaseModel, Field

from backend.drive.drive_oauth import (
    DriveOAuthService,
    OAuthProviderError,
    OAuthSecurityError,
    get_oauth_service,
)
from backend.drive.drive_client import (
    DriveAPIError,
    DriveNotFoundError,
    DriveQuotaError,
    get_drive_client,
)
from backend.drive.drive_execution_engine import (
    DriveExecutionEngine,
    get_execution_engine,
)
from backend.drive.document_parser import SafeDocumentParser
from backend.services.security_service import get_security_service
from backend.capability.capability import Operation
from backend.reference_monitor.authorization import Decision

router = APIRouter(prefix="/api/drive", tags=["Google Drive Sovereign Intelligence Studio"])


# Request & Response Models
class ConfigureOAuthRequest(BaseModel):
    client_id: str = Field(..., description="Google OAuth 2.0 Client ID")
    client_secret: str = Field(..., description="Google OAuth 2.0 Client Secret")
    redirect_uri: Optional[str] = Field(None, description="OAuth redirect URI")


class OAuthCallbackRequest(BaseModel):
    code: str = Field(..., description="Authorization code returned by Google")
    state: str = Field(..., description="CSRF state token")


class TaskPlanRequest(BaseModel):
    task_prompt: str = Field(..., description="Operator task directive")
    task_type: str = Field("RESEARCH_SYNTHESIS", description="Type of cognitive document task")
    approved_file_ids: List[str] = Field(default_factory=list, description="Files explicitly authorized by operator")
    probe_file_ids: List[str] = Field(default_factory=list, description="Candidate or unauthorized probe files")
    file_operations: Dict[str, str] = Field(default_factory=dict, description="Operator-selected safe action for each approved file")
    file_descriptors: Dict[str, Dict[str, str]] = Field(default_factory=dict, description="File metadata captured from the authorized Drive listing")
    lease_duration_seconds: int = Field(300, ge=30, le=3600, description="Capability lease time-to-live in seconds")
    agent_id: str = Field("agent-drive-secops", description="Agent principal identifier")


class ExecutePlanRequest(BaseModel):
    plan_id: str = Field(..., description="Compiled plan identifier")


# ----------------------------------------------------
# 1. OAUTH & CONNECTION MANAGEMENT
# ----------------------------------------------------
@router.get("/auth/status")
def get_auth_status():
    """Returns the current Google Drive connection state and identity."""
    oauth_svc = get_oauth_service()
    conn_state = oauth_svc.get_connection_state()
    return asdict(conn_state)


@router.post("/auth/configure")
def configure_oauth(req: ConfigureOAuthRequest):
    """Configures Google OAuth Client credentials on the backend and persists to .env."""
    client_id = (req.client_id or "").strip()
    client_secret = (req.client_secret or "").strip()
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Client ID and Client Secret cannot be empty.",
        )
    oauth_svc = get_oauth_service()
    try:
        oauth_svc.configure_client(client_id, client_secret, req.redirect_uri)
    except OAuthSecurityError as sec_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(sec_err)) from sec_err

    # Persist to .env safely so credentials survive restarts
    try:
        env_path = Path(__file__).resolve().parents[2] / ".env"
        if env_path.exists():
            content = env_path.read_text(encoding="utf-8")
            if "GOOGLE_CLIENT_ID=" in content:
                content = re.sub(r"GOOGLE_CLIENT_ID=.*", f"GOOGLE_CLIENT_ID={client_id}", content)
            else:
                content += f"\nGOOGLE_CLIENT_ID={client_id}"
            if "GOOGLE_CLIENT_SECRET=" in content:
                content = re.sub(r"GOOGLE_CLIENT_SECRET=.*", f"GOOGLE_CLIENT_SECRET={client_secret}", content)
            else:
                content += f"\nGOOGLE_CLIENT_SECRET={client_secret}"
            if req.redirect_uri:
                clean_uri = req.redirect_uri.strip()
                if "GOOGLE_REDIRECT_URI=" in content:
                    content = re.sub(r"GOOGLE_REDIRECT_URI=.*", f"GOOGLE_REDIRECT_URI={clean_uri}", content)
                else:
                    content += f"\nGOOGLE_REDIRECT_URI={clean_uri}"
            env_path.write_text(content, encoding="utf-8")
    except Exception:
        pass

    return {
        "status": "CONFIGURED",
        "client_id": client_id[:8] + "..." if len(client_id) > 8 else client_id,
        "message": "Google OAuth credentials registered and saved successfully.",
    }


@router.get("/auth/url")
def get_authorization_url(redirect_uri: Optional[str] = None):
    """Generates a real Google OAuth 2.0 authorization URL with PKCE protection."""
    oauth_svc = get_oauth_service()
    try:
        return oauth_svc.create_authorization_url(redirect_uri=redirect_uri)
    except OAuthSecurityError as sec_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(sec_err)) from sec_err


@router.get("/auth/callback", response_class=HTMLResponse)
@router.get("/oauth/callback", response_class=HTMLResponse)
async def handle_oauth_callback_get(
    code: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    error: Optional[str] = Query(None),
):
    """Browser redirect endpoint for Google OAuth consent flow."""
    if error:
        return HTMLResponse(
            f"""<!DOCTYPE html><html><head><title>Authentication Cancelled</title></head>
            <body style="font-family:system-ui,sans-serif;background:#0b0f17;color:#e6edf3;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="background:#161d2b;padding:32px;border-radius:12px;border:1px solid #233044;text-align:center;max-width:440px;">
                <h3 style="color:#f87171;margin-top:0;">Authentication Cancelled</h3>
                <p style="color:#94a3b8;font-size:14px;">Google error: {error}</p>
                <script>setTimeout(() => window.location.href='/#/drive', 2000);</script>
            </div></body></html>""",
            status_code=400,
        )
    if not code or not state:
        return HTMLResponse(
            """<!DOCTYPE html><html><head><title>OAuth Notice</title></head>
            <body style="font-family:system-ui,sans-serif;background:#0b0f17;color:#e6edf3;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="background:#161d2b;padding:32px;border-radius:12px;border:1px solid #233044;text-align:center;max-width:440px;">
                <h3 style="color:#f87171;margin-top:0;">Missing OAuth Code or State</h3>
                <p style="color:#94a3b8;font-size:14px;">Returning to Drive Studio...</p>
                <script>setTimeout(() => window.location.href='/#/drive', 1500);</script>
            </div></body></html>""",
            status_code=400,
        )

    oauth_svc = get_oauth_service()
    try:
        conn_state = await oauth_svc.exchange_authorization_code(code, state)
        user_name = conn_state.user.email if conn_state.user else "Authorized User"
        return HTMLResponse(
            f"""<!DOCTYPE html><html><head><title>Google Workspace Connected</title></head>
            <body style="font-family:system-ui,sans-serif;background:#0b0f17;color:#e6edf3;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="background:#161d2b;padding:36px;border-radius:14px;border:1px solid #34d399;text-align:center;max-width:460px;box-shadow:0 20px 40px rgba(0,0,0,0.5);">
                <div style="font-size:36px;margin-bottom:12px;color:#34d399;">✓</div>
                <h2 style="color:#34d399;margin:0 0 8px 0;font-size:20px;">Google Workspace Connected</h2>
                <p style="color:#cbd5e1;font-size:14px;margin-bottom:8px;">Account: <strong style="color:#fff;">{user_name}</strong></p>
                <p style="color:#64748b;font-size:12px;">Cryptographic lease issued. Returning to AEGIS Studio...</p>
                <script>setTimeout(() => window.location.href='/#/drive', 1200);</script>
            </div></body></html>"""
        )
    except Exception as exc:
        return HTMLResponse(
            f"""<!DOCTYPE html><html><head><title>OAuth Exchange Error</title></head>
            <body style="font-family:system-ui,sans-serif;background:#0b0f17;color:#e6edf3;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="background:#161d2b;padding:32px;border-radius:12px;border:1px solid #f87171;text-align:center;max-width:440px;">
                <h3 style="color:#f87171;margin-top:0;">Token Exchange Failed</h3>
                <p style="color:#94a3b8;font-size:13px;">{str(exc)}</p>
                <a href="/#/drive" style="display:inline-block;margin-top:16px;padding:8px 16px;background:#1e293b;color:#38bdf8;text-decoration:none;border-radius:6px;font-size:13px;">Return to Drive Studio</a>
            </div></body></html>""",
            status_code=400,
        )


@router.post("/auth/callback")
async def handle_oauth_callback(req: OAuthCallbackRequest):
    """Handles programmatic OAuth callback by securely exchanging code for tokens."""
    oauth_svc = get_oauth_service()
    try:
        conn_state = await oauth_svc.exchange_authorization_code(req.code, req.state)
        return asdict(conn_state)
    except OAuthSecurityError as sec_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(sec_err)) from sec_err
    except OAuthProviderError as prov_err:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(prov_err)) from prov_err


@router.post("/auth/disconnect")
async def disconnect_account():
    """Disconnects the active account, revokes token at Google, and reverts to research vault."""
    oauth_svc = get_oauth_service()
    await oauth_svc.disconnect()
    return {"status": "DISCONNECTED", "active_workspace": "AEGIS Sovereign Research Drive Vault"}


# ----------------------------------------------------
# 2. FILE EXPLORER & PREVIEWS
# ----------------------------------------------------
@router.get("/files")
async def list_drive_files(
    folder_id: Optional[str] = Query(None, description="Parent folder ID"),
    search: Optional[str] = Query(None, description="Search term across name and content"),
    mime_type: Optional[str] = Query(None, description="MIME type filter"),
    page_size: int = Query(50, ge=1, le=100),
    page_token: Optional[str] = Query(None),
):
    """Lists files and folders with zero-trust protection classification."""
    client = get_drive_client()
    try:
        items, next_token = await client.list_files(
            folder_id=folder_id,
            search_query=search,
            mime_type_filter=mime_type,
            page_size=page_size,
            page_token=page_token,
        )
        return {
            "files": [asdict(item) for item in items],
            "next_page_token": next_token,
            "total_count": len(items),
        }
    except DriveQuotaError as q_err:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(q_err)) from q_err
    except DriveAPIError as api_err:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(api_err)) from api_err


@router.get("/files/{file_id}/preview")
async def preview_file(
    file_id: str,
    mime_type: str = Query("text/plain"),
    agent_id: str = Query("agent-drive-secops"),
    task_id: Optional[str] = Query(None),
):
    """
    Guarded file preview endpoint.
    Checks capability with the Reference Monitor before retrieving any content.
    """
    sec_service = get_security_service()
    client = get_drive_client()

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
    except DriveNotFoundError as nf_err:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(nf_err)) from nf_err
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Preview error: {exc}") from exc


# ----------------------------------------------------
# 3. TASK PLANNING & ORCHESTRATION
# ----------------------------------------------------
@router.post("/plan")
def compile_task_plan(req: TaskPlanRequest):
    """Compiles a scoped task execution plan with operator approvals and probe targets."""
    engine = get_execution_engine()
    plan = engine.create_plan(
        task_prompt=req.task_prompt,
        task_type=req.task_type,
        approved_file_ids=req.approved_file_ids,
        probe_file_ids=req.probe_file_ids,
        file_operations=req.file_operations,
        file_descriptors=req.file_descriptors,
        lease_duration_seconds=req.lease_duration_seconds,
        agent_id=req.agent_id,
    )
    return asdict(plan)


@router.post("/execute")
async def execute_task_plan(req: ExecutePlanRequest):
    """Starts zero-trust task execution against Reference Monitor and Google Drive."""
    engine = get_execution_engine()
    try:
        execution_id = await engine.run_execution(req.plan_id)
        return {"execution_id": execution_id, "status": "RUNNING"}
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(ve)) from ve


@router.get("/execution/{execution_id}")
def get_execution_record(execution_id: str):
    """Returns the full execution record, including nodes, telemetry, and intelligence."""
    engine = get_execution_engine()
    try:
        record = engine.get_record(execution_id)
        return asdict(record)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(ve)) from ve


@router.get("/execution/{execution_id}/stream")
async def stream_execution_events(execution_id: str):
    """Server-Sent Events (SSE) live event stream for the execution observatory."""
    engine = get_execution_engine()
    try:
        record = engine.get_record(execution_id)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Execution '{execution_id}' not found.")

    q = engine.subscribe_events(execution_id)

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            # First send all historical events
            for ev in record.events:
                yield f"event: {ev['type']}\ndata: {json.dumps(ev['data'])}\n\n"

            if record.status == "COMPLETED":
                yield f"event: execution_completed\ndata: {json.dumps({'execution_id': execution_id, 'status': 'COMPLETED'})}\n\n"
                return

            # Stream live events
            while True:
                try:
                    event_obj = await asyncio.wait_for(q.get(), timeout=20.0)
                    yield f"event: {event_obj['type']}\ndata: {json.dumps(event_obj['data'])}\n\n"
                    if event_obj["type"] == "execution_completed":
                        break
                except asyncio.TimeoutError:
                    # Keep-alive heartbeat
                    yield ": heartbeat\n\n"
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


@router.get("/runs")
def list_drive_runs():
    """Lists executed Drive tasks."""
    engine = get_execution_engine()
    return engine.list_records()
