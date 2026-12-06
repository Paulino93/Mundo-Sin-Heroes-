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
  | 'stakes'
  | 'market_stall'
  | 'well'
  | 'oven'
  | 'lamp_post'
  | 'cart'
  | 'wheat'
  | 'fence'
  | 'barrel';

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
  health: number;
  hunger: number;
  energy: number;
  magic: number;
  nightVisionUntilMin: number;
  maxWeight: number;
  inventory: Item[];
}

export type EntityKind = 'villager' | 'merchant' | 'guard' | 'bandit' | 'stalker';
export type EntityRole =
  | 'carbonero'
  | 'baker'
  | 'captain'
  | 'merchant'
  | 'herbalist'
  | 'smith'
  | 'alchemist'
  | 'guard'
  | 'townsfolk';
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
  workX?: number;
  workY?: number;
  restX?: number;
  restY?: number;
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
  murmur?: string;
  murmurTimer?: number;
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
  minutesOfDay: number;
  totalMinutes: number;
  player: PlayerState;
}
