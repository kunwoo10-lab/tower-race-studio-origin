import {backwardAxis} from './pool.js';

export const SAW_SPEED = 1.55;
export const LASER_SPEED = 1.85;
export const BEAM_KNOCKBACK = 5.8;

/** Build a center-axis rotating saw or laser beam descriptor on a host pad. */
export function createBeamSpec({ floor, host, subtype, index = 0 }) {
  const { dirX, dirZ } = backwardAxis(host.east);
  const speed = (subtype === 'beam_laser' ? LASER_SPEED : SAW_SPEED) * (index % 2 === 0 ? 1 : -1);
  return {
    kind: 'hellBeam',
    subtype,
    floor,
    host,
    speed,
    length: Math.max(host.hx, host.hz) + 0.42,
    phase: floor * 0.61 + index * 1.37,
    knockback: BEAM_KNOCKBACK,
    dirX,
    dirZ
  };
}

/** Sample rotating saw/laser beam pose into `pool`. */
export function sampleBeam(spec, time, pool) {
  const item = pool.acquire();
  if (!item) return null;

  item.kind = 'hellBeam';
  item.subtype = spec.subtype;
  item.floor = spec.floor;
  item.host = spec.host;
  item.x = spec.host.x;
  item.y = spec.host.y + 0.34;
  item.z = spec.host.z;
  item.angle = time * spec.speed + spec.phase;
  item.length = spec.length;
  item.hx = spec.length;
  item.hy = 0.22;
  item.hz = 0.14;
  item.warning = false;
  item.lethal = true;
  item.dirX = spec.dirX;
  item.dirZ = spec.dirZ;
  item.knockback = spec.knockback;
  return item;
}
