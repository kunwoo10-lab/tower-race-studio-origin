export const MAX_HAZARDS_PER_FLOOR = 15;
export const HELL_INVULN_SEC = 1.0;

/** Return strict 1-axis knockback direction opposite to floor progression. */
export function backwardAxis(east) {
  return east ? { dirX: -1, dirZ: 0 } : { dirX: 0, dirZ: 1 };
}

/** Fixed-capacity preallocated pool for sampled Hell hazards (zero per-frame allocations). */
export class HazardPool {
  constructor(capacity = 48) {
    this.capacity = capacity;
    this.count = 0;
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      kind: '',
      subtype: '',
      floor: 0,
      x: 0,
      y: 0,
      z: 0,
      hx: 0,
      hy: 0,
      hz: 0,
      angle: 0,
      length: 0,
      warning: false,
      lethal: false,
      dirX: 0,
      dirZ: 0,
      knockback: 0,
      host: null
    }));
  }

  /** Reset active cursor without releasing allocated slots. */
  reset() {
    this.count = 0;
  }

  /** Acquire next available pooled hazard descriptor or null if pool is full. */
  acquire() {
    if (this.count >= this.capacity) return null;
    const item = this.items[this.count++];
    item.active = true;
    item.warning = false;
    item.lethal = false;
    item.angle = 0;
    item.length = 0;
    return item;
  }
}
