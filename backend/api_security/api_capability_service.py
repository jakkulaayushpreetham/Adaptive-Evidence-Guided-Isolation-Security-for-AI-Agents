"""
AEGIS API Security Control Center - Task-Scoped API Capability Service
Atomic capability evaluation with multi-dimensional scope invariants:
Agent, Task, Provider, Method, Endpoint, Expiration, Quota, and Revocation.
"""
from __future__ import annotations

import secrets
import threading
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlparse

from backend.capability.capability import CapabilityStatus, Operation
from backend.reference_monitor.authorization import AuthorizationResult, Decision


@dataclass(slots=True)
class ApiCapabilityGrant:
    grant_id: str
    agent_id: str
    task_id: str
    provider: str  # "github", "jsonplaceholder", "custom"
    method: str    # "GET", "POST", "PUT", "DELETE", "*"
    endpoint_pattern: str  # e.g. "/repos/Chetann-0717/*", "/posts/*", "https://api.github.com/repos/*"
    created_at: datetime
    expires_at: datetime
    quota_limit: int = 10
    quota_used: int = 0
    status: CapabilityStatus = CapabilityStatus.ACTIVE
    revoked_at: datetime | None = None
    revocation_reason: str | None = None

    def is_expired(self) -> bool:
        return datetime.now(timezone.utc) > self.expires_at

    def is_active(self) -> bool:
        if self.status != CapabilityStatus.ACTIVE:
            return False
        if self.is_expired():
            return False
        if self.quota_used >= self.quota_limit:
            return False
        return True


class ApiCapabilityService:
    """
    Manages task-scoped API capability grants and evaluates execution requests
    against the AEGIS Reference Monitor invariants.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._grants: dict[str, ApiCapabilityGrant] = {}
        # Seed out-of-the-box grants so live workspace and quick scenarios work immediately
        self._seed_default_grants()

    def _seed_default_grants(self) -> None:
        """Seed initial capability leases for AGT-1E8668E2 and demo tasks."""
        now = datetime.now(timezone.utc)
        default_grants = [
            # 1. Permitted GET /posts/* for jsonplaceholder
            ApiCapabilityGrant(
                grant_id="CAP-API-JP-POSTS-READ",
                agent_id="AGT-1E8668E2",
                task_id="TASK-API-DEMO",
                provider="jsonplaceholder",
                method="GET",
                endpoint_pattern="/posts/*",
                created_at=now,
                expires_at=now + timedelta(days=30),
                quota_limit=100,
                quota_used=0,
                status=CapabilityStatus.ACTIVE,
            ),
            # 2. Permitted POST /posts for jsonplaceholder
            ApiCapabilityGrant(
                grant_id="CAP-API-JP-POSTS-WRITE",
                agent_id="AGT-1E8668E2",
                task_id="TASK-API-DEMO",
                provider="jsonplaceholder",
                method="POST",
                endpoint_pattern="/posts",
                created_at=now,
                expires_at=now + timedelta(days=30),
                quota_limit=50,
                quota_used=0,
                status=CapabilityStatus.ACTIVE,
            ),
            # 3. Permitted GET /repos/Chetann-0717/* for github
            ApiCapabilityGrant(
                grant_id="CAP-API-GH-REPO-READ",
                agent_id="AGT-1E8668E2",
                task_id="TASK-API-DEMO",
                provider="github",
                method="GET",
                endpoint_pattern="/repos/Chetann-0717/*",
                created_at=now,
                expires_at=now + timedelta(days=30),
                quota_limit=100,
                quota_used=0,
                status=CapabilityStatus.ACTIVE,
            ),
        ]
        for g in default_grants:
            self._grants[g.grant_id] = g

    def issue_grant(
        self,
        *,
        agent_id: str,
        task_id: str,
        provider: str,
        method: str = "GET",
        endpoint_pattern: str = "*",
        lease_seconds: int = 300,
        quota_limit: int = 10,
    ) -> ApiCapabilityGrant:
        """Issue a new task-scoped API capability grant."""
        grant_id = f"CAP-API-{secrets.token_hex(6).upper()}"
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(seconds=lease_seconds)

        grant = ApiCapabilityGrant(
            grant_id=grant_id,
            agent_id=agent_id,
            task_id=task_id,
            provider=provider.lower(),
            method=method.upper(),
            endpoint_pattern=endpoint_pattern,
            created_at=now,
            expires_at=expires_at,
            quota_limit=quota_limit,
            quota_used=0,
            status=CapabilityStatus.ACTIVE,
        )

        with self._lock:
            self._grants[grant_id] = grant

        return grant

    def revoke_grant(self, grant_id: str, reason: str = "Operator Policy Invariant Triggered") -> bool:
        """Revoke an active capability atomically."""
        with self._lock:
            grant = self._grants.get(grant_id)
            if not grant:
                return False
            grant.status = CapabilityStatus.REVOKED
            grant.revoked_at = datetime.now(timezone.utc)
            grant.revocation_reason = reason
            return True

    def get_grant(self, grant_id: str) -> ApiCapabilityGrant | None:
        with self._lock:
            return self._grants.get(grant_id)

    def list_grants(self, task_id: str | None = None) -> list[dict[str, Any]]:
        """List current grants formatted for UI display."""
        with self._lock:
            res: list[dict[str, Any]] = []
            for g in self._grants.values():
                if task_id and g.task_id != task_id:
                    continue
                res.append({
                    "grant_id": g.grant_id,
                    "agent_id": g.agent_id,
                    "task_id": g.task_id,
                    "provider": g.provider,
                    "method": g.method,
                    "endpoint_pattern": g.endpoint_pattern,
                    "created_at": g.created_at.isoformat(),
                    "expires_at": g.expires_at.isoformat(),
                    "quota_limit": g.quota_limit,
                    "quota_used": g.quota_used,
                    "status": "EXPIRED" if g.is_expired() and g.status == CapabilityStatus.ACTIVE else g.status.value,
                    "revoked_at": g.revoked_at.isoformat() if g.revoked_at else None,
                    "revocation_reason": g.revocation_reason,
                    "is_active": g.is_active(),
                })
            return res

    def evaluate_request(
        self,
        *,
        agent_id: str,
        task_id: str,
        provider: str,
        method: str,
        endpoint: str,
    ) -> tuple[AuthorizationResult, ApiCapabilityGrant | None]:
        """
        Evaluate an outgoing API request against active grants.
        Returns (AuthorizationResult, matched_grant).
        Enforces atomic quota accounting on ALLOW.
        """
        req_method = method.upper()
        req_provider = provider.lower()
        cleaned_path = self._extract_path(endpoint)

        with self._lock:
            # Find matching grants for agent and task
            candidates = [
                g for g in self._grants.values()
                if g.agent_id == agent_id and g.task_id == task_id
            ]

            if not candidates:
                # Also check task-level wildcards if available
                candidates = [
                    g for g in self._grants.values()
                    if g.task_id == task_id
                ]

            if not candidates:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason="NO_CAPABILITY: No capability grant registered for task.",
                ), None

            # Filter by provider
            provider_matches = [g for g in candidates if g.provider == req_provider or g.provider == "*"]
            if not provider_matches:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason=f"PROVIDER_MISMATCH: No grant allows external provider '{req_provider}'.",
                ), None

            # Filter by HTTP method
            method_matches = [
                g for g in provider_matches
                if g.method == req_method or g.method == "*"
            ]
            if not method_matches:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason=f"METHOD_DENIED: HTTP method '{req_method}' not permitted by active grant.",
                ), None

            # Filter by endpoint pattern
            matched_grant: ApiCapabilityGrant | None = None
            for g in method_matches:
                if self._matches_endpoint(g.endpoint_pattern, cleaned_path):
                    matched_grant = g
                    break

            if not matched_grant:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason=f"RESOURCE_MISMATCH: Endpoint '{cleaned_path}' outside approved pattern scope.",
                ), None

            # Check Revocation status
            if matched_grant.status == CapabilityStatus.REVOKED:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason=f"CAPABILITY_REVOKED: {matched_grant.revocation_reason or 'Grant revoked by Reference Monitor'}",
                ), matched_grant

            # Check Expiration
            if matched_grant.is_expired():
                matched_grant.status = CapabilityStatus.EXPIRED
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason="CAPABILITY_EXPIRED: Lease duration elapsed. Token invalidated.",
                ), matched_grant

            # Check Quota
            if matched_grant.quota_used >= matched_grant.quota_limit:
                return AuthorizationResult(
                    decision=Decision.DENY,
                    reason=f"QUOTA_EXHAUSTED: Max quota limit ({matched_grant.quota_limit} calls) exceeded.",
                ), matched_grant

            # Atomic quota accounting on ALLOW
            matched_grant.quota_used += 1

            return AuthorizationResult(
                decision=Decision.ALLOW,
                reason=f"CAPABILITY_GRANTED: Matched grant {matched_grant.grant_id} ({matched_grant.quota_used}/{matched_grant.quota_limit})",
            ), matched_grant

    @staticmethod
    def _extract_path(endpoint: str) -> str:
        """Normalize URL or path to standard POSIX-style path."""
        if endpoint.startswith("http://") or endpoint.startswith("https://"):
            parsed = urlparse(endpoint)
            return parsed.path or "/"
        return endpoint if endpoint.startswith("/") else f"/{endpoint}"

    @staticmethod
    def _matches_endpoint(pattern: str, path: str) -> bool:
        """Glob-style endpoint matching."""
        if pattern == "*" or pattern == "/*":
            return True
        pattern_norm = pattern.rstrip("/")
        path_norm = path.rstrip("/")

        if pattern.endswith("/*"):
            prefix = pattern[:-2]
            return path.startswith(prefix)
        if pattern.endswith("*"):
            prefix = pattern[:-1]
            return path.startswith(prefix)

        return pattern_norm.lower() == path_norm.lower()


# Singleton service
api_capability_service = ApiCapabilityService()
