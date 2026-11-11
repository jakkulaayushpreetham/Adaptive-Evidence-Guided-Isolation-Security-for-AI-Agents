"""Forensic audit logging service with tamper-evident SHA-256 hash chaining."""
from __future__ import annotations

import hashlib
import json
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, List, Optional


@dataclass(slots=True)
class AuditEntry:
    """An immutable, hash-chained forensic audit record."""

    index: int
    timestamp: str
    agent_id: str
    task_id: str
    operation: str
    resource: str
    verdict: str  # 'ALLOW' | 'DENY'
    reason: str
    delta_u: float
    state_after: str
    prev_hash: str
    hash: str
    metadata: dict[str, Any] = field(default_factory=dict)

    def canonical_string(self) -> str:
        """Returns deterministic string representation for cryptographic hashing."""
        payload = {
            "index": self.index,
            "timestamp": self.timestamp,
            "agent_id": self.agent_id,
            "task_id": self.task_id,
            "operation": self.operation,
            "resource": self.resource,
            "verdict": self.verdict,
            "reason": self.reason,
            "delta_u": round(self.delta_u, 4),
            "state_after": self.state_after,
            "prev_hash": self.prev_hash,
        }
        return json.dumps(payload, sort_keys=True)


class AuditService:
    """
    Tamper-evident audit log manager for reference monitor decisions.
    Each entry is linked cryptographically via SHA-256 hash chaining:
    Hash[N] = SHA256(Hash[N-1] + canonical_entry_payload)
    """

    GENESIS_HASH = "0" * 64

    def __init__(self) -> None:
        self._entries: list[AuditEntry] = []

    def record_decision(
        self,
        *,
        agent_id: str,
        task_id: str,
        operation: str,
        resource: str,
        verdict: str,
        reason: str,
        delta_u: float = 0.0,
        state_after: str = "NORMAL",
        metadata: Optional[dict[str, Any]] = None,
        timestamp: Optional[str] = None,
    ) -> AuditEntry:
        """Appends a new decision entry and computes its hash chain link."""
        index = len(self._entries)
        prev_hash = self._entries[-1].hash if self._entries else self.GENESIS_HASH
        ts = timestamp or datetime.now(timezone.utc).isoformat()

        # Temporary entry to calculate canonical payload
        temp_entry = AuditEntry(
            index=index,
            timestamp=ts,
            agent_id=agent_id,
            task_id=task_id,
            operation=operation,
            resource=resource,
            verdict=verdict,
            reason=reason,
            delta_u=delta_u,
            state_after=state_after,
            prev_hash=prev_hash,
            hash="",
            metadata=metadata or {},
        )

        canonical_data = temp_entry.canonical_string()
        entry_hash = hashlib.sha256((prev_hash + canonical_data).encode("utf-8")).hexdigest()

        final_entry = AuditEntry(
            index=index,
            timestamp=ts,
            agent_id=agent_id,
            task_id=task_id,
            operation=operation,
            resource=resource,
            verdict=verdict,
            reason=reason,
            delta_u=delta_u,
            state_after=state_after,
            prev_hash=prev_hash,
            hash=entry_hash,
            metadata=metadata or {},
        )

        self._entries.append(final_entry)
        return final_entry

    def verify_chain(self) -> tuple[bool, int, Optional[str]]:
        """
        Cryptographically verifies the entire audit log chain.
        Returns:
            (valid: bool, verified_count: int, error_reason: Optional[str])
        """
        if not self._entries:
            return True, 0, None

        expected_prev = self.GENESIS_HASH

        for i, entry in enumerate(self._entries):
            # Check previous hash link
            if entry.prev_hash != expected_prev:
                return (
                    False,
                    i,
                    f"Block #{i} prev_hash mismatch: expected {expected_prev[:12]}..., got {entry.prev_hash[:12]}...",
                )

            # Recompute expected hash
            canonical_data = entry.canonical_string()
            expected_hash = hashlib.sha256((entry.prev_hash + canonical_data).encode("utf-8")).hexdigest()

            if entry.hash != expected_hash:
                return (
                    False,
                    i,
                    f"Block #{i} hash integrity failure: expected {expected_hash[:12]}..., got {entry.hash[:12]}...",
                )

            expected_prev = entry.hash

        return True, len(self._entries), None

    def get_entries(self) -> list[dict[str, Any]]:
        """Returns entries as serialized dicts."""
        return [asdict(e) for e in self._entries]

    def tamper_entry(self, index: int, field_name: str, new_value: Any) -> None:
        """Simulates malicious tampering on a historical log entry for testing."""
        if 0 <= index < len(self._entries):
            current = self._entries[index]
            data = asdict(current)
            data[field_name] = new_value
            # Replace with modified entry keeping original hash
            self._entries[index] = AuditEntry(**data)
