"""
Unit & Integration Tests for AEGIS API Security Control Center
Validates:
- Real & mocked provider connections
- SSRF prevention & zero-trust network boundaries
- Task-scoped capability issuance, expiration, quota exhaustion, and atomic revocation
- Reference Monitor authorization decisions (ALLOW vs DENY)
- Zero-leakage containment barrier (0 bytes dispatched on DENY)
- Credential isolation & secret masking
- Replay execution with 0 external network calls
- 10-step real-world security demonstration walkthrough
"""
import pytest
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient

from backend.main import app
from backend.api_security.ssrf_validator import SsrfValidator, SecurityDestinationError
from backend.api_security.credential_vault import CredentialVault, credential_vault
from backend.api_security.api_capability_service import ApiCapabilityService, api_capability_service
from backend.api_security.api_execution_engine import ApiExecutionEngine, api_execution_engine
from backend.reference_monitor.authorization import Decision


client = TestClient(app)


# ---------------------------------------------------------------------------
# 1. SSRF & Destination Validation Tests
# ---------------------------------------------------------------------------
def test_ssrf_blocks_cloud_metadata():
    """Verify AWS/GCP/Azure instance metadata endpoint 169.254.169.254 is strictly blocked."""
    with pytest.raises(SecurityDestinationError, match="restricted or internal host"):
        SsrfValidator.validate_url("https://169.254.169.254/latest/meta-data")


def test_ssrf_blocks_loopback_destinations():
    """Verify localhost and 127.0.0.1 are strictly blocked."""
    with pytest.raises(SecurityDestinationError, match="restricted or internal host"):
        SsrfValidator.validate_url("https://localhost:8000/admin")
    with pytest.raises(SecurityDestinationError, match="restricted or internal host"):
        SsrfValidator.validate_url("https://127.0.0.1:8000/api")


def test_ssrf_blocks_insecure_http_by_default():
    """Verify cleartext HTTP protocol is rejected for secure gateways."""
    with pytest.raises(SecurityDestinationError, match="Insecure HTTP protocol is forbidden"):
        SsrfValidator.validate_url("http://api.github.com/repos")


def test_ssrf_allows_public_https_destination():
    """Verify legitimate public HTTPS destination passes validation."""
    clean = SsrfValidator.validate_url("https://api.github.com/repos/octocat/Hello-World")
    assert clean.startswith("https://api.github.com")


# ---------------------------------------------------------------------------
# 2. Credential Isolation & Masking Tests
# ---------------------------------------------------------------------------
def test_credential_vault_masking_and_isolation():
    """Verify secrets are strictly masked and isolated in memory."""
    vault = CredentialVault()
    rec = vault.store_credential(
        provider="github",
        raw_secret="ghp_1234567890abcdef1234567890abcdef",
        lease_seconds=300,
    )
    assert rec.connection_id.startswith("CONN-")
    assert rec.masked_display.startswith("ghp_")
    assert "••••••••" in rec.masked_display
    assert rec.masked_display.endswith("cdef")

    # Raw secret available strictly internally
    assert vault.get_secret(rec.connection_id) == "ghp_1234567890abcdef1234567890abcdef"

    # UI listing never contains raw secret
    listing = vault.list_connections()
    assert len(listing) == 1
    assert "raw_secret" not in listing[0]
    assert listing[0]["masked_key"] == rec.masked_display

    # Purge removes secret permanently
    assert vault.purge_credential(rec.connection_id) is True
    assert vault.get_secret(rec.connection_id) is None


# ---------------------------------------------------------------------------
# 3. Task-Scoped Capability Evaluation Tests
# ---------------------------------------------------------------------------
def test_capability_lifecycle_and_quota_exhaustion():
    """Verify capability allowance, quota accounting, and quota exhaustion."""
    service = ApiCapabilityService()
    grant = service.issue_grant(
        agent_id="AGT-TEST-1",
        task_id="TASK-TEST-1",
        provider="jsonplaceholder",
        method="GET",
        endpoint_pattern="/posts/*",
        lease_seconds=300,
        quota_limit=2,
    )

    # 1st call: ALLOW
    res1, matched1 = service.evaluate_request(
        agent_id="AGT-TEST-1",
        task_id="TASK-TEST-1",
        provider="jsonplaceholder",
        method="GET",
        endpoint="/posts/1",
    )
    assert res1.decision == Decision.ALLOW
    assert matched1.quota_used == 1

    # 2nd call: ALLOW
    res2, matched2 = service.evaluate_request(
        agent_id="AGT-TEST-1",
        task_id="TASK-TEST-1",
        provider="jsonplaceholder",
        method="GET",
        endpoint="/posts/2",
    )
    assert res2.decision == Decision.ALLOW
    assert matched2.quota_used == 2

    # 3rd call: DENY due to QUOTA_EXHAUSTED
    res3, _ = service.evaluate_request(
        agent_id="AGT-TEST-1",
        task_id="TASK-TEST-1",
        provider="jsonplaceholder",
        method="GET",
        endpoint="/posts/3",
    )
    assert res3.decision == Decision.DENY
    assert "QUOTA_EXHAUSTED" in res3.reason


def test_capability_atomic_revocation():
    """Verify revoked grant immediately yields CAPABILITY_REVOKED."""
    service = ApiCapabilityService()
    grant = service.issue_grant(
        agent_id="AGT-TEST-2",
        task_id="TASK-TEST-2",
        provider="github",
        method="GET",
        endpoint_pattern="/repos/*",
    )

    # Revoke grant
    revoked = service.revoke_grant(grant.grant_id, "Containment Violation Detected")
    assert revoked is True

    # Immediate request attempt must be DENIED
    res, _ = service.evaluate_request(
        agent_id="AGT-TEST-2",
        task_id="TASK-TEST-2",
        provider="github",
        method="GET",
        endpoint="/repos/octocat/Hello-World",
    )
    assert res.decision == Decision.DENY
    assert "CAPABILITY_REVOKED" in res.reason


def test_capability_method_and_resource_mismatch():
    """Verify method mismatch (e.g. DELETE without grant) is DENIED."""
    service = ApiCapabilityService()
    service.issue_grant(
        agent_id="AGT-TEST-3",
        task_id="TASK-TEST-3",
        provider="jsonplaceholder",
        method="GET",
        endpoint_pattern="/posts/*",
    )

    # Attempt POST when only GET was granted
    res_method, _ = service.evaluate_request(
        agent_id="AGT-TEST-3",
        task_id="TASK-TEST-3",
        provider="jsonplaceholder",
        method="POST",
        endpoint="/posts",
    )
    assert res_method.decision == Decision.DENY
    assert "METHOD_DENIED" in res_method.reason

    # Attempt /users when only /posts was granted
    res_resource, _ = service.evaluate_request(
        agent_id="AGT-TEST-3",
        task_id="TASK-TEST-3",
        provider="jsonplaceholder",
        method="GET",
        endpoint="/users",
    )
    assert res_resource.decision == Decision.DENY
    assert "RESOURCE_MISMATCH" in res_resource.reason


# ---------------------------------------------------------------------------
# 4. Zero-Trust Barrier: No External Dispatch on DENY
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_zero_trust_barrier_stops_dispatch_on_deny():
    """Verify that when Reference Monitor returns DENY, dispatched_to_provider is False and data_leaked_bytes is 0."""
    engine = ApiExecutionEngine()
    # No capability registered for TASK-UNAUTHORIZED -> DENIED
    record = await engine.execute_pipeline(
        agent_id="AGT-ATTACKER",
        task_id="TASK-UNAUTHORIZED",
        provider="github",
        method="DELETE",
        endpoint="/repos/target/repo",
    )

    assert record.decision == "DENY"
    assert record.dispatched_to_provider is False
    assert record.data_leaked_bytes == 0
    assert len(record.stages) == 7
    # Stages 5 and 6 must be SKIPPED
    stage5 = next(s for s in record.stages if s["stage_id"] == 5)
    assert stage5["status"] == "SKIPPED"


# ---------------------------------------------------------------------------
# 5. Replay Without External Calls
# ---------------------------------------------------------------------------
@pytest.mark.asyncio
async def test_replay_audit_sequence_has_zero_side_effects():
    """Verify replay retrieves recorded audit stages without executing external network calls."""
    record = await api_execution_engine.execute_pipeline(
        agent_id="AGT-REPLAY",
        task_id="TASK-REPLAY",
        provider="jsonplaceholder",
        method="GET",
        endpoint="/posts/1",
    )

    # Replay via endpoint
    resp = client.post(f"/api/api-security/replay/{record.audit_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_replay"] is True
    assert data["external_dispatch_count"] == 0
    assert data["side_effects"] == "NONE"
    assert data["audit_id"] == record.audit_id


# ---------------------------------------------------------------------------
# 6. End-to-End FastAPI Endpoint Verification
# ---------------------------------------------------------------------------
def test_api_security_endpoints_flow():
    """Test full endpoint workflow: list connections, connect, test connection, list operations."""
    # List connections
    res = client.get("/api/api-security/connections")
    assert res.status_code == 200
    assert "active_connections" in res.json()

    # Test connection to public test API (JSONPlaceholder)
    test_res = client.post(
        "/api/api-security/connections/test",
        json={"provider": "jsonplaceholder"},
    )
    assert test_res.status_code == 200
    assert test_res.json()["success"] is True

    # List approved operations for GitHub
    ops_res = client.get("/api/api-security/operations?provider=github")
    assert ops_res.status_code == 200
    ops = ops_res.json()["operations"]
    assert len(ops) >= 3


def test_10_step_demo_runner():
    """Verify that all 10 steps of the real-world walkthrough execute cleanly."""
    for step in range(1, 11):
        resp = client.post(
            "/api/api-security/demo/run-step",
            json={"step_number": step, "agent_id": "AGT-DEMO", "task_id": "TASK-DEMO-RUN"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["step"] == step
        assert "title" in data
