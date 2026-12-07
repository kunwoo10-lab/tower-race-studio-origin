/** Build visible crimson trap-hole zones in platform gaps that warp to an earlier district floor. */
export function createTrapHoleSpecs({ floor, trapFallToFloor, mainChain }) {
  if (!Number.isInteger(trapFallToFloor) || !mainChain || mainChain.length < 5) return [];
  const pairs = [
    [mainChain[1], mainChain[2]],
    [mainChain[3], mainChain[4]]
  ];
  return pairs.map(([a, b], index) => {
    const ax = a.homeX ?? a.x, ay = a.homeY ?? a.y, az = a.homeZ ?? a.z;
    const bx = b.homeX ?? b.x, by = b.homeY ?? b.y, bz = b.homeZ ?? b.z;
    return {
      kind: 'hellTrapHole',
      subtype: 'trap_hole',
      floor,
      trapFallToFloor,
      index,
      x: (ax + bx) * 0.5,
      y: Math.min(ay, by) - 0.65,
      z: (az + bz) * 0.5,
      hx: 0.85,
      hz: 0.85,
      depth: 2.6
    };
  });
}

/** Sample a trap hole pit indicator into `pool` for visual rendering. */
export function sampleTrapHole(spec, pool) {
  const item = pool.acquire();
  if (!item) return null;
  item.kind = 'hellTrapHole';
  item.subtype = 'trap_hole';
  item.floor = spec.floor;
  item.host = null;
  item.x = spec.x;
  item.y = spec.y;
  item.z = spec.z;
  item.hx = spec.hx;
  item.hy = 0.12;
  item.hz = spec.hz;
  item.warning = true;
  item.lethal = false;
  item.dirX = 0;
  item.dirZ = 0;
  item.knockback = 0;
  return item;
}

/** Check if player has fallen into any trap hole volume on `hellHazards`. */
export function checkHellTrapHole(hellHazards, player, radius) {
  if (!hellHazards?.length) return null;
  for (const h of hellHazards) {
    if (h.kind !== 'hellTrapHole') continue;
    if (
      Math.abs(player.x - h.x) <= h.hx + radius &&
      Math.abs(player.z - h.z) <= h.hz + radius &&
      player.y <= h.y + 0.15 &&
      player.y >= h.y - h.depth
    ) {
      return h;
    }
  }
  return null;
}
