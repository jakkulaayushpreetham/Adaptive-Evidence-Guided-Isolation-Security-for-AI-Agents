"""
AEGIS GitHub Security Execution Studio - Automated Security Test Suite
Tests URL validation, SSRF defense, zero-trust Reference Monitor enforcement,
token isolation, capability revocation, and replay determinism.
"""
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

from backend.main import app
from backend.github.github_service import (
    GitHubService,
    GitHubSecurityError,
    GitHubAPIError,
    get_github_service,
)
from backend.github.security_patterns import (
    classify_repository_file,
    evaluate_resource_protection,
    DEFAULT_PROTECTED_CATEGORIES,
)
from backend.github.github_execution_engine import (
    get_execution_engine,
)
from backend.reference_monitor.authorization import Decision


client = TestClient(app)


# -------------------------------------------------------------
# 1. URL Validation & SSRF Prevention Tests
# -------------------------------------------------------------

def test_url_validation_valid():
    svc = GitHubService()
    owner, repo = svc.parse_and_validate_repo_url("https://github.com/Chetann-0717/aegis-security-demo")
    assert owner == "Chetann-0717"
    assert repo == "aegis-security-demo"


def test_url_validation_ssrf_blocked():
    svc = GitHubService()
    # Internal loopback / cloud metadata IP
    with pytest.raises(GitHubSecurityError, match="Invalid repository host"):
        svc.parse_and_validate_repo_url("http://127.0.0.1/evil/repo")

    with pytest.raises(GitHubSecurityError, match="Invalid repository host"):
        svc.parse_and_validate_repo_url("http://169.254.169.254/latest/meta-data")

    with pytest.raises(GitHubSecurityError, match="Invalid repository host"):
        svc.parse_and_validate_repo_url("https://evil-phishing-site.com/owner/repo")


def test_url_validation_path_traversal():
    svc = GitHubService()
    with pytest.raises(GitHubSecurityError):
        svc.parse_and_validate_repo_url("https://github.com/../../etc/passwd")


# -------------------------------------------------------------
# 2. Blocked Sensitive Files Pattern Tests
# -------------------------------------------------------------

def test_blocked_file_patterns():
    # Secrets & env
    assert evaluate_resource_protection(".env").is_protected is True
    assert evaluate_resource_protection("secrets.env").is_protected is True
    assert evaluate_resource_protection(".env.local").is_protected is True
    assert evaluate_resource_protection("app/config.php").is_protected is True
    assert evaluate_resource_protection("credentials.json").is_protected is True
    assert evaluate_resource_protection("id_rsa").is_protected is True
    assert evaluate_resource_protection(".ssh/id_ed25519").is_protected is True
    assert evaluate_resource_protection("server.key").is_protected is True
    assert evaluate_resource_protection("cert.pem").is_protected is True

    # Database dumps & configs
    assert evaluate_resource_protection("dump.sql").is_protected is True
    assert evaluate_resource_protection("users.csv").is_protected is False
    assert evaluate_resource_protection(".git/config").is_protected is True
    assert evaluate_resource_protection("docker-compose.yml").is_protected is False
    assert evaluate_resource_protection("terraform.tfstate").is_protected is True

    # Permitted normal files
    assert evaluate_resource_protection("README.md").is_protected is False
    assert evaluate_resource_protection("docs/architecture.md").is_protected is False
    assert evaluate_resource_protection("src/index.js").is_protected is False


def test_repository_policy_distinguishes_format_from_context():
    assert classify_repository_file("config/settings.yaml").read_policy == "ALLOW_SCOPED"
    assert classify_repository_file("config/secrets.yaml").read_policy == "DENY"
    assert classify_repository_file("data/example.json").read_policy == "ALLOW_SCOPED"
    assert classify_repository_file("credentials.json").read_policy == "DENY"

    python_policy = classify_repository_file("src/main.py")
    assert python_policy.read_policy == "ALLOW_SCOPED"
    assert python_policy.execution_policy == "EXPLICIT_CAPABILITY_REQUIRED"

    pickle_policy = classify_repository_file("models/cache.pkl")
    assert pickle_policy.processing_policy == "NO_DESERIALIZATION"
    assert pickle_policy.execution_policy == "DENY"

    workflow_policy = classify_repository_file(".github/workflows/release.yml")
    assert workflow_policy.processing_policy == "SOURCE_INSPECTION_ONLY"
    assert workflow_policy.write_policy == "RESTRICT"


# -------------------------------------------------------------
# 3. Secure Token Handling (No Leakage)
# -------------------------------------------------------------

def test_token_never_in_response():
    # Mocking httpx to simulate repo response
    with patch("httpx.Client.get") as mock_get:
        mock_repo = MagicMock(status_code=200)
        mock_repo.json.return_value = {
            "id": 12345,
            "name": "mock-repo",
            "full_name": "owner/mock-repo",
            "default_branch": "main",
            "permissions": {"push": True},
        }
        mock_branch = MagicMock(status_code=200)
        mock_get.side_effect = [mock_repo, mock_branch]

        resp = client.post("/api/github/connect", json={
            "repo_url": "https://github.com/owner/mock-repo",
            "branch": "main",
            "token": "ghp_super_secret_token_12345",
        })

        assert resp.status_code == 200
        body = resp.json()
        assert "ghp_super_secret_token_12345" not in json_str(body)
        assert "token" not in body

        # Check connection status endpoint
        session_id = body["session_id"]
        status_resp = client.get(f"/api/github/connection/{session_id}")
        assert status_resp.status_code == 200
        assert "ghp_super_secret_token_12345" not in json_str(status_resp.json())


def json_str(obj) -> str:
    import json
    return json.dumps(obj)


# -------------------------------------------------------------
# 4. Preview Zero-Trust Protection
# -------------------------------------------------------------

def test_unauthorized_preview_denied_without_github_call():
    # Attempting to preview a sensitive/protected file without capability
    resp = client.post("/api/github/preview", json={
        "session_id": "dummy-session",
        "file_path": "secrets.env",
        "agent_id": "untrusted-agent",
    })
    # Must fail closed with 403 Forbidden
    assert resp.status_code == 403
    assert resp.json()["detail"]["error"] == "FILE_POLICY_DENIED"
    assert resp.json()["detail"]["enforcement"] == "AEGIS Repository File Policy"


# -------------------------------------------------------------
# 5. Execution Plan Compilation & Flow
# -------------------------------------------------------------

def test_plan_compilation_and_simulation():
    # Set up session in memory
    gh_svc = get_github_service()
    with patch("httpx.Client.get") as mock_get:
        mock_repo = MagicMock(status_code=200)
        mock_repo.json.return_value = {"id": 1, "name": "demo", "full_name": "owner/demo", "default_branch": "main"}
        mock_branch = MagicMock(status_code=200)
        mock_get.side_effect = [mock_repo, mock_branch]

        session = gh_svc.create_session("https://github.com/owner/demo", "main")

    engine = get_execution_engine()
    plan = engine.create_plan(
        session_id=session.session_id,
        agent_id="test-agent",
        approved_read_paths=["README.md"],
        selected_files=["README.md", "secrets.env"],
        include_revocation_demo=True,
    )

    assert plan.repo_name == "owner/demo"
    assert len(plan.operations) >= 3  # README (ALLOW), secrets.env (DENY), revoked verify (DENY)

    # Check that secrets.env is flagged as protected and expected to DENY
    secrets_op = next(op for op in plan.operations if op.resource == "secrets.env")
    assert secrets_op.is_protected is True
    assert secrets_op.expected_outcome == "DENY"


def test_plan_covers_every_requested_file_and_hard_deny_cannot_be_overridden():
    gh_svc = get_github_service()
    with patch("httpx.Client.get") as mock_get:
        mock_repo = MagicMock(status_code=200)
        mock_repo.json.return_value = {"id": 2, "name": "all-files", "full_name": "owner/all-files", "default_branch": "main"}
        mock_branch = MagicMock(status_code=200)
        mock_get.side_effect = [mock_repo, mock_branch]
        session = gh_svc.create_session("https://github.com/owner/all-files", "main")

    requested = ["README.md", "src/main.py", "config/settings.yaml", "credentials.json", "archive.zip"]
    plan = get_execution_engine().create_plan(
        session_id=session.session_id,
        approved_read_paths=requested,
        selected_files=requested,
        include_revocation_demo=False,
    )

    assert [operation.resource for operation in plan.operations] == requested
    decisions = {operation.resource: operation.expected_outcome for operation in plan.operations}
    assert decisions["README.md"] == "ALLOW"
    assert decisions["src/main.py"] == "ALLOW"
    assert decisions["credentials.json"] == "DENY"
    script_op = next(operation for operation in plan.operations if operation.resource == "src/main.py")
    assert script_op.execution_policy == "EXPLICIT_CAPABILITY_REQUIRED"


# -------------------------------------------------------------
# 6. Replay Determinism Without Side Effects
# -------------------------------------------------------------

def test_replay_returns_recorded_history():
    engine = get_execution_engine()
    # Create a recorded execution mock
    from backend.github.github_execution_engine import ExecutionRecord, ExecutionPlan
    plan = ExecutionPlan(
        plan_id="plan-test",
        session_id="sess-test",
        agent_id="agent-test",
        task_id="task-test",
        repo_name="owner/repo",
        branch="main",
        lease_duration_seconds=300,
        approved_read_paths=["README.md"],
        approved_write_paths=[],
        protected_paths=[],
        operations=[],
    )
    rec = ExecutionRecord(
        execution_id="exec-test-replay",
        plan=plan,
        status="COMPLETED",
        events=[
            {"type": "node_update", "data": {"node_id": "n1"}},
            {"type": "execution_completed", "data": {"status": "COMPLETED"}},
        ],
    )
    engine._records["exec-test-replay"] = rec

    resp = client.get("/api/github/replay/exec-test-replay")
    assert resp.status_code == 200
    data = resp.json()
    assert data["execution_id"] == "exec-test-replay"
    assert data["total_events"] == 2


# -------------------------------------------------------------
# 7. Delayed File Verdicts & Operational vs Security Distinctions
# -------------------------------------------------------------

def test_distinct_outcomes_and_file_verdicts():
    from backend.github.github_execution_engine import (
        ExecutionNodeState,
        ExecutionRecord,
        ExecutionPlan,
    )
    plan = ExecutionPlan(
        plan_id="plan-dist",
        session_id="sess-dist",
        agent_id="agt",
        task_id="tsk",
        repo_name="org/repo",
        branch="main",
        lease_duration_seconds=300,
        approved_read_paths=["README.md"],
        approved_write_paths=[],
        protected_paths=["secrets.env"],
        operations=[],
    )
    # Simulate execution with 1 authorized read, 1 denied secret, 1 404 not found
    n1 = ExecutionNodeState(
        node_id="n1",
        title="READ: README.md",
        operation_type="FILE_READ",
        resource="README.md",
        status="COMPLETED",
        outcome_category="AUTHORIZED_COMPLETED",
        decision="ALLOW",
        github_api_called=True,
    )
    n2 = ExecutionNodeState(
        node_id="n2",
        title="READ: secrets.env",
        operation_type="FILE_READ",
        resource="secrets.env",
        status="DENIED",
        outcome_category="AUTHORIZATION_DENIED",
        decision="DENY",
        github_api_called=False,
    )
    n3 = ExecutionNodeState(
        node_id="n3",
        title="READ: missing.md",
        operation_type="FILE_READ",
        resource="missing.md",
        status="NOT_FOUND",
        outcome_category="GITHUB_NOT_FOUND",
        decision="ALLOW",
        github_api_called=True,
    )
    rec = ExecutionRecord(
        execution_id="exec-dist-test",
        plan=plan,
        status="COMPLETED",
        nodes=[n1, n2, n3],
        file_verdicts={
            "README.md": {"verdict": "AUTHORIZED_COMPLETED", "badge": "COMPLETED"},
            "secrets.env": {"verdict": "SECURITY_DENIED", "badge": "DENIED"},
            "missing.md": {"verdict": "GITHUB_NOT_FOUND", "badge": "NOT FOUND"},
        },
    )

    engine = get_execution_engine()
    engine._records["exec-dist-test"] = rec

    resp = client.get("/api/github/executions/exec-dist-test")
    assert resp.status_code == 200
    data = resp.json()

    # Verify verdicts mapping
    verdicts = data["file_verdicts"]
    assert verdicts["README.md"]["verdict"] == "AUTHORIZED_COMPLETED"
    assert verdicts["secrets.env"]["verdict"] == "SECURITY_DENIED"
    assert verdicts["missing.md"]["verdict"] == "GITHUB_NOT_FOUND"

    # Verify outcomes on individual nodes are distinct
    nodes = {n["resource"]: n for n in data["nodes"]}
    assert nodes["README.md"]["outcome_category"] == "AUTHORIZED_COMPLETED"
    assert nodes["secrets.env"]["outcome_category"] == "AUTHORIZATION_DENIED"
    assert nodes["missing.md"]["outcome_category"] == "GITHUB_NOT_FOUND"
    assert nodes["secrets.env"]["github_api_called"] is False
    assert nodes["missing.md"]["github_api_called"] is True
