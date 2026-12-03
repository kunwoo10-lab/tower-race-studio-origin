import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DEMO} from '../docs/courses.js';
import {TowerCore} from '../docs/core.js';
import {TowerScene} from '../docs/scenery.js';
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
