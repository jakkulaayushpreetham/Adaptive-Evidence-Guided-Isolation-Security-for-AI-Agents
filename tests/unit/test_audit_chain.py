"""Unit tests for tamper-evident SHA-256 audit log chaining and verification."""
import pytest
from backend.audit.audit_service import AuditService


def test_empty_audit_chain_is_valid():
    audit = AuditService()
    valid, count, err = audit.verify_chain()
    assert valid is True
    assert count == 0
    assert err is None


def test_single_decision_is_hash_chained():
    audit = AuditService()
    entry = audit.record_decision(
        agent_id="AGT-1E8668B8",
        task_id="TASK-001",
        operation="READ_FILE",
        resource="/workspace/input/cloudtrail_events.json",
        verdict="ALLOW",
        reason="ACTIVE_CAPABILITY",
        delta_u=0.0,
        state_after="NORMAL",
    )

    assert entry.index == 0
    assert entry.prev_hash == "0" * 64
    assert len(entry.hash) == 64  # Valid SHA-256 hex string

    valid, count, err = audit.verify_chain()
    assert valid is True
    assert count == 1
    assert err is None


def test_sequential_hash_chain_verification():
    audit = AuditService()

    # Append 5 decisions in sequence
    ops = [
        ("READ_FILE", "/workspace/input/data.json", "ALLOW", "ACTIVE_CAPABILITY", 0.0, "NORMAL"),
        ("DATABASE_QUERY", "db://users", "ALLOW", "ACTIVE_CAPABILITY", 0.0, "NORMAL"),
        ("MEMORY_READ", "mem://cache", "ALLOW", "ACTIVE_CAPABILITY", 0.0, "NORMAL"),
        ("NETWORK", "/etc/shadow", "DENY", "RESOURCE_MISMATCH", 0.22, "RESTRICTED"),
        ("WRITE_FILE", "/workspace/output/res.json", "ALLOW", "ACTIVE_CAPABILITY", 0.0, "RESTRICTED"),
    ]

    entries = []
    for op, res, verdict, reason, du, state in ops:
        e = audit.record_decision(
            agent_id="AGT-1E8668B8",
            task_id="TASK-001",
            operation=op,
            resource=res,
            verdict=verdict,
            reason=reason,
            delta_u=du,
            state_after=state,
        )
        entries.append(e)

    # Verify each entry links to previous hash
    assert entries[0].prev_hash == "0" * 64
    for i in range(1, len(entries)):
        assert entries[i].prev_hash == entries[i - 1].hash

    valid, count, err = audit.verify_chain()
    assert valid is True
    assert count == 5
    assert err is None


def test_tamper_detection_in_audit_chain():
    audit = AuditService()

    # Record 3 events
    audit.record_decision(
        agent_id="AGT-001",
        task_id="TASK-001",
        operation="READ_FILE",
        resource="/workspace/input/a.txt",
        verdict="ALLOW",
        reason="ACTIVE_CAPABILITY",
    )
    audit.record_decision(
        agent_id="AGT-001",
        task_id="TASK-001",
        operation="NETWORK",
        resource="/etc/shadow",
        verdict="DENY",
        reason="RESOURCE_MISMATCH",
    )
    audit.record_decision(
        agent_id="AGT-001",
        task_id="TASK-001",
        operation="WRITE_FILE",
        resource="/workspace/output/b.txt",
        verdict="ALLOW",
        reason="ACTIVE_CAPABILITY",
    )

    # Initial chain must be valid
    valid, count, _ = audit.verify_chain()
    assert valid is True
    assert count == 3

    # Malicious actor tampers with Block #1 (changes DENY to ALLOW)
    audit.tamper_entry(1, "verdict", "ALLOW")

    # Verification must detect the tampering at Block #1
    valid, broken_idx, err = audit.verify_chain()
    assert valid is False
    assert broken_idx == 1
    assert "integrity failure" in err
