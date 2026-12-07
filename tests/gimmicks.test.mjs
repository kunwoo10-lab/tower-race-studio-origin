import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DEMO} from '../docs/courses.js';
import {TowerCore} from '../docs/core.js';
import {TowerScene} from '../docs/scenery.js';
import {STEP, hazardState} from '../docs/world.js';
import {viewFor} from '../docs/renderer.js';
import {GIMMICK_FILES, GimmickSprites, collectBillboards, spriteForMechanic} from '../docs/gimmicks.js';

const GIMMICK_DIR = path.resolve('docs/assets/gimmicks');

test('all 10 gimmick sprites match manifest and are valid 224x224 PNGs', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(GIMMICK_DIR, 'gimmicks_manifest.json'), 'utf8'));
  const manifestFiles = manifest.sprites.map(s => s.file);
  assert.equal(manifestFiles.length, 10);
  assert.deepEqual(new Set(manifestFiles), new Set(GIMMICK_FILES));
  for (const file of GIMMICK_FILES) {
    const buf = fs.readFileSync(path.join(GIMMICK_DIR, file));
    assert.deepEqual([...buf.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${file} PNG header`);
    assert.equal(buf.toString('ascii', 12, 16), 'IHDR', `${file} IHDR chunk`);
    assert.equal(buf.readUInt32BE(16), 224, `${file} width`);
    assert.equal(buf.readUInt32BE(20), 224, `${file} height`);
  }
});

test('spriteForMechanic maps each gimmick and alternates speedBoost sprites by floor parity', () => {
  assert.equal(spriteForMechanic('jumpBoost', 0), 'jump_popcat.png');
  assert.equal(spriteForMechanic('speedBoost', 0), 'speed_nyancat.png');
  assert.equal(spriteForMechanic('speedBoost', 1), 'speed_pikachu.png');
  assert.equal(spriteForMechanic('fade', 2), 'crumble_creeper.png');
  assert.equal(spriteForMechanic('crumble', 2), 'crumble_creeper.png');
  assert.equal(spriteForMechanic('rotor', 3), 'rotor_maxwell.png');
  assert.equal(spriteForMechanic('piston', 3), 'ram_shinchan.png');
  assert.equal(spriteForMechanic('ram', 3), 'ram_shinchan.png');
  assert.equal(spriteForMechanic('wind', 3), 'wind_kirby.png');
  assert.equal(spriteForMechanic('updraft', 3), 'updraft_takecopter.png');
  assert.equal(spriteForMechanic('exit', 0), 'portal_anywhere_door.png');
  assert.equal(spriteForMechanic('flag', 0), 'portal_doraemon.png');
  assert.equal(spriteForMechanic('summit', 39), 'portal_doraemon.png');
  assert.equal(spriteForMechanic('step', 0), null);
});

test('collectBillboards showcases all 10 sprites across 40 floors without re-adding portal blocks', () => {
  const course40 = {...DEMO, checkpointEvery: 3, questions: Array(40).fill(DEMO.questions[0])};
  const game = new TowerCore(course40);

  for (const st of game.stages) {
    assert.equal(st.solids.filter(b => b.kind === 'portal' || b.kind === 'portalExit').length, 0);
  }

  const unsolvedSeen = new Set();
  const solvedAll = new Set(Array.from({length: 40}, (_, i) => i));
  const solvedSeen = new Set();
  const buf = [];

  for (let f = 0; f < 40; f += 3) {
    collectBillboards(game.stages, f + 1, 1.25, new Set(), buf);
    for (const item of buf) unsolvedSeen.add(item.file);
    collectBillboards(game.stages, f + 1, 1.25, solvedAll, buf);
    for (const item of buf) solvedSeen.add(item.file);
  }

  assert.equal(unsolvedSeen.has('portal_anywhere_door.png'), false);
  for (const file of GIMMICK_FILES) {
    assert.equal(solvedSeen.has(file), true, `${file} missing from 40-floor solved pass`);
  }
});

test('collectBillboards hides fade sprite while faded out and pulses during 1s warning', () => {
  const course40 = {...DEMO, questions: Array(40).fill(DEMO.questions[0])};
  const game = new TowerCore(course40);
  const fadeStage = game.stages.find(st => st.pads.some(p => p.kind === 'fade'));
  assert.ok(fadeStage);
  const fadePad = fadeStage.pads.find(p => p.kind === 'fade');
  fadePad.hiddenAt = 5;
  fadePad.backAt = 8;

  const at = t => collectBillboards(game.stages, fadeStage.floor, t, new Set(), []).filter(i => i.host === fadePad);
  assert.equal(at(2).length, 1);
  const warn = at(4.5);
  assert.equal(warn.length, 1);
  assert.equal(warn[0].file, 'crumble_creeper.png');
  assert.equal(at(6.0).length, 0);
  assert.equal(at(8.2).length, 1);
});

test('GimmickSprites enforces pixel budget and draws visible sprites onto mocked 2D context', () => {
  const calls = [];
  let clears = 0;
  const ctx = {
    imageSmoothingEnabled: true,
    globalAlpha: 1,
    clearRect: () => { clears++; },
    drawImage: (...args) => { calls.push(args); }
  };
  const canvas = {width: 0, height: 0, getContext: () => ctx};
  const sprites = new GimmickSprites(canvas);
  sprites.resize(1600, 1000);
  assert.ok(canvas.width * canvas.height <= 640 * 400 + 640);
  assert.equal(ctx.imageSmoothingEnabled, false);

  const fakeImg = {width: 224, height: 224};
  for (const file of GIMMICK_FILES) sprites.images.set(file, fakeImg);

  const course40 = {...DEMO, checkpointEvery: 3, questions: Array(40).fill(DEMO.questions[0])};
  const game = new TowerCore(course40, {cameraMode: 'third'});
  game.start();
  const scene = new TowerScene();
  scene.prepare(course40, game, 0);
  scene.animate(0, game, game.cameraFor(false), canvas.width / canvas.height);

  // Face toward the gimmick path (+z -> -z on start pad) so pads/jumpBoost are in front of the camera
  game.player.yaw = 0;
  game.player.pitch = -0.1;
  const cam = game.cameraFor(false);
  const view = viewFor(course40, game, canvas.width, canvas.height, 0, false, cam);

  const drawnCount = sprites.draw(scene, view, game, 0);
  assert.ok(drawnCount >= 1, `expected at least 1 billboard drawn, got ${drawnCount}`);
  assert.ok(calls.length === drawnCount);
  assert.equal(ctx.globalAlpha, 1);
  assert.equal(ctx.imageSmoothingEnabled, false);

  const clearsBeforeHome = clears;
  assert.equal(sprites.draw(scene, view, null, 0), 0);
  assert.equal(clears, clearsBeforeHome + 1);
});

test('character gimmicks actively help or hinder gameplay across all 10 characters', () => {
  const course40 = {...DEMO, checkpointEvery: 3, questions: Array(40).fill(DEMO.questions[0])};
  const events = [];
  const g = new TowerCore(course40, {mode: 'normal', character: 0}, (type, data) => {
    if (type === 'gimmick-effect') events.push(data);
  });
  g.start();
  const place = b => {
    Object.assign(g.player, {x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0});
    g.previous = {x: b.x, y: b.y, z: b.z};
    g.leaveHeight = b.y;
    g.kickX = g.kickZ = 0;
    g.land(b);
  };

  // Nyan Cat (even speedBoost) & Pikachu (odd speedBoost)
  const evenSpeed = g.stages.find(st => st.floor % 2 === 0 && st.pads.some(p => p.kind === 'speedBoost'))
    .pads.find(p => p.kind === 'speedBoost');
  place(evenSpeed);
  assert.equal(g.speedMult, 1.32);
  assert.ok(g.floatUntil > g.worldTime);
  assert.equal(events.at(-1).character, 'nyancat');

  const oddSpeed = g.stages.find(st => st.floor % 2 === 1 && st.pads.some(p => p.kind === 'speedBoost'))
    .pads.find(p => p.kind === 'speedBoost');
  place(oddSpeed);
  assert.equal(g.speedMult, 1.38);
  assert.ok(g.jumpBoostUntil > g.worldTime);
  assert.equal(events.at(-1).character, 'pikachu');

  // Doraemon (flag start cooldown reset, once per flag floor)
  g.doubleJumpReadyAt = g.worldTime + 10;
  g.gripReadyAt = g.worldTime + 10;
  const flagStage = g.stages.find(st => st.flag && st.floor > 0);
  for (let f = 0; f < flagStage.floor; f++) g.solved.add(f);
  place(flagStage.start);
  assert.equal(g.doubleJumpReadyAt, 0);
  assert.equal(g.gripReadyAt, 0);
  assert.equal(events.at(-1).character, 'doraemon');
  g.doubleJumpReadyAt = g.worldTime + 5;
  place(flagStage.start);
  assert.ok(g.doubleJumpReadyAt > 0);

  // Anywhere Door (unlocked exit[0] tailwind boost, once per floor)
  g.solved.add(flagStage.floor);
  place(flagStage.exits[0]);
  assert.ok(g.speedUntil > g.worldTime);
  assert.equal(events.at(-1).character, 'door');

  // Takecopter (updraft 4s glide & falling speed cap)
  const updraft = g.stages.flatMap(st => st.pads).find(p => p.kind === 'updraft');
  Object.assign(g.player, {x: updraft.x, y: updraft.y + 1.2, z: updraft.z, vy: -12, grounded: false, support: null});
  g.previous = {...g.player};
  g.tick(STEP);
  assert.ok(g.glideUntil > g.worldTime);
  assert.ok(g.player.vy >= -6.2);
  assert.equal(events.at(-1).character, 'takecopter');

  // Creeper (horizontal burst at fade hiddenAt)
  const fadePad = g.stages.flatMap(st => st.pads).find(p => p.kind === 'fade');
  fadePad.hiddenAt = g.worldTime + 0.01;
  fadePad.backAt = g.worldTime + 3.0;
  Object.assign(g.player, {x: fadePad.x + 0.4, y: fadePad.y + 0.2, z: fadePad.z, vx: 0, vy: 0, vz: 0, grounded: false, support: null});
  g.previous = {...g.player};
  g.kickX = g.kickZ = 0;
  g.tick(STEP * 3);
  assert.ok(Math.hypot(g.kickX, g.kickZ) > 3.0);
  assert.equal(events.at(-1).character, 'creeper');

  // Shin-chan (piston hit applies dizzyUntil slowdown)
  const piston = g.stages.flatMap(st => st.pads).find(p => p.kind === 'piston');
  let hitTime = g.worldTime;
  while (hitTime < g.worldTime + 8) {
    const h = hazardState(piston, hitTime);
    if (h.active && Math.abs(h.offset) < 0.15) break;
    hitTime += STEP;
  }
  g.worldTime = hitTime;
  g.hitAfter = 0;
  place(piston);
  g.tick(STEP);
  assert.ok(g.dizzyUntil > g.worldTime);
  assert.equal(events.at(-1).character, 'shinchan');

  // Maxwell (rotor > 1.6s nudges player & warns once)
  const rotor = g.stages.flatMap(st => st.pads).find(p => p.kind === 'rotor');
  place(rotor);
  for (let i = 0; i < Math.round(1.8 / STEP); i++) g.tick(STEP);
  assert.equal(events.some(e => e.character === 'maxwell'), true);

  // Kirby (wind warning inhale pulls toward Kirby before gust)
  const wind = g.stages.flatMap(st => st.extras).find(p => p.kind === 'wind');
  let warnTime = g.worldTime;
  let warnSide = 1;
  while (warnTime < g.worldTime + 8) {
    const h = hazardState(wind, warnTime);
    if (h.warning && !h.active) { warnSide = h.side; break; }
    warnTime += STEP;
  }
  g.worldTime = warnTime;
  g.kirbyCueAt = -Infinity;
  Object.assign(g.player, {x: wind.x, y: wind.y + 1.0, z: wind.z, vx: 0, vy: 0, vz: 0, grounded: false, support: null});
  g.previous = {...g.player};
  g.kickX = g.kickZ = 0;
  g.tick(STEP);
  const pulled = wind.east ? g.kickZ : g.kickX;
  assert.ok(pulled * -warnSide > 0, 'expected Kirby inhale to pull toward wind side');
  assert.equal(events.at(-1).character, 'kirby');
});

test('GimmickSprites renders sprites accurately on high floors (floor >= 12) despite sliced TowerScene stages', () => {
  const calls = [];
  const ctx = {
    imageSmoothingEnabled: true,
    globalAlpha: 1,
    clearRect: () => {},
    drawImage: (...args) => calls.push(args)
  };
  const canvas = {width: 0, height: 0, getContext: () => ctx};
  const sprites = new GimmickSprites(canvas);
  sprites.resize(1280, 800);
  const fakeImg = {width: 224, height: 224};
  for (const file of GIMMICK_FILES) sprites.images.set(file, fakeImg);

  const course20 = {...DEMO, checkpointEvery: 3, questions: Array(20).fill(DEMO.questions[0])};
  const game = new TowerCore(course20, {cameraMode: 'third'});
  game.start();
  game.spawnAt(15); // Floor 16 has flag (floor % 3 === 0 -> Doraemon on start pad)
  game.player.yaw = -0.35;
  game.player.pitch = -0.1;

  const scene = new TowerScene();
  scene.prepare(course20, game, 0);
  assert.ok(scene.stages.length < course20.questions.length);
  const cam = game.cameraFor(false);
  scene.animate(0, game, cam, canvas.width / canvas.height);
  const view = viewFor(course20, game, canvas.width, canvas.height, 0, false, cam);
  const drawn = sprites.draw(scene, view, game, 0);
  assert.ok(drawn >= 1 && calls.length >= 1, 'Expected Doraemon flag sprite on floor 16');
});
