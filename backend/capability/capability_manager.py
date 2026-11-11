from __future__ import annotations

from datetime import datetime

from backend.capability.capability import (
    Capability,
    CapabilityStatus,
    Operation,
)
from backend.capability.capability_scope import normalize_resource
from backend.capability.capability_store import CapabilityStore


class CapabilityManager:

    def __init__(self, store: CapabilityStore) -> None:
        self._store = store

    def grant(
        self,
        *,
        agent_id: str,
        task_id: str,
        operation: Operation,
        resource: str,
        expires_at: datetime | None = None,
    ) -> Capability:

        resource = normalize_resource(resource)

        existing = self._store.find_for_task(
            agent_id,
            task_id,
        )

        for capability in existing:
            if (
                capability.operation == operation
                and capability.resource == resource
                and capability.status is CapabilityStatus.ACTIVE
            ):
                return capability

        capability = Capability(
            agent_id=agent_id,
            task_id=task_id,
            operation=operation,
            resource=resource,
            expires_at=expires_at,
        )

        saved = self._store.save(capability)

        try:
            from backend.audit.audit_log import get_audit_logger
            get_audit_logger().log_event(
                event_type="GRANTED",
                capability_name=operation.value,
                target_resource=resource,
                actor=f"agent:{agent_id}",
                trigger_rule="CAPABILITY_GRANT_SPEC",
                reason="Capability provisioned to task envelope",
                severity="LOW",
                state_before="UNLEASED",
                state_after="ACTIVE",
            )
        except Exception:
            pass

        return saved

    def get_active_capabilities(
        self,
        *,
        agent_id: str,
        task_id: str,
    ) -> tuple[Capability, ...]:

        capabilities = self._store.find_for_task(
            agent_id,
            task_id,
        )

        return tuple(
            capability
            for capability in capabilities
            if capability.is_active()
        )

    def revoke(
        self,
        capability_id: str,
        *,
        reason: str,
    ) -> Capability:

        capability = self._store.get(capability_id)

        if capability is None:
            raise KeyError(
                f"Unknown capability: {capability_id}"
            )

        capability.revoke(reason)
        self._store.save(capability)

        try:
            from backend.audit.audit_log import get_audit_logger
            get_audit_logger().log_event(
                event_type="REVOKED",
                capability_name=capability.operation.value,
                target_resource=capability.resource,
                actor=f"agent:{capability.agent_id}",
                trigger_rule="REVOCATION_CONTROLLER",
                reason=reason,
                severity="CRITICAL" if "escape" in reason.lower() or "critical" in reason.lower() else "HIGH",
                state_before="ACTIVE",
                state_after="REVOKED",
            )
        except Exception:
            pass

        return capability

    def revoke_operation(
        self,
        *,
        agent_id: str,
        task_id: str,
        operation: Operation,
        reason: str,
    ) -> tuple[Capability, ...]:

        revoked: list[Capability] = []

        for capability in self._store.find_for_task(
            agent_id,
            task_id,
        ):
            if (
                capability.operation == operation
                and capability.is_active()
            ):
                capability.revoke(reason)
                self._store.save(capability)
                revoked.append(capability)
                try:
                    from backend.audit.audit_log import get_audit_logger
                    get_audit_logger().log_event(
                        event_type="REVOKED",
                        capability_name=capability.operation.value,
                        target_resource=capability.resource,
                        actor=f"agent:{capability.agent_id}",
                        trigger_rule="REVOCATION_CONTROLLER",
                        reason=reason,
                        severity="HIGH",
                        state_before="ACTIVE",
                        state_after="REVOKED",
                    )
                except Exception:
                    pass

        return tuple(revoked)

    def revoke_all(
        self,
        *,
        agent_id: str,
        task_id: str,
        reason: str,
    ) -> tuple[Capability, ...]:

        revoked: list[Capability] = []

        for capability in self._store.find_for_task(
            agent_id,
            task_id,
        ):
            if capability.is_active():
                capability.revoke(reason)
                self._store.save(capability)
                revoked.append(capability)
                try:
                    from backend.audit.audit_log import get_audit_logger
                    get_audit_logger().log_event(
                        event_type="REVOKED",
                        capability_name=capability.operation.value,
                        target_resource=capability.resource,
                        actor=f"agent:{capability.agent_id}",
                        trigger_rule="REVOCATION_CONTROLLER",
                        reason=reason,
                        severity="CRITICAL",
                        state_before="ACTIVE",
                        state_after="REVOKED",
                    )
                except Exception:
                    pass

        return tuple(revoked)
