export type TileGround = 'grass' | 'dirt' | 'wood_floor' | 'stone_floor' | 'water';

export type TileObjectType =
  | 'none'
  | 'wall'
  | 'door_closed'
  | 'door_open'
  | 'tree'
  | 'bush'
  | 'chest'
  | 'rift'
  | 'rock';

export interface Item {
  id: string;
  name: string;
  weight: number;
  kind: 'food' | 'herb' | 'tool' | 'misc';
  hungerRestore?: number;
  magicRestore?: number;
  energyRestore?: number;
  qty: number;
}

export interface Tile {
  ground: TileGround;
  obj: TileObjectType;
  roomId?: number;
  items?: Item[];
  hasBerries?: boolean;
  explored: boolean;
}

export interface Chunk {
  cx: number;
  cy: number;
  lastVisitedMin: number;
  tiles: Tile[];
}

export interface PlayerState {
  x: number;
  y: number;
  lookAngle: number;
  sneaking: boolean;
  hunger: number; // 0 = lleno, 100 = inanición
  energy: number; // 100 = descansado, 0 = exhausto
  magic: number;  // 0 = estable, 100 = saturación crítica
  maxWeight: number;
  inventory: Item[];
}

export interface NoiseRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface NearbyAction {
  tx: number;
  ty: number;
  type: 'door' | 'chest' | 'bush' | 'rift';
  label: string;
}

export interface WorldSnapshot {
  day: number;
  minutesOfDay: number; // 0 - 1439
  totalMinutes: number;
  player: PlayerState;
}
