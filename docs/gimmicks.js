import {hazardState, rayBox, solidAt} from './world.js';

export const GIMMICK_META = [
  {file: 'portal_doraemon.png', name: '도라에몽', gimmick: 'portal'},
  {file: 'portal_anywhere_door.png', name: '어디로든 문', gimmick: 'portal'},
  {file: 'updraft_takecopter.png', name: '대나무 헬리콥터', gimmick: 'updraft'},
  {file: 'speed_nyancat.png', name: '냥캣', gimmick: 'speedBoost'},
  {file: 'rotor_maxwell.png', name: '맥스웰 고양이', gimmick: 'rotor'},
  {file: 'jump_popcat.png', name: '팝캣', gimmick: 'jumpBoost'},
  {file: 'ram_shinchan.png', name: '짱구', gimmick: 'ram / piston'},
  {file: 'speed_pikachu.png', name: '피카츄', gimmick: 'speedBoost'},
  {file: 'wind_kirby.png', name: '커비', gimmick: 'wind'},
  {file: 'crumble_creeper.png', name: '크리퍼', gimmick: 'fade'}
];

export const GIMMICK_FILES = GIMMICK_META.map(item => item.file);

const NON_OCCLUDERS = new Set(['rail', 'post', 'flagpole']);
const DEFAULT_SOLVED = new Set();

export function spriteForMechanic(kind, floor = 0) {
  switch (kind) {
    case 'jumpBoost':
      return 'jump_popcat.png';
    case 'speedBoost':
      return Math.abs(floor) % 2 === 0 ? 'speed_nyancat.png' : 'speed_pikachu.png';
    case 'fade':
    case 'crumble':
      return 'crumble_creeper.png';
    case 'rotor':
      return 'rotor_maxwell.png';
    case 'piston':
    case 'ram':
      return 'ram_shinchan.png';
    case 'wind':
      return 'wind_kirby.png';
    case 'updraft':
      return 'updraft_takecopter.png';
    case 'exit':
    case 'portal':
      return 'portal_anywhere_door.png';
    case 'flag':
    case 'checkpoint':
    case 'summit':
      return 'portal_doraemon.png';
    default:
      return null;
  }
}

function appendBoxBillboard(b, st, t, solved, out, state) {
  const f = st.floor;
  switch (b.kind) {
    case 'jumpBoost': {
      const hop = Math.abs(Math.sin(t * 2.8 + f * 0.7)) * 0.18;
      out.push({file: 'jump_popcat.png', x: b.x, y: b.y + 0.72 + hop, z: b.z, size: 0.86, floor: f, host: b});
      break;
    }
    case 'speedBoost': {
      const bob = Math.sin(t * 3.6 + f + (b.index || 0)) * 0.08;
      out.push({
        file: spriteForMechanic('speedBoost', f),
        x: b.x, y: b.y + 0.68 + bob, z: b.z, size: 0.84, floor: f, host: b
      });
      break;
    }
    case 'fade':
    case 'crumble': {
      if (t >= b.hiddenAt && t < b.backAt) return;
      const warn = b.hiddenAt > t && b.hiddenAt - t <= 1;
      const shake = warn ? Math.sin(t * 34) * 0.07 : 0;
      const pulse = warn ? 1 + 0.14 * Math.sin(t * 24) : 1;
      out.push({
        file: 'crumble_creeper.png',
        x: b.x + shake, y: b.y + 0.72, z: b.z, size: 0.82 * pulse, floor: f, host: b
      });
      break;
    }
    case 'rotor': {
      const bob = Math.sin(t * 2.6 + f) * 0.07;
      out.push({file: 'rotor_maxwell.png', x: b.x, y: b.y + 0.76 + bob, z: b.z, size: 0.90, floor: f, host: b});
      break;
    }
    case 'piston':
    case 'ram': {
      const h = hazardState(b, t, state);
      const cx = b.east ? b.x : b.x + h.offset;
      const cz = b.east ? b.z + h.offset : b.z;
      const bob = Math.sin(t * 5 + f) * 0.04;
      out.push({file: 'ram_shinchan.png', x: cx, y: b.y + 1.24 + bob, z: cz, size: 0.82, floor: f, host: b});
      break;
    }
    case 'wind': {
      const h = hazardState(b, t, state);
      const poleOffset = -Math.min(1.03, (b.east ? b.hz : b.hx) - 0.10);
      const wx = b.east ? b.x : b.x + poleOffset;
      const wz = b.east ? b.z + poleOffset : b.z;
      const bob = Math.sin(t * 2.5 + f) * 0.07;
      const inhale = h.warning && !h.active;
      const jitter = inhale ? Math.sin(t * 28) * 0.06 : 0;
      const size = h.active ? 0.96 : inhale ? 0.90 + 0.05 * Math.sin(t * 18) : 0.84;
      out.push({
        file: 'wind_kirby.png',
        x: wx + jitter, y: b.y + 1.34 + bob, z: wz, size, floor: f, host: b
      });
      break;
    }
    case 'updraft': {
      const bob = Math.sin(t * 3.0 + f) * 0.18;
      out.push({file: 'updraft_takecopter.png', x: b.x, y: b.y + 1.48 + bob, z: b.z, size: 0.92, floor: f, host: b});
      break;
    }
    case 'exit': {
      if (st.exits[0] === b && solved.has(f)) {
        const bob = Math.sin(t * 2.2) * 0.06;
        out.push({file: 'portal_anywhere_door.png', x: b.x, y: b.y + 0.96 + bob, z: b.z, size: 1.05, floor: f, host: b});
      }
      break;
    }
    case 'start': {
      if (st.flag) {
        const bob = Math.sin(t * 2.1 + f) * 0.06;
        out.push({
          file: 'portal_doraemon.png',
          x: b.x - b.hx + 1.10, y: b.y + 0.84 + bob, z: b.z + b.hz - 0.55, size: 0.86, floor: f, host: b
        });
      }
      break;
    }
    case 'summit': {
      if (solved.has(f)) {
        const bob = Math.sin(t * 2.4) * 0.08;
        out.push({file: 'portal_doraemon.png', x: b.x, y: b.y + 1.10 + bob, z: b.z - 1.1, size: 1.05, floor: f, host: b});
      }
      break;
    }
  }
}

export function collectBillboards(stages, currentFloor, t, solved = DEFAULT_SOLVED, out = [], state = {}) {
  out.length = 0;
  if (!stages?.length) return out;
  const lo = Math.max(0, currentFloor - 1);
  const hi = Math.min(stages.length - 1, currentFloor + 1);
  for (let f = lo; f <= hi; f++) {
    const st = stages[f];
    for (const b of st.pads) appendBoxBillboard(b, st, t, solved, out, state);
    for (const b of st.extras) appendBoxBillboard(b, st, t, solved, out, state);
    for (const b of st.exits) appendBoxBillboard(b, st, t, solved, out, state);
    if (st.summit) appendBoxBillboard(st.summit, st, t, solved, out, state);
  }
  return out;
}

function isOccluded(stages, floor, item, eye, dx, dy, dz, dist, solved, time) {
  const lo = Math.max(0, floor - 1);
  const hi = Math.min(stages.length - 1, floor + 1);
  const limit = dist - 0.35;
  if (limit <= 0) return false;
  for (let f = lo; f <= hi; f++) {
    for (const b of stages[f].solids) {
      if (b === item.host || NON_OCCLUDERS.has(b.kind)) continue;
      if (!solidAt(b, time, solved)) continue;
      if (rayBox(b, eye, dx, dy, dz, dist) < limit) return true;
    }
  }
  return false;
}

export class GimmickSprites {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 1;
    this.h = 1;
    this.images = new Map();
    this.items = [];
    this.screenItems = [];
    this.state = {};
    this.hadItems = false;
    this.ready = this.preloadAll();
  }

  preloadAll() {
    if (typeof Image === 'undefined') return Promise.resolve([]);
    return Promise.all(GIMMICK_FILES.map(file => new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.images.set(file, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = new URL('./assets/gimmicks/' + file, import.meta.url).href;
    })));
  }

  resize(w, h) {
    const area = Math.max(1, w * h);
    const scale = Math.min(1, Math.sqrt((640 * 400) / area));
    this.w = this.canvas.width = Math.max(1, Math.round(w * scale));
    this.h = this.canvas.height = Math.max(1, Math.round(h * scale));
    this.ctx.imageSmoothingEnabled = false;
  }

  draw(scene, view, game, time = 0) {
    const ctx = this.ctx;
    if (!game || !scene?.stages?.length) {
      if (this.hadItems) {
        ctx.clearRect(0, 0, this.w, this.h);
        this.hadItems = false;
      }
      return 0;
    }

    const stages = game.stages?.length ? game.stages : scene.stages;
    const solved = game.solved || DEFAULT_SOLVED;
    const items = collectBillboards(stages, game.floor ?? 0, time, solved, this.items, this.state);
    if (this.hadItems) ctx.clearRect(0, 0, this.w, this.h);
    if (!items.length) {
      this.hadItems = false;
      return 0;
    }

    const screenItems = this.screenItems;
    screenItems.length = 0;
    const m = view.matrix;
    const eye = view.eye;
    const tanHalfFov = Math.tan(view.fov * Math.PI / 360);

    for (const item of items) {
      const img = this.images.get(item.file);
      if (!img) continue;
      const depth = m[3] * item.x + m[7] * item.y + m[11] * item.z + m[15];
      if (depth <= 0.7 || depth > 36) continue;
      const vx = item.x - eye.x;
      const vy = item.y - eye.y;
      const vz = item.z - eye.z;
      const dist = Math.hypot(vx, vy, vz);
      if (dist < 0.75 || dist > 36) continue;
      if (isOccluded(stages, game.floor ?? 0, item, eye, vx / dist, vy / dist, vz / dist, dist, solved, time)) {
        continue;
      }
      const px = (1 + (m[0] * item.x + m[4] * item.y + m[8] * item.z + m[12]) / depth) * this.w * 0.5;
      const py = (1 - (m[1] * item.x + m[5] * item.y + m[9] * item.z + m[13]) / depth) * this.h * 0.5;
      const sizePx = item.size * this.h / (2 * tanHalfFov * depth);
      if (px + sizePx < 0 || px - sizePx > this.w || py + sizePx < 0 || py - sizePx > this.h) continue;
      let alpha = 1;
      if (dist > 26) alpha = Math.max(0, 1 - (dist - 26) / 10);
      else if (dist < 1.35) alpha = Math.max(0.05, (dist - 0.75) / 0.6);
      if (alpha <= 0.02) continue;
      screenItems.push({img, px, py, sizePx, depth, alpha});
    }

    if (!screenItems.length) {
      this.hadItems = false;
      return 0;
    }

    screenItems.sort((a, b) => b.depth - a.depth);
    ctx.imageSmoothingEnabled = false;
    for (const sprite of screenItems) {
      const drawSize = Math.max(2, Math.round(sprite.sizePx));
      const x = Math.round(sprite.px - drawSize * 0.5);
      const y = Math.round(sprite.py - drawSize * 0.5);
      ctx.globalAlpha = sprite.alpha;
      ctx.drawImage(sprite.img, x, y, drawSize, drawSize);
    }
    ctx.globalAlpha = 1;
    this.hadItems = true;
    return screenItems.length;
  }
}
