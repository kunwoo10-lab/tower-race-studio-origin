import {backwardAxis} from './pool.js';

export const FLOOR_HAZARD_WARN_SEC = 0.7;
export const FLOOR_HAZARD_ACTIVE_SEC = 1.2;
export const FLOOR_HAZARD_SAFE_SEC = 1.5;
export const FLOOR_HAZARD_PERIOD = 3.4;
export const FLOOR_HAZARD_KNOCKBACK = 5.6;

/** Build a periodic floor electric or poison-gas descriptor on a host pad. */
export function createFloorHazardSpec({ floor, host, subtype, index = 0 }) {
  const { dirX, dirZ } = backwardAxis(host.east);
  return {
    kind: 'hellFloorHazard',
    subtype,
    floor,
    host,
    period: FLOOR_HAZARD_PERIOD,
    phase: (floor * 0.41 + index * 1.13) % FLOOR_HAZARD_PERIOD,
    knockback: FLOOR_HAZARD_KNOCKBACK,
    dirX,
    dirZ
  };
}

/** Compute deterministic warning -> active -> safe state for floor hazards. */
export function floorHazardPhase(spec, time) {
  const local = (((time + spec.phase) % spec.period) + spec.period) % spec.period;
  if (local < FLOOR_HAZARD_WARN_SEC) {
    return { state: 'warning', local };
  }
  if (local < FLOOR_HAZARD_WARN_SEC + FLOOR_HAZARD_ACTIVE_SEC) {
    return { state: 'active', local: local - FLOOR_HAZARD_WARN_SEC };
  }
  return { state: 'safe', local: local - FLOOR_HAZARD_WARN_SEC - FLOOR_HAZARD_ACTIVE_SEC };
}

/** Sample periodic floor electric or poison hazard into `pool` when warning or active. */
export function sampleFloorHazard(spec, time, pool) {
  const phase = floorHazardPhase(spec, time);
  if (phase.state === 'safe') return null;
  const item = pool.acquire();
  if (!item) return null;

  item.kind = 'hellFloorHazard';
  item.subtype = spec.subtype;
  item.floor = spec.floor;
  item.host = spec.host;
  item.x = spec.host.x;
  item.y = spec.host.y + 0.45;
  item.z = spec.host.z;
  item.hx = spec.host.hx;
  item.hy = 0.55;
  item.hz = spec.host.hz;
  item.warning = phase.state === 'warning';
  item.lethal = phase.state === 'active';
  item.dirX = spec.dirX;
  item.dirZ = spec.dirZ;
  item.knockback = spec.knockback;
  return item;
}
