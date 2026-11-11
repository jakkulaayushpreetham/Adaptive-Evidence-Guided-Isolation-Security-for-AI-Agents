"""
AEGIS NEXUS — Autonomous Threat Graph, Causal Forensics & Security Time Machine API Routes
Namespaced read-oriented endpoints powering the flagship threat intelligence studio.
"""
from __future__ import annotations

import asyncio
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import StreamingResponse

from backend.services.nexus_service import NexusService

router = APIRouter(prefix="/api/nexus", tags=["AEGIS NEXUS"])
nexus_service = NexusService()


@router.get("/overview", summary="High-level NEXUS threat intelligence and graph topology overview")
def get_nexus_overview() -> Dict[str, Any]:
    try:
        return nexus_service.get_overview()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load NEXUS overview: {str(e)}")


@router.get("/incidents", summary="Discoverable security incidents for causal forensics")
def list_incidents(
    limit: int = Query(50, ge=1, le=200, description="Maximum incidents to return"),
) -> List[Dict[str, Any]]:
    try:
        return nexus_service.list_incidents(limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list incidents: {str(e)}")


@router.get("/incidents/{incident_id}/graph", summary="Forensic graph projection for an incident")
def get_incident_graph(incident_id: str) -> Dict[str, Any]:
    try:
        return nexus_service.get_incident_graph(incident_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to project graph for {incident_id}: {str(e)}")


@router.get("/incidents/{incident_id}/timeline", summary="Deterministic timeline for security time machine replay")
def get_incident_timeline(incident_id: str) -> Dict[str, Any]:
    try:
        return nexus_service.get_incident_timeline(incident_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to reconstruct timeline for {incident_id}: {str(e)}")


@router.get("/events/{event_id}", summary="Forensic provenance and metadata for a specific SecurityEvent")
def get_event_details(event_id: str) -> Dict[str, Any]:
    try:
        details = nexus_service.get_event_details(event_id)
        if "error" in details:
            raise HTTPException(status_code=404, detail=details["error"])
        return details
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch event details: {str(e)}")


@router.get("/analytics", summary="Academic research metrics with explicit denominators")
def get_research_analytics() -> Dict[str, Any]:
    try:
        return nexus_service.get_research_analytics()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate research analytics: {str(e)}")


@router.get("/exports/{incident_id}", summary="Forensic export bundle (JSON, CSV, or Markdown)")
def get_export_bundle(
    incident_id: str,
    format: str = Query("json", pattern="^(json|csv|markdown)$", description="Export format"),
):
    try:
        bundle = nexus_service.get_export_bundle(incident_id, format_type=format)
        if format == "csv":
            return Response(
                content=bundle["data"],
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename={bundle['filename']}"},
            )
        elif format == "markdown":
            return Response(
                content=bundle["data"],
                media_type="text/markdown",
                headers={"Content-Disposition": f"attachment; filename={bundle['filename']}"},
            )
        return bundle
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate export bundle: {str(e)}")


@router.get("/demonstration", summary="Faculty demonstration mode (LIVE vs SIMULATED)")
def get_demonstration_scenario(
    mode: str = Query("LIVE", pattern="^(LIVE|SIMULATED)$", description="Demonstration scenario mode"),
) -> Dict[str, Any]:
    try:
        return nexus_service.get_demonstration_scenario(mode=mode)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to prepare demonstration scenario: {str(e)}")


@router.get("/stream", summary="SSE live stream for real-time NEXUS graph pulses")
async def nexus_event_stream():
    """SSE telemetry endpoint sending heartbeat and new event notifications."""
    async def event_generator():
        for i in range(15):
            await asyncio.sleep(2)
            yield f"data: {{\"type\": \"HEARTBEAT\", \"status\": \"MONITORING\", \"pulse\": {i+1}}}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
