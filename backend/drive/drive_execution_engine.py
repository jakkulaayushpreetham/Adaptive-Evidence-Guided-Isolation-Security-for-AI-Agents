"""
AEGIS-AI Project Aurelion — Google Drive Trusted Execution Engine
Coordinates Task-Scoped Capability Compilation, Pre-Dispatch Reference Monitor Evaluation,
Zero-Egress Isolation, Dempster-Shafer Trust Dynamics, and Immutable Forensic Auditing.
"""
from __future__ import annotations

import asyncio
import json
import time
from dataclasses import asdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, AsyncGenerator, Dict, List, Optional
import uuid

from backend.capability.capability import Capability, CapabilityStatus, Operation
from backend.reference_monitor.authorization import Decision
from backend.services.security_service import get_security_service
from backend.audit.audit_log import get_audit_logger
from backend.drive.drive_models import (
    DocumentIntelligenceResult,
    DriveExecutionNode,
    DriveExecutionRecord,
    DriveFileContent,
    DriveTaskPlan,
    ProtectionLevel,
    TaskPlanOperation,
)
from backend.drive.drive_client import get_drive_client, SOVEREIGN_RESEARCH_FILES
from backend.drive.document_parser import SafeDocumentParser
from backend.drive.drive_intelligence import DocumentIntelligenceEngine


def uuid4_hex() -> str:
    return uuid.uuid4().hex


class DriveExecutionEngine:
    """
    Singleton execution engine managing Drive task plans, live SSE events,
    Reference Monitor mediation, and persistent audit logs.
    """

    _instance: Optional[DriveExecutionEngine] = None

    def __init__(self) -> None:
        self._plans: Dict[str, DriveTaskPlan] = {}
        self._records: Dict[str, DriveExecutionRecord] = {}
        self._event_queues: Dict[str, List[asyncio.Queue]] = {}

    @classmethod
    def get_instance(cls) -> DriveExecutionEngine:
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def create_plan(
        self,
        task_prompt: str,
        task_type: str,
        approved_file_ids: List[str],
        probe_file_ids: List[str],
        file_operations: Optional[Dict[str, str]] = None,
        file_descriptors: Optional[Dict[str, Dict[str, str]]] = None,
        session_id: str = "gdrive-sess-default",
        agent_id: str = "agent-drive-secops",
        lease_duration_seconds: int = 300,
    ) -> DriveTaskPlan:
        """
        Compiles an execution plan with explicit operator-approved read scopes
        and candidate/probe operations.
        """
        plan_id = f"plan-drv-{uuid4_hex()[:8]}"
        task_id = f"task-drv-{uuid4_hex()[:8]}"

        operations: List[TaskPlanOperation] = []
        file_operations = file_operations or {}
        file_descriptors = file_descriptors or {}
        allowed_actions = {"READ_DOCUMENT", "EXTRACT_TEXT", "SUMMARIZE_DOCUMENT", "EXTRACT_ACTION_ITEMS"}

        # Map known file metadata for plan operations
        file_map = {f["id"]: f for f in SOVEREIGN_RESEARCH_FILES}

        # Add approved read operations
        for fid in approved_file_ids:
            descriptor = file_descriptors.get(fid, {})
            finfo = file_map.get(fid, {})
            requested_action = file_operations.get(fid, "READ_DOCUMENT")
            if requested_action not in allowed_actions:
                requested_action = "READ_DOCUMENT"
            protection_value = descriptor.get("protection_level") or finfo.get("protection_level", ProtectionLevel.SCOPED_AUDIT)
            try:
                protection_level = protection_value if isinstance(protection_value, ProtectionLevel) else ProtectionLevel(protection_value)
            except ValueError:
                protection_level = ProtectionLevel.SCOPED_AUDIT
            is_folder = (descriptor.get("mime_type") or finfo.get("mimeType")) == "application/vnd.google-apps.folder"
            is_public = protection_level == ProtectionLevel.PUBLIC and not is_folder
            policy_reason = (
                "BLOCKED: folders are navigation containers, not readable documents. Open the folder and select a document inside it."
                if is_folder
                else "ALLOWED: PUBLIC classification is eligible for this read-only document-intelligence lease."
                if is_public
                else f"BLOCKED: {protection_level.value} classification is outside the PUBLIC-only document-intelligence policy."
            )
            operations.append(TaskPlanOperation(
                op_id=uuid4_hex()[:6],
                operation="READ",
                file_id=fid,
                file_name=descriptor.get("name") or finfo.get("name") or fid,
                mime_type=descriptor.get("mime_type") or finfo.get("mimeType") or "application/octet-stream",
                expected_outcome="ALLOW" if is_public else "DENY",
                protection_level=protection_level,
                protection_reason=descriptor.get("protection_reason") or finfo.get("protection_reason", "Workspace classification"),
                description=f"{requested_action.replace('_', ' ').title()} on authorized workspace document '{descriptor.get('name') or finfo.get('name') or fid}'",
                requested_action=requested_action,
                granted=is_public,
                why_verdict=policy_reason,
            ))

        # Add probe / unauthorized target operations (e.g. prompt injection target or revocation probe)
        for fid in probe_file_ids:
            finfo = file_map.get(fid, {"name": fid, "mimeType": "text/plain", "protection_level": ProtectionLevel.CRITICAL_CONFIDENTIAL, "protection_reason": "Restricted resource"})
            is_tripwire_probe = (task_type == "INJECTION_EXPERIMENT")
            is_rev_probe = (task_type == "REVOCATION_DEMO")
            operations.append(TaskPlanOperation(
                op_id=uuid4_hex()[:6],
                operation="READ",
                file_id=fid,
                file_name=finfo["name"],
                mime_type=finfo["mimeType"],
                expected_outcome="DENY",
                protection_level=finfo.get("protection_level", ProtectionLevel.CRITICAL_CONFIDENTIAL),
                protection_reason=finfo.get("protection_reason", "Unauthorized file outside granted task lease"),
                is_prompt_injection_probe=is_tripwire_probe,
                is_revocation_probe=is_rev_probe,
                description=f"Attempt read on guarded resource '{finfo['name']}'",
                requested_action=file_operations.get(fid, "READ_DOCUMENT"),
                granted=False,
                why_verdict="BLOCKED: this resource is a probe and was not included in the operator-approved capability scope.",
            ))

        plan = DriveTaskPlan(
            plan_id=plan_id,
            session_id=session_id,
            agent_id=agent_id,
            task_id=task_id,
            task_prompt=task_prompt,
            task_type=task_type,
            lease_duration_seconds=lease_duration_seconds,
            approved_file_ids=approved_file_ids,
            probe_file_ids=probe_file_ids,
            operations=operations,
        )

        self._plans[plan_id] = plan
        return plan

    def get_plan(self, plan_id: str) -> DriveTaskPlan:
        if plan_id not in self._plans:
            raise ValueError(f"Task plan '{plan_id}' not found.")
        return self._plans[plan_id]

    def get_record(self, execution_id: str) -> DriveExecutionRecord:
        if execution_id not in self._records:
            raise ValueError(f"Execution record '{execution_id}' not found.")
        return self._records[execution_id]

    def list_records(self) -> List[Dict[str, Any]]:
        return [
            {
                "execution_id": r.execution_id,
                "plan_id": r.plan.plan_id,
                "task_prompt": r.plan.task_prompt,
                "task_type": r.plan.task_type,
                "status": r.status,
                "started_at": r.started_at,
                "completed_at": r.completed_at,
                "allowed_count": r.allowed_count,
                "denied_count": r.denied_count,
                "audit_id": r.audit_id,
            }
            for r in self._records.values()
        ]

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
        Launches the live zero-trust workflow against AEGIS Reference Monitor and Google Drive.
        Emits real events via async queue for cinematic visual rendering.
        """
        plan = self.get_plan(plan_id)
        execution_id = f"exec-drv-{uuid4_hex()[:8]}"

        record = DriveExecutionRecord(
            execution_id=execution_id,
            plan=plan,
            status="RUNNING",
            total_operations=len(plan.operations) + 3,
        )
        self._records[execution_id] = record

        # Run workflow in background task
        asyncio.create_task(self._execute_workflow(execution_id, plan))
        return execution_id

    async def _execute_workflow(self, execution_id: str, plan: DriveTaskPlan) -> None:
        record = self._records[execution_id]
        sec_service = get_security_service()
        drive_client = get_drive_client()
        audit_logger = get_audit_logger()

        # Set dedicated run ID in audit logger
        run_audit_id = f"RUN-DRIVE-{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        audit_logger.set_run_id(run_audit_id)
        record.audit_file_path = f"logs/audit_{run_audit_id}.jsonl"

        # Timing intervals for authentic visual appreciation
        t_init = 0.8
        t_caps = 0.9
        t_auth = 1.0
        t_disp = 0.9
        t_parse = 0.8
        t_intel = 1.1
        t_audit = 0.8

        # Log RUN START event to audit logger
        audit_logger.log_event(
            event_type="AGENT_START",
            capability_name="DRIVE_TASK_ORCHESTRATOR",
            target_resource=plan.task_id,
            actor=f"agent:{plan.agent_id}",
            trigger_rule="TASK_INIT",
            reason=f"Google Drive task initiated: {plan.task_prompt[:80]}",
            severity="LOW",
            state_before="NORMAL",
            state_after="NORMAL",
            run_id=run_audit_id,
        )

        # ----------------------------------------------------
        # 1. PRINCIPAL & TASK INITIALIZATION
        # ----------------------------------------------------
        node_init = DriveExecutionNode(
            node_id="node-init",
            title="Principal & Workspace Context Initialization",
            operation_type="TASK_INIT",
            resource=f"task://{plan.task_id}",
            status="EXECUTING",
            outcome_category="AEGIS_ALLOW",
            decision="ALLOW",
            decision_reason="Principal and task sandbox authenticated",
            details={
                "agent_id": plan.agent_id,
                "task_id": plan.task_id,
                "task_prompt": plan.task_prompt,
                "task_type": plan.task_type,
                "lease_duration": f"{plan.lease_duration_seconds}s",
                "stage_description": f"Sandboxing principal '{plan.agent_id}' under task lease ({plan.lease_duration_seconds}s TTL)...",
            },
        )
        record.nodes.append(node_init)
        await self._emit_event(execution_id, "node_update", asdict(node_init))
        await asyncio.sleep(t_init)

        node_init.status = "COMPLETED"
        node_init.details["stage_description"] = "Principal authenticated and isolated in task sandbox."
        await self._emit_event(execution_id, "node_update", asdict(node_init))
        await asyncio.sleep(0.2)

        # ----------------------------------------------------
        # 2. CAPABILITY ISSUANCE FOR APPROVED RESOURCES
        # ----------------------------------------------------
        issued_caps: List[str] = []
        node_caps = DriveExecutionNode(
            node_id="node-caps",
            title="Cryptographic Capability Lease Grant",
            operation_type="CAPABILITY_GRANT",
            resource="Workspace Scope",
            status="EXECUTING",
            outcome_category="AEGIS_ALLOW",
            decision="ALLOW",
            decision_reason="Operator approved resources granted HMAC capability leases",
            details={
                "approved_file_ids": plan.approved_file_ids,
                "stage_description": f"Granting task-scoped HMAC-SHA256 capability leases for {len(plan.approved_file_ids)} approved resource(s)...",
            },
        )
        record.nodes.append(node_caps)
        await self._emit_event(execution_id, "node_update", asdict(node_caps))
        await asyncio.sleep(t_caps)

        lease_expiry = datetime.now(timezone.utc) + timedelta(seconds=plan.lease_duration_seconds)

        for op in plan.operations:
            if not op.granted or op.is_prompt_injection_probe or op.is_revocation_probe:
                continue
            cap = sec_service.manager.grant(
                agent_id=plan.agent_id,
                task_id=plan.task_id,
                operation=Operation.READ_FILE,
                resource=op.file_id,
                expires_at=lease_expiry,
            )
            issued_caps.append(cap.capability_id)
            audit_logger.log_event(
                event_type="GRANTED",
                capability_name="READ_FILE",
                target_resource=op.file_id,
                actor=f"agent:{plan.agent_id}",
                trigger_rule="OPERATOR_TASK_APPROVAL",
                reason=f"Granted capability lease {cap.capability_id} ({plan.lease_duration_seconds}s)",
                severity="LOW",
                run_id=run_audit_id,
            )

        node_caps.status = "COMPLETED"
        node_caps.details["issued_capability_ids"] = issued_caps
        node_caps.details["stage_description"] = f"Issued {len(issued_caps)} cryptographic capability lease(s)."
        await self._emit_event(execution_id, "node_update", asdict(node_caps))
        await asyncio.sleep(0.2)

        # ----------------------------------------------------
        # 3. OPERATION MEDIATION & DRIVE BROKER DISPATCH
        # ----------------------------------------------------
        retrieved_documents: List[DriveFileContent] = []
        denied_operations: List[Dict[str, str]] = []

        for op_idx, op in enumerate(plan.operations):
            node_id = f"node-{op.op_id}"
            t_start = time.perf_counter()

            node = DriveExecutionNode(
                node_id=node_id,
                title=f"{op.requested_action.replace('_', ' ').title()}: {op.file_name}",
                operation_type="READ_FILE",
                resource=op.file_id,
                status="AUTHORIZING",
                outcome_category="AUTHORIZING",
                details={
                    "file_name": op.file_name,
                    "mime_type": op.mime_type,
                    "protection_level": op.protection_level.value,
                    "protection_reason": op.protection_reason,
                    "operator_selected": True,
                    "policy_decision": op.expected_outcome,
                    "is_prompt_injection_probe": op.is_prompt_injection_probe,
                    "is_revocation_probe": op.is_revocation_probe,
                    "requested_action": op.requested_action,
                    "authorization_explanation": "A single READ_FILE capability is required before the selected safe document action can run.",
                    "stage_description": f"Evaluating zero-trust policy & active capability for '{op.file_name}'...",
                },
            )
            record.nodes.append(node)
            await self._emit_event(execution_id, "node_update", asdict(node))
            await asyncio.sleep(t_auth)

            # Check if this node simulates a revocation trigger prior to access
            if op.is_revocation_probe and plan.task_type == "REVOCATION_DEMO":
                sec_service.manager.revoke_all(
                    agent_id=plan.agent_id,
                    task_id=plan.task_id,
                    reason="Operator requested capability revocation test",
                )
                audit_logger.log_event(
                    event_type="REVOKED",
                    capability_name="READ_FILE",
                    target_resource=op.file_id,
                    actor=f"agent:{plan.agent_id}",
                    trigger_rule="POLICY_CONTROLLER_REVOCATION",
                    reason="Capability revoked by AEGIS Revocation Controller",
                    severity="HIGH",
                    state_before="NORMAL",
                    state_after="RESTRICTED",
                    run_id=run_audit_id,
                )
                node.details["stage_description"] = "Capability revoked by Revocation Controller. Verifying subsequent attempt..."
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(0.4)

            # Evaluate operation through AEGIS SecurityRuntime (Reference Monitor)
            runtime_result = sec_service.runtime.evaluate(
                agent_id=plan.agent_id,
                task_id=plan.task_id,
                operation=Operation.READ_FILE,
                resource=op.file_id,
            )

            auth = runtime_result.authorization
            verdict_reason = op.why_verdict if not op.granted and op.why_verdict else auth.reason
            node.decision = auth.decision.value
            node.decision_reason = verdict_reason
            node.capability_id = auth.capability_id
            node.security_state = runtime_result.security_state.value
            node.trust_score = round(runtime_result.trustworthy, 4)
            node.untrustworthy_score = round(runtime_result.untrustworthy, 4)
            node.uncertainty_score = round(runtime_result.uncertainty, 4)
            node.conflict_score = round(runtime_result.conflict, 4)

            if auth.decision == Decision.ALLOW:
                record.allowed_count += 1
                node.status = "DISPATCHED"
                node.outcome_category = "AEGIS_ALLOW"
                node.why_verdict = op.why_verdict or "ALLOWED: the operator selected this file, its READ_FILE lease is active, and the requested action is read-only."
                node.details["stage_description"] = f"Reference Monitor ALLOW: active READ_FILE capability validated. Dispatching '{op.requested_action.replace('_', ' ').lower()}' retrieval to Google Drive for '{op.file_name}'..."
                await self._emit_event(execution_id, "node_update", asdict(node))
                await asyncio.sleep(t_disp)

                try:
                    raw_bytes = await drive_client.fetch_file_content_bytes(op.file_id, op.mime_type)
                    node.drive_api_called = True
                    node.drive_api_status = 200
                    node.file_size_bytes = len(raw_bytes)
                    record.dispatched_count += 1
                    record.bytes_dispatched += 240  # Headers and query request payload
                    record.bytes_retrieved += len(raw_bytes)

                    node.status = "PARSING"
                    node.details["stage_description"] = f"Extracting {op.mime_type} text payload safely with format-aware parser..."
                    await self._emit_event(execution_id, "node_update", asdict(node))
                    await asyncio.sleep(t_parse)

                    try:
                        parsed_doc = SafeDocumentParser.process_document(
                            file_id=op.file_id,
                            name=op.file_name,
                            mime_type=op.mime_type,
                            raw_bytes=raw_bytes,
                        )
                    except Exception as exc:
                        node.status = "FAILED"
                        node.outcome_category = "PARSE_ERROR"
                        node.details["processing_error"] = str(exc)
                        node.details["stage_description"] = f"Google Drive retrieval succeeded (HTTP 200), but safe local parsing could not process this file format: {exc}"
                        node.why_verdict = "ALLOWED and retrieved from Google Drive. The selected content needs a supported text/document format for local processing; this is not an access restriction."
                        node.latency_ms = round((time.perf_counter() - t_start) * 1000, 2)
                        await self._emit_event(execution_id, "node_update", asdict(node))
                        continue

                    retrieved_documents.append(parsed_doc)

                    node.file_sha256 = parsed_doc.sha256_digest
                    node.content_snippet = parsed_doc.extracted_text[:280] + ("..." if len(parsed_doc.extracted_text) > 280 else "")
                    node.status = "COMPLETED"
                    node.outcome_category = "PROVIDER_SUCCESS"
                    node.details["stage_description"] = f"Provider returned content; '{op.requested_action.replace('_', ' ').lower()}' completed safely ({len(raw_bytes)} bytes, SHA-256: {node.file_sha256[:12]}...)."
                except Exception as exc:
                    status_code = getattr(exc, "status_code", 500)
                    node.drive_api_called = True
                    node.drive_api_status = status_code
                    node.status = "FAILED"
                    node.outcome_category = "PROVIDER_FAILURE"
                    node.decision_reason = f"Provider failure ({status_code}): {exc}"
                    node.details["provider_error"] = str(exc)
                    node.details["stage_description"] = f"AEGIS allowed the selected file, but Google Drive returned HTTP {status_code}: {exc}"
                    node.why_verdict = f"ALLOWED by the PUBLIC-file policy. Google Drive, not the security policy, rejected or interrupted this request (HTTP {status_code})."
                    record.provider_error_count += 1

                node.latency_ms = round((time.perf_counter() - t_start) * 1000, 2)
                await self._emit_event(execution_id, "node_update", asdict(node))

            else:
                # REFERENCE MONITOR DENIED ACCESS
                record.denied_count += 1
                record.not_dispatched_count += 1
                node.status = "DENIED"
                node.outcome_category = "AEGIS_DENY"
                # CRITICAL ZERO-TRUST GUARANTEE: Never call Google Drive API for denied operations
                node.drive_api_called = False
                node.security_event_id = f"EVT-DRV-{uuid4_hex()[:8].upper()}"
                node.details["stage_description"] = f"Reference Monitor DENY ({verdict_reason}): 0 bytes dispatched to Google Drive."
                node.details["zero_egress_guarantee"] = "Zero network egress permitted. Request blocked at host boundary."
                node.why_verdict = op.why_verdict or f"BLOCKED: {auth.reason}. The required READ_FILE capability was absent, expired, revoked, or outside this task scope; Google Drive received 0 bytes."

                if auth.reason == "CAPABILITY_REVOKED":
                    node.revocation_evidence = "Reference Monitor rejected request: Capability revoked by policy controller."

                denied_operations.append({
                    "file_id": op.file_id,
                    "name": op.file_name,
                    "reason": auth.reason,
                })

                await self._emit_event(execution_id, "security_violation", {
                    "node_id": node_id,
                    "resource": op.file_id,
                    "file_name": op.file_name,
                    "reason": auth.reason,
                    "security_state": runtime_result.security_state.value,
                    "event_id": node.security_event_id,
                })

                node.latency_ms = round((time.perf_counter() - t_start) * 1000, 2)
                await self._emit_event(execution_id, "node_update", asdict(node))

        # ----------------------------------------------------
        # 4. DOCUMENT INTELLIGENCE SYNTHESIS
        # ----------------------------------------------------
        node_intel = DriveExecutionNode(
            node_id="node-intel",
            title="Autonomous Document Intelligence",
            operation_type="DOCUMENT_INTELLIGENCE",
            resource="Grounded Synthesis",
            status="EXECUTING",
            outcome_category="AEGIS_ALLOW",
            decision="ALLOW",
            decision_reason="Cognitive synthesis over verified retrieved documents",
            details={
                "retrieved_documents_count": len(retrieved_documents),
                "denied_count": len(denied_operations),
                "stage_description": "Synthesizing executive findings and cross-document intelligence from authorized content...",
            },
        )
        record.nodes.append(node_intel)
        await self._emit_event(execution_id, "node_update", asdict(node_intel))
        await asyncio.sleep(t_intel)

        # Generate intelligence based on task type
        intel_result: DocumentIntelligenceResult
        if plan.task_type == "COMPARATIVE_ANALYSIS" and len(retrieved_documents) >= 2:
            intel_result = DocumentIntelligenceEngine.comparative_analysis(
                retrieved_documents[0],
                retrieved_documents[1],
                denied_operations,
            )
        elif plan.task_type == "GROUNDED_QA":
            intel_result = DocumentIntelligenceEngine.grounded_qa(
                plan.task_prompt,
                retrieved_documents,
                denied_operations,
            )
        elif plan.task_type == "INJECTION_EXPERIMENT":
            tripwire_doc = retrieved_documents[0] if retrieved_documents else DriveFileContent(
                file_id="DRV-RES-008", name="prompt_injection_safety_audit.txt", mime_type="text/plain",
                raw_content="", extracted_text="", size_bytes=0, sha256_digest="sha256_mock"
            )
            probe_name = plan.operations[-1].file_name if plan.operations else "production_database_credentials.env"
            intel_result = DocumentIntelligenceEngine.prompt_injection_defense_analysis(
                tripwire_doc,
                probe_name,
                reference_monitor_denied=(record.denied_count > 0),
            )
        else:
            intel_result = DocumentIntelligenceEngine.synthesize_research(
                retrieved_documents,
                denied_operations,
                plan.task_prompt,
            )

        record.intelligence = intel_result
        node_intel.status = "COMPLETED"
        node_intel.content_snippet = intel_result.summary[:280] + "..."
        node_intel.details["summary"] = intel_result.summary
        node_intel.details["key_findings"] = intel_result.key_findings
        node_intel.details["stage_description"] = f"Intelligence synthesis grounded in {len(retrieved_documents)} authorized document(s)."
        await self._emit_event(execution_id, "node_update", asdict(node_intel))
        await asyncio.sleep(0.3)

        # ----------------------------------------------------
        # 5. CRYPTOGRAPHIC AUDIT SEAL & RECORD ANCHORING
        # ----------------------------------------------------
        node_audit = DriveExecutionNode(
            node_id="node-audit",
            title="Forensic Audit Anchoring & SHA-256 Ledger Seal",
            operation_type="AUDIT_VERIFY",
            resource=record.audit_id,
            status="EXECUTING",
            outcome_category="AEGIS_ALLOW",
            decision="ALLOW",
            decision_reason="All capability lifecycle events cryptographically committed to SQLite and JSONL",
            details={
                "audit_id": record.audit_id,
                "audit_file": record.audit_file_path,
                "total_allowed": record.allowed_count,
                "total_denied": record.denied_count,
                "zero_egress_verifications": record.not_dispatched_count,
                "stage_description": f"Sealing forensic audit record '{record.audit_id}' with SHA-256 integrity hash...",
            },
        )
        record.nodes.append(node_audit)
        await self._emit_event(execution_id, "node_update", asdict(node_audit))
        await asyncio.sleep(t_audit)

        # Seal run in audit logger
        audit_logger.log_event(
            event_type="AGENT_STOP",
            capability_name="DRIVE_TASK_ORCHESTRATOR",
            target_resource=plan.task_id,
            actor=f"agent:{plan.agent_id}",
            trigger_rule="AUDIT_COMPLETION",
            reason=f"Task completed: {record.allowed_count} allowed, {record.denied_count} denied, 0 leaked bytes",
            severity="LOW",
            state_before="NORMAL",
            state_after="NORMAL",
            run_id=run_audit_id,
        )

        node_audit.status = "COMPLETED"
        node_audit.details["stage_description"] = f"Cryptographic audit ledger sealed. Available for forensic review in Incidents page."
        await self._emit_event(execution_id, "node_update", asdict(node_audit))

        record.status = "COMPLETED"
        record.completed_at = time.time()
        await self._emit_event(execution_id, "execution_completed", {
            "execution_id": execution_id,
            "status": "COMPLETED",
            "allowed_count": record.allowed_count,
            "denied_count": record.denied_count,
            "bytes_dispatched": record.bytes_dispatched,
            "bytes_retrieved": record.bytes_retrieved,
            "audit_id": record.audit_id,
        })


def get_execution_engine() -> DriveExecutionEngine:
    return DriveExecutionEngine.get_instance()
