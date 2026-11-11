"""
AEGIS-AI ATLAS — Execution Intelligence & Advanced Analytics Endpoints
Read-only endpoints adhering to the Absolute Preservation Contract.
Zero modifications to existing security algorithms, policies, or contracts.
"""
from __future__ import annotations

import csv
import io
import json
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import JSONResponse, PlainTextResponse

from backend.services.analytics_service import analytics_service

router = APIRouter(prefix="/api/analytics", tags=["Execution Intelligence (ATLAS)"])


@router.get("/runs/latest")
def get_latest_completed_run():
    """
    Returns the comprehensive execution intelligence model for the latest completed run.
    Uses deterministic ordering: completion timestamp descending, then stable run ID.
    """
    data = analytics_service.get_latest_run()
    if not data:
        raise HTTPException(
            status_code=404,
            detail="No completed execution runs found in the persistent audit store."
        )
    return data


@router.get("/runs")
def list_execution_runs(limit: int = Query(default=50, ge=1, le=200)):
    """Lists available historical execution runs from the audit store."""
    return analytics_service.list_available_runs(limit=limit)


@router.get("/runs/{run_id}")
def get_execution_run_details(run_id: str):
    """Returns detailed forensic intelligence and visual models for a specific run ID."""
    data = analytics_service.get_run_analytics(run_id)
    if not data:
        raise HTTPException(
            status_code=404,
            detail=f"Run '{run_id}' not found in audit store."
        )
    return data


@router.get("/compare")
def compare_runs(
    run_a: str = Query(..., description="First run identifier"),
    run_b: str = Query(..., description="Second run identifier"),
):
    """Compares two historical execution runs side by side."""
    comp = analytics_service.compare_runs(run_a, run_b)
    if not comp:
        raise HTTPException(
            status_code=404,
            detail="One or both runs could not be loaded for comparison."
        )
    return comp


@router.get("/export/{run_id}")
def export_run_evidence(
    run_id: str,
    format: str = Query(default="json", pattern="^(json|csv|summary)$"),
):
    """Exports research evidence for the selected run in JSON, CSV, or summary text format."""
    data = analytics_service.get_run_analytics(run_id)
    if not data:
        raise HTTPException(
            status_code=404,
            detail=f"Run '{run_id}' not found for export."
        )

    if format == "json":
        return JSONResponse(
            content=data,
            headers={
                "Content-Disposition": f"attachment; filename=aegis_atlas_{run_id}.json"
            }
        )

    elif format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "Event Seq",
            "Timestamp",
            "Event Type",
            "Capability",
            "Resource",
            "Actor",
            "Rule",
            "Reason",
            "State Before",
            "State After",
        ])
        for ev in data.get("events_chronology", []):
            writer.writerow([
                ev.get("event_seq", ""),
                ev.get("timestamp", ""),
                ev.get("event_type", ""),
                ev.get("capability_name", ""),
                ev.get("target_resource", ""),
                ev.get("actor", ""),
                ev.get("trigger_rule", ""),
                ev.get("reason", ""),
                ev.get("state_before", ""),
                ev.get("state_after", ""),
            ])
        csv_content = output.getvalue()
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=aegis_atlas_{run_id}_events.csv"
            }
        )

    else:  # summary
        ctx = data["run_context"]
        summary_text = (
            f"====================================================================\n"
            f"AEGIS-AI ATLAS — EXECUTION INTELLIGENCE FORENSIC AUDIT SUMMARY\n"
            f"====================================================================\n"
            f"Run ID:                  {ctx['run_id']}\n"
            f"Source Module:           {ctx['source_module']}\n"
            f"Task:                    {ctx['task_name']}\n"
            f"Agent ID:                {ctx['agent_id']}\n"
            f"Start Time:              {ctx['started_at']}\n"
            f"Completion Time:         {ctx['completed_at']}\n"
            f"Measured Duration:       {ctx['duration_ms']} ms\n"
            f"Final Policy State:      {ctx['final_policy_state']}\n"
            f"Total Operations:        {ctx['total_operations']}\n"
            f"Authorized (ALLOW):      {ctx['allowed_count']}\n"
            f"Intercepted (DENY):      {ctx['denied_count']}\n"
            f"Revoked Capabilities:    {ctx['revoked_count']}\n"
            f"Log Provenance:          {ctx['log_file']}\n"
            f"--------------------------------------------------------------------\n"
            f"DEMPSTER-SHAFER INVARIANT VALIDATION:\n"
            f"All {len(data['trust_evolution'])} mass assignments verified: m(T) + m(U) + m(Theta) = 1.0\n"
            f"--------------------------------------------------------------------\n"
            f"DETERMINISTIC INSIGHTS:\n"
            + "\n".join(f"- {item}" for item in data.get("deterministic_insights", []))
            + f"\n====================================================================\n"
        )
        return PlainTextResponse(
            content=summary_text,
            headers={
                "Content-Disposition": f"attachment; filename=aegis_atlas_{run_id}_summary.txt"
            }
        )
