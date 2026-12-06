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
  npcLocalX?: number;
  npcLocalY?: number;
  npcName?: string;
  npcRole?: EntityRole;
  food: number;            // 0 - 100
  wealth: number;          // 0 - 100
  security: number;        // 0 - 100
  eclipsePressure: number; // 0 - 100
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

const TRADE_ITEMS: Record<string, Omit<Item, 'qty'>> = {
  bread: { id: 'bread', name: 'Pan de centeno', weight: 0.4, kind: 'food', hungerRestore: 28 },
  jerky: { id: 'jerky', name: 'Carne salada', weight: 0.3, kind: 'food', hungerRestore: 22 },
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
  flint: { id: 'flint', name: 'Pedernal', weight: 0.4, kind: 'material' },
  ash: { id: 'ash', name: 'Ceniza fina', weight: 0.15, kind: 'material' },
  iron_ore: { id: 'iron_ore', name: 'Mena de hierro', weight: 1.0, kind: 'material' },
  knife: { id: 'knife', name: 'Cuchillo oxidado', weight: 0.6, kind: 'tool' },
  stone_axe: { id: 'stone_axe', name: 'Hacha tosca', weight: 1.4, kind: 'tool' },
  iron_pick: { id: 'iron_pick', name: 'Pico de hierro', weight: 1.7, kind: 'tool' }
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

export function createInitialMacroState(currentDay = 1): MacroState {
  const regions: MacroRegion[] = [
    {
      id: 'haven_cabin',
      name: 'Cabaña del Carbonero',
      subtitle: 'Refugio del claro',
      kind: 'haven',
      cx: 0,
      cy: 0,
      food: 60,
      wealth: 25,
      security: 68,
      eclipsePressure: 22,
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
      npcLocalX: 8.5,
      npcLocalY: 9.5,
      npcName: 'Elara, la panadera',
      npcRole: 'baker',
      food: 42,
      wealth: 45,
      security: 48,
      eclipsePressure: 24,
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
      npcLocalX: 7.5,
      npcLocalY: 8.5,
      npcName: 'Capitán Varo',
      npcRole: 'captain',
      food: 54,
      wealth: 62,
      security: 72,
      eclipsePressure: 18,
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
      npcLocalX: 7.5,
      npcLocalY: 9.5,
      npcName: 'Mercader Silvano',
      npcRole: 'merchant',
      food: 68,
      wealth: 84,
      security: 66,
      eclipsePressure: 32,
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
      npcLocalX: 9.5,
      npcLocalY: 7.5,
      npcName: 'Sora, la herbolaria',
      npcRole: 'herbalist',
      food: 56,
      wealth: 38,
      security: 54,
      eclipsePressure: 52,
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
      food: 10,
      wealth: 70,
      security: 14,
      eclipsePressure: 86,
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
      food: 8,
      wealth: 82,
      security: 10,
      eclipsePressure: 90,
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
        return {
          lastSimulatedDay: parsed.lastSimulatedDay ?? currentDay,
          trackedRegionId: parsed.trackedRegionId ?? null,
          regions: parsed.regions,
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

export function getRegionAtChunk(cx: number, cy: number, state?: MacroState): MacroRegion | null {
  const list = state?.regions ?? createInitialMacroState(1).regions;
  return list.find((r) => r.cx === cx && r.cy === cy) ?? null;
}

export function getRegionById(state: MacroState, id: string | null): MacroRegion | null {
  if (!id) return null;
  return state.regions.find((r) => r.id === id) ?? null;
}

export function getRegionWorldCenter(region: MacroRegion): { x: number; y: number } {
  return {
    x: region.cx * 16 + (region.npcLocalX ?? 8),
    y: region.cy * 16 + (region.npcLocalY ?? 8)
  };
}

// Simula el paso de los días en todo el continente sin intervención obligatoria del jugador
export function advanceMacroDay(state: MacroState, newDay: number): MacroRumor[] {
  if (newDay <= state.lastSimulatedDay) return [];
  const generated: MacroRumor[] = [];

  for (let d = state.lastSimulatedDay + 1; d <= newDay; d++) {
    for (let idx = 0; idx < state.regions.length; idx++) {
      const r = state.regions[idx];
      if (r.kind === 'haven' || r.kind === 'ruin') continue;

      const roll = seededUnit(d * 97 + idx * 31);
      const prevCond = r.condition;

      // Deriva diaria orgánica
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

      // Eventos continentales puntuales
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

      if (r.condition !== prevCond) {
        let text = '';
        let tone: MacroRumor['tone'] = 'neutral';

        if (r.condition === 'hambruna') {
          text = `Escasez en ${r.name}: los víveres alcanzan precios de desesperación.`;
          tone = 'warn';
        } else if (r.condition === 'asedio') {
          text = `Salteadores acechan las entradas de ${r.name}; buscan hierro y armas.`;
          tone = 'warn';
        } else if (r.condition === 'brote_arcano') {
          text = `Brote del Eclipse sobre ${r.name}: sus vecinos pagan fortunas por salvia y sal de obsidiana.`;
          tone = 'arcane';
        } else if (r.condition === 'bonanza') {
          text = `Llegó una caravana a ${r.name}; sus arcas rebosan de monedas imperiales.`;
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
      return `En ${region.name} apenas queda grano para pasar la semana. Si traes pan, carne o raciones asadas, te pagaremos el doble en monedas imperiales.`;
    case 'asedio':
      return `Los salteadores merodean ${region.name} cada noche. Necesitamos hierro, vendajes y acero; ten cuidado si acampas con hoguera cerca.`;
    case 'brote_arcano':
      return `El aire de ${region.name} sabe a ceniza y violeta. Los acechadores rondan las tapias; si traes salvia o sal de obsidiana te la compramos al instante.`;
    case 'bonanza':
      return `Corren días prósperos en ${region.name}. Tenemos provisiones abundantes y moneda fresca para comerciar antes de que cambie el viento.`;
    default:
      return `${region.name} resiste como puede sin emperador ni ejércitos. Mira lo que tenemos para trocar y consulta tu Códice antes de volver al camino.`;
  }
}

export function getRegionTradeCatalog(region: MacroRegion): TradeOffer[] {
  const multFood =
    region.condition === 'hambruna' ? 1.85 : region.condition === 'bonanza' ? 0.8 : 1;
  const multHerb = region.condition === 'brote_arcano' ? 1.75 : 1;
  const multGear = region.condition === 'asedio' ? 1.5 : 1;

  const make = (id: string, mult: number, tag?: string): TradeOffer => {
    const item = TRADE_ITEMS[id];
    const base = BASE_VALUE[id] ?? 6;
    return {
      item,
      buyPrice: Math.max(2, Math.round(base * mult)),
      tag
    };
  };

  if (region.kind === 'village') {
    return [
      make('bread', multFood, region.condition === 'hambruna' ? 'Escaso' : 'Horneado'),
      make('cooked_ration', multFood),
      make('bandage_linen', 1),
      make('ash', 1)
    ];
  }

  if (region.kind === 'outpost') {
    return [
      make('knife', multGear),
      make('stone_axe', multGear),
      make('iron_pick', multGear, 'Forjado'),
      make('flint', 1),
      make('bandage_linen', multGear)
    ];
  }

  if (region.kind === 'shrine') {
    return [
      make('calm_herb', multHerb * 0.85, 'Cosecha'),
      make('obsidian_salt', multHerb * 0.9, 'Alquimia'),
      make('tonic', 1),
      make('ash', 0.9)
    ];
  }

  // Burgo de Oromuerto (mercado completo)
  return [
    make('cooked_ration', multFood),
    make('jerky', multFood),
    make('calm_herb', multHerb),
    make('tonic', 1),
    make('obsidian_salt', multHerb),
    make('iron_ore', multGear),
    make('iron_pick', multGear)
  ];
}

export function getSellPriceInRegion(item: Item, region: MacroRegion): { price: number; bonus?: string } {
  if (item.id === 'coins') return { price: 0 };
  const base = BASE_VALUE[item.id] ?? 3;
  let mult = 0.72;
  let bonus: string | undefined;

  if (region.condition === 'hambruna' && item.kind === 'food') {
    mult = 1.65;
    bonus = 'Demanda urgente';
  } else if (region.condition === 'brote_arcano' && (item.id === 'calm_herb' || item.id === 'obsidian_salt')) {
    mult = 1.6;
    bonus = 'Urgente';
  } else if (region.condition === 'asedio' && (item.id === 'iron_ore' || item.id === 'bandage_linen' || item.kind === 'tool')) {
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

// Lo que vendes a un asentamiento altera de verdad su simulación Macro
export function applyTradeImpactToRegion(region: MacroRegion, soldItem: Item): string | null {
  const prev = region.condition;

  if (soldItem.kind === 'food') {
    region.food = clamp(region.food + 12);
  } else if (soldItem.id === 'calm_herb' || soldItem.id === 'obsidian_salt') {
    region.eclipsePressure = clamp(region.eclipsePressure - 14);
  } else if (soldItem.id === 'iron_ore' || soldItem.id === 'bandage_linen' || soldItem.kind === 'tool') {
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
