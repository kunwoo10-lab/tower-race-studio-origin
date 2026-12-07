export const STANDARD_GROUND_TRACTION = 45;
export const HELL_ICE_FRICTION_SCALE = 0.38;
export const HELL_ICE_DECEL_SCALE = 0.36;
export const HELL_CONVEYOR_SPEED = 2.55;

/** Configure directional belt velocity on a Hell conveyor pad. */
export function configureHellConveyor(b, beltX, beltZ, speed = HELL_CONVEYOR_SPEED) {
  b.beltX = beltX;
  b.beltZ = beltZ;
  b.beltSpeed = speed;
  return b;
}

/** Return scaled horizontal acceleration for Hell ice pads (35~40% of normal traction), or null. */
export function hellSurfaceAccel(pad, grounded, hasInput, gripActive, gripPassive) {
  if (!grounded || pad?.kind !== 'hellIce') return null;
  const scale = hasInput ? HELL_ICE_FRICTION_SCALE : HELL_ICE_DECEL_SCALE;
  const base = STANDARD_GROUND_TRACTION * scale;
  if (gripActive) return Math.min(STANDARD_GROUND_TRACTION, base / 0.4);
  if (gripPassive) return Math.min(STANDARD_GROUND_TRACTION, base / 0.7);
  return base;
}

/** Return directional conveyor velocity vector scaled by Coral's grip push scale, or null. */
export function hellConveyorVelocity(pad, gripPushScale = 1) {
  if (pad?.kind !== 'hellConveyor') return null;
  const speed = (pad.beltSpeed ?? HELL_CONVEYOR_SPEED) * gripPushScale;
  return {
    vx: (pad.beltX || 0) * speed,
    vz: (pad.beltZ || 0) * speed
  };
}
