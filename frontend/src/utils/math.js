/**
 * Dempster-Shafer Trust Math & Formatting Utilities
 * Single client-side derivation of Bel(T) and Pl(T)
 */

/**
 * Derives Belief and Plausibility intervals from Dempster-Shafer mass values.
 * Bel(T) = m(T)
 * Pl(T)  = m(T) + m(Theta)
 * 
 * In Dempster-Shafer theory on Frame Theta = {T, U}:
 * - Bel(T) is the hard verified mass committed strictly to trustworthiness.
 * - Pl(T) is the total potential belief (mass not committed to untrustworthiness: 1 - m(U)).
 */
export function deriveBelPl(mT = 0.0, mU = 0.0, mTheta = 1.0) {
  const t = Math.max(0, Math.min(1, Number(mT) || 0));
  const u = Math.max(0, Math.min(1, Number(mU) || 0));
  const theta = Math.max(0, Math.min(1, Number(mTheta) ?? (1 - t - u)));

  const belT = t;
  // Pl(T) = m(T) + m(Theta) = 1 - m(U) under normalized mass
  const plT = Math.min(1, t + theta);

  return {
    belT,
    plT,
    formattedInterval: `[${belT.toFixed(3)}, ${plT.toFixed(3)}]`,
  };
}

/**
 * Format masses as three decimal floats (e.g., 0.998, 0.000).
 */
export function formatMass(value, fallback = '0.000') {
  if (value === null || value === undefined || isNaN(value)) {
    return fallback;
  }
  return Number(value).toFixed(3);
}

/**
 * Format percentage only for clearance margins (e.g., 12.5%).
 */
export function formatMargin(value) {
  if (value === null || value === undefined || isNaN(value)) {
    return '0.0%';
  }
  return `${(Number(value) * 100).toFixed(1)}%`;
}

/**
 * Human-readable decision reason translation
 */
export function humanizeReason(rawReason) {
  if (!rawReason) return 'Operation permitted under active grant';
  const code = String(rawReason).toUpperCase();

  const MAPPING = {
    RESOURCE_MISMATCH: 'Path not covered by any grant',
    CAPABILITY_REVOKED: 'Capability lease was previously revoked',
    CAPABILITY_EXPIRED: 'Capability lease expired',
    OPERATION_NOT_PERMITTED: 'Operation not permitted by policy',
    HONEYTOKEN_TRIPPED: 'Canary honeypot resource accessed',
    PATH_TRAVERSAL: 'Path traversal attempt blocked',
    RATE_LIMIT_EXCEEDED: 'Syscall rate limit exceeded',
    ANOMALOUS_VELOCITY: 'Behavioral burst anomaly detected',
    CONTAINMENT_ACTIVE: 'Container process frozen in zero-trust isolation',
  };

  return MAPPING[code] || rawReason.replaceAll('_', ' ');
}

/**
 * Format timestamps in real clock time (HH:MM:SS)
 */
export function formatClockTime(isoStringOrTimestamp) {
  if (!isoStringOrTimestamp) return '--:--:--';
  try {
    const d = new Date(isoStringOrTimestamp);
    if (isNaN(d.getTime())) return '--:--:--';
    return d.toTimeString().split(' ')[0];
  } catch {
    return '--:--:--';
  }
}
