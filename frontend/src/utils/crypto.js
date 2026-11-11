/**
 * AEGIS-AI Cryptographic Audit Log Chaining & Verification Utility
 * Implements SHA-256 hash chaining:
 * Block[N].hash = SHA-256(Block[N-1].hash + payload_canonical_string)
 */

export async function sha256Hex(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies a sequential chain of audit events.
 * Returns { valid: boolean, verifiedCount: number, errorIndex: number | null }
 */
export async function verifyAuditChain(events) {
  if (!events || events.length === 0) {
    return { valid: true, verifiedCount: 0, errorIndex: null };
  }

  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    // Canonical payload string
    const payload = `${ev.timestamp}|${ev.operation}|${ev.resource}|${ev.verdict}|${ev.reason || ''}`;
    const expectedHash = await sha256Hex(prevHash + payload);

    if (ev.hash && ev.hash !== expectedHash) {
      return {
        valid: false,
        verifiedCount: i,
        errorIndex: i,
        expectedHash,
        actualHash: ev.hash,
      };
    }

    prevHash = ev.hash || expectedHash;
  }

  return {
    valid: true,
    verifiedCount: events.length,
    errorIndex: null,
  };
}

/**
 * Helper to generate initial hash-chained events with realistic cryptographic hashes
 */
export async function buildChainedAuditEvents(rawEvents) {
  let prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
  const chained = [];

  for (let i = 0; i < rawEvents.length; i++) {
    const ev = rawEvents[i];
    const payload = `${ev.timestamp}|${ev.operation}|${ev.resource}|${ev.verdict}|${ev.reason || ''}`;
    const hash = await sha256Hex(prevHash + payload);

    chained.push({
      ...ev,
      id: ev.id || `audit-${i + 1}`,
      prevHash,
      hash,
      blockNumber: i + 1,
    });

    prevHash = hash;
  }

  return chained;
}
