import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BUILT_IN_COURSES} from '../docs/courses.js';
import {HELL_FLOOR_CONFIGS} from '../docs/hell-config.js';
import {TowerCore} from '../docs/core.js';
import {solidAt} from '../docs/world.js';
import {TowerScene} from '../docs/scenery.js';
import {viewFor} from '../docs/renderer.js';
import {SoftwareView} from '../docs/software.js';
import {
  COLLAPSE_RECOVER_SEC,
  COLLAPSE_WARN_SEC,
  FAKE_COLLAPSE_RESPAWN,
  HELL_CONVEYOR_SPEED,
  HELL_ICE_DECEL_SCALE,
  HELL_ICE_FRICTION_SCALE,
  collapseState,
  hellSlotKinds,
  hiddenRevealLevel,
  isFakePreviewActive
} from '../docs/platforms/index.js';

const hellCourse = BUILT_IN_COURSES[3];

function placeOnPad(game, pad) {
  Object.assign(game.player, {
    x: pad.x,
    y: pad.y,
    z: pad.z,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    support: pad
  });
  Object.assign(game.previous, {x: pad.x, y: pad.y, z: pad.z});
  game.leaveHeight = pad.y;
  game.refreshContacts(pad.y, pad.y + 1.65);
}

test('Hell floors 1-20 spawn exact configured platform gimmicks without affecting standard courses', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  assert.equal(game.stages.length, 20);

  for (const cfg of HELL_FLOOR_CONFIGS) {
    const st = game.stages[cfg.floor];
    const kinds = new Set(st.pads.map(p => p.kind));
    const expected = new Set(hellSlotKinds(cfg));
    for (const k of expected) {
      assert.equal(kinds.has(k), true, `Floor ${cfg.floorNumber} missing ${k}`);
    }
    if (expected.has('hellFake')) {
      assert.ok(st.hellFakeRule);
      const fakePads = st.pads.filter(p => p.kind === 'hellFake');
      assert.ok(fakePads.some(p => p.fakeReal));
      assert.ok(fakePads.some(p => !p.fakeReal));
    }
    if (expected.has('hellHidden')) {
      const blockers = st.solids.filter(s => s.kind === 'hellBlocker');
      assert.ok(blockers.length >= 1, `Floor ${cfg.floorNumber} missing hellBlocker`);
    }
  }

  for (const idx of [0, 1, 2]) {
    const stdGame = new TowerCore(BUILT_IN_COURSES[idx], {mode: 'normal', character: 0});
    for (const st of stdGame.stages) {
      assert.equal(st.solids.some(s => s.kind.startsWith('hell')), false);
    }
  }
});

test('Rule-based fake platform holds real pads, collapses fake pads, and supports Lilac 16-20F 1s preview', () => {
  const events = [];
  const lilac = new TowerCore(hellCourse, {mode: 'normal', character: 2}, (type, data) => events.push({type, data}));
  lilac.start();
  lilac.spawnAt(3); // Floor 4 (fake + collapse)

  const st = lilac.stages[3];
  const realPad = st.pads.find(p => p.kind === 'hellFake' && p.fakeReal);
  const fakePad = st.pads.find(p => p.kind === 'hellFake' && !p.fakeReal);
  assert.ok(realPad && fakePad);

  lilac.land(realPad);
  assert.ok(events.some(e => e.type === 'hell-fake-rule' && e.data.floor === 3));
  assert.equal(lilac.player.grounded, true);
  assert.equal(lilac.player.support, realPad);
  assert.equal(solidAt(realPad, lilac.worldTime, lilac.solved), true);

  placeOnPad(lilac, fakePad);
  lilac.land(fakePad);
  assert.equal(solidAt(fakePad, lilac.worldTime, lilac.solved), false);
  assert.equal(lilac.player.grounded, false);
  assert.ok(events.some(e => e.type === 'hell-fake-fall' && e.data.floor === 3));
  assert.equal(solidAt(fakePad, lilac.worldTime + FAKE_COLLAPSE_RESPAWN + 0.05, lilac.solved), true);

  // Lilac 16-20F fake preview (floor index 17 = 18F has fake + hidden)
  lilac.spawnAt(17);
  assert.equal(isFakePreviewActive(lilac, lilac.worldTime), false);
  assert.equal(lilac.useAbility(), true);
  assert.equal(isFakePreviewActive(lilac, lilac.worldTime), true);
  lilac.tick(0.9);
  assert.equal(isFakePreviewActive(lilac, lilac.worldTime), true);
  lilac.tick(0.2);
  assert.equal(isFakePreviewActive(lilac, lilac.worldTime), false);
});

test('Timed collapse platform blinks 1.2s, disappears, and recovers after 3.0s', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  game.start();
  game.spawnAt(1); // Floor 2 has hellCollapse
  const pad = game.stages[1].pads.find(p => p.kind === 'hellCollapse');
  assert.ok(pad);

  placeOnPad(game, pad);
  game.land(pad);
  const t0 = game.worldTime;
  assert.equal(COLLAPSE_WARN_SEC, 1.2);
  assert.equal(COLLAPSE_RECOVER_SEC, 3.0);
  assert.equal(collapseState(pad, t0).phase, 'warning');
  assert.equal(solidAt(pad, t0, game.solved), true);
  assert.equal(solidAt(pad, t0 + 1.15, game.solved), true);

  assert.equal(collapseState(pad, t0 + 1.25).phase, 'gone');
  assert.equal(solidAt(pad, t0 + 1.25, game.solved), false);
  assert.equal(solidAt(pad, t0 + 4.10, game.solved), false);

  assert.equal(solidAt(pad, t0 + 4.25, game.solved), true);
  assert.equal(collapseState(pad, t0 + 4.25).phase, 'idle');
});

test('Hell moving and lift platforms follow deterministic Math.sin paths and sync delta onto riding player', () => {
  const g1 = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  const g2 = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  g1.start();
  g2.start();
  g1.spawnAt(2); // Floor 3 has hellMoving + hellLift
  g2.spawnAt(2);

  const mover = g1.stages[2].pads.find(p => p.kind === 'hellMoving');
  const lift = g1.stages[2].pads.find(p => p.kind === 'hellLift');
  assert.ok(mover && lift);

  placeOnPad(g1, mover);
  const startDx = g1.player.x - mover.x;
  const startDz = g1.player.z - mover.z;
  g1.tick(0.6);
  g2.tick(0.6);

  assert.equal(mover.x, g2.stages[2].pads.find(p => p.kind === 'hellMoving').x);
  assert.equal(lift.y, g2.stages[2].pads.find(p => p.kind === 'hellLift').y);
  assert.ok(Math.abs(g1.player.x - mover.x - startDx) < 0.01);
  assert.ok(Math.abs(g1.player.z - mover.z - startDz) < 0.01);

  placeOnPad(g1, lift);
  const liftStartY = lift.y;
  g1.tick(0.75);
  assert.ok(Math.abs(lift.y - liftStartY) > 0.05);
  assert.ok(Math.abs(g1.player.y - lift.y) < 1e-6);
});

test('Hell ice reduces traction to 35-40% and Hell conveyor applies directional push scaled by Coral', () => {
  assert.ok(HELL_ICE_FRICTION_SCALE >= 0.35 && HELL_ICE_FRICTION_SCALE <= 0.40);
  assert.ok(HELL_ICE_DECEL_SCALE >= 0.35 && HELL_ICE_DECEL_SCALE <= 0.40);

  const mint = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  mint.start();
  mint.spawnAt(10); // Floor 11 has hellNarrow + hellIce
  const narrowPad = mint.stages[10].pads.find(p => p.kind === 'hellNarrow');
  const icePad = mint.stages[10].pads.find(p => p.kind === 'hellIce');

  placeOnPad(mint, narrowPad);
  mint.player.vx = 5.0;
  mint.tick(0.1);
  const normalDrop = 5.0 - mint.player.vx;

  placeOnPad(mint, icePad);
  mint.player.vx = 5.0;
  mint.tick(0.1);
  const iceDrop = 5.0 - mint.player.vx;
  const ratio = iceDrop / normalDrop;
  assert.ok(ratio >= 0.34 && ratio <= 0.41, `Expected 35-40% ice decel ratio, got ${ratio}`);

  // Coral passive improves ice control compared to Mint
  const coral = new TowerCore(hellCourse, {mode: 'normal', character: 1});
  coral.start();
  coral.spawnAt(10);
  const coralIce = coral.stages[10].pads.find(p => p.kind === 'hellIce');
  placeOnPad(coral, coralIce);
  coral.player.vx = 5.0;
  coral.tick(0.1);
  assert.ok(5.0 - coral.player.vx > iceDrop);

  // Conveyor push vector on Floor 5 (index 4)
  mint.spawnAt(4);
  coral.spawnAt(4);
  const beltPad = mint.stages[4].pads.find(p => p.kind === 'hellConveyor');
  const coralBelt = coral.stages[4].pads.find(p => p.kind === 'hellConveyor');
  assert.ok(beltPad && (beltPad.beltX !== 0 || beltPad.beltZ !== 0));

  placeOnPad(mint, beltPad);
  placeOnPad(coral, coralBelt);
  const mx0 = mint.player.x, mz0 = mint.player.z;
  const cx0 = coral.player.x, cz0 = coral.player.z;
  mint.tick(0.2);
  coral.tick(0.2);

  const mDisp = Math.hypot(mint.player.x - mx0, mint.player.z - mz0);
  const cDisp = Math.hypot(coral.player.x - cx0, coral.player.z - cz0);
  assert.ok(Math.abs(mDisp - HELL_CONVEYOR_SPEED * 0.2) < 0.08);
  assert.ok(Math.abs(cDisp / mDisp - 0.70) < 0.05);
});

test('Hidden platforms reveal by proximity and include non-solid sight-blockers', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  const st = game.stages[6]; // Floor 7 has hidden + moving
  const hidden = st.pads.find(p => p.kind === 'hellHidden');
  const blocker = st.solids.find(s => s.kind === 'hellBlocker');
  assert.ok(hidden && blocker);
  assert.equal(solidAt(blocker, 0, game.solved), false);

  assert.equal(hiddenRevealLevel(hidden, {x: hidden.x + 9, y: hidden.y, z: hidden.z}), 0);
  const mid = hiddenRevealLevel(hidden, {x: hidden.x + 4.4, y: hidden.y, z: hidden.z});
  const near = hiddenRevealLevel(hidden, {x: hidden.x + 1.0, y: hidden.y, z: hidden.z});
  assert.ok(mid > 0 && mid < 1);
  assert.equal(near, 1);
});

test('TowerScene prepares, animates with +-1 floor culling, and renders dense Hell floors cleanly', () => {
  function makeSoftware() {
    const canvas = {
      getContext: () => ({
        createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}),
        putImageData() {}
      })
    };
    const v = new SoftwareView(canvas);
    v.resize(240, 150);
    return v;
  }

  const scene = new TowerScene();
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 2});
  game.start();

  for (const f of [3, 6, 15, 17, 19]) {
    game.spawnAt(f);
    scene.prepare(hellCourse, game, 2);
    scene.animate(game.worldTime, game, game.camera);
    assert.ok(scene.dynamic.size > 0);
    assert.ok(scene.fixed.size > 0);
  }

  // Verify +-1 floor culling: far floor hell pads do not inflate dynamic geometry
  game.spawnAt(0);
  scene.prepare(hellCourse, game, 0);
  scene.animate(game.worldTime, game, game.camera);
  const floor0Dynamic = scene.dynamic.size;
  assert.ok(floor0Dynamic < 8192);

  // Software rasterizer draws Hell scene without errors
  const sw = makeSoftware();
  game.spawnAt(17);
  scene.prepare(hellCourse, game, 2);
  scene.animate(game.worldTime, game, game.camera);
  sw.draw(scene, viewFor(hellCourse, game, 240, 150, game.worldTime));
  assert.ok(new Set(sw.pixels).size > 20);
});
