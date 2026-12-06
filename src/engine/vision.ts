import type { WorldManager } from './world';

export const TILE_W = 64;
export const TILE_H = 32;
export const VISION_RADIUS = 10.5;
export const CLOSE_RADIUS = 2.1;
export const CONE_HALF_ANGLE = 1.05; // ~120° de visión frontal

export function worldToIso(wx: number, wy: number) {
  return {
    x: (wx - wy) * (TILE_W / 2),
    y: (wx + wy) * (TILE_H / 2)
  };
}

export function screenDeltaToWorld(sdx: number, sdy: number) {
  const wx = (sdx / (TILE_W / 2) + sdy / (TILE_H / 2)) / 2;
  const wy = (sdy / (TILE_H / 2) - sdx / (TILE_W / 2)) / 2;
  return { wx, wy };
}

export function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function tileKey(tx: number, ty: number): string {
  return `${tx},${ty}`;
}

function blocksSight(world: WorldManager, tx: number, ty: number): boolean {
  const tile = world.getTileIfLoaded(tx, ty);
  if (!tile) return false;
  return (
    tile.obj === 'wall' ||
    tile.obj === 'wood_wall' ||
    tile.obj === 'door_closed' ||
    tile.obj === 'tree'
  );
}

function hasLineOfSight(
  world: WorldManager,
  x0: number,
  y0: number,
  targetTx: number,
  targetTy: number
): boolean {
  const x1 = targetTx + 0.5;
  const y1 = targetTy + 0.5;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist * 4);

  if (steps <= 1) return true;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const cx = Math.floor(x0 + dx * t);
    const cy = Math.floor(y0 + dy * t);
    if (cx === targetTx && cy === targetTy) return true;
    if (cx === Math.floor(x0) && cy === Math.floor(y0)) continue;
    if (blocksSight(world, cx, cy)) return false;
  }
  return true;
}

export function computeVisibility(
  world: WorldManager,
  px: number,
  py: number,
  lookAngle: number
): Set<string> {
  const visible = new Set<string>();
  const ptx = Math.floor(px);
  const pty = Math.floor(py);
  const r = Math.ceil(VISION_RADIUS);

  for (let ty = pty - r; ty <= pty + r; ty++) {
    for (let tx = ptx - r; tx <= ptx + r; tx++) {
      const dx = tx + 0.5 - px;
      const dy = ty + 0.5 - py;
      const dist = Math.hypot(dx, dy);
      if (dist > VISION_RADIUS) continue;

      let inAngle = dist <= CLOSE_RADIUS;
      if (!inAngle) {
        const angle = Math.atan2(dy, dx);
        const diff = Math.abs(normalizeAngle(angle - lookAngle));
        inAngle = diff <= CONE_HALF_ANGLE;
      }

      if (!inAngle) continue;

      if (hasLineOfSight(world, px, py, tx, ty)) {
        visible.add(tileKey(tx, ty));
        const tile = world.getTileIfLoaded(tx, ty);
        if (tile && !tile.explored) {
          tile.explored = true;
        }
      }
    }
  }

  return visible;
}
