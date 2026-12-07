import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  HELL_COURSE_ID,
  HELL_DISTRICTS,
  HELL_FLOOR_CONFIGS,
  HELL_ZONES,
  hellAbilityPolicy,
  hellFloorConfig,
  isHellCourse
} from '../docs/hell-config.js';
import {BUILT_IN_COURSES, DIFFICULTY_META, buildHellQuestions, prepareCourseForRun} from '../docs/courses.js';
import {TowerCore, DOUBLE_JUMP_COOLDOWN} from '../docs/core.js';
import {Atmosphere} from '../docs/atmosphere.js';
import {viewFor} from '../docs/renderer.js';

const hellCourse = BUILT_IN_COURSES[3];

test('HELL_FLOOR_CONFIGS defines all 20 floors, zones, width scales, checkpoints, traps, and ability rules', () => {
  assert.equal(hellCourse.id, HELL_COURSE_ID);
  assert.equal(DIFFICULTY_META.hell.id, HELL_COURSE_ID);
  assert.equal(isHellCourse(hellCourse), true);
  assert.equal(isHellCourse(BUILT_IN_COURSES[2]), false);

  assert.equal(HELL_FLOOR_CONFIGS.length, 20);
  assert.equal(HELL_ZONES.length, 4);
  assert.deepEqual(
    HELL_FLOOR_CONFIGS.filter(c => c.checkpoint).map(c => c.floorNumber),
    [5, 12]
  );

  assert.equal(hellFloorConfig(0).district, HELL_DISTRICTS[0]);
  assert.equal(hellFloorConfig(0).widthScale, 0.80);
  assert.equal(hellFloorConfig(0).abilityRule, 'normal');

  assert.equal(hellFloorConfig(5).district, HELL_DISTRICTS[1]);
  assert.equal(hellFloorConfig(5).widthScale, 0.75);
  assert.equal(hellFloorConfig(5).abilityRule, 'cooldown_1_5x');
  assert.equal(hellFloorConfig(9).trapFallToFloor, 5);

  assert.equal(hellFloorConfig(10).district, HELL_DISTRICTS[2]);
  assert.equal(hellFloorConfig(10).widthScale, 0.75);
  assert.equal(hellFloorConfig(10).abilityRule, 'once_per_floor');
  assert.equal(hellFloorConfig(14).trapFallToFloor, 11);

  assert.equal(hellFloorConfig(15).district, HELL_DISTRICTS[3]);
  assert.equal(hellFloorConfig(15).widthScale, 0.70);
  assert.equal(hellFloorConfig(15).abilityRule, 'sealed');
  assert.deepEqual(
    [...hellFloorConfig(19).platformGimmicks, ...hellFloorConfig(19).hazardGimmicks],
    ['collapse', 'poison', 'beam_laser', 'projectile_vertical']
  );

  assert.equal(hellAbilityPolicy(4, 0).cooldownMult, 1);
  assert.equal(hellAbilityPolicy(5, 0).cooldownMult, 1.5);
  assert.equal(hellAbilityPolicy(10, 0).maxUsesPerFloor, 1);
  assert.equal(hellAbilityPolicy(15, 0).allowed, false);
  assert.equal(hellAbilityPolicy(10, 1).pushScale, 0.70);
  assert.equal(hellAbilityPolicy(10, 2).projectileNullifyPerFloor, 1);
  assert.equal(hellAbilityPolicy(16, 2).fakePreviewSeconds, 1.0);
});

test('Hell mode checkpoints appear only on floors 5 and 12 in normal mode and 0 in challenge mode', () => {
  const normalHell = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  assert.deepEqual(
    normalHell.stages.filter(st => st.flag).map(st => st.floor + 1),
    [5, 12]
  );

  const challengeHell = new TowerCore(hellCourse, {mode: 'challenge', character: 0});
  assert.equal(challengeHell.stages.some(st => st.flag), false);

  const q = buildHellQuestions();
  assert.equal(q.length, 20);
  assert.equal(prepareCourseForRun(hellCourse).questions.length, 20);
});

test('Hell mode enforces Mint cooldown/per-floor/seal rules, Coral passive 50%, and Lilac splits', () => {
  // Mint (character 0)
  const mint = new TowerCore(hellCourse, {mode: 'normal', character: 0});
  mint.start();
  // Floors 6-10: 1.5x cooldown
  mint.spawnAt(5);
  mint.jump();
  mint.tick(0.24);
  assert.equal(mint.useAbility(), true);
  assert.ok(mint.doubleJumpCooldown > DOUBLE_JUMP_COOLDOWN * 1.5 - 0.15);

  // Floors 11-15: once per floor
  mint.spawnAt(10);
  mint.doubleJumpReadyAt = 0;
  mint.jump();
  mint.tick(0.24);
  assert.equal(mint.useAbility(), true);
  mint.land(mint.stage.start);
  mint.doubleJumpReadyAt = 0;
  mint.jump();
  mint.tick(0.24);
  assert.equal(mint.useAbility(), false);
  assert.equal(mint.mintFloorRemaining, 0);

  // Floors 16-20: sealed
  mint.spawnAt(15);
  mint.doubleJumpReadyAt = 0;
  mint.jump();
  mint.tick(0.24);
  assert.equal(mint.useAbility(), false);

  // Coral (character 1): passive 50% grip, active disabled
  const coral = new TowerCore(hellCourse, {mode: 'normal', character: 1});
  coral.start();
  assert.equal(coral.useAbility(), false);
  assert.equal(coral.gripPassive, true);
  assert.equal(coral.gripPushScale, 0.70);

  // Lilac (character 2): projectile shield on 1-15, fall shield disabled, 1s fake preview on 16-20
  const lilac = new TowerCore(hellCourse, {mode: 'normal', character: 2});
  lilac.start();
  lilac.shieldAnchor = lilac.stage.start;
  assert.equal(lilac.useShield(), false);
  assert.equal(lilac.consumeProjectileShield(), true);
  assert.equal(lilac.consumeProjectileShield(), false);

  lilac.spawnAt(16);
  assert.equal(lilac.useAbility(), true);
  assert.ok(lilac.hellFakePreviewUntil > lilac.worldTime);
  assert.equal(lilac.useAbility(), false);
});

test('Atmosphere renders Hell crimson sunset/midnight gradient when view.theme === hell', () => {
  const ops = [];
  const gradStops = [];
  const ctx = {
    imageSmoothingEnabled: true,
    globalAlpha: 1,
    fillStyle: '',
    createLinearGradient: () => ({
      addColorStop: (offset, color) => gradStops.push([offset, color])
    }),
    fillRect: (...args) => ops.push(['fillRect', ...args]),
    drawImage: (...args) => ops.push(['drawImage', ...args])
  };
  const canvas = {width: 0, height: 0, getContext: () => ctx};
  const atmo = new Atmosphere(canvas);
  atmo.resize(640, 400);

  const g = new TowerCore(hellCourse);
  const hellView = viewFor(hellCourse, g, 640, 400, 0);
  assert.equal(hellView.theme, 'hell');
  assert.equal(atmo.draw(hellView, 1.0, 1), true);
  assert.equal(gradStops.length, 3);
  assert.ok(ops.some(op => op[0] === 'fillRect'));
  assert.ok(hellView.horizon[0] > hellView.horizon[2], 'crimson horizon expected');

  const easyView = viewFor(BUILT_IN_COURSES[0], null, 640, 400, 0);
  assert.equal(easyView.theme, 'default');
});
