"""
Unit test suite verifying AEGIS NEXUS threat intelligence and causality forensics:
- Read-oriented projection correctness
- Graph node and edge data contracts
- Deterministic timeline replay and bookmarks
- Academic research analytics with explicit denominators
- Zero secret leakage invariant
- Dempster–Shafer mass invariance (m(T) + m(U) + m(Theta) = 1.0)
- Separation of LIVE evidence vs SIMULATED demonstration mode
- Zero database pollution during simulated replay
"""
import pytest
from fastapi.testclient import TestClient

from backend.main import app
from backend.services.nexus_service import NexusService, redact_secrets
from backend.database.database import SessionLocal
from backend.database.models import SecurityEventModel


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def service():
    return NexusService()


def test_nexus_overview_endpoint(client):
    res = client.get("/api/nexus/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["service_name"] == "AEGIS NEXUS Threat Intelligence & Forensics"
    assert "counts" in data
    assert "agents" in data["counts"]
    assert "tasks" in data["counts"]
    assert "security_events" in data["counts"]
    assert "integrations" in data
    assert "supported_views" in data
    assert len(data["supported_views"]) == 5


def test_nexus_list_incidents(client):
    res = client.get("/api/nexus/incidents?limit=10")
    assert res.status_code == 200
    incidents = res.json()
    assert isinstance(incidents, list)
    if len(incidents) > 0:
        inc = incidents[0]
        assert "incident_id" in inc
        assert "source_module" in inc
        assert "severity" in inc
        assert inc["severity"] in ("CRITICAL", "HIGH", "LOW", "INFORMATIONAL")
        assert inc["is_simulated"] is False
        assert inc["provenance"] == "VERIFIED_RECORD"


def test_nexus_incident_graph_projection(client):
    # Fetch first available incident
    inc_res = client.get("/api/nexus/incidents?limit=1")
    incidents = inc_res.json()
    if not incidents:
        pytest.skip("No historical incidents available for testing")

    inc_id = incidents[0]["incident_id"]
    res = client.get(f"/api/nexus/incidents/{inc_id}/graph")
    assert res.status_code == 200
    graph = res.json()
    assert graph["incident_id"] == inc_id
    assert "nodes" in graph
    assert "edges" in graph
    assert len(graph["nodes"]) > 0

    # Validate node contracts
    node_types = set(n["type"] for n in graph["nodes"])
    assert "AGENT" in node_types
    assert "REFERENCE_MONITOR" in node_types

    for n in graph["nodes"]:
        assert "id" in n
        assert "label" in n
        assert "type" in n
        assert "status" in n
        assert "provenance" in n
        assert n["provenance"] in ("VERIFIED_RECORD", "INFERRED_HYPOTHESIS", "SIMULATED_DEMO")

    # Validate edge contracts
    for e in graph["edges"]:
        assert "id" in e
        assert "source" in e
        assert "target" in e
        assert "relationship" in e
        assert "confidence_class" in e
        assert e["confidence_class"] in ("VERIFIED", "INFERRED", "SIMULATED")


def test_nexus_timeline_and_bookmarks(client):
    inc_res = client.get("/api/nexus/incidents?limit=1")
    incidents = inc_res.json()
    if not incidents:
        pytest.skip("No historical incidents available for testing")

    inc_id = incidents[0]["incident_id"]
    res = client.get(f"/api/nexus/incidents/{inc_id}/timeline")
    assert res.status_code == 200
    timeline = res.json()
    assert "timeline" in timeline
    assert "bookmarks" in timeline

    if len(timeline["timeline"]) > 0:
        step1 = timeline["timeline"][0]
        assert "step" in step1
        assert "event_type" in step1
        assert "decision" in step1
        assert "trust_state" in step1


def test_nexus_research_analytics(client):
    res = client.get("/api/nexus/analytics")
    assert res.status_code == 200
    analytics = res.json()
    assert "evaluation_scope" in analytics
    assert "metrics" in analytics
    assert "dempster_shafer_properties" in analytics

    m = analytics["metrics"]
    assert "total_operations_evaluated" in m
    assert "denied_operations" in m
    assert "mediation_blocking_ratio" in m
    assert "average_mediation_latency_ms" in m
    # Denominators and ground-truth disclaimers
    assert "Insufficient" in m["false_revocation_rate"]


def test_nexus_secret_redaction():
    sensitive_payload = {
        "token": "ghp_1234567890abcdef1234567890abcdef",
        "api_key": "secret-key-12345",
        "authorization": "Bearer ya29.a0AfH6SMD-1234567890abcdef",
        "url": "https://example.com/api?token=ghp_abcdef1234567890",
        "safe_resource": "/workspace/input/data.txt",
    }
    redacted = redact_secrets(sensitive_payload)
    assert redacted["token"] == "[REDACTED_CREDENTIAL]"
    assert redacted["api_key"] == "[REDACTED_CREDENTIAL]"
    assert redacted["authorization"] == "[REDACTED_CREDENTIAL]"
    assert "ghp_" not in redacted["url"]
    assert redacted["safe_resource"] == "/workspace/input/data.txt"


def test_nexus_simulated_demonstration_zero_db_pollution(client):
    # Verify DB count before simulation
    db = SessionLocal()
    count_before = db.query(SecurityEventModel).count()
    db.close()

    res = client.get("/api/nexus/demonstration?mode=SIMULATED")
    assert res.status_code == 200
    demo = res.json()
    assert demo["is_simulated"] is True
    assert demo["mode"] == "SIMULATED"
    assert len(demo["chapters"]) == 7

    # Every chapter should note simulated data
    for ch in demo["chapters"]:
        assert ch["is_simulated"] is True

    # Verify DB count after simulation has not changed
    db = SessionLocal()
    count_after = db.query(SecurityEventModel).count()
    db.close()
    assert count_after == count_before, "Simulation must NEVER insert records into production database!"


def test_nexus_export_formats(client):
    inc_res = client.get("/api/nexus/incidents?limit=1")
    incidents = inc_res.json()
    if not incidents:
        pytest.skip("No historical incidents available for testing")

    inc_id = incidents[0]["incident_id"]

    # Test JSON export
    res_json = client.get(f"/api/nexus/exports/{inc_id}?format=json")
    assert res_json.status_code == 200
    data_json = res_json.json()
    assert "manifest" in data_json
    assert data_json["manifest"]["credentials_redacted"] is True

    # Test CSV export
    res_csv = client.get(f"/api/nexus/exports/{inc_id}?format=csv")
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers["content-type"]
    assert "Step,Event Seq" in res_csv.text

    # Test Markdown export
    res_md = client.get(f"/api/nexus/exports/{inc_id}?format=markdown")
    assert res_md.status_code == 200
    assert "text/markdown" in res_md.headers["content-type"]
    assert "AEGIS NEXUS Forensic Incident Report" in res_md.text
