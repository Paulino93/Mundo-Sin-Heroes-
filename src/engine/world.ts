import type { Chunk, Item, Tile, TileEdictType, TileObjectType } from './types';
import { getRegionCoveringChunk, type MacroRegion } from './macro';

export const CHUNK_SIZE = 16;
const STORAGE_PREFIX = 'emsh_v04_chunk_';
const LANDMARK_VERSION = 2;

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
    { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 12 }
  ];
}

// Estampa asentamientos grandes 2x2 chunks (32x32 casillas) o sitios 1x1 de forma continua
function stampRegionQuadrant(tiles: Tile[], region: MacroRegion, ox: number, oy: number) {
  const minX = ox * CHUNK_SIZE;
  const minY = oy * CHUNK_SIZE;

  const getG = (gx: number, gy: number): Tile | null => {
    const lx = gx - minX;
    const ly = gy - minY;
    if (lx < 0 || lx >= CHUNK_SIZE || ly < 0 || ly >= CHUNK_SIZE) return null;
    return tiles[ly * CHUNK_SIZE + lx];
  };

  const setG = (
    gx: number,
    gy: number,
    ground?: Tile['ground'],
    obj?: Tile['obj'],
    extra?: Partial<Tile>
  ) => {
    const t = getG(gx, gy);
    if (!t) return;
    if (ground !== undefined) t.ground = ground;
    if (obj !== undefined) {
      t.obj = obj;
      t.hp = obj === 'wall' || obj === 'wood_wall' ? 6 : obj === 'tree' || obj === 'rock' ? 3 : undefined;
    }
    if (extra) Object.assign(t, extra);
  };

  const fillRect = (x0: number, y0: number, x1: number, y1: number, ground: Tile['ground']) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = getG(x, y);
        if (!t) continue;
        t.ground = ground;
        t.obj = 'none';
        t.hp = undefined;
        t.roomId = undefined;
        t.barricade = undefined;
        t.hasBerries = undefined;
        t.hasMushrooms = undefined;
        t.burnUntilMin = undefined;
      }
    }
  };

  const buildHouse = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    doorX: number,
    doorY: number,
    wallType: 'wall' | 'wood_wall',
    roomId: number,
    floor: Tile['ground'] = 'wood_floor'
  ) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = getG(x, y);
        if (!t) continue;
        t.ground = floor;
        t.roomId = roomId;
        const isBorder = x === x0 || x === x1 || y === y0 || y === y1;
        t.obj = isBorder ? wallType : 'none';
        t.hp = isBorder ? 6 : undefined;
      }
    }
    setG(doorX, doorY, floor, 'door_closed', { hp: 4, roomId });
  };

  const buildWheatField = (x0: number, y0: number, x1: number, y1: number, gateX: number, gateY: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const isBorder = x === x0 || x === x1 || y === y0 || y === y1;
        if (isBorder) {
          if (x === gateX && y === gateY) {
            setG(x, y, 'dirt', 'none');
          } else {
            setG(x, y, 'grass', 'fence');
          }
        } else {
          setG(x, y, 'dirt', 'wheat');
        }
      }
    }
  };

  /* ==================== VALCENIZA (2x2: 32x32, aldea agrícola con plaza y cultivos) ==================== */
  if (region.kind === 'village') {
    fillRect(1, 1, 30, 30, 'grass');

    // Caminos de acceso en cruz + enlace con el sendero principal norte (x:7..9)
    fillRect(7, 0, 9, 15, 'dirt');
    fillRect(14, 0, 17, 31, 'dirt');
    fillRect(0, 14, 31, 17, 'dirt');

    // Plaza central empedrada
    fillRect(11, 11, 20, 20, 'dirt');
    fillRect(12, 12, 19, 19, 'stone_floor');

    // Mobiliario urbano central
    setG(15, 15, 'stone_floor', 'well');
    setG(16, 17, 'stone_floor', 'campfire', { burnUntilMin: undefined });
    setG(13, 12, 'stone_floor', 'oven');
    setG(14, 13, 'stone_floor', 'market_stall'); // Puesto de panadería de Elara
    setG(18, 13, 'stone_floor', 'market_stall'); // Puesto vecinal de granos
    setG(13, 13, 'stone_floor', 'barrel');
    setG(19, 13, 'stone_floor', 'barrel');
    setG(18, 18, 'stone_floor', 'cart');

    // Faroles de poste en las 4 esquinas de la plaza
    setG(11, 11, 'dirt', 'lamp_post');
    setG(20, 11, 'dirt', 'lamp_post');
    setG(11, 20, 'dirt', 'lamp_post');
    setG(20, 20, 'dirt', 'lamp_post');

    // 4 edificios habitables (panadería, almacén y viviendas)
    buildHouse(5, 5, 11, 9, 9, 9, 'wall', 101);
    setG(6, 6, 'wood_floor', 'chest', {
      roomId: 101,
      items: [
        { id: 'bread', name: 'Pan de centeno', weight: 0.4, kind: 'food', hungerRestore: 28, qty: 2 },
        { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 8 }
      ]
    });

    buildHouse(20, 5, 26, 9, 22, 9, 'wood_wall', 102);
    buildHouse(5, 21, 10, 26, 10, 23, 'wood_wall', 103);
    setG(6, 22, 'wood_floor', 'chest', {
      roomId: 103,
      items: [
        { id: 'wood_log', name: 'Tronco de madera', weight: 1.5, kind: 'material', qty: 2 },
        { id: 'ash', name: 'Ceniza fina', weight: 0.15, kind: 'material', qty: 3 }
      ]
    });
    buildHouse(21, 21, 26, 25, 21, 23, 'wall', 104);

    // Campos de trigo cercados en 3 flancos
    buildWheatField(2, 12, 9, 19, 9, 15);
    buildWheatField(22, 12, 29, 19, 22, 15);
    buildWheatField(12, 23, 19, 29, 15, 23);

    // Arboleda y zarzales perimetrales
    const trees: [number, number][] = [
      [2, 3], [4, 2], [27, 3], [29, 5], [2, 28], [28, 28], [29, 23]
    ];
    for (const [tx, ty] of trees) setG(tx, ty, 'grass', 'tree');
    setG(12, 6, 'grass', 'bush', { hasBerries: true });
    setG(19, 6, 'grass', 'bush', { hasBerries: true });
    return;
  }

  /* ==================== BURGO DE OROMUERTO (2x2: 32x32, mercado medieval y gremios) ==================== */
  if (region.kind === 'town') {
    fillRect(1, 1, 30, 30, 'grass');

    // Avenidas empedradas y gran plaza comercial
    fillRect(14, 0, 17, 31, 'stone_floor');
    fillRect(0, 14, 31, 17, 'stone_floor');
    fillRect(9, 9, 22, 22, 'stone_floor');

    // Centro monumental de la plaza
    setG(15, 15, 'stone_floor', 'well');
    setG(16, 16, 'stone_floor', 'campfire', { burnUntilMin: undefined });
    setG(14, 16, 'stone_floor', 'brazier', { burnUntilMin: undefined });

    // 4 puestos de mercado con oficios diferenciados
    // 1. Puesto de Silvano (NO)
    setG(12, 11, 'stone_floor', 'market_stall');
    setG(13, 11, 'stone_floor', 'market_stall');
    setG(11, 11, 'stone_floor', 'barrel');

    // 2. Herrería de Bardo (NE)
    setG(18, 11, 'stone_floor', 'market_stall');
    setG(20, 11, 'stone_floor', 'oven');
    setG(19, 11, 'stone_floor', 'barrel');

    // 3. Alquimia de Nera (SO)
    setG(12, 19, 'stone_floor', 'market_stall');
    setG(11, 19, 'stone_floor', 'brazier', { burnUntilMin: undefined });
    setG(13, 19, 'stone_floor', 'barrel');

    // 4. Descarga de caravanas (SE)
    setG(18, 19, 'stone_floor', 'market_stall');
    setG(20, 19, 'stone_floor', 'cart');
    setG(13, 25, 'stone_floor', 'cart');

    // Faroles de poste en la plaza y en las puertas de la ciudad
    const lamps: [number, number][] = [
      [10, 10], [21, 10], [10, 21], [21, 21],
      [13, 3], [18, 3], [13, 28], [18, 28],
      [3, 13], [3, 18], [28, 13], [28, 18]
    ];
    for (const [lx, ly] of lamps) setG(lx, ly, 'stone_floor', 'lamp_post');

    // 4 grandes edificios de piedra
    buildHouse(10, 2, 21, 7, 15, 7, 'wall', 201, 'stone_floor'); // Posada del Eclipse
    setG(11, 3, 'stone_floor', 'chest', {
      roomId: 201,
      items: [
        { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 16 },
        { id: 'tonic', name: 'Infusión amarga', weight: 0.5, kind: 'herb', energyRestore: 30, qty: 2 }
      ]
    });

    buildHouse(2, 10, 7, 20, 7, 15, 'wall', 202); // Casa de Cambistas
    buildHouse(24, 10, 29, 20, 24, 15, 'wall', 203); // Gremio de Mercaderes
    setG(28, 12, 'wood_floor', 'chest', {
      roomId: 203,
      items: [
        { id: 'iron_ore', name: 'Mena de hierro', weight: 1.0, kind: 'material', qty: 2 },
        { id: 'calm_herb', name: 'Salvia cenicienta', weight: 0.2, kind: 'herb', magicRestore: 35, qty: 2 }
      ]
    });
    buildHouse(5, 23, 11, 28, 11, 25, 'wood_wall', 204); // Almacén sur
    buildHouse(20, 23, 26, 28, 20, 25, 'wall', 205); // Vivienda sur-este

    // Muros perimetrales parciales con pasos anchos
    for (let i = 4; i <= 11; i++) {
      setG(i, 2, 'grass', 'fence');
      setG(29 - i + 2, 2, 'grass', 'fence');
    }
    setG(4, 5, 'grass', 'tree');
    setG(27, 5, 'grass', 'tree');
    return;
  }

  /* ==================== PUENTE DEL PEAJE (2x2: 32x32, bastión fortificado de milicia) ==================== */
  if (region.kind === 'outpost') {
    fillRect(2, 2, 29, 29, 'dirt');
    fillRect(7, 7, 24, 24, 'stone_floor');
    fillRect(14, 0, 17, 31, 'dirt');
    fillRect(0, 14, 31, 17, 'dirt');

    // Muralla exterior de madera con 4 puertas amplias
    for (let i = 6; i <= 25; i++) {
      if (i < 14 || i > 17) {
        setG(i, 6, 'dirt', 'wood_wall');
        setG(i, 25, 'dirt', 'wood_wall');
        setG(6, i, 'dirt', 'wood_wall');
        setG(25, i, 'dirt', 'wood_wall');
      }
    }

    // Estacas defensivas y faroles en los accesos
    const outerStakes: [number, number][] = [
      [11, 4], [12, 4], [19, 4], [20, 4],
      [11, 27], [12, 27], [19, 27], [20, 27],
      [4, 11], [4, 20], [27, 11], [27, 20]
    ];
    for (const [sx, sy] of outerStakes) setG(sx, sy, 'dirt', 'stakes');

    const lamps: [number, number][] = [
      [13, 7], [18, 7], [13, 24], [18, 24], [7, 13], [24, 18]
    ];
    for (const [lx, ly] of lamps) setG(lx, ly, 'stone_floor', 'lamp_post');

    // Cuartel del Capitán y barracón de guardia
    buildHouse(8, 8, 13, 13, 13, 11, 'wall', 301, 'stone_floor');
    setG(9, 9, 'stone_floor', 'chest', {
      roomId: 301,
      items: [
        { id: 'iron_ore', name: 'Mena de hierro', weight: 1.0, kind: 'material', qty: 3 },
        { id: 'flint', name: 'Pedernal', weight: 0.4, kind: 'material', qty: 2 },
        { id: 'bandage_linen', name: 'Vendaje de lino', weight: 0.2, kind: 'herb', healthRestore: 32, qty: 2 }
      ]
    });
    buildHouse(18, 18, 23, 23, 18, 20, 'wood_wall', 302);

    // Puesto de armería, forja y patio
    setG(17, 10, 'stone_floor', 'market_stall');
    setG(18, 10, 'stone_floor', 'market_stall');
    setG(21, 10, 'stone_floor', 'oven');
    setG(19, 10, 'stone_floor', 'barrel');
    setG(16, 15, 'stone_floor', 'campfire', { burnUntilMin: undefined });
    setG(12, 18, 'stone_floor', 'well');
    setG(10, 20, 'stone_floor', 'cart');
    setG(12, 21, 'stone_floor', 'barrel');
    return;
  }

  /* ==================== ERMITA DEL LAGO DE LOS SAUCES (1x1) ==================== */
  if (region.kind === 'shrine') {
    fillRect(1, 1, 14, 14, 'grass');
    fillRect(2, 3, 5, 11, 'water');
    setG(5, 7, 'wood_floor', 'none');
    setG(6, 7, 'wood_floor', 'none');

    fillRect(8, 6, 10, 8, 'stone_floor');
    setG(9, 7, 'stone_floor', 'none', { edict: 'silence', edictUntilMin: undefined });
    setG(8, 6, 'stone_floor', 'lamp_post');

    buildHouse(10, 3, 13, 6, 10, 5, 'wood_wall', 40);
    setG(12, 4, 'wood_floor', 'chest', {
      roomId: 40,
      items: [
        { id: 'calm_herb', name: 'Salvia cenicienta', weight: 0.2, kind: 'herb', magicRestore: 35, qty: 2 },
        { id: 'ash', name: 'Ceniza fina', weight: 0.15, kind: 'material', qty: 3 }
      ]
    });

    setG(7, 4, 'grass', 'stump', { hasMushrooms: true });
    setG(8, 11, 'grass', 'stump', { hasMushrooms: true });
    setG(12, 10, 'grass', 'bush', { hasBerries: true });
    setG(7, 12, 'grass', 'tree');
    setG(13, 9, 'grass', 'tree');
    return;
  }

  /* ==================== RUINAS IMPERIALES (1x1) ==================== */
  if (region.kind === 'ruin') {
    fillRect(2, 2, 13, 13, 'dirt');
    fillRect(5, 5, 10, 10, 'stone_floor');

    const ruinWalls: [number, number][] = [
      [4, 4], [5, 4], [6, 4], [9, 4], [10, 4], [11, 4],
      [4, 5], [4, 6], [11, 5], [11, 9],
      [4, 10], [5, 11], [6, 11], [10, 11], [11, 11]
    ];
    for (const [wx, wy] of ruinWalls) setG(wx, wy, 'stone_floor', 'wall');

    setG(8, 8, 'stone_floor', 'rift');
    setG(6, 6, 'stone_floor', 'rock');
    setG(10, 6, 'stone_floor', 'rock');
    setG(6, 10, 'stone_floor', 'rock');

    setG(8, 5, 'stone_floor', 'chest', {
      items: [
        { id: 'eclipse_shard', name: 'Esquirla del Eclipse', weight: 0.3, kind: 'material', qty: 2 },
        { id: 'obsidian_shard', name: 'Obsidiana', weight: 0.6, kind: 'material', qty: 2 },
        { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 18 }
      ]
    });
  }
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

  let landmarkVersion: number | undefined;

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
    landmarkVersion = LANDMARK_VERSION;
  } else {
    const cover = getRegionCoveringChunk(cx, cy);
    if (cover) {
      stampRegionQuadrant(tiles, cover.region, cover.ox, cover.oy);
      landmarkVersion = LANDMARK_VERSION;
    }
  }

  return { cx, cy, lastVisitedMin: currentMinutes, landmarkVersion, tiles };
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

  private repairActiveBridges() {
    for (const chunk of this.active.values()) {
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const tx = chunk.cx * CHUNK_SIZE + lx;
          const ty = chunk.cy * CHUNK_SIZE + ly;
          const t = chunk.tiles[ly * CHUNK_SIZE + lx];
          if (!isBridgeTile(t)) continue;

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
        if (tile?.obj === 'campfire' || tile?.obj === 'oven') {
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
        const parsed = JSON.parse(raw) as Chunk;
        if ((cx !== 0 || cy !== 0) && parsed.landmarkVersion !== LANDMARK_VERSION) {
          const cover = getRegionCoveringChunk(cx, cy);
          if (cover) {
            stampRegionQuadrant(parsed.tiles, cover.region, cover.ox, cover.oy);
            parsed.landmarkVersion = LANDMARK_VERSION;
            this.dirty.add(key);
          }
        }
        return parsed;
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
      tile.obj === 'brazier' ||
      tile.obj === 'market_stall' ||
      tile.obj === 'well' ||
      tile.obj === 'oven' ||
      tile.obj === 'lamp_post' ||
      tile.obj === 'cart' ||
      tile.obj === 'fence' ||
      tile.obj === 'barrel'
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
