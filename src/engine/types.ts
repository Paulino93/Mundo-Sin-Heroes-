export type TileGround = 'grass' | 'dirt' | 'wood_floor' | 'stone_floor' | 'water';

export type TileObjectType =
  | 'none'
  | 'wall'
  | 'wood_wall'
  | 'door_closed'
  | 'door_open'
  | 'tree'
  | 'stump'
  | 'bush'
  | 'chest'
  | 'rift'
  | 'rock'
  | 'campfire'
  | 'campfire_out'
  | 'brazier'
  | 'stakes';

export type TileEdictType = 'none' | 'silence' | 'watcher' | 'repel';

export interface Item {
  id: string;
  name: string;
  weight: number;
  kind: 'food' | 'herb' | 'tool' | 'material' | 'misc';
  hungerRestore?: number;
  magicRestore?: number;
  magicAdd?: number;
  energyRestore?: number;
  healthRestore?: number;
  nightVisionMin?: number;
  qty: number;
}

export interface Tile {
  ground: TileGround;
  obj: TileObjectType;
  roomId?: number;
  items?: Item[];
  groundItems?: Item[];
  hasBerries?: boolean;
  hasMushrooms?: boolean;
  hp?: number;
  barricade?: number;
  burnUntilMin?: number;
  edict?: TileEdictType;
  edictUntilMin?: number;
  riftCooldownUntilMin?: number;
  explored: boolean;
}

export interface Chunk {
  cx: number;
  cy: number;
  lastVisitedMin: number;
  landmarkVersion?: number;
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
  nightVisionUntilMin: number;
  maxWeight: number;
  inventory: Item[];
}

export type EntityKind = 'villager' | 'merchant' | 'bandit' | 'stalker';
export type EntityRole = 'carbonero' | 'baker' | 'captain' | 'merchant' | 'herbalist';
export type EntityAIState = 'idle' | 'patrol' | 'investigate' | 'chase' | 'flee';

export interface Entity {
  id: string;
  name: string;
  kind: EntityKind;
  role?: EntityRole;
  regionId?: string;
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
  revealedUntilSec: number;
  dialogue?: string;
  gaveGift?: boolean;
}

export interface NoiseRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color?: string;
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
  type:
    | 'attack'
    | 'door'
    | 'chest'
    | 'bush'
    | 'rift'
    | 'talk'
    | 'tree'
    | 'rock'
    | 'stump'
    | 'pickup'
    | 'ash'
    | 'unbarricade';
  label: string;
  entityId?: string;
}

export interface WorldSnapshot {
  day: number;
  minutesOfDay: number; // 0 - 1439
  totalMinutes: number;
  player: PlayerState;
}
