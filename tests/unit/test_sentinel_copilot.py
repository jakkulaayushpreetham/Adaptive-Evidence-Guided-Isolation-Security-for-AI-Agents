"""
Unit test suite verifying Sentinel Incident Intelligence Copilot:
- Automatic latest run resolution
- Genuinely different answers for different question categories
- Real evidence grounding (denials, revocations, external API dispatch, post-denial chronology, trust mass dynamics)
- Zero-leakage invariant guarantees
"""
import pytest
from backend.services.atlas_x_service import AtlasXService


@pytest.fixture
def service():
    return AtlasXService()


@pytest.mark.asyncio
async def test_sentinel_auto_run_resolution(service):
    # Tests that omitting run_id or passing LATEST_COMPLETED resolves automatically
    res = await service.chat_copilot(
        run_id="LATEST_COMPLETED",
        prompt="Summarize this run.",
    )
    assert res is not None
    assert "answer" in res
    assert "response" in res
    assert res["answer"] == res["response"]
    assert res["run_id"] != "LATEST_COMPLETED"
    assert res["run_id"].startswith("RUN-")


@pytest.mark.asyncio
async def test_sentinel_genuinely_different_answers(service):
    latest = service.analytics_service.get_latest_run()
    run_id = latest["run_id"]

    q_denied = "Why was the latest operation denied?"
    q_revoked = "Which capability was revoked?"
    q_dispatch = "Did the external API receive the request?"
    q_after = "What happened after the denial?"
    q_trust = "How did Dempster–Shafer trust change?"
    q_summary = "Summarize the security findings."

    res_denied = await service.chat_copilot(run_id=run_id, prompt=q_denied)
    res_revoked = await service.chat_copilot(run_id=run_id, prompt=q_revoked)
    res_dispatch = await service.chat_copilot(run_id=run_id, prompt=q_dispatch)
    res_after = await service.chat_copilot(run_id=run_id, prompt=q_after)
    res_trust = await service.chat_copilot(run_id=run_id, prompt=q_trust)
    res_summary = await service.chat_copilot(run_id=run_id, prompt=q_summary)

    answers = [
        res_denied["answer"],
        res_revoked["answer"],
        res_dispatch["answer"],
        res_after["answer"],
        res_trust["answer"],
        res_summary["answer"],
    ]

    # Every answer must be unique and non-empty
    assert len(set(answers)) == 6, "All 6 answers must be distinct and specific to the question!"

    # Specific evidence assertions:
    assert "Zero bytes were dispatched" in res_dispatch["answer"] or "0 bytes" in res_dispatch["answer"]
    assert "Dempster" in res_trust["answer"] or "m(T)" in res_trust["answer"]
    assert "Chronolog" in res_after["answer"] or "subsequent" in res_after["answer"].lower()


@pytest.mark.asyncio
async def test_sentinel_denial_evidence_forensics(service):
    # Test on RUN-20261012_185443 which contains real recorded denials and revocations
    run_id = "RUN-20261012_185443"

    res_denied = await service.chat_copilot(run_id=run_id, prompt="Why was the file denied?")
    assert "REFERENCE_MONITOR_INVARIANT_TRAP" in res_denied["answer"]
    assert "secrets.env" in res_denied["answer"] or "Event #" in res_denied["answer"]

    res_revoked = await service.chat_copilot(run_id=run_id, prompt="Which capability was revoked?")
    assert "REVOCATION_CONTROLLER" in res_revoked["answer"] or "revocations" in res_revoked["answer"].lower()

    res_dispatch = await service.chat_copilot(run_id=run_id, prompt="Did the external API receive the request?")
    assert "0 bytes" in res_dispatch["answer"]

