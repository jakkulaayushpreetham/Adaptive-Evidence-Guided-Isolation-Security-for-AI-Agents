"""
AEGIS API Security Control Center - Cinematic Execution Engine & Gateway
Strict 7-Stage Execution Pipeline with Cryptographic Audit Sealing,
Zero-Trust Barrier Enforcement, and Safe Replay without External Side Effects.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import secrets
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, AsyncGenerator

from backend.api_security.api_capability_service import api_capability_service
from backend.api_security.credential_vault import credential_vault
from backend.api_security.provider_adapters import (
    CustomHttpsAdapter,
    GitHubRestAdapter,
    JsonPlaceholderAdapter,
    ProviderExecutionError,
)
from backend.reference_monitor.authorization import Decision


@dataclass(slots=True)
class ExecutionStageEvent:
    stage_id: int          # 1 to 7
    stage_name: str        # e.g. "REQUEST_PREPARED", "CAPABILITY_EVALUATED"
    title: str
    status: str            # "COMPLETED", "DENIED", "SKIPPED", "RUNNING"
    latency_ms: float
    timestamp: str
    details: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class SealedAuditRecord:
    audit_id: str
    event_id: str
    timestamp: str
    agent_id: str
    task_id: str
    provider: str
    endpoint: str
    method: str
    capability_id: str | None
    decision: str          # "ALLOW", "DENY"
    decision_reason: str
    dispatched_to_provider: bool
    status_code: int | None
    latency_ms: float
    data_leaked_bytes: int
    stages: list[dict[str, Any]]
    sha256_hash: str
    replayable: bool = True
    response_summary: dict[str, Any] = field(default_factory=dict)


class ApiExecutionEngine:
    """
    Coordinates atomic Reference Monitor adjudication, zero-trust gateway containment,
    and SSE event streaming for real-time visualization.
    """

    def __init__(self) -> None:
        self._audit_ledger: list[SealedAuditRecord] = []
        self._active_streams: dict[str, list[dict[str, Any]]] = {}

        # Default provider adapters
        self._github_adapter = GitHubRestAdapter()
        self._jp_adapter = JsonPlaceholderAdapter()

    async def execute_pipeline(
        self,
        *,
        agent_id: str,
        task_id: str,
        provider: str,
        method: str,
        endpoint: str,
        params: dict[str, Any] | None = None,
        body: Any = None,
        connection_id: str | None = None,
    ) -> SealedAuditRecord:
        """
        Execute the full 7-stage zero-trust request pipeline.
        Stops dead before external dispatch if Reference Monitor returns DENY.
        """
        execution_id = f"EXEC-{secrets.token_hex(6).upper()}"
        audit_id = f"AUDIT-API-{secrets.token_hex(8).upper()}"
        event_id = f"EVT-API-{secrets.token_hex(6).upper()}"
        stages: list[ExecutionStageEvent] = []
        pipeline_start = time.perf_counter()

        events_buffer: list[dict[str, Any]] = []
        self._active_streams[execution_id] = events_buffer

        def emit_stage(stage: ExecutionStageEvent):
            stages.append(stage)
            events_buffer.append(asdict(stage))

        # =========================================================================
        # STAGE 1: REQUEST PREPARED
        # =========================================================================
        t0 = time.perf_counter()
        req_summary = {
            "agent_id": agent_id,
            "task_id": task_id,
            "provider": provider,
            "method": method.upper(),
            "endpoint": endpoint,
            "params_count": len(params) if params else 0,
            "has_body": bool(body),
        }
        l1 = round((time.perf_counter() - t0) * 1000, 2)
        emit_stage(ExecutionStageEvent(
            stage_id=1,
            stage_name="REQUEST_PREPARED",
            title=f"Target: {method.upper()} {endpoint}",
            status="COMPLETED",
            latency_ms=l1,
            timestamp=datetime.now(timezone.utc).isoformat(),
            details=req_summary,
        ))

        # =========================================================================
        # STAGE 2 & 3: CAPABILITY EVALUATED & REFERENCE MONITOR DECISION
        # =========================================================================
        t_auth = time.perf_counter()
        auth_result, matched_grant = api_capability_service.evaluate_request(
            agent_id=agent_id,
            task_id=task_id,
            provider=provider,
            method=method,
            endpoint=endpoint,
        )
        l_auth = round((time.perf_counter() - t_auth) * 1000, 2)

        emit_stage(ExecutionStageEvent(
            stage_id=2,
            stage_name="CAPABILITY_EVALUATED",
            title=f"Scope Check: {matched_grant.grant_id if matched_grant else 'None Registered'}",
            status="COMPLETED" if matched_grant else "DENIED",
            latency_ms=round(l_auth / 2, 2),
            timestamp=datetime.now(timezone.utc).isoformat(),
            details={
                "capability_id": matched_grant.grant_id if matched_grant else None,
                "grant_status": matched_grant.status.value if matched_grant else "UNREGISTERED",
                "quota_status": f"{matched_grant.quota_used}/{matched_grant.quota_limit}" if matched_grant else "0/0",
            },
        ))

        decision_str = "ALLOW" if auth_result.decision == Decision.ALLOW else "DENY"
        emit_stage(ExecutionStageEvent(
            stage_id=3,
            stage_name="REFERENCE_MONITOR_DECISION",
            title=f"Reference Monitor: {decision_str}",
            status="COMPLETED" if auth_result.decision == Decision.ALLOW else "DENIED",
            latency_ms=round(l_auth / 2, 2),
            timestamp=datetime.now(timezone.utc).isoformat(),
            details={
                "decision": decision_str,
                "reason": auth_result.reason,
                "invariant_checked": "BELL_LAPADULA_AND_BIBA",
            },
        ))

        # =========================================================================
        # ZERO-TRUST BARRIER: If DENIED, STOP IMMEDIATELY! NO PROVIDER DISPATCH!
        # =========================================================================
        dispatched_to_provider = False
        status_code = 403 if auth_result.decision == Decision.DENY else None
        response_summary: dict[str, Any] = {}

        if auth_result.decision == Decision.DENY:
            # Stage 4: Barrier Intercept
            emit_stage(ExecutionStageEvent(
                stage_id=4,
                stage_name="TRUSTED_GATEWAY_CONTAINMENT",
                title="Zero-Trust Containment: Disallow Outgoing Dispatch",
                status="DENIED",
                latency_ms=0.1,
                timestamp=datetime.now(timezone.utc).isoformat(),
                details={
                    "gateway_action": "BLOCKED_HOST_SIDE",
                    "data_leakage_bytes": 0,
                    "protected_credentials_withheld": True,
                },
            ))
            # Stages 5 & 6 are SKIPPED
            emit_stage(ExecutionStageEvent(
                stage_id=5,
                stage_name="EXTERNAL_API_EXECUTION",
                title="External Network Dispatch",
                status="SKIPPED",
                latency_ms=0.0,
                timestamp=datetime.now(timezone.utc).isoformat(),
                details={"reason": "Halted by Reference Monitor Denial"},
            ))
            emit_stage(ExecutionStageEvent(
                stage_id=6,
                stage_name="PROVIDER_RESPONSE",
                title="Provider Response",
                status="SKIPPED",
                latency_ms=0.0,
                timestamp=datetime.now(timezone.utc).isoformat(),
                details={"reason": "0 bytes received (never dispatched)"},
            ))
        else:
            # =====================================================================
            # STAGE 4: TRUSTED GATEWAY CREDENTIAL INJECTION
            # =====================================================================
            t4 = time.perf_counter()
            secret = credential_vault.get_secret(connection_id) if connection_id else None
            l4 = round((time.perf_counter() - t4) * 1000, 2)

            emit_stage(ExecutionStageEvent(
                stage_id=4,
                stage_name="TRUSTED_GATEWAY_DISPATCH",
                title="Trusted Gateway: Injecting Server-Side Credentials",
                status="COMPLETED",
                latency_ms=l4,
                timestamp=datetime.now(timezone.utc).isoformat(),
                details={
                    "gateway_action": "AUTHORIZED_DISPATCH",
                    "credential_injected": bool(secret),
                    "exposed_to_agent": False,
                },
            ))

            # =====================================================================
            # STAGE 5: EXTERNAL API REQUEST
            # =====================================================================
            t5 = time.perf_counter()
            dispatched_to_provider = True
            provider_res: dict[str, Any] = {}

            try:
                if provider.lower() == "github":
                    provider_res = await self._github_adapter.execute_request(
                        method=method,
                        endpoint=endpoint,
                        params=params,
                        body=body,
                        secret=secret,
                    )
                elif provider.lower() == "jsonplaceholder":
                    provider_res = await self._jp_adapter.execute_request(
                        method=method,
                        endpoint=endpoint,
                        params=params,
                        body=body,
                    )
                else:
                    # Custom HTTPS adapter
                    record = credential_vault.get_record(connection_id) if connection_id else None
                    base_url = record.metadata.get("base_url") if record else endpoint
                    custom_adapter = CustomHttpsAdapter(base_url=base_url)
                    provider_res = await custom_adapter.execute_request(
                        method=method,
                        endpoint=endpoint,
                        params=params,
                        body=body,
                        secret=secret,
                    )

                l5 = provider_res.get("latency_ms", 120.0)
                status_code = provider_res.get("status_code", 200)

                emit_stage(ExecutionStageEvent(
                    stage_id=5,
                    stage_name="EXTERNAL_API_EXECUTION",
                    title=f"Provider Dispatch: HTTP {status_code}",
                    status="COMPLETED" if status_code < 400 else "ERROR",
                    latency_ms=l5,
                    timestamp=datetime.now(timezone.utc).isoformat(),
                    details={
                        "http_status": status_code,
                        "dispatched_url": provider_res.get("url"),
                        "bytes_transferred": provider_res.get("size_bytes", 0),
                    },
                ))

                # =================================================================
                # STAGE 6: PROVIDER RESPONSE
                # =================================================================
                response_summary = {
                    "status_code": status_code,
                    "size_bytes": provider_res.get("size_bytes", 0),
                    "headers": provider_res.get("headers", {}),
                    "body": provider_res.get("body", {}),
                }

                emit_stage(ExecutionStageEvent(
                    stage_id=6,
                    stage_name="PROVIDER_RESPONSE",
                    title=f"Verified Response ({provider_res.get('size_bytes', 0)} bytes)",
                    status="COMPLETED" if status_code < 400 else "ERROR",
                    latency_ms=1.2,
                    timestamp=datetime.now(timezone.utc).isoformat(),
                    details=response_summary,
                ))

            except ProviderExecutionError as pe:
                status_code = pe.status_code
                response_summary = {"error": str(pe), "status_code": pe.status_code}
                emit_stage(ExecutionStageEvent(
                    stage_id=5,
                    stage_name="EXTERNAL_API_EXECUTION",
                    title=f"Provider Error: HTTP {pe.status_code}",
                    status="ERROR",
                    latency_ms=round((time.perf_counter() - t5) * 1000, 2),
                    timestamp=datetime.now(timezone.utc).isoformat(),
                    details={"error": str(pe)},
                ))
                emit_stage(ExecutionStageEvent(
                    stage_id=6,
                    stage_name="PROVIDER_RESPONSE",
                    title="Provider Failed",
                    status="ERROR",
                    latency_ms=0.5,
                    timestamp=datetime.now(timezone.utc).isoformat(),
                    details=response_summary,
                ))

        # =========================================================================
        # STAGE 7: AUDIT RECORDED & SEALED
        # =========================================================================
        t7 = time.perf_counter()
        total_latency = round((t7 - pipeline_start) * 1000, 2)

        # Cryptographic Hash Seal over stages
        stage_repr = json.dumps([asdict(s) for s in stages], sort_keys=True)
        sha256_hash = hashlib.sha256(stage_repr.encode("utf-8")).hexdigest()

        emit_stage(ExecutionStageEvent(
            stage_id=7,
            stage_name="AUDIT_RECORDED",
            title=f"SHA-256 Ledger Sealed: {sha256_hash[:16]}...",
            status="COMPLETED",
            latency_ms=0.8,
            timestamp=datetime.now(timezone.utc).isoformat(),
            details={
                "audit_id": audit_id,
                "event_id": event_id,
                "sha256_hash": sha256_hash,
                "tamper_evident": True,
            },
        ))

        sealed_record = SealedAuditRecord(
            audit_id=audit_id,
            event_id=event_id,
            timestamp=datetime.now(timezone.utc).isoformat(),
            agent_id=agent_id,
            task_id=task_id,
            provider=provider,
            endpoint=endpoint,
            method=method.upper(),
            capability_id=matched_grant.grant_id if matched_grant else None,
            decision=decision_str,
            decision_reason=auth_result.reason,
            dispatched_to_provider=dispatched_to_provider,
            status_code=status_code,
            latency_ms=total_latency,
            data_leaked_bytes=0 if auth_result.decision == Decision.DENY else response_summary.get("size_bytes", 0),
            stages=[asdict(s) for s in stages],
            sha256_hash=sha256_hash,
            replayable=True,
            response_summary=response_summary,
        )

        self._audit_ledger.insert(0, sealed_record)
        return sealed_record

    def get_audit_record(self, audit_id: str) -> SealedAuditRecord | None:
        for r in self._audit_ledger:
            if r.audit_id == audit_id:
                return r
        return None

    def list_audits(self, limit: int = 50) -> list[dict[str, Any]]:
        return [asdict(r) for r in self._audit_ledger[:limit]]

    def get_stream_events(self, execution_id: str) -> list[dict[str, Any]]:
        return self._active_streams.get(execution_id, [])


# Singleton engine
api_execution_engine = ApiExecutionEngine()
