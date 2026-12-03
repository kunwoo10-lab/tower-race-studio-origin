import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CEREMONIES,
  DEFAULT_CEREMONY,
  ceremonyPose,
  unlockForCourse,
  normalizeUnlocked,
  normalizeCeremony,
  isCeremonyUnlocked,
  canPlayEmoteAt
} from '../docs/ceremonies.js';
import {DIFFICULTY_META, DEMO} from '../docs/courses.js';
import {preferences} from '../docs/preferences.js';
import {TowerCore} from '../docs/core.js';
import {TowerScene} from '../docs/scenery.js';
import {SoftwareView} from '../docs/software.js';
import {viewFor} from '../docs/renderer.js';
import {STEP} from '../docs/world.js';

function stand(game, pad) {
  Object.assign(game.player, {x: pad.x, y: pad.y, z: pad.z, vx: 0, vy: 0, vz: 0});
  Object.assign(game.previous, {x: pad.x, y: pad.y, z: pad.z});
  game.leaveHeight = pad.y;
  game.kickX = game.kickZ = 0;
  game.land(pad);
}

test('ceremonies metadata covers all 5 emotes and expected unlock conditions', () => {
  assert.equal(CEREMONIES.length, 5);
  assert.deepEqual(CEREMONIES.map(c => c.id), ['snap', 'hakari', 'cold', 'siu', 'take-the-l']);
  assert.equal(CEREMONIES[0].unlockCourseId, null);
  assert.equal(CEREMONIES[1].unlockCourseId, DIFFICULTY_META.easy.id);
  assert.equal(CEREMONIES[2].unlockCourseId, DIFFICULTY_META.normal.id);
  assert.equal(CEREMONIES[3].unlockCourseId, DIFFICULTY_META.hard.id);
  assert.equal(CEREMONIES[4].unlockCourseId, DIFFICULTY_META.hard.id);
});

test('ceremony unlock progression, persistence normalization, and fallback work accurately', () => {
  const basePrefs = preferences({});
  assert.deepEqual(basePrefs.unlockedCeremonies, [DEFAULT_CEREMONY]);
  assert.equal(basePrefs.ceremony, DEFAULT_CEREMONY);

  // Equipped ceremony falls back to default if locked or unknown.
  const lockedAttempt = preferences({unlockedCeremonies: ['snap'], ceremony: 'siu'});
  assert.equal(lockedAttempt.ceremony, DEFAULT_CEREMONY);
  assert.equal(isCeremonyUnlocked('siu', lockedAttempt.unlockedCeremonies), false);

  // Custom / demo course unlocks nothing.
  const customUnlock = unlockForCourse(DEMO.id, basePrefs.unlockedCeremonies);
  assert.deepEqual(customUnlock.newlyUnlocked, []);
  assert.deepEqual(customUnlock.unlocked, ['snap']);

  // Easy unlocks hakari.
  const easyUnlock = unlockForCourse(DIFFICULTY_META.easy.id, customUnlock.unlocked);
  assert.deepEqual(easyUnlock.newlyUnlocked.map(c => c.id), ['hakari']);
  assert.ok(isCeremonyUnlocked('hakari', easyUnlock.unlocked));

  // Duplicate clear returns empty newlyUnlocked.
  const easyRepeat = unlockForCourse(DIFFICULTY_META.easy.id, easyUnlock.unlocked);
  assert.deepEqual(easyRepeat.newlyUnlocked, []);

  // Normal unlocks cold.
  const normalUnlock = unlockForCourse(DIFFICULTY_META.normal.id, easyUnlock.unlocked);
  assert.deepEqual(normalUnlock.newlyUnlocked.map(c => c.id), ['cold']);

  // Hard unlocks both siu and take-the-l.
  const hardUnlock = unlockForCourse(DIFFICULTY_META.hard.id, normalUnlock.unlocked);
  assert.deepEqual(hardUnlock.newlyUnlocked.map(c => c.id), ['siu', 'take-the-l']);
  assert.equal(hardUnlock.unlocked.length, 5);
  assert.equal(normalizeCeremony('take-the-l', hardUnlock.unlocked), 'take-the-l');
  assert.deepEqual(normalizeUnlocked(['unknown', 'cold']), ['snap', 'cold']);
});

test('procedural ceremony poses produce distinct, finite choreography for all 5 emotes', () => {
  const assertAllFinite = (obj) => {
    for (const v of Object.values(obj)) {
      if (v && typeof v === 'object') assertAllFinite(v);
      else if (typeof v === 'number') assert.ok(Number.isFinite(v));
    }
  };

  for (const c of CEREMONIES) {
    for (const t of [0, 0.25, 0.6, 1.05, 1.5, 2.2]) {
      assertAllFinite(ceremonyPose(c.id, t));
    }
  }

  // 1. Snap: camera prop, head tilt, shutter flash at ~1.08s
  const snapIdle = ceremonyPose('snap', 0.2);
  const snapFlash = ceremonyPose('snap', 1.08);
  assert.equal(snapIdle.prop?.kind, 'camera');
  assert.equal(snapIdle.prop?.flash, false);
  assert.equal(snapFlash.prop?.flash, true);
  assert.ok(Math.abs(snapIdle.headRoll) > 0.15);
  assert.ok(snapIdle.leftArm.pitch > 1.2 && snapIdle.rightArm.pitch > 1.2);

  // 2. Hakari: rhythmic sway & knee bounce
  const hakariA = ceremonyPose('hakari', 0.23);
  const hakariB = ceremonyPose('hakari', 0.69);
  assert.notEqual(Math.sign(hakariA.swayX), Math.sign(hakariB.swayX));
  assert.ok(hakariA.hipDrop > 0.2 && hakariA.leftLeg.shin < 0);

  // 3. Cold: crossed arms & rapid shiver
  const coldA = ceremonyPose('cold', 0.05);
  const coldB = ceremonyPose('cold', 0.16);
  assert.ok(coldA.leftArm.dx > 0.15 && coldA.rightArm.dx < -0.15);
  assert.ok(coldA.leftArm.roll > 0.3 && coldA.rightArm.roll < -0.3);
  assert.notEqual(coldA.swayX, coldB.swayX);

  // 4. Siu: windup -> mid-air jump + 180 spin -> wide arm/leg spread
  const siuAir = ceremonyPose('siu', 0.70);
  const siuLand = ceremonyPose('siu', 1.40);
  assert.ok(siuAir.jumpY > 0.8);
  assert.ok(siuAir.spinYaw > 0.5 && siuAir.spinYaw < Math.PI);
  assert.ok(Math.abs(siuLand.spinYaw - Math.PI) < 1e-6);
  assert.ok(siuLand.leftArm.roll < -0.4 && siuLand.rightArm.roll > 0.4);
  assert.ok(siuLand.leftLeg.roll < -0.2 && siuLand.rightLeg.roll > 0.2);

  // 5. Take The L: forehead hand + belly hand + hop + alternating leg kick
  const lLeft = ceremonyPose('take-the-l', 0.11);
  const lRight = ceremonyPose('take-the-l', 0.33);
  assert.ok(lLeft.rightArm.pitch > 2.2 && lLeft.leftArm.dx > 0.1);
  assert.ok(lLeft.jumpY > 0.1);
  assert.ok(lLeft.leftLeg.thigh > lRight.leftLeg.thigh);
  assert.ok(lRight.rightLeg.thigh > lLeft.rightLeg.thigh);
});

test('TowerCore emote works on safe zones, switches to 3rd person, and cancels on move or jump', () => {
  const g = new TowerCore(DEMO, {cameraMode: 'first'});
  g.start(0);

  // Allowed on start pad.
  assert.equal(canPlayEmoteAt(g), true);
  assert.equal(g.startEmote('hakari'), true);
  assert.equal(g.cameraMode, 'first');
  let cam = g.camera;
  assert.equal(cam.showAvatar, true);
  assert.equal(cam.ceremony?.id, 'hakari');

  // Movement cancels emote and returns to 1st person.
  g.tick(STEP, {forward: 1});
  assert.equal(g.emote, null);
  assert.equal(g.camera.showAvatar, false);
  assert.equal(g.camera.ceremony, null);

  // Re-start and cancel via jump.
  g.player.vx = g.player.vz = 0;
  assert.equal(g.startEmote('snap'), true);
  assert.ok(g.emote);
  g.jump();
  assert.equal(g.emote, null);

  // Disallowed while airborne or standing on an obstacle pad.
  g.tick(0.15);
  assert.equal(g.startEmote('snap'), false);
  stand(g, g.stage.pads[1]);
  assert.equal(canPlayEmoteAt(g), false);
  assert.equal(g.startEmote('snap'), false);

  // Allowed on plaza when question UI is hidden.
  stand(g, g.stage.plaza);
  g.hideQuestion();
  assert.equal(canPlayEmoteAt(g), true);
  assert.equal(g.startEmote('cold'), true);

  // Allowed on summit after winning, with tickEmote advancing pose smoothly.
  const win = new TowerCore({...DEMO, questions: [DEMO.questions[0]]}, {cameraMode: 'first'});
  win.start(0);
  win.solved.add(0);
  stand(win, win.stage.summit);
  assert.equal(win.status, 'won');
  assert.equal(win.startEmote('siu'), true);
  win.tickEmote(0.7);
  assert.ok(win.camera.ceremony.jumpY > 0.7);
});

test('SoftwareView and TowerScene render ceremony poses cleanly across frames', () => {
  const g = new TowerCore(DEMO);
  g.start(0);
  const scene = new TowerScene();
  const view = new SoftwareView({
    getContext: () => ({
      createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}),
      putImageData() {}
    })
  });
  view.resize(240, 150);

  assert.ok(g.startEmote('take-the-l'));
  g.tick(0.11);
  scene.prepare(DEMO, g, 0);
  scene.animate(g.worldTime, g, g.camera, 1.6);
  view.draw(scene, viewFor(DEMO, g, 240, 150, g.worldTime));
  const frameA = view.pixels.slice();

  g.tick(0.22);
  scene.animate(g.worldTime, g, g.camera, 1.6);
  view.draw(scene, viewFor(DEMO, g, 240, 150, g.worldTime));
  assert.notDeepEqual(view.pixels, frameA);
});
