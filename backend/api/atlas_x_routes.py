"""
AEGIS-AI ATLAS X — Security Visualization Observatory API Routes
Read-only endpoints powering the 4 signature scientific visualizations and Grok forensic Copilot.
"""
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from backend.services.atlas_x_service import AtlasXService

atlas_x_router = APIRouter()
atlas_x_service = AtlasXService()


class CopilotChatRequest(BaseModel):
    run_id: Optional[str] = Field(None, description="Target execution run identifier (defaults to latest completed)")
    prompt: str = Field(..., min_length=1, description="Operator forensic query or investigation prompt")
    selected_context: Optional[Dict[str, Any]] = Field(None, description="Currently selected graph node, event, or flow branch")
    selected_entity: Optional[Dict[str, Any]] = Field(None, description="Alias for selected incident or entity")
    history: Optional[List[Dict[str, str]]] = Field(default_factory=list, description="Prior conversation messages")


@atlas_x_router.get("/observatory", summary="Get monumental dataset for ATLAS X Observatory")
async def get_observatory_dataset(
    run_id: Optional[str] = Query(None, description="Optional specific run identifier (defaults to latest completed)")
) -> Dict[str, Any]:
    try:
        data = atlas_x_service.get_observatory_data(run_id)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate ATLAS X dataset: {str(e)}")


@atlas_x_router.get("/runs", summary="List discovered historical runs")
async def list_runs(
    limit: int = Query(50, ge=1, le=100, description="Maximum number of historical runs to retrieve")
) -> List[Dict[str, Any]]:
    try:
        return atlas_x_service.analytics_service.list_available_runs(limit=limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list historical runs: {str(e)}")


@atlas_x_router.post("/copilot/chat", summary="Query the Grok-powered ATLAS Intelligence Copilot")
async def query_copilot(req: CopilotChatRequest) -> Dict[str, Any]:
    try:
        ctx = req.selected_context or req.selected_entity
        result = await atlas_x_service.chat_copilot(
            run_id=req.run_id or "LATEST_COMPLETED",
            prompt=req.prompt,
            selected_context=ctx,
            history=req.history,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Copilot query processing failed: {str(e)}")
