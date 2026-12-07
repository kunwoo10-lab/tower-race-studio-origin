import {backwardAxis} from './pool.js';

export const PROJECTILE_SLOW_SPEED = 4.2;
export const PROJECTILE_FAST_SPEED = 6.8;
export const PROJECTILE_VERT_SPEED = 3.6;
export const PROJECTILE_KNOCKBACK = 6.2;

function makeSpec({ floor, host, subtype, axis, speed, phase, sweepSign = 1 }) {
  const { dirX, dirZ } = backwardAxis(host.east);
  const span = 3.2;
  const bottomY = host.y + 0.25;
  const topY = host.y + 3.4;
  return {
    kind: 'hellProjectile',
    subtype,
    axis,
    floor,
    host,
    speed,
    span,
    travel: axis === 'y' ? topY - bottomY : span * 2,
    bottomY,
    topY,
    phase: ((phase % 1) + 1) % 1,
    sweepSign,
    dirX,
    dirZ,
    knockback: PROJECTILE_KNOCKBACK
  };
}

/** Build periodic horizontal/vertical projectile specs for a progression pad host. */
export function createProjectileSpecs({ floor, host, mode, slotOffset = 0 }) {
  const basePhase = floor * 0.27 + slotOffset * 0.37;
  const sweepSign = slotOffset % 2 === 0 ? 1 : -1;
  const crossAxis = host.east ? 'z' : 'x';

  if (mode === 'projectile_slow') {
    return [makeSpec({ floor, host, subtype: 'slow', axis: crossAxis, speed: PROJECTILE_SLOW_SPEED, phase: basePhase, sweepSign })];
  }
  if (mode === 'projectile_dual') {
    const isFast = slotOffset % 2 === 1;
    return [makeSpec({
      floor,
      host,
      subtype: isFast ? 'fast' : 'slow',
      axis: crossAxis,
      speed: isFast ? PROJECTILE_FAST_SPEED : PROJECTILE_SLOW_SPEED,
      phase: basePhase,
      sweepSign
    })];
  }
  if (mode === 'projectile_cross') {
    return [
      makeSpec({ floor, host, subtype: 'cross_x', axis: 'x', speed: PROJECTILE_SLOW_SPEED * 1.15, phase: basePhase, sweepSign }),
      makeSpec({ floor, host, subtype: 'cross_z', axis: 'z', speed: PROJECTILE_SLOW_SPEED * 1.15, phase: basePhase + 0.5, sweepSign: -sweepSign })
    ];
  }
  if (mode === 'projectile_vertical') {
    return [makeSpec({ floor, host, subtype: 'vertical', axis: 'y', speed: PROJECTILE_VERT_SPEED, phase: basePhase })];
  }
  return [];
}

/** Sample deterministic projectile pose at `time` into `pool`. */
export function sampleProjectile(spec, time, pool) {
  const item = pool.acquire();
  if (!item) return null;
  const raw = (time * spec.speed) / spec.travel + spec.phase;
  const cycle = raw - Math.floor(raw);

  item.kind = 'hellProjectile';
  item.subtype = spec.subtype;
  item.floor = spec.floor;
  item.host = spec.host;
  item.warning = false;
  item.lethal = true;
  item.dirX = spec.dirX;
  item.dirZ = spec.dirZ;
  item.knockback = spec.knockback;

  if (spec.axis === 'y') {
    item.x = spec.host.x;
    item.y = spec.topY - cycle * (spec.topY - spec.bottomY);
    item.z = spec.host.z;
    item.hx = 0.30;
    item.hy = 0.28;
    item.hz = 0.30;
  } else {
    const offset = (cycle * 2 - 1) * spec.span * spec.sweepSign;
    item.x = spec.host.x + (spec.axis === 'x' ? offset : 0);
    item.y = spec.host.y + 0.58;
    item.z = spec.host.z + (spec.axis === 'z' ? offset : 0);
    item.hx = 0.28;
    item.hy = 0.24;
    item.hz = 0.28;
  }
  return item;
}
