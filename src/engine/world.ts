import type { Chunk, Item, Tile, TileEdictType, TileObjectType } from './types';

export const CHUNK_SIZE = 16;
const STORAGE_PREFIX = 'emsh_v04_chunk_';

export interface ActiveFeature {
  tx: number;
  ty: number;
  obj: TileObjectType;
  edict: TileEdictType;
}

export function chunkKey(cx: number, cy: number): string {
  return `${cx},${cy}`;
}

export function worldToChunk(wx: number, wy: number) {
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  const cx = Math.floor(tx / CHUNK_SIZE);
  const cy = Math.floor(ty / CHUNK_SIZE);
  const lx = ((tx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  const ly = ((ty % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  return { tx, ty, cx, cy, lx, ly };
}

function hash2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);

  const v00 = hash2D(xi + seed, yi - seed);
  const v10 = hash2D(xi + 1 + seed, yi - seed);
  const v01 = hash2D(xi + seed, yi + 1 - seed);
  const v11 = hash2D(xi + 1 + seed, yi + 1 - seed);

  const top = v00 + (v10 - v00) * xf;
  const bottom = v01 + (v11 - v01) * xf;
  return top + (bottom - top) * yf;
}

function fbm(x: number, y: number, seed: number): number {
  return (
    valueNoise(x, y, seed) * 0.65 +
    valueNoise(x * 2.07, y * 2.07, seed + 193) * 0.35
  );
}

// Curva suave continua del sendero (siempre conectada por lados, nunca solo en diagonal)
function getRoadCenterX(wy: number): number {
  return 7 + Math.round(Math.sin((wy - 9) * 0.095) * 2.4);
}

function isRoadTile(wx: number, wy: number): boolean {
  const curr = getRoadCenterX(wy);
  const prev = getRoadCenterX(wy - 1);
  return wx >= Math.min(curr, prev) && wx <= Math.max(curr, prev);
}

function starterChestItems(): Item[] {
  return [
    { id: 'bread', name: 'Pan de centeno', weight: 0.4, kind: 'food', hungerRestore: 28, qty: 2 },
    { id: 'jerky', name: 'Carne salada', weight: 0.3, kind: 'food', hungerRestore: 22, qty: 2 },
    { id: 'calm_herb', name: 'Salvia cenicienta', weight: 0.2, kind: 'herb', magicRestore: 35, qty: 2 },
    { id: 'tonic', name: 'Infusión amarga', weight: 0.5, kind: 'herb', energyRestore: 30, qty: 1 },
    { id: 'knife', name: 'Cuchillo oxidado', weight: 0.6, kind: 'tool', qty: 1 },
    { id: 'ash', name: 'Ceniza fina', weight: 0.15, kind: 'material', qty: 3 },
    { id: 'eclipse_shard', name: 'Esquirla del Eclipse', weight: 0.3, kind: 'material', qty: 1 },
    { id: 'coins', name: 'Monedas imperiales', weight: 0.1, kind: 'misc', qty: 7 }
  ];
}

function generateChunk(cx: number, cy: number, currentMinutes: number): Chunk {
  const tiles: Tile[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wy = cy * CHUNK_SIZE + ly;

      const elevation = fbm(wx * 0.068, wy * 0.068, 41);
      const forest = fbm(wx * 0.105, wy * 0.105, 317);
      const r1 = hash2D(wx, wy);
      const r2 = hash2D(wx + 911, wy - 353);

      let ground: Tile['ground'] = 'grass';
      let obj: Tile['obj'] = 'none';
      let hasBerries: boolean | undefined;
      let hp: number | undefined;

      const isRoad = isRoadTile(wx, wy);

      if (elevation < 0.265) {
        ground = isRoad ? 'wood_floor' : 'water';
      } else if (elevation < 0.315) {
        ground = 'dirt';
        if (!isRoad && r1 > 0.92) {
          obj = 'rock';
          hp = 3;
        } else if (!isRoad && r1 < 0.05) {
          obj = 'bush';
          hasBerries = r2 > 0.45;
        }
      } else if (isRoad) {
        ground = 'dirt';
      } else {
        const treeThreshold = forest > 0.56 ? 0.77 : 0.945;
        if (r1 > treeThreshold && r2 < 0.78) {
          obj = 'tree';
          hp = 3;
        } else if (r1 > 0.72 && r1 <= 0.765 && r2 > 0.58) {
          obj = 'bush';
          hasBerries = true;
        } else if (r1 < 0.036 && r2 > 0.62) {
          obj = 'rock';
          hp = 3;
        } else if (r1 > 0.9965 && (cx !== 0 || cy !== 0)) {
          ground = 'stone_floor';
          obj = 'rift';
        }
      }

      tiles[ly * CHUNK_SIZE + lx] = {
        ground,
        obj,
        hp,
        hasBerries,
        explored: false
      };
    }
  }

  // Chunk inicial (0,0)
  if (cx === 0 && cy === 0) {
    for (let ly = 2; ly <= 14; ly++) {
      for (let lx = 2; lx <= 14; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        tiles[idx].ground = 'grass';
        tiles[idx].obj = 'none';
        tiles[idx].hp = undefined;
      }
    }

    for (let ly = 9; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        if (isRoadTile(lx, ly)) {
          tiles[ly * CHUNK_SIZE + lx].ground = 'dirt';
          tiles[ly * CHUNK_SIZE + lx].obj = 'none';
        }
      }
    }

    // Cabaña inicial (x: 4..10, y: 4..9)
    for (let ly = 4; ly <= 9; ly++) {
      for (let lx = 4; lx <= 10; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        const isBorder = lx === 4 || lx === 10 || ly === 4 || ly === 9;
        tiles[idx].ground = 'wood_floor';
        tiles[idx].roomId = 1;
        if (isBorder) {
          tiles[idx].obj = 'wall';
          tiles[idx].hp = 6;
        }
      }
    }

    tiles[9 * CHUNK_SIZE + 7].obj = 'door_closed';
    tiles[9 * CHUNK_SIZE + 7].hp = 4;
    tiles[5 * CHUNK_SIZE + 5].obj = 'chest';
    tiles[5 * CHUNK_SIZE + 5].items = starterChestItems();

    tiles[11 * CHUNK_SIZE + 4].obj = 'bush';
    tiles[11 * CHUNK_SIZE + 4].hasBerries = true;
    tiles[12 * CHUNK_SIZE + 5].obj = 'bush';
    tiles[12 * CHUNK_SIZE + 5].hasBerries = true;

    tiles[6 * CHUNK_SIZE + 2].obj = 'tree';
    tiles[6 * CHUNK_SIZE + 2].hp = 3;
    tiles[8 * CHUNK_SIZE + 2].obj = 'tree';
    tiles[8 * CHUNK_SIZE + 2].hp = 3;
    tiles[4 * CHUNK_SIZE + 12].obj = 'tree';
    tiles[4 * CHUNK_SIZE + 12].hp = 3;
    tiles[3 * CHUNK_SIZE + 11].obj = 'tree';
    tiles[3 * CHUNK_SIZE + 11].hp = 3;

    tiles[10 * CHUNK_SIZE + 11].obj = 'rock';
    tiles[10 * CHUNK_SIZE + 11].hp = 3;
    tiles[12 * CHUNK_SIZE + 10].obj = 'stump';
    tiles[12 * CHUNK_SIZE + 10].hasMushrooms = true;

    tiles[11 * CHUNK_SIZE + 13].ground = 'stone_floor';
    tiles[11 * CHUNK_SIZE + 13].obj = 'rift';
  }

  return { cx, cy, lastVisitedMin: currentMinutes, tiles };
}

function isBridgeTile(t: Tile | null): boolean {
  return Boolean(t && t.ground === 'wood_floor' && !t.roomId);
}

export class WorldManager {
  private active = new Map<string, Chunk>();
  private dirty = new Set<string>();

  updateStreaming(px: number, py: number, currentMinutes: number) {
    const center = worldToChunk(px, py);
    const needed = new Set<string>();
    let loadedAnyNew = false;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = center.cx + dx;
        const cy = center.cy + dy;
        const key = chunkKey(cx, cy);
        needed.add(key);

        if (!this.active.has(key)) {
          const loaded = this.loadOrCreate(cx, cy, currentMinutes);
          this.applyLazyEvaluation(loaded, currentMinutes);
          this.active.set(key, loaded);
          loadedAnyNew = true;
        }
      }
    }

    for (const [key, chunk] of this.active.entries()) {
      if (!needed.has(key)) {
        chunk.lastVisitedMin = currentMinutes;
        this.saveChunk(chunk);
        this.active.delete(key);
        this.dirty.delete(key);
      }
    }

    if (loadedAnyNew) {
      this.repairActiveBridges();
    }
  }

  // Repara automáticamente puentes cortados en diagonal (incluso en chunks ya guardados)
  private repairActiveBridges() {
    for (const chunk of this.active.values()) {
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const tx = chunk.cx * CHUNK_SIZE + lx;
          const ty = chunk.cy * CHUNK_SIZE + ly;
          const t = chunk.tiles[ly * CHUNK_SIZE + lx];
          if (!isBridgeTile(t)) continue;

          // Comprobar puente diagonal abajo-derecha (tx+1, ty+1)
          const dr = this.getTileIfLoaded(tx + 1, ty + 1);
          if (isBridgeTile(dr)) {
            const right = this.getTileIfLoaded(tx + 1, ty);
            const down = this.getTileIfLoaded(tx, ty + 1);
            if (right?.ground === 'water' && down?.ground === 'water') {
              right.ground = 'wood_floor';
              right.obj = 'none';
              this.markDirty(tx + 1, ty);
            }
          }

          // Comprobar puente diagonal abajo-izquierda (tx-1, ty+1)
          const dl = this.getTileIfLoaded(tx - 1, ty + 1);
          if (isBridgeTile(dl)) {
            const left = this.getTileIfLoaded(tx - 1, ty);
            const down = this.getTileIfLoaded(tx, ty + 1);
            if (left?.ground === 'water' && down?.ground === 'water') {
              left.ground = 'wood_floor';
              left.obj = 'none';
              this.markDirty(tx - 1, ty);
            }
          }
        }
      }
    }
  }

  private applyLazyEvaluation(chunk: Chunk, currentMinutes: number) {
    const elapsed = currentMinutes - chunk.lastVisitedMin;
    let changed = false;

    for (let i = 0; i < chunk.tiles.length; i++) {
      const tile = chunk.tiles[i];

      if (elapsed >= 360) {
        if (tile.obj === 'bush' && !tile.hasBerries) {
          tile.hasBerries = true;
          changed = true;
        }
        if (tile.obj === 'stump' && !tile.hasMushrooms) {
          if (hash2D(chunk.cx * 31 + i, Math.floor(currentMinutes)) > 0.25) {
            tile.hasMushrooms = true;
            changed = true;
          }
        }
      }

      if (
        (tile.obj === 'campfire' || tile.obj === 'brazier') &&
        tile.burnUntilMin !== undefined &&
        currentMinutes >= tile.burnUntilMin
      ) {
        tile.obj = 'campfire_out';
        tile.burnUntilMin = undefined;
        changed = true;
      }

      if (
        tile.edict &&
        tile.edict !== 'none' &&
        tile.edictUntilMin !== undefined &&
        currentMinutes >= tile.edictUntilMin
      ) {
        tile.edict = 'none';
        tile.edictUntilMin = undefined;
        changed = true;
      }
    }

    if (changed) {
      this.dirty.add(chunkKey(chunk.cx, chunk.cy));
    }
    chunk.lastVisitedMin = currentMinutes;
  }

  tickActiveWorld(currentMinutes: number) {
    for (const [key, chunk] of this.active.entries()) {
      let changed = false;
      for (const tile of chunk.tiles) {
        if (
          (tile.obj === 'campfire' || tile.obj === 'brazier') &&
          tile.burnUntilMin !== undefined &&
          currentMinutes >= tile.burnUntilMin
        ) {
          tile.obj = 'campfire_out';
          tile.burnUntilMin = undefined;
          changed = true;
        }
        if (
          tile.edict &&
          tile.edict !== 'none' &&
          tile.edictUntilMin !== undefined &&
          currentMinutes >= tile.edictUntilMin
        ) {
          tile.edict = 'none';
          tile.edictUntilMin = undefined;
          changed = true;
        }
      }
      if (changed) this.dirty.add(key);
    }
  }

  getActiveFeatures(): ActiveFeature[] {
    const list: ActiveFeature[] = [];
    for (const chunk of this.active.values()) {
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const tile = chunk.tiles[ly * CHUNK_SIZE + lx];
          const hasSpecialObj =
            tile.obj === 'campfire' || tile.obj === 'brazier' || tile.obj === 'stakes';
          const hasEdict = Boolean(tile.edict && tile.edict !== 'none');
          if (hasSpecialObj || hasEdict) {
            list.push({
              tx: chunk.cx * CHUNK_SIZE + lx,
              ty: chunk.cy * CHUNK_SIZE + ly,
              obj: tile.obj,
              edict: tile.edict ?? 'none'
            });
          }
        }
      }
    }
    return list;
  }

  isSilencedAt(wx: number, wy: number): boolean {
    const ptx = Math.floor(wx);
    const pty = Math.floor(wy);
    for (let oy = -4; oy <= 4; oy++) {
      for (let ox = -4; ox <= 4; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        const tile = this.getTileIfLoaded(tx, ty);
        if (tile?.edict === 'silence') {
          if (Math.hypot(tx + 0.5 - wx, ty + 0.5 - wy) <= 3.6) {
            return true;
          }
        }
      }
    }
    return false;
  }

  hasLitCampfireNear(wx: number, wy: number, radius = 2.6): boolean {
    const ptx = Math.floor(wx);
    const pty = Math.floor(wy);
    const r = Math.ceil(radius);
    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        const tile = this.getTileIfLoaded(tx, ty);
        if (tile?.obj === 'campfire') {
          if (Math.hypot(tx + 0.5 - wx, ty + 0.5 - wy) <= radius) {
            return true;
          }
        }
      }
    }
    return false;
  }

  dropGroundItem(tx: number, ty: number, incoming: Item) {
    const tile = this.getTileIfLoaded(tx, ty);
    if (!tile) return;
    if (!tile.groundItems) tile.groundItems = [];
    const existing = tile.groundItems.find((i) => i.id === incoming.id);
    if (existing) {
      existing.qty += incoming.qty;
    } else {
      tile.groundItems.push({ ...incoming });
    }
    this.markDirty(tx, ty);
  }

  countGroundItemsNear(wx: number, wy: number, radius: number, itemId: string): number {
    const ptx = Math.floor(wx);
    const pty = Math.floor(wy);
    const r = Math.ceil(radius);
    let total = 0;

    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        if (Math.hypot(tx + 0.5 - wx, ty + 0.5 - wy) > radius) continue;
        const tile = this.getTileIfLoaded(tx, ty);
        if (!tile?.groundItems) continue;
        for (const it of tile.groundItems) {
          if (it.id === itemId) total += it.qty;
        }
      }
    }
    return total;
  }

  consumeGroundItemsNear(wx: number, wy: number, radius: number, itemId: string, needed: number): number {
    let remaining = needed;
    const ptx = Math.floor(wx);
    const pty = Math.floor(wy);
    const r = Math.ceil(radius);

    for (let oy = -r; oy <= r && remaining > 0; oy++) {
      for (let ox = -r; ox <= r && remaining > 0; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        if (Math.hypot(tx + 0.5 - wx, ty + 0.5 - wy) > radius) continue;
        const tile = this.getTileIfLoaded(tx, ty);
        if (!tile?.groundItems) continue;

        const nextList: Item[] = [];
        let touched = false;
        for (const it of tile.groundItems) {
          if (it.id === itemId && remaining > 0) {
            const take = Math.min(it.qty, remaining);
            remaining -= take;
            touched = true;
            if (it.qty - take > 0) {
              nextList.push({ ...it, qty: it.qty - take });
            }
          } else {
            nextList.push(it);
          }
        }
        if (touched) {
          tile.groundItems = nextList.length > 0 ? nextList : undefined;
          this.markDirty(tx, ty);
        }
      }
    }
    return remaining;
  }

  private loadOrCreate(cx: number, cy: number, currentMinutes: number): Chunk {
    const key = chunkKey(cx, cy);
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if (raw) {
        return JSON.parse(raw) as Chunk;
      }
    } catch {
      // noop
    }
    return generateChunk(cx, cy, currentMinutes);
  }

  private saveChunk(chunk: Chunk) {
    try {
      const key = chunkKey(chunk.cx, chunk.cy);
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(chunk));
    } catch {
      // noop
    }
  }

  saveAllActive(currentMinutes: number) {
    for (const [key, chunk] of this.active.entries()) {
      if (this.dirty.has(key)) {
        chunk.lastVisitedMin = currentMinutes;
        this.saveChunk(chunk);
      }
    }
    this.dirty.clear();
  }

  markDirty(wx: number, wy: number) {
    const { cx, cy } = worldToChunk(wx, wy);
    this.dirty.add(chunkKey(cx, cy));
  }

  getTileIfLoaded(wx: number, wy: number): Tile | null {
    const { cx, cy, lx, ly } = worldToChunk(wx, wy);
    const chunk = this.active.get(chunkKey(cx, cy));
    if (!chunk) return null;
    return chunk.tiles[ly * CHUNK_SIZE + lx];
  }

  isSolid(wx: number, wy: number): boolean {
    const tile = this.getTileIfLoaded(wx, wy);
    if (!tile) return true;
    if (tile.ground === 'water') return true;
    return (
      tile.obj === 'wall' ||
      tile.obj === 'wood_wall' ||
      tile.obj === 'door_closed' ||
      tile.obj === 'tree' ||
      tile.obj === 'chest' ||
      tile.obj === 'rock' ||
      tile.obj === 'campfire' ||
      tile.obj === 'brazier'
    );
  }

  getLoadedChunkCount(): number {
    return this.active.size;
  }

  clearAllSaved() {
    this.active.clear();
    this.dirty.clear();
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('emsh_v') && k.includes('_chunk_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // noop
    }
  }
}
