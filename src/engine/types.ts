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
  healthRestore?: number;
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
  lanternOn: boolean;
  health: number; // 100 = sano, 0 = caído
  hunger: number; // 0 = lleno, 100 = inanición
  energy: number; // 100 = descansado, 0 = exhausto
  magic: number;  // 0 = estable, 100 = saturación crítica
  maxWeight: number;
  inventory: Item[];
}

export type EntityKind = 'villager' | 'bandit' | 'stalker';
export type EntityAIState = 'idle' | 'patrol' | 'investigate' | 'chase';

export interface Entity {
  id: string;
  name: string;
  kind: EntityKind;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  lookAngle: number;
  walkPhase: number;
  hp: number;
  maxHp: number;
  speed: number;
  aiState: EntityAIState;
  targetX: number;
  targetY: number;
  alertTimer: number;
  attackCooldown: number;
  hitFlash: number;
  dialogue?: string;
  gaveGift?: boolean;
}

export interface NoiseRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface AttackArc {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface NearbyAction {
  tx: number;
  ty: number;
  type: 'door' | 'chest' | 'bush' | 'rift' | 'talk' | 'attack';
  label: string;
  entityId?: string;
}

export interface WorldSnapshot {
  day: number;
  minutesOfDay: number; // 0 - 1439
  totalMinutes: number;
  player: PlayerState;
}
