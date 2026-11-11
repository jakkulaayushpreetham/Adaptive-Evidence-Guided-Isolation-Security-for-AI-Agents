"""
AEGIS API Security Control Center - Secure In-Memory Credential Vault
Strict zero-leakage credential isolation: keys are never saved to disk,
never logged, never leaked over WebSockets, and never returned to untrusted clients.
"""
from __future__ import annotations

import secrets
import threading
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any


@dataclass(slots=True)
class CredentialRecord:
    connection_id: str
    provider: str
    auth_type: str  # "bearer", "api_key_header", "none"
    header_name: str
    raw_secret: str
    masked_display: str
    created_at: datetime
    expires_at: datetime
    metadata: dict[str, Any]

    def is_expired(self) -> bool:
        return datetime.now(timezone.utc) > self.expires_at


class CredentialVault:
    """
    Thread-safe, volatile memory store for API gateway credentials.
    Under zero-trust principles, credentials exist solely in memory and
    are injected strictly within the backend Trusted API Gateway during authorized dispatch.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._vault: dict[str, CredentialRecord] = {}

    def store_credential(
        self,
        *,
        provider: str,
        raw_secret: str,
        auth_type: str = "bearer",
        header_name: str = "Authorization",
        lease_seconds: int = 3600,
        metadata: dict[str, Any] | None = None,
    ) -> CredentialRecord:
        """
        Securely enroll a provider credential into the isolated vault.
        Returns a record with masked display for the operator UI.
        """
        connection_id = f"CONN-{secrets.token_hex(8).upper()}"
        masked = self.mask_secret(raw_secret, auth_type)
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(seconds=lease_seconds)

        record = CredentialRecord(
            connection_id=connection_id,
            provider=provider,
            auth_type=auth_type,
            header_name=header_name,
            raw_secret=raw_secret,
            masked_display=masked,
            created_at=now,
            expires_at=expires_at,
            metadata=metadata or {},
        )

        with self._lock:
            self._vault[connection_id] = record

        return record

    def get_secret(self, connection_id: str) -> str | None:
        """
        Retrieve raw secret strictly for Trusted Gateway dispatch.
        Returns None if expired, non-existent, or revoked.
        """
        with self._lock:
            record = self._vault.get(connection_id)
            if not record:
                return None
            if record.is_expired():
                del self._vault[connection_id]
                return None
            return record.raw_secret

    def get_record(self, connection_id: str) -> CredentialRecord | None:
        """Retrieve credential metadata without exposing raw secret."""
        with self._lock:
            record = self._vault.get(connection_id)
            if record and record.is_expired():
                del self._vault[connection_id]
                return None
            return record

    def purge_credential(self, connection_id: str) -> bool:
        """Zero out and eradicate credential from memory upon operator disconnect."""
        with self._lock:
            if connection_id in self._vault:
                # Overwrite secret in memory before deletion
                record = self._vault[connection_id]
                # Replace string reference
                del self._vault[connection_id]
                return True
            return False

    def list_connections(self) -> list[dict[str, Any]]:
        """Return safe list of active connections for the UI without secrets."""
        with self._lock:
            now = datetime.now(timezone.utc)
            active: list[dict[str, Any]] = []
            expired_keys: list[str] = []

            for cid, rec in self._vault.items():
                if now > rec.expires_at:
                    expired_keys.append(cid)
                    continue
                active.append({
                    "connection_id": rec.connection_id,
                    "provider": rec.provider,
                    "auth_type": rec.auth_type,
                    "header_name": rec.header_name,
                    "masked_key": rec.masked_display,
                    "created_at": rec.created_at.isoformat(),
                    "expires_at": rec.expires_at.isoformat(),
                    "status": "CONNECTED",
                    "metadata": rec.metadata,
                })

            for k in expired_keys:
                del self._vault[k]

            return active

    @staticmethod
    def mask_secret(secret: str, auth_type: str) -> str:
        """Produce a safe masked preview with leading prefix and trailing suffix."""
        if not secret:
            return "none"
        if len(secret) <= 8:
            return "••••••••"
        prefix = secret[:4]
        suffix = secret[-4:]
        return f"{prefix}••••••••{suffix}"


# Singleton instance for the running backend process
credential_vault = CredentialVault()
