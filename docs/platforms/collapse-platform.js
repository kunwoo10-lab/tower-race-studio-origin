export const COLLAPSE_WARN_SEC = 1.2;
export const COLLAPSE_RECOVER_SEC = 3.0;

/** Start the 1.2s blink -> 3.0s gone countdown when a player lands on a collapse pad. */
export function triggerCollapse(b, time) {
  if (!b || b.kind !== 'hellCollapse') return false;
  if (!Number.isFinite(b.hiddenAt) || time >= b.backAt) {
    b.collapseStartedAt = time;
    b.hiddenAt = time + COLLAPSE_WARN_SEC;
    b.backAt = b.hiddenAt + COLLAPSE_RECOVER_SEC;
    return true;
  }
  return false;
}

/** Compute the deterministic blink/visibility state for a timed collapse pad. */
export function collapseState(b, time) {
  if (b && Number.isFinite(b.hiddenAt) && time >= b.hiddenAt && time < b.backAt) {
    return {
      phase: 'gone',
      solid: false,
      blinkOn: false,
      remaining: 0,
      recoverIn: b.backAt - time
    };
  }
  if (b && Number.isFinite(b.hiddenAt) && time < b.hiddenAt) {
    const remaining = b.hiddenAt - time;
    const freq = remaining < 0.45 ? 14 : 8;
    return {
      phase: 'warning',
      solid: true,
      blinkOn: Math.floor(time * freq) % 2 === 0,
      remaining,
      recoverIn: 0
    };
  }
  return {
    phase: 'idle',
    solid: true,
    blinkOn: false,
    remaining: COLLAPSE_WARN_SEC,
    recoverIn: 0
  };
}
