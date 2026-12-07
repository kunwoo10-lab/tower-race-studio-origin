import {clamp} from './world.js';
import {DIFFICULTY_META} from './courses.js';

export const DEFAULT_CEREMONY = 'snap';

export const CEREMONIES = [
  {
    id: 'snap',
    name: '찰칵',
    unlockCourseId: null,
    unlockLabel: '기본 해금',
    summary: '양팔을 들어 카메라를 잡고 고개를 기울이며 찰칵!'
  },
  {
    id: 'hakari',
    name: '하카리 댄스',
    unlockCourseId: DIFFICULTY_META.easy.id,
    unlockLabel: '이지 7층 클리어',
    summary: '양팔을 좌우로 흔들며 무릎과 몸통을 신나게 튕기는 춤'
  },
  {
    id: 'cold',
    name: '콜드(추워)',
    unlockCourseId: DIFFICULTY_META.normal.id,
    unlockLabel: '노말 13층 클리어',
    summary: '양팔을 교차해 어깨를 문지르며 몸을 떠는 쿨한 포즈'
  },
  {
    id: 'siu',
    name: '호우 (Siuuuu)',
    unlockCourseId: DIFFICULTY_META.hard.id,
    unlockLabel: '하드 20층 클리어',
    summary: '점프해 공중에서 180도 회전 후 양팔을 아래로 쫙 뻗는 세리머니'
  },
  {
    id: 'take-the-l',
    name: 'L을 가져가',
    unlockCourseId: DIFFICULTY_META.hard.id,
    unlockLabel: '하드 20층 클리어',
    summary: '한 손은 배 앞, 다른 손은 이마 위로 올리고 양다리를 번갈아 차며 깡총!'
  }
];

const BY_ID = new Map(CEREMONIES.map(c => [c.id, c]));
const smoothstep = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

export function getCeremony(id) {
  return BY_ID.get(id) || CEREMONIES[0];
}

export function normalizeUnlocked(list) {
  const valid = new Set(Array.isArray(list) ? list.filter(id => BY_ID.has(id)) : []);
  valid.add(DEFAULT_CEREMONY);
  return CEREMONIES.filter(c => valid.has(c.id)).map(c => c.id);
}

export function isCeremonyUnlocked(id, unlocked) {
  return normalizeUnlocked(unlocked).includes(id);
}

export function normalizeCeremony(id, unlocked) {
  const allowed = normalizeUnlocked(unlocked);
  return allowed.includes(id) ? id : DEFAULT_CEREMONY;
}

export function unlockForCourse(courseId, currentUnlocked = []) {
  const existing = new Set(normalizeUnlocked(currentUnlocked));
  const newlyUnlocked = [];
  for (const c of CEREMONIES) {
    if (c.unlockCourseId && c.unlockCourseId === courseId && !existing.has(c.id)) {
      existing.add(c.id);
      newlyUnlocked.push(c);
    }
  }
  return {
    unlocked: CEREMONIES.filter(c => existing.has(c.id)).map(c => c.id),
    newlyUnlocked
  };
}

export function canPlayEmoteAt(game) {
  if (!game) return false;
  if (game.status === 'won') return true;
  return game.status === 'playing' && !!game.player?.grounded &&
    ['start', 'plaza', 'summit'].includes(game.player.support?.kind);
}

export function ceremonyPose(id, time = 0) {
  const t = Math.max(0, Number.isFinite(time) ? time : 0);
  const pose = {
    id: getCeremony(id).id,
    jumpY: 0,
    spinYaw: 0,
    swayX: 0,
    bodyTilt: 0,
    bodyRoll: 0,
    hipDrop: 0,
    headYaw: 0,
    headTilt: 0,
    headRoll: 0,
    leftArm: { pitch: 0, roll: 0, yaw: 0, dx: 0, dy: 0, dz: 0 },
    rightArm: { pitch: 0, roll: 0, yaw: 0, dx: 0, dy: 0, dz: 0 },
    leftLeg: { thigh: 0, shin: 0, roll: 0, dx: 0 },
    rightLeg: { thigh: 0, shin: 0, roll: 0, dx: 0 },
    prop: null
  };

  if (pose.id === 'snap') {
    const p = t % 2.4;
    const press = p >= 0.95 && p <= 1.25 ? Math.sin(((p - 0.95) / 0.30) * Math.PI) : 0;
    const flash = p >= 1.02 && p <= 1.18;
    const breathe = Math.sin(t * 2.6);
    pose.hipDrop = 0.06 + 0.02 * breathe;
    pose.bodyTilt = 0.04;
    pose.headRoll = 0.24 + 0.03 * Math.sin(t * 1.9);
    pose.headTilt = 0.06;
    pose.leftArm = { pitch: 1.68, roll: 0.42, yaw: -0.25, dx: 0.14, dy: 0.06, dz: -0.10 };
    pose.rightArm = { pitch: 1.68 - 0.14 * press, roll: -0.42, yaw: 0.25, dx: -0.14, dy: 0.06 - 0.04 * press, dz: -0.10 };
    pose.leftLeg = { thigh: 0.10, shin: -0.12, roll: -0.06, dx: -0.02 };
    pose.rightLeg = { thigh: -0.06, shin: 0.04, roll: 0.06, dx: 0.02 };
    pose.prop = { kind: 'camera', flash };
    return pose;
  }

  if (pose.id === 'hakari') {
    const beat = t * 6.8;
    const swing = Math.sin(beat);
    const bounce = Math.abs(Math.sin(beat));
    const doubleBounce = Math.abs(Math.sin(beat * 2));
    pose.jumpY = 0.09 * Math.max(0, Math.sin(beat * 2));
    pose.swayX = 0.14 * swing;
    pose.hipDrop = 0.28 + 0.26 * bounce;
    pose.bodyTilt = 0.12 + 0.08 * doubleBounce;
    pose.bodyRoll = 0.16 * swing;
    pose.headRoll = -0.18 * swing;
    pose.headTilt = -0.08 + 0.12 * doubleBounce;
    pose.leftArm = {
      pitch: 1.05 + 0.65 * swing,
      roll: -0.35 + 0.55 * swing,
      yaw: 0.25 * swing,
      dx: 0,
      dy: 0.04 * doubleBounce,
      dz: 0
    };
    pose.rightArm = {
      pitch: 1.05 - 0.65 * swing,
      roll: 0.35 + 0.55 * swing,
      yaw: 0.25 * swing,
      dx: 0,
      dy: 0.04 * doubleBounce,
      dz: 0
    };
    pose.leftLeg = { thigh: 0.42 * bounce + 0.16 * swing, shin: -0.68 * bounce, roll: -0.12, dx: -0.04 };
    pose.rightLeg = { thigh: 0.42 * bounce - 0.16 * swing, shin: -0.68 * bounce, roll: 0.12, dx: 0.04 };
    return pose;
  }

  if (pose.id === 'cold') {
    const shiver = Math.sin(t * 28);
    const rub = Math.sin(t * 9.0);
    pose.swayX = 0.025 * shiver;
    pose.hipDrop = 0.16;
    pose.bodyTilt = 0.14;
    pose.bodyRoll = 0.04 * Math.sin(t * 24);
    pose.headYaw = 0.07 * Math.sin(t * 22);
    pose.headTilt = -0.12;
    pose.headRoll = 0.06 * shiver;
    pose.leftArm = { pitch: 1.15, roll: 0.55, yaw: -0.35, dx: 0.26, dy: 0.05 * rub, dz: -0.10 };
    pose.rightArm = { pitch: 1.15, roll: -0.55, yaw: 0.35, dx: -0.26, dy: -0.05 * rub, dz: -0.10 };
    pose.leftLeg = { thigh: 0.16, shin: -0.22, roll: 0.04, dx: 0.03 };
    pose.rightLeg = { thigh: 0.16, shin: -0.22, roll: -0.04, dx: -0.03 };
    return pose;
  }

  if (pose.id === 'siu') {
    const p = t % 3.0;
    if (p < 0.35) {
      const u = smoothstep(p / 0.35);
      pose.hipDrop = 0.55 * u;
      pose.bodyTilt = 0.22 * u;
      pose.leftArm = { pitch: -0.55 * u, roll: -0.15 * u, yaw: 0, dx: 0, dy: 0, dz: 0 };
      pose.rightArm = { pitch: -0.55 * u, roll: 0.15 * u, yaw: 0, dx: 0, dy: 0, dz: 0 };
      pose.leftLeg = { thigh: 0.65 * u, shin: -0.95 * u, roll: 0, dx: 0 };
      pose.rightLeg = { thigh: 0.65 * u, shin: -0.95 * u, roll: 0, dx: 0 };
    } else if (p < 1.05) {
      const u = (p - 0.35) / 0.70;
      const arc = 4 * u * (1 - u);
      pose.jumpY = 1.05 * arc;
      pose.spinYaw = Math.PI * smoothstep(u);
      pose.hipDrop = 0.12 * arc;
      pose.bodyTilt = -0.10 * arc;
      pose.headTilt = 0.14 * arc;
      pose.leftArm = { pitch: 2.15 * arc - 0.22 * smoothstep(u), roll: -0.45, yaw: 0, dx: 0, dy: 0, dz: 0 };
      pose.rightArm = { pitch: 2.15 * arc - 0.22 * smoothstep(u), roll: 0.45, yaw: 0, dx: 0, dy: 0, dz: 0 };
      pose.leftLeg = { thigh: 0.40 * arc, shin: -0.65 * arc, roll: -0.20 * smoothstep(u), dx: -0.08 * smoothstep(u) };
      pose.rightLeg = { thigh: -0.18 * arc, shin: -0.35 * arc, roll: 0.20 * smoothstep(u), dx: 0.08 * smoothstep(u) };
    } else if (p < 2.65) {
      const u = smoothstep(Math.min(1, (p - 1.05) / 0.20));
      pose.spinYaw = Math.PI;
      pose.hipDrop = 0.48 - 0.14 * u;
      pose.bodyTilt = -0.14;
      pose.headTilt = 0.16;
      pose.leftArm = { pitch: -0.22, roll: -0.62, yaw: 0, dx: -0.10, dy: 0, dz: 0 };
      pose.rightArm = { pitch: -0.22, roll: 0.62, yaw: 0, dx: 0.10, dy: 0, dz: 0 };
      pose.leftLeg = { thigh: 0.25, shin: -0.28, roll: -0.34, dx: -0.16 };
      pose.rightLeg = { thigh: 0.25, shin: -0.28, roll: 0.34, dx: 0.16 };
    } else {
      const u = smoothstep((p - 2.65) / 0.35);
      const hold = 1 - u;
      pose.spinYaw = Math.PI * (1 + u);
      pose.hipDrop = 0.34 * hold;
      pose.bodyTilt = -0.14 * hold;
      pose.headTilt = 0.16 * hold;
      pose.leftArm = { pitch: -0.22 * hold, roll: -0.62 * hold, yaw: 0, dx: -0.10 * hold, dy: 0, dz: 0 };
      pose.rightArm = { pitch: -0.22 * hold, roll: 0.62 * hold, yaw: 0, dx: 0.10 * hold, dy: 0, dz: 0 };
      pose.leftLeg = { thigh: 0.25 * hold, shin: -0.28 * hold, roll: -0.34 * hold, dx: -0.16 * hold };
      pose.rightLeg = { thigh: 0.25 * hold, shin: -0.28 * hold, roll: 0.34 * hold, dx: 0.16 * hold };
    }
    return pose;
  }

  // take-the-l
  const step = t * 4.6;
  const beatIdx = Math.floor(step) % 2;
  const frac = step - Math.floor(step);
  const kickAmp = Math.sin(frac * Math.PI);
  const kickSide = beatIdx === 0 ? -1 : 1;
  pose.jumpY = 0.24 * kickAmp;
  pose.swayX = -kickSide * 0.08 * kickAmp;
  pose.hipDrop = 0.10 * (1 - kickAmp);
  pose.bodyRoll = -kickSide * 0.16 * kickAmp;
  pose.headRoll = kickSide * 0.14 * kickAmp;
  pose.headTilt = 0.06;
  pose.leftArm = {
    pitch: 0.95,
    roll: 0.48,
    yaw: -0.25,
    dx: 0.20,
    dy: -0.05,
    dz: -0.06
  };
  pose.rightArm = {
    pitch: 2.65,
    roll: -0.25,
    yaw: 0.15,
    dx: -0.16,
    dy: 0.18 + 0.03 * kickAmp,
    dz: -0.06
  };
  if (kickSide === -1) {
    pose.leftLeg = { thigh: 1.05 * kickAmp, shin: 0.35 * kickAmp, roll: -0.32 * kickAmp, dx: -0.10 * kickAmp };
    pose.rightLeg = { thigh: 0.12 * (1 - kickAmp), shin: -0.20 * (1 - kickAmp), roll: 0.05, dx: 0.02 };
  } else {
    pose.leftLeg = { thigh: 0.12 * (1 - kickAmp), shin: -0.20 * (1 - kickAmp), roll: -0.05, dx: -0.02 };
    pose.rightLeg = { thigh: 1.05 * kickAmp, shin: 0.35 * kickAmp, roll: 0.32 * kickAmp, dx: 0.10 * kickAmp };
  }
  return pose;
}
