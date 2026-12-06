import type { Item, PlayerState, TileEdictType, TileObjectType } from './types';
import type { WorldManager } from './world';

export type RecipeCategory = 'craft' | 'build' | 'edict';

export interface Recipe {
  id: string;
  name: string;
  category: RecipeCategory;
  description: string;
  ingredients: { itemId: string; label: string; qty: number }[];
  requiresCampfire?: boolean;
  outputItem?: Omit<Item, 'qty'>;
  buildObj?: TileObjectType;
  edictType?: TileEdictType;
}

export const ITEM_TEMPLATES: Record<string, Omit<Item, 'qty'>> = {
  wood_log: {
    id: 'wood_log',
    name: 'Tronco de madera',
    weight: 1.5,
    kind: 'material'
  },
  stone_chunk: {
    id: 'stone_chunk',
    name: 'Piedra tosca',
    weight: 1.2,
    kind: 'material'
  },
  flint: {
    id: 'flint',
    name: 'Pedernal',
    weight: 0.4,
    kind: 'material'
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Mena de hierro',
    weight: 1.0,
    kind: 'material'
  },
  obsidian_shard: {
    id: 'obsidian_shard',
    name: 'Obsidiana',
    weight: 0.6,
    kind: 'material'
  },
  ash: {
    id: 'ash',
    name: 'Ceniza fina',
    weight: 0.15,
    kind: 'material'
  },
  eclipse_shard: {
    id: 'eclipse_shard',
    name: 'Esquirla del Eclipse',
    weight: 0.3,
    kind: 'material'
  },
  livid_shroom: {
    id: 'livid_shroom',
    name: 'Hongo lívido',
    weight: 0.2,
    kind: 'food',
    hungerRestore: 28,
    magicAdd: 22,
    nightVisionMin: 180
  },
  cooked_ration: {
    id: 'cooked_ration',
    name: 'Ración asada',
    weight: 0.35,
    kind: 'food',
    hungerRestore: 48,
    healthRestore: 16,
    energyRestore: 15
  },
  obsidian_salt: {
    id: 'obsidian_salt',
    name: 'Sal de obsidiana',
    weight: 0.2,
    kind: 'herb',
    magicRestore: 60,
    healthRestore: 14
  },
  stone_axe: {
    id: 'stone_axe',
    name: 'Hacha tosca',
    weight: 1.4,
    kind: 'tool'
  },
  iron_pick: {
    id: 'iron_pick',
    name: 'Pico de hierro',
    weight: 1.7,
    kind: 'tool'
  },
  obsidian_blade: {
    id: 'obsidian_blade',
    name: 'Hoja de obsidiana',
    weight: 0.9,
    kind: 'tool'
  }
};

export const RECIPES: Recipe[] = [
  // Oficios, forja y alquimia
  {
    id: 'craft_axe',
    name: 'Hacha tosca',
    category: 'craft',
    description: 'Tala árboles, pica rocas más rápido y golpea más fuerte.',
    ingredients: [
      { itemId: 'wood_log', label: 'Tronco', qty: 1 },
      { itemId: 'stone_chunk', label: 'Piedra', qty: 1 }
    ],
    outputItem: ITEM_TEMPLATES.stone_axe
  },
  {
    id: 'craft_iron_pick',
    name: 'Pico de hierro',
    category: 'craft',
    description: 'Requiere hoguera para forjar. Rompe cualquier roca o veta de un solo golpe.',
    requiresCampfire: true,
    ingredients: [
      { itemId: 'iron_ore', label: 'Hierro', qty: 2 },
      { itemId: 'wood_log', label: 'Tronco', qty: 1 }
    ],
    outputItem: ITEM_TEMPLATES.iron_pick
  },
  {
    id: 'craft_obsidian_blade',
    name: 'Hoja de obsidiana',
    category: 'craft',
    description: 'Filo volcánico letal; inflige daño crítico contra Acechadores del Eclipse.',
    ingredients: [
      { itemId: 'obsidian_shard', label: 'Obsidiana', qty: 2 },
      { itemId: 'flint', label: 'Pedernal', qty: 1 },
      { itemId: 'wood_log', label: 'Tronco', qty: 1 }
    ],
    outputItem: ITEM_TEMPLATES.obsidian_blade
  },
  {
    id: 'craft_obsidian_salt',
    name: 'Sal de obsidiana',
    category: 'craft',
    description: 'Polvo alquímico que absorbe la saturación del Eclipse (-60) y cierra heridas.',
    ingredients: [
      { itemId: 'obsidian_shard', label: 'Obsidiana', qty: 1 },
      { itemId: 'ash', label: 'Ceniza', qty: 1 }
    ],
    outputItem: ITEM_TEMPLATES.obsidian_salt
  },
  {
    id: 'cook_berries',
    name: 'Ración asada (bayas)',
    category: 'craft',
    description: 'Requiere hoguera encendida cerca. Restaura vigor, salud y aliento.',
    requiresCampfire: true,
    ingredients: [{ itemId: 'berries_start', label: 'Bayas', qty: 2 }],
    outputItem: ITEM_TEMPLATES.cooked_ration
  },
  {
    id: 'cook_jerky',
    name: 'Ración asada (carne)',
    category: 'craft',
    description: 'Requiere hoguera encendida cerca. Calienta y potencia carne salada.',
    requiresCampfire: true,
    ingredients: [{ itemId: 'jerky', label: 'Carne salada', qty: 1 }],
    outputItem: ITEM_TEMPLATES.cooked_ration
  },

  // Fuego y refugio
  {
    id: 'build_campfire_flint',
    name: 'Hoguera rápida (pedernal)',
    category: 'build',
    description: 'Enciende una hoguera con menos leña usando chispas de pedernal.',
    ingredients: [
      { itemId: 'wood_log', label: 'Tronco', qty: 1 },
      { itemId: 'flint', label: 'Pedernal', qty: 1 }
    ],
    buildObj: 'campfire'
  },
  {
    id: 'build_campfire',
    name: 'Hoguera de leña',
    category: 'build',
    description: 'Luz cálida y cocina durante 6h; deja ceniza al apagarse. Atrae salteadores.',
    ingredients: [
      { itemId: 'wood_log', label: 'Tronco', qty: 2 },
      { itemId: 'stone_chunk', label: 'Piedra', qty: 1 }
    ],
    buildObj: 'campfire'
  },
  {
    id: 'build_brazier',
    name: 'Brasero del Eclipse',
    category: 'build',
    description: 'Llama fría por 12h. Espanta salteadores humanos, pero atrae acechadores.',
    ingredients: [
      { itemId: 'stone_chunk', label: 'Piedra', qty: 2 },
      { itemId: 'eclipse_shard', label: 'Esquirla', qty: 1 }
    ],
    buildObj: 'brazier'
  },
  {
    id: 'build_wood_wall',
    name: 'Empalizada de madera',
    category: 'build',
    description: 'Bloquea el paso y la línea de visión en cualquier casilla.',
    ingredients: [{ itemId: 'wood_log', label: 'Tronco', qty: 2 }],
    buildObj: 'wood_wall'
  },
  {
    id: 'build_stone_wall',
    name: 'Muro de piedra',
    category: 'build',
    description: 'Pared sólida medieval resistente para fortificar tu refugio.',
    ingredients: [{ itemId: 'stone_chunk', label: 'Piedra', qty: 2 }],
    buildObj: 'wall'
  },
  {
    id: 'build_door',
    name: 'Puerta de roble',
    category: 'build',
    description: 'Se puede abrir, cerrar y atrancar con troncos.',
    ingredients: [{ itemId: 'wood_log', label: 'Tronco', qty: 2 }],
    buildObj: 'door_closed'
  },
  {
    id: 'build_chest',
    name: 'Arcón de madera',
    category: 'build',
    description: 'Almacenamiento persistente para descargar peso de tu mochila.',
    ingredients: [{ itemId: 'wood_log', label: 'Tronco', qty: 2 }],
    buildObj: 'chest'
  },
  {
    id: 'build_stakes',
    name: 'Estacas defensivas',
    category: 'build',
    description: 'Frenan y hieren a enemigos que las crucen sin bloquearte el paso.',
    ingredients: [{ itemId: 'wood_log', label: 'Tronco', qty: 1 }],
    buildObj: 'stakes'
  },

  // Edictos en el suelo
  {
    id: 'edict_silence',
    name: 'Edicto de Silencio',
    category: 'edict',
    description: 'Anula todo ruido en un radio de 3.5 casillas durante 24h (ideal para talar o dormir).',
    ingredients: [
      { itemId: 'ash', label: 'Ceniza', qty: 1 },
      { itemId: 'stone_chunk', label: 'Piedra', qty: 1 }
    ],
    edictType: 'silence'
  },
  {
    id: 'edict_watcher',
    name: 'Edicto de Vigía',
    category: 'edict',
    description: 'Sello de lacre en el suelo: si un hostil lo pisa, revela su silueta a través de muros.',
    ingredients: [
      { itemId: 'ash', label: 'Ceniza', qty: 1 },
      { itemId: 'berries_start', label: 'Bayas', qty: 1 }
    ],
    edictType: 'watcher'
  },
  {
    id: 'edict_repel',
    name: 'Edicto de Rechazo',
    category: 'edict',
    description: 'Línea rúnica durante 12h que quema y frena a los Acechadores del Eclipse.',
    ingredients: [
      { itemId: 'ash', label: 'Ceniza', qty: 1 },
      { itemId: 'eclipse_shard', label: 'Esquirla', qty: 1 }
    ],
    edictType: 'repel'
  }
];

export const GROUND_CRAFT_RADIUS = 2.6;

export function countAvailableItem(
  player: PlayerState,
  world: WorldManager,
  itemId: string
): number {
  const inBag = player.inventory
    .filter((i) => i.id === itemId)
    .reduce((sum, i) => sum + i.qty, 0);
  const onGround = world.countGroundItemsNear(player.x, player.y, GROUND_CRAFT_RADIUS, itemId);
  return inBag + onGround;
}

export function canCraftRecipe(
  recipe: Recipe,
  player: PlayerState,
  world: WorldManager,
  nearCampfire: boolean
): boolean {
  if (recipe.requiresCampfire && !nearCampfire) return false;
  return recipe.ingredients.every(
    (ing) => countAvailableItem(player, world, ing.itemId) >= ing.qty
  );
}

export function consumeMaterials(
  ingredients: { itemId: string; qty: number }[],
  player: PlayerState,
  world: WorldManager
) {
  for (const ing of ingredients) {
    let remaining = world.consumeGroundItemsNear(
      player.x,
      player.y,
      GROUND_CRAFT_RADIUS,
      ing.itemId,
      ing.qty
    );

    if (remaining > 0) {
      const nextInv: Item[] = [];
      for (const it of player.inventory) {
        if (it.id === ing.itemId && remaining > 0) {
          const take = Math.min(it.qty, remaining);
          remaining -= take;
          if (it.qty - take > 0) {
            nextInv.push({ ...it, qty: it.qty - take });
          }
        } else {
          nextInv.push(it);
        }
      }
      player.inventory = nextInv;
    }
  }
}

export function findPlacementTile(
  player: PlayerState,
  world: WorldManager,
  forEdict: boolean
): { tx: number; ty: number } | null {
  const ptx = Math.floor(player.x);
  const pty = Math.floor(player.y);

  if (forEdict) {
    const here = world.getTileIfLoaded(ptx, pty);
    if (here && here.ground !== 'water' && (!here.edict || here.edict === 'none')) {
      return { tx: ptx, ty: pty };
    }
  }

  const fx = Math.floor(player.x + Math.cos(player.lookAngle) * 1.15);
  const fy = Math.floor(player.y + Math.sin(player.lookAngle) * 1.15);

  const candidates = [
    { tx: fx, ty: fy },
    { tx: ptx + 1, ty: pty },
    { tx: ptx - 1, ty: pty },
    { tx: ptx, ty: pty + 1 },
    { tx: ptx, ty: pty - 1 },
    { tx: ptx + 1, ty: pty + 1 },
    { tx: ptx - 1, ty: pty - 1 }
  ];

  for (const c of candidates) {
    if (!forEdict && c.tx === ptx && c.ty === pty) continue;
    const tile = world.getTileIfLoaded(c.tx, c.ty);
    if (!tile || tile.ground === 'water') continue;
    if (forEdict) {
      if (!tile.edict || tile.edict === 'none') return c;
    } else if (tile.obj === 'none' || tile.obj === 'stump') {
      return c;
    }
  }

  return null;
}
