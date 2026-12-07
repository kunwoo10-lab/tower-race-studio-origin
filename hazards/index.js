import {MAX_HAZARDS_PER_FLOOR} from './pool.js';
import {createProjectileSpecs, sampleProjectile} from './projectile.js';
import {createRockfallSpec, sampleRockfall} from './rockfall.js';
import {createFloorHazardSpec, sampleFloorHazard} from './floor-hazard.js';
import {createBeamSpec, sampleBeam} from './rotating-beam.js';
import {createTrapHoleSpecs, sampleTrapHole} from './trap-hole.js';

export * from './pool.js';
export * from './projectile.js';
export * from './rockfall.js';
export * from './floor-hazard.js';
export * from './rotating-beam.js';
export * from './trap-hole.js';

/** Build all deterministic Hell hazard descriptors configured for one floor (<= 15). */
export function buildHellHazards({ floor, hellConfig, mainChain }) {
  if (!hellConfig?.hazardGimmicks?.length || !mainChain || mainChain.length < 6) return [];
  const specs = [];
  const gimmicks = hellConfig.hazardGimmicks;
  const hostAt = idx => mainChain[Math.max(1, Math.min(mainChain.length - 1, idx))];

  for (const g of gimmicks) {
    if (g === 'projectile_slow') {
      for (const [k, idx] of [2, 4].entries()) {
        specs.push(...createProjectileSpecs({ floor, host: hostAt(idx), mode: 'projectile_slow', slotOffset: k }));
      }
    } else if (g === 'projectile_dual') {
      for (const [k, idx] of [1, 3, 5].entries()) {
        specs.push(...createProjectileSpecs({ floor, host: hostAt(idx), mode: 'projectile_dual', slotOffset: k }));
      }
    } else if (g === 'projectile_cross') {
      for (const [k, idx] of [2, 4].entries()) {
        specs.push(...createProjectileSpecs({ floor, host: hostAt(idx), mode: 'projectile_cross', slotOffset: k }));
      }
    } else if (g === 'projectile_vertical') {
      for (const [k, idx] of [2, 4].entries()) {
        specs.push(...createProjectileSpecs({ floor, host: hostAt(idx), mode: 'projectile_vertical', slotOffset: k }));
      }
    } else if (g === 'rockfall') {
      const slots = gimmicks.includes('projectile_slow') ? [2, 4] : [2, 3, 4];
      for (const [k, idx] of slots.entries()) {
        specs.push(createRockfallSpec({ floor, host: hostAt(idx), index: k }));
      }
    } else if (g === 'electric' || g === 'poison') {
      const slots = gimmicks.includes('beam_laser') ? [1, 3] : [2, 3, 4];
      for (const [k, idx] of slots.entries()) {
        specs.push(createFloorHazardSpec({ floor, host: hostAt(idx), subtype: g, index: k }));
      }
    } else if (g === 'beam_saw' || g === 'beam_laser') {
      let slots = gimmicks.includes('poison') ? [3, 5] : [2, 4];
      if (!gimmicks.includes('poison') && (hostAt(2).kind === 'hellFake' || hostAt(4).kind === 'hellFake')) {
        const nonFake = mainChain.map((p, i) => (i >= 1 && p.kind !== 'hellFake' ? i : -1)).filter(i => i >= 0);
        if (nonFake.length >= 2) slots = [nonFake[nonFake.length - 2], nonFake[nonFake.length - 1]];
      }
      for (const [k, idx] of slots.entries()) {
        specs.push(createBeamSpec({ floor, host: hostAt(idx), subtype: g, index: k }));
      }
    } else if (g === 'trap_hole') {
      specs.push(...createTrapHoleSpecs({ floor, trapFallToFloor: hellConfig.trapFallToFloor, mainChain }));
    }
  }

  return specs.slice(0, MAX_HAZARDS_PER_FLOOR);
}

/** Sample all hazard descriptors on one floor into a reusable HazardPool. */
export function sampleFloorHazards(hellHazards, time, pool) {
  if (!hellHazards?.length) return;
  for (const spec of hellHazards) {
    if (spec.kind === 'hellProjectile') sampleProjectile(spec, time, pool);
    else if (spec.kind === 'hellRockfall') sampleRockfall(spec, time, pool);
    else if (spec.kind === 'hellFloorHazard') sampleFloorHazard(spec, time, pool);
    else if (spec.kind === 'hellBeam') sampleBeam(spec, time, pool);
    else if (spec.kind === 'hellTrapHole') sampleTrapHole(spec, pool);
  }
}

/** Check pooled active lethal hazards against player cylinder volume. */
export function checkHellHazardHit(pool, player, radius, bodyHeight) {
  for (let i = 0; i < pool.count; i++) {
    const item = pool.items[i];
    if (!item.lethal) continue;
    if (player.y >= item.y + item.hy || player.y + bodyHeight <= item.y - item.hy) continue;

    if (item.kind === 'hellBeam') {
      const dx = player.x - item.x;
      const dz = player.z - item.z;
      const c = Math.cos(item.angle);
      const s = Math.sin(item.angle);
      const endGap = Math.max(0, Math.abs(dx * c + dz * s) - item.length);
      const sideGap = Math.max(0, Math.abs(-dx * s + dz * c) - item.hz);
      if (endGap * endGap + sideGap * sideGap <= radius * radius) return item;
      continue;
    }

    const gx = Math.max(0, Math.abs(player.x - item.x) - item.hx);
    const gz = Math.max(0, Math.abs(player.z - item.z) - item.hz);
    if (gx * gx + gz * gz <= radius * radius) return item;
  }
  return null;
}

/** Render all pooled active/warning hazards using Mesh.box() only (zero extra draw calls). */
export function renderHellHazards(mesh, pool, time, TILE) {
  for (let i = 0; i < pool.count; i++) {
    const h = pool.items[i];
    if (h.kind === 'hellProjectile') {
      const coreColor = h.subtype === 'slow' ? '#ff9e5e' : h.subtype === 'vertical' ? '#d16bff' : '#ff4f64';
      mesh.box(h.x, h.y, h.z, h.hx * 2, h.hy * 2, h.hz * 2, coreColor, time * 2.2, 0, TILE.hazard);
      mesh.box(h.x, h.y, h.z, h.hx * 1.15, h.hy * 2.3, h.hz * 1.15, '#fff0c2', 0, 0, TILE.hazard);
    } else if (h.kind === 'hellRockfall') {
      const pulse = Math.floor(time * 12) % 2 === 0;
      const ringColor = h.warning ? (pulse ? '#ff3838' : '#ff9478') : '#ff5244';
      mesh.box(h.x, h.host.y + 0.025, h.z, 0.92, 0.03, 0.92, ringColor, Math.PI / 4, 0, TILE.hazard);
      if (h.lethal) {
        mesh.box(h.x, h.y, h.z, h.hx * 2, h.hy * 2, h.hz * 2, '#635159', 0.4, 0.25, TILE.stone);
        mesh.box(h.x, h.y, h.z, h.hx * 1.35, h.hy * 2.1, h.hz * 1.35, '#ff6e4a', 0, 0, TILE.hazard);
      }
    } else if (h.kind === 'hellFloorHazard') {
      if (h.warning) {
        const blink = Math.floor(time * 10) % 2 === 0 ? '#ff3d47' : '#ffaa8a';
        mesh.box(h.x, h.host.y + 0.022, h.z, h.hx * 1.75, 0.03, h.hz * 1.75, blink, 0, 0, TILE.hazard);
      } else if (h.lethal) {
        if (h.subtype === 'electric') {
          const arcColor = Math.floor(time * 16) % 2 === 0 ? '#ffe95c' : '#68e8ff';
          mesh.box(h.x, h.host.y + 0.06, h.z, h.hx * 1.85, 0.08, h.hz * 0.42, arcColor, Math.sin(time * 14) * 0.4, 0, TILE.hazard);
          mesh.box(h.x, h.host.y + 0.18, h.z, h.hx * 0.42, 0.24, h.hz * 1.85, arcColor, -Math.sin(time * 12) * 0.3, 0, TILE.hazard);
        } else {
          const rise = ((time * 1.8) % 1) * 0.45;
          mesh.box(h.x, h.host.y + 0.20 + rise * 0.4, h.z, h.hx * 1.65, 0.36, h.hz * 1.65, '#88e04d', 0, 0, TILE.hazard);
          mesh.box(h.x + 0.22, h.host.y + 0.35 + rise, h.z - 0.18, 0.44, 0.34, 0.44, '#a855f7', time, 0, TILE.hazard);
        }
      }
    } else if (h.kind === 'hellBeam') {
      const isLaser = h.subtype === 'beam_laser';
      mesh.box(h.x, h.host.y + 0.22, h.z, 0.34, 0.42, 0.34, '#47303c', 0, 0, TILE.metal);
      mesh.box(h.x, h.y, h.z, h.length * 2, isLaser ? 0.18 : 0.26, isLaser ? 0.20 : 0.26, isLaser ? '#ff2e54' : '#d9e2ec', h.angle, 0, isLaser ? TILE.hazard : TILE.metal);
      for (const s of [-1, 1]) {
        const d = s * (h.length - 0.14);
        mesh.box(h.x + Math.cos(h.angle) * d, h.y, h.z + Math.sin(h.angle) * d, 0.26, 0.28, 0.28, isLaser ? '#ffd2dc' : '#ff7355', h.angle, 0, TILE.hazard);
      }
    } else if (h.kind === 'hellTrapHole') {
      const pulse = Math.floor(time * 8) % 2 === 0 ? '#ff2d46' : '#a81c34';
      mesh.box(h.x, h.y, h.z, h.hx * 1.8, 0.04, h.hz * 1.8, '#1a0912', 0, 0, TILE.metal);
      for (const s of [-1, 1]) {
        mesh.box(h.x + s * (h.hx - 0.08), h.y + 0.03, h.z, 0.14, 0.08, h.hz * 1.95, pulse, 0, 0, TILE.hazard);
        mesh.box(h.x, h.y + 0.03, h.z + s * (h.hz - 0.08), h.hx * 1.95, 0.08, 0.14, pulse, 0, 0, TILE.hazard);
      }
    }
  }
}
