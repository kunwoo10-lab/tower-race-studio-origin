export const FAKE_COLLAPSE_RESPAWN = 2.5;

export const FAKE_RULES = Object.freeze([
  Object.freeze({
    id: 'emerald-bar',
    label: '초록 가로띠 발판이 진짜예요!',
    safeColor: '#48d69a',
    fakeColor: '#d46a6a',
    pattern: 'bar'
  }),
  Object.freeze({
    id: 'gold-diamond',
    label: '황금 마름모 발판이 진짜예요!',
    safeColor: '#ffd45e',
    fakeColor: '#c9785d',
    pattern: 'diamond'
  }),
  Object.freeze({
    id: 'cyan-twin',
    label: '하늘색 두 줄 발판이 진짜예요!',
    safeColor: '#66d9ff',
    fakeColor: '#b978d9',
    pattern: 'twin'
  })
]);

/** Return the deterministic fake-platform visual rule for a Hell floor. */
export function fakeRuleForFloor(floor) {
  return FAKE_RULES[Math.abs(Math.floor(floor || 0)) % FAKE_RULES.length];
}

/** Build a paired real + fake platform side-by-side at a stepping slot. */
export function buildFakePair({ floor, slotIndex, x, z, rise, width, depth, east, rule, box }) {
  const sep = (east ? depth : width) * 0.5 + 0.58;
  const lateral = Math.max(1.05, Math.min(1.22, sep));
  const realSide = (floor + slotIndex * 3) % 2 === 0 ? -1 : 1;

  const makeSide = (side, fakeReal) => {
    const px = east ? x : x + side * lateral;
    const pz = east ? z + side * lateral : z;
    return box('hellFake', px, pz, rise, width, depth, 0.53, {
      index: slotIndex + 1,
      east,
      sequence: slotIndex,
      fakeReal,
      fakeRule: rule,
      fakeSide: side,
      noAutoNext: !fakeReal
    });
  };

  return {
    real: makeSide(realSide, true),
    fake: makeSide(-realSide, false)
  };
}

/** Trigger immediate pass-through collapse when landing on a fake Hell pad. */
export function triggerFakeCollapse(b, time) {
  if (!b || b.kind !== 'hellFake' || b.fakeReal) return false;
  b.hiddenAt = time;
  b.backAt = time + FAKE_COLLAPSE_RESPAWN;
  return true;
}

/** Whether Lilac's 16~20F fake-platform preview buff is currently active. */
export function isFakePreviewActive(game, time) {
  return Boolean(
    game &&
      game.isHell &&
      Number.isFinite(game.hellFakePreviewUntil) &&
      game.hellFakePreviewUntil > time
  );
}
