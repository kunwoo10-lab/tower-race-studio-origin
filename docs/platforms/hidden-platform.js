export const HIDDEN_REVEAL_FAR = 6.8;
export const HIDDEN_REVEAL_NEAR = 2.1;

/** Return normalized outline reveal strength [0..1] based on player proximity. */
export function hiddenRevealLevel(b, player) {
  if (!b || !player) return 0;
  const dist = Math.hypot(player.x - b.x, player.z - b.z) + Math.abs(player.y - b.y) * 0.6;
  return Math.max(
    0,
    Math.min(1, 1 - (dist - HIDDEN_REVEAL_NEAR) / (HIDDEN_REVEAL_FAR - HIDDEN_REVEAL_NEAR))
  );
}

/** Place a non-solid decorative sight-blocker in front of a hidden Hell pad's approach side. */
export function buildSightBlocker({ pad, base, east, box }) {
  const bx = east ? pad.x - 1.55 : pad.x;
  const bz = east ? pad.z : pad.z + 1.55;
  const width = east ? 0.28 : 1.75;
  const depth = east ? 1.75 : 0.28;
  const rise = pad.y - base + 0.95;
  return box('hellBlocker', bx, bz, rise, width, depth, 1.55, {
    index: pad.index,
    east,
    noAutoNext: true,
    occludesPad: pad
  });
}
