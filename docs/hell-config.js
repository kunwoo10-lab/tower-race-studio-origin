export const HELL_COURSE_ID = 'allstar-hell-20';

export const HELL_DISTRICTS = [
  '인내의 숲 입구',
  '끈기의 숲',
  '지하철 공사장',
  '자쿰 폐광'
];

export const HELL_ZONES = Object.freeze([
  ['#9b5b49', '#4a2b31', '#ffcfad'],
  ['#6a4966', '#33243f', '#f0c4ff'],
  ['#5b626c', '#2c313b', '#ffe09e'],
  ['#80342f', '#36161d', '#ffb48a']
]);

function floorEntry(floor, band, widthScale, abilityRule, platformGimmicks, hazardGimmicks, checkpoint = false, trapFallToFloor = null) {
  return Object.freeze({
    floor,
    floorNumber: floor + 1,
    band,
    district: HELL_DISTRICTS[band],
    widthScale,
    abilityRule,
    platformGimmicks: Object.freeze(platformGimmicks),
    hazardGimmicks: Object.freeze(hazardGimmicks),
    checkpoint,
    trapFallToFloor
  });
}

export const HELL_FLOOR_CONFIGS = Object.freeze([
  // 1~5층: 인내의 숲 입구 (발판 폭 80% / 특성 정상)
  floorEntry(0, 0, 0.80, 'normal', ['narrow'], ['projectile_slow']),
  floorEntry(1, 0, 0.80, 'normal', ['collapse'], ['projectile_slow']),
  floorEntry(2, 0, 0.80, 'normal', ['moving', 'narrow'], []),
  floorEntry(3, 0, 0.80, 'normal', ['fake', 'collapse'], []),
  floorEntry(4, 0, 0.80, 'normal', ['conveyor'], ['projectile_slow'], true),

  // 6~10층: 끈기의 숲 (발판 폭 75% / 특성 쿨타임 1.5배)
  floorEntry(5, 1, 0.75, 'cooldown_1_5x', ['collapse'], ['projectile_dual']),
  floorEntry(6, 1, 0.75, 'cooldown_1_5x', ['hidden', 'moving'], []),
  floorEntry(7, 1, 0.75, 'cooldown_1_5x', ['fake'], ['beam_saw']),
  floorEntry(8, 1, 0.75, 'cooldown_1_5x', ['moving'], ['electric']),
  floorEntry(9, 1, 0.75, 'cooldown_1_5x', [], ['projectile_cross', 'trap_hole'], false, 5),

  // 11~15층: 지하철 공사장 (발판 폭 75% / 특성 층당 1회 제한)
  floorEntry(10, 2, 0.75, 'once_per_floor', ['ice'], ['rockfall']),
  floorEntry(11, 2, 0.75, 'once_per_floor', ['narrow'], ['electric'], true),
  floorEntry(12, 2, 0.75, 'once_per_floor', ['collapse'], ['beam_laser']),
  floorEntry(13, 2, 0.75, 'once_per_floor', ['fake', 'hidden'], []),
  floorEntry(14, 2, 0.75, 'once_per_floor', ['moving'], ['projectile_cross', 'trap_hole'], false, 11),

  // 16~20층: 자쿰 폐광~정상 (발판 폭 70% / 액티브 특성 봉인)
  floorEntry(15, 3, 0.70, 'sealed', ['ice', 'conveyor'], ['rockfall']),
  floorEntry(16, 3, 0.70, 'sealed', ['collapse'], ['poison']),
  floorEntry(17, 3, 0.70, 'sealed', ['fake', 'hidden'], ['beam_laser']),
  floorEntry(18, 3, 0.70, 'sealed', ['moving'], ['rockfall', 'projectile_slow']),
  floorEntry(19, 3, 0.70, 'sealed', ['collapse'], ['poison', 'beam_laser', 'projectile_vertical'])
]);

export function isHellCourse(course) {
  return course?.id === HELL_COURSE_ID;
}

export function hellFloorConfig(floor) {
  const index = Math.max(0, Math.min(HELL_FLOOR_CONFIGS.length - 1, Math.floor(floor || 0)));
  return HELL_FLOOR_CONFIGS[index];
}

export function hellAbilityPolicy(floor, character) {
  const cfg = hellFloorConfig(floor);
  if (character === 0) {
    const rule = cfg.abilityRule;
    return {
      character: 0,
      rule,
      allowed: rule !== 'sealed',
      cooldownMult: rule === 'cooldown_1_5x' ? 1.5 : 1,
      maxUsesPerFloor: rule === 'once_per_floor' ? 1 : Infinity
    };
  }
  if (character === 1) {
    return {
      character: 1,
      rule: cfg.abilityRule,
      allowed: false,
      passiveGrip: true,
      pushScale: 0.70,
      edgeBonus: 0.075
    };
  }
  const f = cfg.floor;
  return {
    character: 2,
    rule: cfg.abilityRule,
    allowed: f >= 15,
    projectileNullifyPerFloor: f < 15 ? 1 : 0,
    fakePreviewSeconds: f >= 15 ? 1.0 : 0,
    fallShieldAllowed: false,
    quizHintAllowed: f < 15
  };
}
