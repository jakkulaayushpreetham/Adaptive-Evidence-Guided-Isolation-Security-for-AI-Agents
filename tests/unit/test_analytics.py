"""
Unit tests for AEGIS-AI ATLAS Execution Intelligence and Analytics Service.
Verifies deterministic run ordering, Dempster-Shafer invariant preservation,
metric aggregation, export fidelity, and run isolation.
"""
import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.analytics_service import analytics_service


@pytest.fixture
def client():
    return TestClient(app)


def test_list_available_runs():
    runs = analytics_service.list_available_runs(limit=10)
    assert isinstance(runs, list)
    assert len(runs) > 0

    # Verify deterministic ordering: mtime descending
    for i in range(len(runs) - 1):
        assert runs[i]["mtime"] >= runs[i + 1]["mtime"]

    # Verify run metadata
    latest = runs[0]
    assert "run_id" in latest
    assert "started_at" in latest
    assert "completed_at" in latest
    assert "source_module" in latest


def test_get_latest_run():
    latest_data = analytics_service.get_latest_run()
    assert latest_data is not None
    assert "run_context" in latest_data
    assert "trust_evolution" in latest_data
    assert "belief_geometry" in latest_data
    assert "capability_lifecycles" in latest_data
    assert "decision_flow" in latest_data
    assert "events_chronology" in latest_data
    assert "outcome_distribution" in latest_data

    ctx = latest_data["run_context"]
    assert ctx["run_id"] != ""
    assert ctx["total_operations"] >= 0
    assert ctx["allowed_count"] + ctx["denied_count"] == ctx["total_operations"]


def test_dempster_shafer_invariant():
    """Verifies that m(T) + m(U) + m(Theta) = 1.0 across all recorded trajectory steps."""
    latest_data = analytics_service.get_latest_run()
    assert latest_data is not None
    trust_steps = latest_data["trust_evolution"]

    assert len(trust_steps) > 0
    for step in trust_steps:
        mT = step["m_T"]
        mU = step["m_U"]
        mTheta = step["m_Theta"]
        assert 0.0 <= mT <= 1.0
        assert 0.0 <= mU <= 1.0
        assert 0.0 <= mTheta <= 1.0
        total = round(mT + mU + mTheta, 4)
        assert total == 1.0, f"Dempster-Shafer mass violated: {mT} + {mU} + {mTheta} = {total}"


def test_ternary_simplex_coordinates():
    """Verifies that 2D ternary simplex barycentric projection coordinates are bounded."""
    latest_data = analytics_service.get_latest_run()
    assert latest_data is not None
    geometry = latest_data["belief_geometry"]

    for pt in geometry:
        x = pt["simplex_x"]
        y = pt["simplex_y"]
        assert 0.0 <= x <= 1.0
        assert 0.0 <= y <= 0.867  # sqrt(3)/2 ~ 0.866025


def test_analytics_api_endpoints(client):
    # Test GET /api/analytics/runs
    res_runs = client.get("/api/analytics/runs?limit=5")
    assert res_runs.status_code == 200
    runs = res_runs.json()
    assert len(runs) > 0

    run_id = runs[0]["run_id"]

    # Test GET /api/analytics/runs/latest
    res_latest = client.get("/api/analytics/runs/latest")
    assert res_latest.status_code == 200
    latest_json = res_latest.json()
    assert latest_json["run_context"]["run_id"] == run_id

    # Test GET /api/analytics/runs/{run_id}
    res_detail = client.get(f"/api/analytics/runs/{run_id}")
    assert res_detail.status_code == 200
    assert res_detail.json()["run_context"]["run_id"] == run_id

    # Test GET /api/analytics/runs/nonexistent
    res_404 = client.get("/api/analytics/runs/nonexistent_fake_run_12345")
    assert res_404.status_code == 404


def test_analytics_export_endpoints(client):
    res_runs = client.get("/api/analytics/runs?limit=1")
    run_id = res_runs.json()[0]["run_id"]

    # Export JSON
    res_json = client.get(f"/api/analytics/export/{run_id}?format=json")
    assert res_json.status_code == 200
    assert "application/json" in res_json.headers["content-type"]

    # Export CSV
    res_csv = client.get(f"/api/analytics/export/{run_id}?format=csv")
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers["content-type"]
    assert "Event Seq" in res_csv.text

    # Export Summary
    res_sum = client.get(f"/api/analytics/export/{run_id}?format=summary")
    assert res_sum.status_code == 200
    assert "text/plain" in res_sum.headers["content-type"]
    assert "EXECUTION INTELLIGENCE FORENSIC AUDIT SUMMARY" in res_sum.text


def test_run_comparison(client):
    res_runs = client.get("/api/analytics/runs?limit=2")
    runs = res_runs.json()
    if len(runs) >= 2:
        r1, r2 = runs[0]["run_id"], runs[1]["run_id"]
        res_comp = client.get(f"/api/analytics/compare?run_a={r1}&run_b={r2}")
        assert res_comp.status_code == 200
        comp_data = res_comp.json()
        assert "comparison" in comp_data
        assert "duration_delta_ms" in comp_data["comparison"]
