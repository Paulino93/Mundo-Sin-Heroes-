import type { EntityRole, Item } from './types';

export type RegionKind = 'haven' | 'village' | 'outpost' | 'town' | 'shrine' | 'ruin';
export type RegionCondition = 'estable' | 'bonanza' | 'hambruna' | 'asedio' | 'brote_arcano';

export interface MacroRegion {
  id: string;
  name: string;
  subtitle: string;
  kind: RegionKind;
  cx: number;
  cy: number;
  sizeX: number;
  sizeY: number;
  npcLocalX?: number;
  npcLocalY?: number;
  npcName?: string;
  npcRole?: EntityRole;
  food: number;
  wealth: number;
  security: number;
  eclipsePressure: number;
  coins: number;
  stock: Record<string, number>;
  condition: RegionCondition;
  discovered: boolean;
}

export interface MacroRumor {
  id: string;
  day: number;
  regionId: string;
  text: string;
  tone: 'neutral' | 'warn' | 'arcane' | 'gold';
}

export interface MacroState {
  lastSimulatedDay: number;
  trackedRegionId: string | null;
  regions: MacroRegion[];
  rumors: MacroRumor[];
}

export interface TradeOffer {
  item: Omit<Item, 'qty'>;
  buyPrice: number;
  stock: number;
  tag?: string;
}

export const MACRO_ROUTES: [string, string][] = [
  ['haven_cabin', 'village_valceniza'],
  ['haven_cabin', 'outpost_peaje'],
  ['haven_cabin', 'ruin_obelisco'],
  ['haven_cabin', 'shrine_sauces'],
  ['village_valceniza', 'town_oromuerto'],
  ['village_valceniza', 'outpost_peaje'],
  ['ruin_obelisco', 'town_oromuerto'],
  ['shrine_sauces', 'ruin_bastion'],
  ['ruin_obelisco', 'ruin_bastion']
];

const MACRO_STORAGE_KEY = 'emsh_v05_macro';

const BASE_VALUE: Record<string, number> = {
  bread: 4,
  jerky: 5,
  berries_start: 2,
  cooked_ration: 9,
  calm_herb: 7,
  tonic: 8,
  bandage_linen: 6,
  obsidian_salt: 14,
  livid_shroom: 6,
  wood_log: 3,
  stone_chunk: 3,
  flint: 4,
  iron_ore: 8,
  obsidian_shard: 11,
  ash: 3,
  eclipse_shard: 15,
  knife: 12,
  stone_axe: 14,
  iron_pick: 26,
  obsidian_blade: 38
};

export const TRADE_ITEMS: Record<string, Omit<Item, 'qty'>> = {
  bread: { id: 'bread', name: 'Pan de centeno', weight: 0.4, kind: 'food', hungerRestore: 28 },
  jerky: { id: 'jerky', name: 'Carne salada', weight: 0.3, kind: 'food', hungerRestore: 22 },
  berries_start: { id: 'berries_start', name: 'Bayas silvestres', weight: 0.2, kind: 'food', hungerRestore: 14 },
  cooked_ration: {
    id: 'cooked_ration',
    name: 'Ración asada',
    weight: 0.35,
    kind: 'food',
    hungerRestore: 48,
    healthRestore: 16,
    energyRestore: 15
  },
  calm_herb: { id: 'calm_herb', name: 'Salvia cenicienta', weight: 0.2, kind: 'herb', magicRestore: 35 },
  tonic: { id: 'tonic', name: 'Infusión amarga', weight: 0.5, kind: 'herb', energyRestore: 30 },
  bandage_linen: { id: 'bandage_linen', name: 'Vendaje de lino', weight: 0.2, kind: 'herb', healthRestore: 32 },
  obsidian_salt: {
    id: 'obsidian_salt',
    name: 'Sal de obsidiana',
    weight: 0.2,
    kind: 'herb',
    magicRestore: 60,
    healthRestore: 14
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
  wood_log: { id: 'wood_log', name: 'Tronco de madera', weight: 1.5, kind: 'material' },
  stone_chunk: { id: 'stone_chunk', name: 'Piedra tosca', weight: 1.2, kind: 'material' },
  flint: { id: 'flint', name: 'Pedernal', weight: 0.4, kind: 'material' },
  ash: { id: 'ash', name: 'Ceniza fina', weight: 0.15, kind: 'material' },
  iron_ore: { id: 'iron_ore', name: 'Mena de hierro', weight: 1.0, kind: 'material' },
  obsidian_shard: { id: 'obsidian_shard', name: 'Obsidiana', weight: 0.6, kind: 'material' },
  eclipse_shard: { id: 'eclipse_shard', name: 'Esquirla del Eclipse', weight: 0.3, kind: 'material' },
  knife: { id: 'knife', name: 'Cuchillo oxidado', weight: 0.6, kind: 'tool' },
  stone_axe: { id: 'stone_axe', name: 'Hacha tosca', weight: 1.4, kind: 'tool' },
  iron_pick: { id: 'iron_pick', name: 'Pico de hierro', weight: 1.7, kind: 'tool' },
  obsidian_blade: { id: 'obsidian_blade', name: 'Hoja de obsidiana', weight: 0.9, kind: 'tool' }
};

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function seededUnit(seed: number): number {
  let n = Math.imul(seed, 1664525) + 1013904223;
  n = (n ^ (n >>> 15)) * 2246822519;
  return ((n ^ (n >>> 13)) >>> 0) / 4294967295;
}

function evaluateCondition(r: MacroRegion): RegionCondition {
  if (r.kind === 'ruin') return 'brote_arcano';
  if (r.kind === 'haven') return 'estable';
  if (r.eclipsePressure >= 68) return 'brote_arcano';
  if (r.food <= 34) return 'hambruna';
  if (r.security <= 36) return 'asedio';
  if (r.food >= 72 && r.wealth >= 68 && r.security >= 62) return 'bonanza';
  return 'estable';
}

export function buildStockForRegion(kind: RegionKind, condition: RegionCondition): Record<string, number> {
  const famine = condition === 'hambruna';
  const boom = condition === 'bonanza';
  const siege = condition === 'asedio';
  const arcane = condition === 'brote_arcano';

  if (kind === 'village') {
    return {
      bread: famine ? 0 : boom ? 6 : 3,
      cooked_ration: famine ? 0 : boom ? 4 : 2,
      bandage_linen: siege ? 1 : 3,
      ash: 4
    };
  }
  if (kind === 'outpost') {
    return {
      knife: 2,
      stone_axe: siege ? 1 : 2,
      iron_pick: 1,
      flint: 5,
      bandage_linen: siege ? 1 : 3,
      jerky: famine ? 0 : 2
    };
  }
  if (kind === 'shrine') {
    return {
      calm_herb: arcane ? 1 : 4,
      obsidian_salt: arcane ? 1 : 2,
      tonic: 3,
      ash: 5
    };
  }
  if (kind === 'town') {
    return {
      bread: famine ? 1 : boom ? 5 : 3,
      cooked_ration: famine ? 0 : boom ? 4 : 2,
      jerky: famine ? 1 : 4,
      calm_herb: arcane ? 1 : 3,
      tonic: 3,
      obsidian_salt: arcane ? 1 : 2,
      iron_ore: siege ? 1 : 3,
      flint: 4,
      stone_axe: 2,
      iron_pick: boom ? 2 : 1
    };
  }
  return {};
}

function defaultCoinsForRegion(kind: RegionKind, wealth: number): number {
  const base = kind === 'town' ? 90 : kind === 'outpost' ? 60 : kind === 'village' ? 42 : 34;
  return Math.max(15, Math.round((base * (0.6 + wealth / 100))));
}

export function createInitialMacroState(currentDay = 1): MacroState {
  const regions: MacroRegion[] = [
    {
      id: 'haven_cabin',
      name: 'Cabaña del Carbonero',
      subtitle: 'Refugio del claro',
      kind: 'haven',
      cx: 0,
      cy: 0,
      sizeX: 1,
      sizeY: 1,
      food: 60,
      wealth: 25,
      security: 68,
      eclipsePressure: 22,
      coins: 0,
      stock: {},
      condition: 'estable',
      discovered: true
    },
    {
      id: 'village_valceniza',
      name: 'Valceniza',
      subtitle: 'Aldea de hornos y trigo',
      kind: 'village',
      cx: 0,
      cy: 3,
      sizeX: 2,
      sizeY: 2,
      npcLocalX: 14.5,
      npcLocalY: 14.2,
      npcName: 'Elara, la panadera',
      npcRole: 'baker',
      food: 42,
      wealth: 45,
      security: 48,
      eclipsePressure: 24,
      coins: 46,
      stock: buildStockForRegion('village', 'estable'),
      condition: 'estable',
      discovered: false
    },
    {
      id: 'outpost_peaje',
      name: 'Puente del Peaje',
      subtitle: 'Bastión de milicia errante',
      kind: 'outpost',
      cx: -3,
      cy: 2,
      sizeX: 2,
      sizeY: 2,
      npcLocalX: 17.5,
      npcLocalY: 12.2,
      npcName: 'Capitán Varo',
      npcRole: 'captain',
      food: 54,
      wealth: 62,
      security: 72,
      eclipsePressure: 18,
      coins: 72,
      stock: buildStockForRegion('outpost', 'estable'),
      condition: 'estable',
      discovered: false
    },
    {
      id: 'town_oromuerto',
      name: 'Burgo de Oromuerto',
      subtitle: 'Plaza de cambistas y sal',
      kind: 'town',
      cx: 3,
      cy: 4,
      sizeX: 2,
      sizeY: 2,
      npcLocalX: 12.5,
      npcLocalY: 13.3,
      npcName: 'Mercader Silvano',
      npcRole: 'merchant',
      food: 68,
      wealth: 84,
      security: 66,
      eclipsePressure: 32,
      coins: 125,
      stock: buildStockForRegion('town', 'bonanza'),
      condition: 'bonanza',
      discovered: false
    },
    {
      id: 'shrine_sauces',
      name: 'Lago de los Sauces',
      subtitle: 'Ermita de herbolaria',
      kind: 'shrine',
      cx: -3,
      cy: -3,
      sizeX: 1,
      sizeY: 1,
      npcLocalX: 9.5,
      npcLocalY: 7.5,
      npcName: 'Sora, la herbolaria',
      npcRole: 'herbalist',
      food: 56,
      wealth: 38,
      security: 54,
      eclipsePressure: 52,
      coins: 38,
      stock: buildStockForRegion('shrine', 'estable'),
      condition: 'estable',
      discovered: false
    },
    {
      id: 'ruin_obelisco',
      name: 'Grieta del Obelisco',
      subtitle: 'Ruina arcana imperial',
      kind: 'ruin',
      cx: 3,
      cy: 0,
      sizeX: 1,
      sizeY: 1,
      food: 10,
      wealth: 70,
      security: 14,
      eclipsePressure: 86,
      coins: 0,
      stock: {},
      condition: 'brote_arcano',
      discovered: false
    },
    {
      id: 'ruin_bastion',
      name: 'Bastión Calcinado',
      subtitle: 'Ciudadela caída del norte',
      kind: 'ruin',
      cx: 2,
      cy: -4,
      sizeX: 1,
      sizeY: 1,
      food: 8,
      wealth: 82,
      security: 10,
      eclipsePressure: 90,
      coins: 0,
      stock: {},
      condition: 'brote_arcano',
      discovered: false
    }
  ];

  return {
    lastSimulatedDay: currentDay,
    trackedRegionId: 'village_valceniza',
    regions,
    rumors: [
      {
        id: 'rumor_init_1',
        day: currentDay,
        regionId: 'village_valceniza',
        text: 'Valceniza mantiene encendidos sus hornos al sur del camino; buscan hierbas y hierro.',
        tone: 'neutral'
      },
      {
        id: 'rumor_init_2',
        day: currentDay,
        regionId: 'town_oromuerto',
        text: 'El Burgo de Oromuerto paga bien por esquirlas del Eclipse y raciones frescas.',
        tone: 'gold'
      },
      {
        id: 'rumor_init_3',
        day: currentDay,
        regionId: 'ruin_obelisco',
        text: 'Nadie vuelve del este sin fiebre del Eclipse; dicen que brota obsidiana junto al Obelisco.',
        tone: 'arcane'
      }
    ]
  };
}

export function loadMacroState(currentDay: number): MacroState {
  const fallback = createInitialMacroState(currentDay);
  try {
    const raw = localStorage.getItem(MACRO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MacroState>;
      if (parsed.regions && parsed.regions.length === fallback.regions.length) {
        const hydrated = parsed.regions.map((saved, idx) => {
          const def = fallback.regions[idx];
          return {
            ...def,
            ...saved,
            sizeX: def.sizeX,
            sizeY: def.sizeY,
            npcLocalX: def.npcLocalX,
            npcLocalY: def.npcLocalY,
            coins: saved.coins ?? defaultCoinsForRegion(def.kind, saved.wealth ?? def.wealth),
            stock:
              saved.stock && Object.keys(saved.stock).length > 0
                ? saved.stock
                : buildStockForRegion(def.kind, saved.condition ?? def.condition)
          };
        });
        return {
          lastSimulatedDay: parsed.lastSimulatedDay ?? currentDay,
          trackedRegionId: parsed.trackedRegionId ?? null,
          regions: hydrated,
          rumors: parsed.rumors ?? fallback.rumors
        };
      }
    }
  } catch {
    // noop
  }
  return fallback;
}

export function saveMacroState(state: MacroState) {
  try {
    localStorage.setItem(MACRO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // noop
  }
}

export function clearMacroState() {
  try {
    localStorage.removeItem(MACRO_STORAGE_KEY);
  } catch {
    // noop
  }
}

export function getRegionCoveringChunk(
  cx: number,
  cy: number,
  state?: MacroState
): { region: MacroRegion; ox: number; oy: number } | null {
  const list = state?.regions ?? createInitialMacroState(1).regions;
  for (const r of list) {
    const sx = r.sizeX ?? 1;
    const sy = r.sizeY ?? 1;
    if (cx >= r.cx && cx < r.cx + sx && cy >= r.cy && cy < r.cy + sy) {
      return { region: r, ox: cx - r.cx, oy: cy - r.cy };
    }
  }
  return null;
}

export function getRegionAtChunk(cx: number, cy: number, state?: MacroState): MacroRegion | null {
  return getRegionCoveringChunk(cx, cy, state)?.region ?? null;
}

export function getRegionById(state: MacroState, id: string | null): MacroRegion | null {
  if (!id) return null;
  return state.regions.find((r) => r.id === id) ?? null;
}

export function getRegionWorldCenter(region: MacroRegion): { x: number; y: number } {
  const sx = region.sizeX ?? 1;
  const sy = region.sizeY ?? 1;
  if (sx > 1 || sy > 1) {
    return {
      x: region.cx * 16 + 15.5,
      y: region.cy * 16 + 15.5
    };
  }
  return {
    x: region.cx * 16 + (region.npcLocalX ?? 8),
    y: region.cy * 16 + (region.npcLocalY ?? 8)
  };
}

export function advanceMacroDay(state: MacroState, newDay: number): MacroRumor[] {
  if (newDay <= state.lastSimulatedDay) return [];
  const generated: MacroRumor[] = [];

  for (let d = state.lastSimulatedDay + 1; d <= newDay; d++) {
    for (let idx = 0; idx < state.regions.length; idx++) {
      const r = state.regions[idx];
      if (r.kind === 'haven' || r.kind === 'ruin') continue;

      const roll = seededUnit(d * 97 + idx * 31);
      const prevCond = r.condition;

      const foodDrift = r.kind === 'village' ? 4 : -4;
      const wealthDrift = r.kind === 'town' ? 3 : -1;
      const secDrift = r.kind === 'outpost' ? 3 : -2;
      const eclipseDrift = r.kind === 'shrine' ? 3 : 2;

      r.food = clamp(r.food + foodDrift + (roll - 0.52) * 20);
      r.wealth = clamp(r.wealth + wealthDrift + (seededUnit(d * 53 + idx) - 0.48) * 14);
      r.security = clamp(r.security + secDrift + (seededUnit(d * 71 + idx) - 0.52) * 18);
      r.eclipsePressure = clamp(
        r.eclipsePressure + eclipseDrift + (seededUnit(d * 113 + idx) - 0.46) * 18
      );

      if (roll < 0.14) {
        r.security = clamp(r.security - 20);
        r.food = clamp(r.food - 12);
      } else if (roll > 0.88) {
        r.food = clamp(r.food + 16);
        r.wealth = clamp(r.wealth + 12);
      } else if (roll > 0.46 && roll < 0.56) {
        r.eclipsePressure = clamp(r.eclipsePressure + 18);
      }

      r.condition = evaluateCondition(r);
      // Reabastecimiento diario finito según el estado actual de la región
      r.coins = Math.max(r.coins, defaultCoinsForRegion(r.kind, r.wealth));
      const dailyStock = buildStockForRegion(r.kind, r.condition);
      const nextStock: Record<string, number> = { ...r.stock };
      for (const [itemId, targetQty] of Object.entries(dailyStock)) {
        const curr = nextStock[itemId] ?? 0;
        nextStock[itemId] = targetQty === 0 ? Math.min(curr, 1) : Math.max(curr, targetQty);
      }
      r.stock = nextStock;

      if (r.condition !== prevCond) {
        let text = '';
        let tone: MacroRumor['tone'] = 'neutral';

        if (r.condition === 'hambruna') {
          text = `Escasez en ${r.name}: los puestos están vacíos y pagan el doble por víveres.`;
          tone = 'warn';
        } else if (r.condition === 'asedio') {
          text = `Salteadores acechan las entradas de ${r.name}; la guardia busca hierro y armas.`;
          tone = 'warn';
        } else if (r.condition === 'brote_arcano') {
          text = `Brote del Eclipse sobre ${r.name}: pagan fortunas por salvia y sal de obsidiana.`;
          tone = 'arcane';
        } else if (r.condition === 'bonanza') {
          text = `Buena cosecha y comercio en ${r.name}: los puestos rebosan mercancía.`;
          tone = 'gold';
        } else {
          text = `${r.name} recupera una tensa calma tras los últimos días.`;
          tone = 'neutral';
        }

        const rumor: MacroRumor = {
          id: `r_${d}_${r.id}`,
          day: d,
          regionId: r.id,
          text,
          tone
        };
        state.rumors.unshift(rumor);
        generated.push(rumor);
      }
    }
  }

  state.lastSimulatedDay = newDay;
  state.rumors = state.rumors.slice(0, 12);
  saveMacroState(state);
  return generated;
}

export function getRegionDialogue(region: MacroRegion): string {
  switch (region.condition) {
    case 'hambruna':
      return `En ${region.name} los puestos apenas tienen grano. Si traes pan, carne o raciones asadas, pagaremos el doble hasta que alcancen las arcas.`;
    case 'asedio':
      return `Los salteadores rondan ${region.name} cada noche. Los guardias apenas dan abasto; compramos hierro, vendajes y herramientas al instante.`;
    case 'brote_arcano':
      return `El aire de ${region.name} sabe a ceniza y violeta. Si traes salvia o sal de obsidiana te la compramos antes de que caiga la noche.`;
    case 'bonanza':
      return `Corren días prósperos en ${region.name}. Hay mercancía fresca en los toldos y monedas en la caja para trocar.`;
    default:
      return `${region.name} aguanta a base de trueque y guardia propia. Lo que ves en el puesto es todo lo que queda hoy.`;
  }
}

export function getRoleFromNpcName(npcName: string, region: MacroRegion): EntityRole {
  const low = npcName.toLowerCase();
  if (low.includes('herrero')) return 'smith';
  if (low.includes('alquimista')) return 'alchemist';
  if (low.includes('panadera')) return 'baker';
  if (low.includes('capitán')) return 'captain';
  if (low.includes('herbolaria')) return 'herbalist';
  return region.npcRole ?? 'merchant';
}

export function getRegionTradeCatalog(region: MacroRegion, npcName?: string): TradeOffer[] {
  const role = npcName ? getRoleFromNpcName(npcName, region) : region.npcRole ?? 'merchant';
  const multFood =
    region.condition === 'hambruna' ? 1.85 : region.condition === 'bonanza' ? 0.8 : 1;
  const multHerb = region.condition === 'brote_arcano' ? 1.75 : 1;
  const multGear = region.condition === 'asedio' ? 1.5 : 1;

  const make = (id: string, mult: number, tag?: string): TradeOffer => {
    const item = TRADE_ITEMS[id];
    const base = BASE_VALUE[id] ?? 6;
    const stock = region.stock[id] ?? 0;
    return {
      item,
      buyPrice: Math.max(2, Math.round(base * mult)),
      stock,
      tag: stock === 0 ? 'Agotado' : tag
    };
  };

  let baseIds: { id: string; mult: number; tag?: string }[];

  if (role === 'baker') {
    baseIds = [
      { id: 'bread', mult: multFood, tag: region.condition === 'hambruna' ? 'Escaso' : 'Horneado' },
      { id: 'cooked_ration', mult: multFood },
      { id: 'bandage_linen', mult: 1 },
      { id: 'ash', mult: 1 }
    ];
  } else if (role === 'smith') {
    baseIds = [
      { id: 'iron_pick', mult: multGear, tag: 'Forja' },
      { id: 'stone_axe', mult: multGear },
      { id: 'knife', mult: multGear },
      { id: 'iron_ore', mult: multGear },
      { id: 'flint', mult: 1 }
    ];
  } else if (role === 'alchemist') {
    baseIds = [
      { id: 'obsidian_salt', mult: multHerb, tag: 'Alquimia' },
      { id: 'calm_herb', mult: multHerb },
      { id: 'tonic', mult: 1 },
      { id: 'ash', mult: 0.9 }
    ];
  } else if (role === 'captain') {
    baseIds = [
      { id: 'knife', mult: multGear },
      { id: 'stone_axe', mult: multGear },
      { id: 'iron_pick', mult: multGear, tag: 'Forjado' },
      { id: 'flint', mult: 1 },
      { id: 'bandage_linen', mult: multGear },
      { id: 'jerky', mult: multFood }
    ];
  } else if (role === 'herbalist') {
    baseIds = [
      { id: 'calm_herb', mult: multHerb * 0.85, tag: 'Cosecha' },
      { id: 'obsidian_salt', mult: multHerb * 0.9, tag: 'Alquimia' },
      { id: 'tonic', mult: 1 },
      { id: 'ash', mult: 0.9 }
    ];
  } else {
    baseIds = [
      { id: 'bread', mult: multFood },
      { id: 'cooked_ration', mult: multFood },
      { id: 'jerky', mult: multFood },
      { id: 'calm_herb', mult: multHerb },
      { id: 'tonic', mult: 1 },
      { id: 'obsidian_salt', mult: multHerb }
    ];
  }

  const offers = baseIds.map((b) => make(b.id, b.mult, b.tag));

  // Mostrar también artículos que el jugador haya vendido a esta región si tienen existencias
  const seen = new Set(baseIds.map((b) => b.id));
  for (const [itemId, qty] of Object.entries(region.stock)) {
    if (qty > 0 && !seen.has(itemId) && TRADE_ITEMS[itemId]) {
      offers.push(make(itemId, 1.15, 'Recibido'));
    }
  }

  return offers;
}

export function getSellPriceInRegion(item: Item, region: MacroRegion): { price: number; bonus?: string } {
  if (item.id === 'coins') return { price: 0 };
  const base = BASE_VALUE[item.id] ?? 3;
  let mult = 0.72;
  let bonus: string | undefined;

  if (region.condition === 'hambruna' && item.kind === 'food') {
    mult = 1.65;
    bonus = 'Demanda urgente';
  } else if (
    region.condition === 'brote_arcano' &&
    (item.id === 'calm_herb' || item.id === 'obsidian_salt')
  ) {
    mult = 1.6;
    bonus = 'Urgente';
  } else if (
    region.condition === 'asedio' &&
    (item.id === 'iron_ore' || item.id === 'bandage_linen' || item.kind === 'tool')
  ) {
    mult = 1.45;
    bonus = 'Guerra';
  } else if (region.kind === 'town' && (item.id === 'eclipse_shard' || item.id === 'obsidian_shard')) {
    mult = 1.35;
    bonus = 'Rareza';
  } else if (region.kind === 'shrine' && (item.id === 'livid_shroom' || item.id === 'eclipse_shard')) {
    mult = 1.35;
    bonus = 'Interés arcano';
  }

  return { price: Math.max(1, Math.round(base * mult)), bonus };
}

export function applyPurchaseFromRegion(region: MacroRegion, itemId: string, pricePaid: number): boolean {
  const current = region.stock[itemId] ?? 0;
  if (current <= 0) return false;
  region.stock[itemId] = current - 1;
  region.coins += pricePaid;
  return true;
}

export function applyTradeImpactToRegion(
  region: MacroRegion,
  soldItem: Item,
  pricePaid: number
): string | null {
  const prev = region.condition;
  region.coins = Math.max(0, region.coins - pricePaid);
  region.stock[soldItem.id] = (region.stock[soldItem.id] ?? 0) + 1;

  if (soldItem.kind === 'food') {
    region.food = clamp(region.food + 12);
  } else if (soldItem.id === 'calm_herb' || soldItem.id === 'obsidian_salt') {
    region.eclipsePressure = clamp(region.eclipsePressure - 14);
  } else if (
    soldItem.id === 'iron_ore' ||
    soldItem.id === 'bandage_linen' ||
    soldItem.kind === 'tool'
  ) {
    region.security = clamp(region.security + 10);
  } else if (soldItem.id === 'eclipse_shard' || soldItem.id === 'obsidian_shard') {
    region.wealth = clamp(region.wealth + 8);
  }

  region.condition = evaluateCondition(region);
  if (region.condition !== prev && region.condition === 'estable') {
    return `Tus suministros estabilizaron ${region.name}`;
  }
  return null;
}

export function getRegionMurmur(
  region: MacroRegion | null,
  role: EntityRole | undefined,
  isNight: boolean,
  seed: number
): string {
  if (isNight) {
    const nightLines =
      role === 'guard'
        ? ['Ojos abiertos en la muralla...', 'Algo se movió entre los pinos.', 'Mantén el farol cerca.']
        : ['El mercado abre al alba.', 'Mejor quedarse junto al fuego.', 'No camines solo de noche.'];
    return nightLines[Math.abs(seed) % nightLines.length];
  }

  if (!region) {
    const wildLines = ['Los caminos ya no tienen dueño.', 'Lleva salvia si vas al este.'];
    return wildLines[Math.abs(seed) % wildLines.length];
  }

  if (region.condition === 'hambruna') {
    const lines = [
      'Ni un saco de harina en el horno...',
      'Tres días sin carreta de Oromuerto.',
      'El trigo se secó antes de espigar.',
      'Pagarían oro por una ración caliente.'
    ];
    return lines[Math.abs(seed) % lines.length];
  }

  if (region.condition === 'asedio') {
    const lines = [
      'Los salteadores atacaron el camino sur.',
      'Falta hierro para nuevas lanzas.',
      'La guardia dobló la ronda hoy.'
    ];
    return lines[Math.abs(seed) % lines.length];
  }

  if (region.condition === 'brote_arcano') {
    const lines = [
      'El aire huele a ceniza del Eclipse...',
      'Dicen que un acechador rondó el pozo.',
      'No salgas sin salvia ni sal negra.'
    ];
    return lines[Math.abs(seed) % lines.length];
  }

  if (region.condition === 'bonanza') {
    const lines = [
      'Los toldos amanecieron llenos hoy.',
      'Buena semana para el trueque.',
      'Corre moneda imperial en la plaza.'
    ];
    return lines[Math.abs(seed) % lines.length];
  }

  const calmLines =
    role === 'guard'
      ? ['Todo tranquilo en el perímetro.', 'Paso libre si guardas el arma.']
      : ['Pan recién salido del horno.', '¿Traes hierro o bayas del bosque?', 'El agua del pozo está fría hoy.'];
  return calmLines[Math.abs(seed) % calmLines.length];
}
