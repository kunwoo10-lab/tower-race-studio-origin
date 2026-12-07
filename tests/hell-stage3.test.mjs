import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BUILT_IN_COURSES} from '../docs/courses.js';
import {HELL_FLOOR_CONFIGS} from '../docs/hell-config.js';
import {TowerCore} from '../docs/core.js';
import {TowerScene} from '../docs/scenery.js';
import {viewFor} from '../docs/renderer.js';
import {WebGLView} from '../docs/gl.js';
import {
  FIREBASE_CONFIG,
  RANK_COLLECTIONS,
  RankingClient,
  difficultyForCourse,
  encodeRankFields,
  filterRankEntries
} from '../docs/ranking.js';
import {
  FLOOR_HAZARD_ACTIVE_SEC,
  FLOOR_HAZARD_WARN_SEC,
  HELL_INVULN_SEC,
  HazardPool,
  MAX_HAZARDS_PER_FLOOR,
  ROCKFALL_WARN_SEC,
  floorHazardPhase,
  rockfallPhase,
  sampleFloorHazards
} from '../docs/hazards/index.js';

const hellCourse = BUILT_IN_COURSES[3];

function placeAt(game, pad, offsetY = 0) {
  Object.assign(game.player, {
    x: pad.x,
    y: pad.y + offsetY,
    z: pad.z,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: offsetY === 0,
    support: offsetY === 0 ? pad : null
  });
  Object.assign(game.previous, {x: pad.x, y: pad.y + offsetY, z: pad.z});
  game.leaveHeight = pad.y + offsetY;
  game.refreshContacts(pad.y + offsetY, pad.y + offsetY + 1.65);
}

test('All 20 Hell floors match hazard gimmick specs within <=15 hazards and standard courses remain unaffected', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  for (const cfg of HELL_FLOOR_CONFIGS) {
    const hazards = game.stages[cfg.floor].hellHazards;
    assert.ok(hazards.length <= MAX_HAZARDS_PER_FLOOR, `Floor ${cfg.floorNumber} exceeds 15 hazards`);
    if (!cfg.hazardGimmicks.length) {
      assert.equal(hazards.length, 0);
      continue;
    }
    assert.ok(hazards.length > 0, `Floor ${cfg.floorNumber} missing hazards`);
    const subtypes = new Set(hazards.map(h => h.subtype));
    for (const g of cfg.hazardGimmicks) {
      if (g === 'projectile_slow') assert.equal(subtypes.has('slow'), true);
      if (g === 'projectile_dual') {
        assert.equal(subtypes.has('slow') && subtypes.has('fast'), true);
      }
      if (g === 'projectile_cross') {
        assert.equal(subtypes.has('cross_x') && subtypes.has('cross_z'), true);
      }
      if (g === 'projectile_vertical') assert.equal(subtypes.has('vertical'), true);
      if (g === 'rockfall') assert.equal(subtypes.has('rockfall'), true);
      if (g === 'electric') assert.equal(subtypes.has('electric'), true);
      if (g === 'poison') assert.equal(subtypes.has('poison'), true);
      if (g === 'beam_saw') assert.equal(subtypes.has('beam_saw'), true);
      if (g === 'beam_laser') assert.equal(subtypes.has('beam_laser'), true);
      if (g === 'trap_hole') assert.equal(subtypes.has('trap_hole'), true);
    }
  }

  for (const idx of [0, 1, 2]) {
    const std = new TowerCore(BUILT_IN_COURSES[idx], {mode: 'normal', character: 0});
    assert.equal(std.stages.every(st => st.hellHazards.length === 0), true);
  }
});

test('Projectiles apply 1-axis backward knockback + 1.0s invulnerability, with Lilac 1-15F shield & Coral passive', () => {
  const events = [];
  const mint = new TowerCore(hellCourse, {mode: 'normal', character: 0}, (type, data) => events.push({type, data}));
  mint.start();
  mint.spawnAt(0); // 1F: projectile_slow
  const pool = new HazardPool(16);
  const spec = mint.stages[0].hellHazards[0];

  // Find deterministic collision instant when projectile crosses host center
  let hitTime = 0;
  for (let i = 0; i < 400; i++) {
    const t = i * 0.02;
    pool.reset();
    sampleFloorHazards([spec], t, pool);
    if (Math.hypot(pool.items[0].x - spec.host.x, pool.items[0].z - spec.host.z) < 0.22) {
      hitTime = t;
      break;
    }
  }

  mint.worldTime = hitTime;
  mint.hitAfter = 0;
  placeAt(mint, spec.host);
  mint.hazards(1 / 120);

  assert.ok(events.some(e => e.type === 'hell-hit' && e.data.kind === 'hellProjectile'));
  assert.equal((mint.kickX !== 0) !== (mint.kickZ !== 0), true, 'Knockback must be strictly 1-axis');
  assert.ok(Math.abs(mint.hitAfter - (hitTime + HELL_INVULN_SEC)) < 1e-6);

  // Coral passive scales knockback to 70%
  const coral = new TowerCore(hellCourse, {mode: 'normal', character: 1});
  coral.start();
  coral.spawnAt(0);
  coral.worldTime = hitTime;
  coral.hitAfter = 0;
  placeAt(coral, coral.stages[0].hellHazards[0].host);
  coral.hazards(1 / 120);
  const mintForce = Math.hypot(mint.kickX, mint.kickZ);
  const coralForce = Math.hypot(coral.kickX, coral.kickZ);
  assert.ok(Math.abs(coralForce / mintForce - 0.70) < 1e-6);

  // Lilac nullifies first projectile knockback on 1-15F, keeps 1.0s invuln, second hit applies knockback
  const lilacEvents = [];
  const lilac = new TowerCore(hellCourse, {mode: 'normal', character: 2}, (type, data) => lilacEvents.push({type, data}));
  lilac.start();
  lilac.spawnAt(0);
  lilac.worldTime = hitTime;
  lilac.hitAfter = 0;
  placeAt(lilac, lilac.stages[0].hellHazards[0].host);
  lilac.hazards(1 / 120);
  assert.equal(lilac.kickX, 0);
  assert.equal(lilac.kickZ, 0);
  assert.ok(Math.abs(lilac.hitAfter - (hitTime + HELL_INVULN_SEC)) < 1e-6);
  assert.ok(lilacEvents.some(e => e.type === 'hell-knockback-shield'));

  const nextPeriod = spec.travel / spec.speed;
  lilac.worldTime = hitTime + nextPeriod;
  lilac.hazards(1 / 120);
  assert.ok(Math.hypot(lilac.kickX, lilac.kickZ) > 0);
});

test('Ceiling rockfall telegraphs for 0.7s, drops vertically, and knocks back on impact', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  game.start();
  game.spawnAt(10); // 11F: rockfall
  const rockSpec = game.stages[10].hellHazards.find(h => h.kind === 'hellRockfall');
  assert.ok(rockSpec);
  assert.equal(ROCKFALL_WARN_SEC, 0.7);

  // Warning window: local in [0, 0.7)
  const tWarn = 0.25 - rockSpec.phase;
  assert.equal(rockfallPhase(rockSpec, tWarn).state, 'warning');
  placeAt(game, rockSpec.host);
  game.worldTime = tWarn + 10 * rockSpec.period;
  game.hitAfter = 0;
  game.hazards(1 / 120);
  assert.equal(Math.hypot(game.kickX, game.kickZ), 0);

  // Near bottom of falling window (local ~ 0.7 + 0.62)
  const tImpact = (0.7 + 0.62) - rockSpec.phase + 10 * rockSpec.period;
  const pImpact = rockfallPhase(rockSpec, tImpact);
  assert.equal(pImpact.state, 'falling');
  assert.ok(pImpact.y < rockSpec.host.y + 1.2);
  placeAt(game, rockSpec.host);
  game.worldTime = tImpact;
  game.hitAfter = 0;
  game.hazards(1 / 120);
  assert.ok(Math.hypot(game.kickX, game.kickZ) > 0);
});

test('Periodic electric and poison hazards telegraph 0.7s red warning then stay lethal for 1.2s', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  game.start();
  game.spawnAt(8); // 9F: electric
  const elec = game.stages[8].hellHazards.find(h => h.kind === 'hellFloorHazard' && h.subtype === 'electric');
  assert.ok(elec);
  assert.equal(FLOOR_HAZARD_WARN_SEC, 0.7);
  assert.equal(FLOOR_HAZARD_ACTIVE_SEC, 1.2);

  const cycleBase = 10 * elec.period - elec.phase;
  assert.equal(floorHazardPhase(elec, cycleBase + 0.35).state, 'warning');
  assert.equal(floorHazardPhase(elec, cycleBase + 1.30).state, 'active');
  assert.equal(floorHazardPhase(elec, cycleBase + 2.50).state, 'safe');

  placeAt(game, elec.host);
  game.worldTime = cycleBase + 0.35;
  game.hitAfter = 0;
  game.hazards(1 / 120);
  assert.equal(Math.hypot(game.kickX, game.kickZ), 0);

  game.worldTime = cycleBase + 1.30;
  game.hazards(1 / 120);
  assert.ok(Math.hypot(game.kickX, game.kickZ) > 0);

  // Also verify 17F poison exists with identical timing contract
  const poison = game.stages[16].hellHazards.find(h => h.kind === 'hellFloorHazard' && h.subtype === 'poison');
  assert.ok(poison);
});

test('Rotating saw and laser beams hit grounded players and can be jumped over', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  game.start();
  game.spawnAt(7); // 8F: beam_saw
  const beam = game.stages[7].hellHazards.find(h => h.kind === 'hellBeam' && h.subtype === 'beam_saw');
  assert.ok(beam);

  // When angle = 2*PI*k, beam aligns along X axis; standing near (x + 0.45, z = 0) hits
  const period = (Math.PI * 2) / Math.abs(beam.speed);
  let hitTime = (0 - beam.phase) / beam.speed;
  while (hitTime < 1) hitTime += period;
  game.worldTime = hitTime;
  game.hitAfter = 0;
  placeAt(game, beam.host);
  game.player.x = beam.host.x + 0.45;
  game.hazards(1 / 120);
  assert.ok(Math.hypot(game.kickX, game.kickZ) > 0);

  // Jumping over the beam (y > beam.y + beam.hy) clears safely
  game.kickX = game.kickZ = 0;
  game.hitAfter = 0;
  placeAt(game, beam.host, 0.72);
  game.player.x = beam.host.x + 0.45;
  game.hazards(1 / 120);
  assert.equal(Math.hypot(game.kickX, game.kickZ), 0);

  // Laser beam present on 13F
  assert.ok(game.stages[12].hellHazards.some(h => h.kind === 'hellBeam' && h.subtype === 'beam_laser'));
});

test('Trap holes on 10F and 15F force warp to floor 6 and floor 12 regardless of checkpoint', () => {
  const events = [];
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0}, (type, data) => events.push({type, data}));
  game.start();
  game.checkpoint = 4; // 5F checkpoint
  game.spawnAt(9); // 10F

  const trap10 = game.stages[9].hellHazards.find(h => h.kind === 'hellTrapHole');
  assert.ok(trap10);
  assert.equal(trap10.trapFallToFloor, 5); // 6F (index 5)

  Object.assign(game.player, {x: trap10.x, y: trap10.y - 0.1, z: trap10.z, grounded: false, support: null});
  game.hazards(1 / 120);
  assert.equal(game.floor, 5);
  assert.ok(events.some(e => e.type === 'hell-trap-fall' && e.data.fromFloor === 9 && e.data.toFloor === 5));

  // 15F trap overrides 12F checkpoint cleanly (and also in challenge mode)
  const chal = new TowerCore(hellCourse, {mode: 'challenge', character: 0});
  chal.start();
  chal.spawnAt(14); // 15F
  const trap15 = chal.stages[14].hellHazards.find(h => h.kind === 'hellTrapHole');
  assert.ok(trap15);
  assert.equal(trap15.trapFallToFloor, 11); // 12F (index 11)
  Object.assign(chal.player, {x: trap15.x, y: trap15.y - 0.2, z: trap15.z, grounded: false, support: null});
  chal.hazards(1 / 120);
  assert.equal(chal.floor, 11);
});

test('HazardPool reuses instances, enforces +-1 floor culling, and keeps WebGL draw calls <= 50', () => {
  const game = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  game.start();
  const pool = new HazardPool(48);
  const firstRef = pool.items[0];
  pool.reset();
  sampleFloorHazards(game.stages[19].hellHazards, 1.2, pool);
  assert.ok(pool.count > 0);
  assert.equal(pool.items[0], firstRef);

  // Far hazards (floor 19 while standing on floor 0) are ignored by physics culling
  game.spawnAt(0);
  game.hitAfter = 0;
  const farHost = game.stages[19].hellHazards.find(h => h.kind === 'hellFloorHazard').host;
  game.player.x = farHost.x;
  game.player.z = farHost.z;
  game.hazards(1 / 120);
  assert.equal(Math.hypot(game.kickX, game.kickZ), 0);

  // WebGL draw calls and resource plateau check on Hell floor 20
  const handles = new Map();
  const textures = new Set();
  let drawCalls = 0;
  let bound;
  const noop = () => {};
  const gl = {
    createTexture: () => { const t = {}; textures.add(t); return t; },
    deleteTexture: t => textures.delete(t),
    createShader: () => ({}),
    createProgram: () => ({}),
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    getAttribLocation: (_, n) => (n === 'aPos' ? 0 : 1),
    getUniformLocation: (_, n) => n,
    createBuffer: () => { const b = {}; handles.set(b, 0); return b; },
    bindBuffer: (_, b) => { bound = b; },
    bufferData: (_, v) => handles.set(bound, typeof v === 'number' ? v : v.byteLength),
    deleteBuffer: b => handles.delete(b),
    drawArrays: () => { drawCalls++; }
  };
  for (const n of ['shaderSource','compileShader','deleteShader','attachShader','linkProgram','deleteProgram','useProgram','clearColor','clear','enableVertexAttribArray','disableVertexAttribArray','vertexAttribPointer','uniform1f','uniform2f','uniformMatrix4fv','bindTexture','texImage2D','texParameteri','uniform1i','uniform3fv','enable','disable','bufferSubData','viewport']) gl[n] = noop;

  const view = new WebGLView({getContext: () => gl});
  view.resize(800, 500);
  const scene = new TowerScene();
  game.spawnAt(19);
  scene.prepare(hellCourse, game, 0);
  scene.animate(1.2, game, game.camera);
  view.draw(scene, viewFor(hellCourse, game, 800, 500, 1.2));

  assert.equal(handles.size, 5);
  assert.equal(textures.size, 1);
  assert.ok(drawCalls > 0 && drawCalls <= 50, `Expected <=50 draw calls, got ${drawCalls}`);
  view.dispose();
});

test('Hell challenge ranking submits to rankings_hell, blocks normal mode, and isolates via hell tab filter', async () => {
  assert.equal(difficultyForCourse(hellCourse), 'hell');
  assert.equal(RANK_COLLECTIONS.hell, 'rankings_hell');

  const client = new RankingClient(FIREBASE_CONFIG, async (url, init = {}) => {
    if (init.method === 'POST') {
      const body = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          name: 'projects/towerpjj/databases/(default)/documents/rankings_hell/hdoc1',
          fields: body.fields
        })
      };
    }
    if (url.includes('/rankings_hell')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          documents: [{
            name: 'projects/towerpjj/databases/(default)/documents/rankings_hell/hdoc1',
            fields: encodeRankFields({
              name: '자쿰정복자', className: '', difficulty: 'hell', mode: 'challenge',
              floors: 20, cleared: true, timeMs: 118400, wrong: 0, falls: 2, character: 2, createdAt: 500
            })
          }]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        documents: [{
          name: 'projects/towerpjj/databases/(default)/documents/rankings_hard/other1',
          fields: encodeRankFields({
            name: '하드도전자', className: '', difficulty: 'hard', mode: 'challenge',
            floors: 20, cleared: true, timeMs: 90000, wrong: 0, falls: 0, character: 0, createdAt: 300
          })
        }]
      })
    };
  });

  await assert.rejects(
    () => client.submit({name: '일반유저', difficulty: 'hell', mode: 'normal', floors: 20, cleared: true, elapsed: 100}),
    err => err.code === 'VALIDATION'
  );

  const created = await client.submit({
    name: '자쿰정복자',
    difficulty: 'hell',
    mode: 'challenge',
    floors: 20,
    cleared: true,
    elapsed: 118.4,
    wrong: 0,
    falls: 2,
    character: 2
  });
  assert.equal(created.id, 'hdoc1');
  assert.equal(created.difficulty, 'hell');

  const all = await client.listAll();
  const hellOnly = filterRankEntries(all, {mode: 'challenge', difficulty: 'hell'});
  assert.equal(hellOnly.length, 1);
  assert.equal(hellOnly[0].name, '자쿰정복자');
});

test('Audit fixes: zero trap overlap, beams avoid fake pads, fake pads deny airCharge, falls reset per-floor limits, and TowerScene tracks courseId', () => {
  const mint = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  mint.start();

  // 1. No trap hole overlaps any stepping pad horizontally or vertically (including hellLift lowest point)
  for (const f of [9, 14]) {
    const st = mint.stages[f];
    const traps = st.hellHazards.filter(h => h.kind === 'hellTrapHole');
    assert.equal(traps.length, 2);
    for (const trap of traps) {
      for (const pad of st.pads) {
        const minPadY = pad.kind === 'hellLift' && pad.hellMover ? pad.homeY - pad.hellMover.amp : pad.homeY;
        const xOverlap = Math.abs(pad.homeX - trap.x) < pad.hx + trap.hx;
        const zOverlap = Math.abs(pad.homeZ - trap.z) < pad.hz + trap.hz;
        assert.equal(xOverlap && zOverlap && minPadY - 0.5 <= trap.y + 0.15, false, `Trap overlap on F${f + 1}`);
      }
    }
  }

  // 2. Rotating beams on 8F & 18F do NOT sit on hellFake pads
  for (const f of [7, 17]) {
    const beams = mint.stages[f].hellHazards.filter(h => h.kind === 'hellBeam');
    assert.ok(beams.length >= 2);
    for (const beam of beams) {
      assert.notEqual(beam.host.kind, 'hellFake', `Beam spoiled fake pad on F${f + 1}`);
    }
  }

  // 3. Stepping on fake pad must NOT recharge Mint double jump airCharge
  mint.spawnAt(3);
  const fakePad = mint.stages[3].pads.find(p => p.kind === 'hellFake' && !p.fakeReal);
  mint.airCharge = false;
  mint.land(fakePad);
  assert.equal(mint.airCharge, false);

  // 4. Falling / trap fall resets per-floor Hell ability limits from targetFloor onward
  mint.spawnAt(10); // 11F once_per_floor
  mint.doubleJumpReadyAt = 0;
  mint.jump();
  mint.tick(0.24);
  assert.equal(mint.useAbility(), true);
  assert.equal(mint.mintFloorRemaining, 0);
  mint.checkpoint = 4;
  mint.respawn('fall');
  assert.equal(mint.floor, 4);
  assert.equal(mint.floorAbilityUses.has(10), false);

  const lilac = new TowerCore(hellCourse, {mode: 'normal', character: 2});
  lilac.start();
  lilac.spawnAt(14); // 15F trap_hole -> 12F (index 11)
  lilac.hellProjectileShieldUsed.add(11);
  lilac.hellProjectileShieldUsed.add(12);
  lilac.hellFakePreviewUsed.add(17);
  const trap15 = lilac.stages[14].hellHazards.find(h => h.kind === 'hellTrapHole');
  Object.assign(lilac.player, {x: trap15.x, y: trap15.y - 0.2, z: trap15.z, grounded: false, support: null});
  lilac.hazards(1 / 120);
  assert.equal(lilac.floor, 11);
  assert.equal(lilac.hellProjectileShieldUsed.has(11), false);
  assert.equal(lilac.hellProjectileShieldUsed.has(12), false);
  assert.equal(lilac.hellFakePreviewUsed.has(17), false);

  // 5. TowerScene.prepare invalidates cache when courseId changes with identical floor count & checkpointEvery
  const custom20 = {...BUILT_IN_COURSES[2], id: 'custom-clone-20', checkpointEvery: 5};
  const scene = new TowerScene();
  scene.prepare(custom20, null, 0);
  assert.equal(scene.stages[0].hell, null);
  scene.prepare(hellCourse, null, 0);
  assert.ok(scene.stages[0].hell);
});
