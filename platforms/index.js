import {clamp} from '../world.js';
import {buildFakePair, fakeRuleForFloor} from './fake-platform.js';
import {configureHellMover} from './moving-platform.js';
import {HELL_CONVEYOR_SPEED, configureHellConveyor} from './ice-conveyor.js';
import {buildSightBlocker} from './hidden-platform.js';

export * from './fake-platform.js';
export * from './collapse-platform.js';
export * from './moving-platform.js';
export * from './ice-conveyor.js';
export * from './hidden-platform.js';

export const HELL_PLATFORM_SLOTS = Object.freeze([
  ['hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow'],
  ['hellNarrow', 'hellCollapse', 'hellCollapse', 'hellCollapse', 'hellNarrow'],
  ['hellNarrow', 'hellMoving', 'hellLift', 'hellMoving', 'hellNarrow'],
  ['hellNarrow', 'hellFake', 'hellCollapse', 'hellFake', 'hellCollapse'],
  ['hellNarrow', 'hellConveyor', 'hellConveyor', 'hellConveyor', 'hellConveyor'],
  ['hellNarrow', 'hellCollapse', 'hellCollapse', 'hellCollapse', 'hellCollapse'],
  ['hellNarrow', 'hellHidden', 'hellMoving', 'hellHidden', 'hellLift'],
  ['hellNarrow', 'hellFake', 'hellFake', 'hellFake', 'hellNarrow'],
  ['hellNarrow', 'hellMoving', 'hellLift', 'hellMoving', 'hellNarrow'],
  ['hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow'],
  ['hellNarrow', 'hellIce', 'hellIce', 'hellIce', 'hellIce'],
  ['hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow', 'hellNarrow'],
  ['hellNarrow', 'hellCollapse', 'hellCollapse', 'hellCollapse', 'hellCollapse'],
  ['hellNarrow', 'hellFake', 'hellHidden', 'hellFake', 'hellHidden'],
  ['hellNarrow', 'hellMoving', 'hellLift', 'hellMoving', 'hellNarrow'],
  ['hellNarrow', 'hellIce', 'hellConveyor', 'hellIce', 'hellConveyor'],
  ['hellNarrow', 'hellCollapse', 'hellCollapse', 'hellCollapse', 'hellCollapse'],
  ['hellNarrow', 'hellFake', 'hellHidden', 'hellFake', 'hellHidden'],
  ['hellNarrow', 'hellMoving', 'hellLift', 'hellMoving', 'hellLift'],
  ['hellNarrow', 'hellCollapse', 'hellCollapse', 'hellCollapse', 'hellCollapse']
]);

/** Return the 5 stepping-slot platform kinds configured for a Hell floor. */
export function hellSlotKinds(hellConfig) {
  const idx = Math.max(0, Math.min(HELL_PLATFORM_SLOTS.length - 1, Math.floor(hellConfig?.floor || 0)));
  return HELL_PLATFORM_SLOTS[idx];
}

/** Populate the 5 stepping slots (plus paired fake pads and sight blockers) for one Hell floor. */
export function buildHellPlatforms({ floor, base, count, hellConfig, path, box, start, pads, movers }) {
  const slots = hellSlotKinds(hellConfig);
  const band = hellConfig.band;
  const wScale = hellConfig.widthScale;
  const fakeRule = slots.includes('hellFake') ? fakeRuleForFloor(floor) : null;
  const mainChain = [start];
  let hiddenCount = 0;

  for (let i = 0; i < path.length; i++) {
    const kind = slots[i];
    const k = clamp((floor + i / 7) / Math.max(1, count - 1), 0, 1.08);
    const east = i >= 3;
    const sign = (floor + i) % 2 ? 1 : -1;
    const offset = sign * k * [0.45, 0.86, 0.32, 0.78, 0.36][i];
    const along = sign * k * [0.05, 0.22, 0.14, 0.19, 0.08][i];
    const x = path[i][0] + (east ? along : offset);
    const z = path[i][1] + (east ? offset : along);
    const rise = 0.53 * (i + 1) + sign * 0.10 * k;

    const minPad = kind === 'hellIce' || kind === 'hellConveyor' || kind === 'hellMoving' ? 1.52 : 1.42;
    const rawW = (3.85 - 1.55 * k) * 0.86 * wScale;
    const rawD = (3.05 - 0.98 * k) * 0.86 * wScale;
    const w = Math.max(minPad, east ? rawD : rawW);
    const d = Math.max(minPad, east ? rawW : rawD);

    if (kind === 'hellFake') {
      const { real, fake } = buildFakePair({
        floor,
        slotIndex: i,
        x,
        z,
        rise,
        width: Math.max(1.42, w * 0.92),
        depth: Math.max(1.42, d * 0.92),
        east,
        rule: fakeRule,
        box
      });
      pads.push(real, fake);
      mainChain.push(real);
      continue;
    }

    const pad = box(kind, x, z, rise, w, d, 0.53, {
      index: i + 1,
      east,
      range: k,
      sequence: i,
      difficulty: k,
      noAutoNext: kind === 'hellHidden'
    });

    if (kind === 'hellMoving' || kind === 'hellLift') {
      const isLift = kind === 'hellLift';
      configureHellMover(pad, {
        axis: isLift ? 'y' : east ? 'z' : 'x',
        amp: isLift ? 0.44 : 0.78 + band * 0.08,
        speed: isLift ? 1.32 + band * 0.12 : 1.28 + band * 0.14,
        phase: floor * 0.83 + i * 1.15
      });
      movers.push(pad);
    } else if (kind === 'hellConveyor') {
      const beltSign = (floor + i) % 2 === 0 ? -1 : 1;
      const bx = east ? beltSign : 0;
      const bz = east ? 0 : -beltSign;
      configureHellConveyor(pad, bx, bz, HELL_CONVEYOR_SPEED + band * 0.12);
    } else if (kind === 'hellHidden') {
      if (hiddenCount === 0) buildSightBlocker({ pad, base, east, box });
      hiddenCount++;
    }

    pads.push(pad);
    mainChain.push(pad);
  }

  return { mainChain, hellFakeRule: fakeRule };
}
