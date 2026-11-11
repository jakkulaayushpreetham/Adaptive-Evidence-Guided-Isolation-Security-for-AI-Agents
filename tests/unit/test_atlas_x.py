"""
Unit and integration tests for AEGIS-AI ATLAS X — Security Visualization Observatory.
Validates the 4 monumental scientific visualizations, mathematical invariants, and Copilot reasoning.
"""
import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.atlas_x_service import AtlasXService


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def service():
    return AtlasXService()


def test_atlas_x_observatory_data_structure(service):
    data = service.get_observatory_data()
    assert "run_context" in data
    assert "constellation" in data
    assert "trust_terrain_3d" in data
    assert "flow_atlas_sankey" in data
    assert "space_time_observatory" in data
    assert "suggested_queries" in data

    ctx = data["run_context"]
    assert ctx["run_id"] != ""
    assert "summary_counts" in ctx


def test_constellation_graph_integrity(service):
    data = service.get_observatory_data()
    constellation = data["constellation"]
    nodes = constellation["nodes"]
    edges = constellation["edges"]

    assert len(nodes) > 0
    assert len(edges) > 0

    # Ensure required node categories exist
    node_types = {n["type"] for n in nodes}
    assert "AGENT" in node_types
    assert "MONITOR" in node_types
    assert "AUDIT_BLOCK" in node_types

    # Ensure every edge connects existing nodes
    node_ids = {n["id"] for n in nodes}
    for e in edges:
        assert e["source"] in node_ids
        assert e["target"] in node_ids


def test_trust_terrain_3d_coordinates_and_invariant(service):
    data = service.get_observatory_data()
    terrain = data["trust_terrain_3d"]

    assert "layers" in terrain
    assert "trust_ribbon" in terrain["layers"]
    assert "distrust_ribbon" in terrain["layers"]
    assert "uncertainty_ribbon" in terrain["layers"]
    assert terrain["is_valid_mass"] is True

    ribbon = terrain["layers"]["trust_ribbon"]
    for pt in ribbon:
        assert 0.0 <= pt["y"] <= 1.0
        assert pt["z"] == 1.0


def test_flow_atlas_reconciliation(service):
    data = service.get_observatory_data()
    flow = data["flow_atlas_sankey"]
    nodes = flow["nodes"]
    links = flow["links"]

    assert len(nodes) >= 6
    assert len(links) >= 5

    # Check zero-leakage guarantee metric
    metrics = flow["metrics"]
    assert metrics["leakage_byte_count"] == 0


def test_space_time_tracks_and_events(service):
    data = service.get_observatory_data()
    st = data["space_time_observatory"]
    tracks = st["tracks"]
    events = st["events"]

    assert len(tracks) >= 6
    track_ids = {t["id"] for t in tracks}
    assert "TRACK_AGENT" in track_ids
    assert "TRACK_MONITOR" in track_ids
    assert "TRACK_TRUST" in track_ids

    for ev in events:
        assert ev["track_id"] in track_ids
        assert 0.0 <= ev["x"] <= 100.0


def test_atlas_x_api_endpoints(client):
    resp = client.get("/api/atlas-x/observatory")
    assert resp.status_code == 200
    data = resp.json()
    assert "constellation" in data
    assert "trust_terrain_3d" in data
    assert "flow_atlas_sankey" in data
    assert "space_time_observatory" in data

    resp_runs = client.get("/api/atlas-x/runs")
    assert resp_runs.status_code == 200
    runs = resp_runs.json()
    assert isinstance(runs, list)
    assert len(runs) > 0


@pytest.mark.asyncio
async def test_copilot_grounded_reasoning(service):
    run_info = service.analytics_service.get_latest_run()
    run_id = run_info.get("run_context", {}).get("run_id") or run_info.get("run_id")

    res = await service.chat_copilot(
        run_id=run_id,
        prompt="Explain why unauthorized operations were blocked and check zero leakage.",
        selected_context=None,
    )

    assert "answer" in res
    assert len(res["answer"]) > 50
    assert res["provider"] in ("groq", "xai-grok", "atlas-deterministic-engine", "gemini-llm", "aegis-forensic-engine")
    assert "suggested_followups" in res
