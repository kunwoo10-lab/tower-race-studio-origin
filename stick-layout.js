import {clamp} from './world.js';

// The stick's bounding box stays inside the viewport and clear of action buttons.
// A closest legal point must be on the requested coordinates or an exclusion edge.
export function nearestCenter(point, width, height, radius, reserved = []) {
  const pad = radius + 5;
  const minX = Math.min(width / 2, pad), minY = Math.min(height / 2, pad);
  const maxX = width - minX, maxY = height - minY;
  const x = clamp(point.x, minX, maxX), y = clamp(point.y, minY, maxY);
  const rects = reserved.map(r => ({
    left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad
  }));
  const xs = [x, minX, maxX], ys = [y, minY, maxY];
  for (const r of rects) {
    xs.push(clamp(r.left, minX, maxX), clamp(r.right, minX, maxX));
    ys.push(clamp(r.top, minY, maxY), clamp(r.bottom, minY, maxY));
  }
  let best = {x, y}, distance = Infinity;
  for (const cx of xs) for (const cy of ys) {
    const d = (cx - x) ** 2 + (cy - y) ** 2;
    if (d >= distance || rects.some(r => cx > r.left && cx < r.right && cy > r.top && cy < r.bottom)) continue;
    best = {x: cx, y: cy};
    distance = d;
  }
  return best;
}

export function positionStick(element, center, radius) {
  element.style.left = (center.x - radius) + 'px';
  element.style.top = (center.y - radius) + 'px';
  element.style.bottom = 'auto';
}

export function clearStickPosition(element) {
  element.style.left = '';
  element.style.top = '';
  element.style.bottom = '';
}

export class StickLayout {
  constructor(pad, settings, reserved) {
    this.pad = pad;
    this.settings = settings;
    this.reserved = reserved;
  }
  measure() {
    clearStickPosition(this.pad);
    const r = this.pad.getBoundingClientRect();
    this.radius = r.width / 2;
    this.home = {x: r.left + this.radius, y: r.top + this.radius};
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // Reserve the question shortcuts even before the first quiz is opened.
    this.pad.ownerDocument?.body.classList.add('measuring-stick');
    this.exclusions = this.reserved().filter(el => el && el.getBoundingClientRect().width)
      .map(el => el.getBoundingClientRect());
    this.pad.ownerDocument?.body.classList.remove('measuring-stick');
    this.restore();
  }
  fit(point) {
    return nearestCenter(point, this.width, this.height, this.radius, this.exclusions);
  }
  normalized(point) {
    return {x: point.x / this.width, y: point.y / this.height};
  }
  storedCenter() {
    const pos = this.settings.stickPosition;
    return this.fit(pos ? {x: pos.x * this.width, y: pos.y * this.height} : this.home);
  }
  restore() {
    if (this.settings.stickMode === 'fixed' && this.radius) {
      positionStick(this.pad, this.storedCenter(), this.radius);
    } else clearStickPosition(this.pad);
  }
  touchCenter(x, y) {
    if (this.settings.stickMode === 'fixed') return;
    const r = this.pad.getBoundingClientRect();
    if (Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) > r.width * .66) {
      positionStick(this.pad, {x, y}, r.width / 2);
    }
  }
}
