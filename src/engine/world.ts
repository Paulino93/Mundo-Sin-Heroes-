import type { Chunk, Item, Tile } from './types';

export const CHUNK_SIZE = 16;
const STORAGE_PREFIX = 'emsh_v03_chunk_';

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

function starterChestItems(): Item[] {
  return [
    { id: 'bread', name: 'Pan de centeno', weight: 0.4, kind: 'food', hungerRestore: 28, qty: 2 },
    { id: 'jerky', name: 'Carne salada', weight: 0.3, kind: 'food', hungerRestore: 22, qty: 2 },
    { id: 'calm_herb', name: 'Salvia cenicienta', weight: 0.2, kind: 'herb', magicRestore: 35, qty: 2 },
    { id: 'tonic', name: 'Infusión amarga', weight: 0.5, kind: 'herb', energyRestore: 30, qty: 1 },
    { id: 'knife', name: 'Cuchillo oxidado', weight: 0.6, kind: 'tool', qty: 1 },
    { id: 'coins', name: 'Monedas imperiales', weight: 0.1, kind: 'misc', qty: 7 }
  ];
}

function generateChunk(cx: number, cy: number, currentMinutes: number): Chunk {
  const tiles: Tile[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

  for (let ly = 0; ly < CHUNK_SIZE; ly++) {
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = cx * CHUNK_SIZE + lx;
      const wy = cy * CHUNK_SIZE + ly;

      // Ruido continuo para lagos coherentes y masas de bosque
      const elevation = fbm(wx * 0.068, wy * 0.068, 41);
      const forest = fbm(wx * 0.105, wy * 0.105, 317);
      const r1 = hash2D(wx, wy);
      const r2 = hash2D(wx + 911, wy - 353);

      let ground: Tile['ground'] = 'grass';
      let obj: Tile['obj'] = 'none';
      let hasBerries: boolean | undefined;

      const roadOffset = Math.round(Math.sin(wy * 0.12) * 2.6);
      const isRoad = Math.abs(wx - (7 + roadOffset)) === 0;

      if (elevation < 0.265) {
        // Lago real (cuerpo de agua continuo)
        ground = isRoad ? 'wood_floor' : 'water';
      } else if (elevation < 0.315) {
        // Orilla húmeda del lago
        ground = 'dirt';
        if (!isRoad && r1 > 0.93) {
          obj = 'rock';
        } else if (!isRoad && r1 < 0.05) {
          obj = 'bush';
          hasBerries = r2 > 0.45;
        }
      } else if (isRoad) {
        ground = 'dirt';
      } else {
        // Prado y arboledas agrupadas
        const treeThreshold = forest > 0.56 ? 0.77 : 0.945;
        if (r1 > treeThreshold && r2 < 0.78) {
          obj = 'tree';
        } else if (r1 > 0.72 && r1 <= 0.765 && r2 > 0.58) {
          obj = 'bush';
          hasBerries = true;
        } else if (r1 < 0.032 && r2 > 0.65) {
          obj = 'rock';
        } else if (r1 > 0.9965 && (cx !== 0 || cy !== 0)) {
          ground = 'stone_floor';
          obj = 'rift';
        }
      }

      tiles[ly * CHUNK_SIZE + lx] = {
        ground,
        obj,
        hasBerries,
        explored: false
      };
    }
  }

  // Chunk inicial (0,0): Cabaña habitable + claro seguro + grieta arcana al este
  if (cx === 0 && cy === 0) {
    for (let ly = 2; ly <= 14; ly++) {
      for (let lx = 2; lx <= 14; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        tiles[idx].ground = 'grass';
        tiles[idx].obj = 'none';
      }
    }

    // Sendero principal desde la puerta hacia el sur
    for (let ly = 9; ly < CHUNK_SIZE; ly++) {
      tiles[ly * CHUNK_SIZE + 7].ground = 'dirt';
    }

    // Estructura de la cabaña (x: 4..10, y: 4..9)
    for (let ly = 4; ly <= 9; ly++) {
      for (let lx = 4; lx <= 10; lx++) {
        const idx = ly * CHUNK_SIZE + lx;
        const isBorder = lx === 4 || lx === 10 || ly === 4 || ly === 9;
        tiles[idx].ground = 'wood_floor';
        tiles[idx].roomId = 1;
        if (isBorder) {
          tiles[idx].obj = 'wall';
        }
      }
    }

    tiles[9 * CHUNK_SIZE + 7].obj = 'door_closed';
    tiles[5 * CHUNK_SIZE + 5].obj = 'chest';
    tiles[5 * CHUNK_SIZE + 5].items = starterChestItems();

    // Arbustos y arboleda cercana
    tiles[11 * CHUNK_SIZE + 4].obj = 'bush';
    tiles[11 * CHUNK_SIZE + 4].hasBerries = true;
    tiles[12 * CHUNK_SIZE + 5].obj = 'bush';
    tiles[12 * CHUNK_SIZE + 5].hasBerries = true;
    tiles[6 * CHUNK_SIZE + 2].obj = 'tree';
    tiles[8 * CHUNK_SIZE + 2].obj = 'tree';
    tiles[4 * CHUNK_SIZE + 12].obj = 'tree';
    tiles[3 * CHUNK_SIZE + 11].obj = 'tree';

    // Grieta de magia inestable sobre losa de piedra al este
    tiles[11 * CHUNK_SIZE + 13].ground = 'stone_floor';
    tiles[11 * CHUNK_SIZE + 13].obj = 'rift';
  }

  return { cx, cy, lastVisitedMin: currentMinutes, tiles };
}

export class WorldManager {
  private active = new Map<string, Chunk>();
  private dirty = new Set<string>();

  updateStreaming(px: number, py: number, currentMinutes: number) {
    const center = worldToChunk(px, py);
    const needed = new Set<string>();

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
  }

  private applyLazyEvaluation(chunk: Chunk, currentMinutes: number) {
    const elapsed = currentMinutes - chunk.lastVisitedMin;
    if (elapsed >= 360) {
      for (const tile of chunk.tiles) {
        if (tile.obj === 'bush' && !tile.hasBerries) {
          tile.hasBerries = true;
        }
      }
      this.dirty.add(chunkKey(chunk.cx, chunk.cy));
    }
    chunk.lastVisitedMin = currentMinutes;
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
      tile.obj === 'door_closed' ||
      tile.obj === 'tree' ||
      tile.obj === 'chest' ||
      tile.obj === 'rock'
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
