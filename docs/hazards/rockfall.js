import {backwardAxis} from './pool.js';

export const ROCKFALL_WARN_SEC = 0.7;
export const ROCKFALL_FALL_SEC = 0.65;
export const ROCKFALL_PERIOD = 3.4;
export const ROCKFALL_KNOCKBACK = 6.4;

/** Build a ceiling rockfall descriptor above a host pad. */
export function createRockfallSpec({ floor, host, index = 0 }) {
  const { dirX, dirZ } = backwardAxis(host.east);
  return {
    kind: 'hellRockfall',
    subtype: 'rockfall',
    floor,
    host,
    period: ROCKFALL_PERIOD,
    phase: (floor * 0.53 + index * 0.97) % ROCKFALL_PERIOD,
    dropHeight: 5.2,
    knockback: ROCKFALL_KNOCKBACK,
    dirX,
    dirZ
  };
}

/** Return current rockfall phase (`warning`, `falling`, or `idle`) and vertical rock coordinate. */
export function rockfallPhase(spec, time) {
  const local = (((time + spec.phase) % spec.period) + spec.period) % spec.period;
  if (local < ROCKFALL_WARN_SEC) {
    return {
      state: 'warning',
      progress: local / ROCKFALL_WARN_SEC,
      y: spec.host.y + spec.dropHeight
    };
  }
  if (local < ROCKFALL_WARN_SEC + ROCKFALL_FALL_SEC) {
    const p = (local - ROCKFALL_WARN_SEC) / ROCKFALL_FALL_SEC;
    return {
      state: 'falling',
      progress: p,
      y: spec.host.y + spec.dropHeight * (1 - p * p) + 0.32
    };
  }
  return {
    state: 'idle',
    progress: 0,
    y: spec.host.y + spec.dropHeight
  };
}

/** Sample rockfall state into `pool` when active or warning. */
export function sampleRockfall(spec, time, pool) {
  const phase = rockfallPhase(spec, time);
  if (phase.state === 'idle') return null;
  const item = pool.acquire();
  if (!item) return null;

  item.kind = 'hellRockfall';
  item.subtype = 'rockfall';
  item.floor = spec.floor;
  item.host = spec.host;
  item.x = spec.host.x;
  item.y = phase.y;
  item.z = spec.host.z;
  item.hx = 0.38;
  item.hy = 0.36;
  item.hz = 0.38;
  item.warning = phase.state === 'warning';
  item.lethal = phase.state === 'falling';
  item.dirX = spec.dirX;
  item.dirZ = spec.dirZ;
  item.knockback = spec.knockback;
  return item;
}
