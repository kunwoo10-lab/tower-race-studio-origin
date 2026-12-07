/** Attach a deterministic sinusoidal movement descriptor to a Hell moving/lift pad. */
export function configureHellMover(b, { axis, amp, speed, phase }) {
  b.hellMover = { axis, amp, speed, phase };
  updateHellMover(b, 0, 0);
  return b;
}

/** Update a Hell moving platform's previous and current coordinates using Math.sin(t). */
export function updateHellMover(b, time, previous = time) {
  const m = b?.hellMover;
  if (!m) return;
  const before = Math.sin(previous * m.speed + m.phase) * m.amp;
  const now = Math.sin(time * m.speed + m.phase) * m.amp;

  b.prevX = b.homeX;
  b.x = b.homeX;
  b.prevY = b.homeY;
  b.y = b.homeY;
  b.prevZ = b.homeZ;
  b.z = b.homeZ;

  if (m.axis === 'x') {
    b.prevX = b.homeX + before;
    b.x = b.homeX + now;
  } else if (m.axis === 'z') {
    b.prevZ = b.homeZ + before;
    b.z = b.homeZ + now;
  } else if (m.axis === 'y') {
    b.prevY = b.homeY + before;
    b.y = b.homeY + now;
  }
}
