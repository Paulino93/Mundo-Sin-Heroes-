import React, { useEffect, useRef, useState } from 'react';
import './ui/theme.css';
import type {
  AttackArc,
  Item,
  NearbyAction,
  NoiseRipple,
  PlayerState,
  WorldSnapshot
} from './engine/types';
import { computeVisibility, normalizeAngle, screenDeltaToWorld } from './engine/vision';
import { WorldManager, worldToChunk } from './engine/world';
import { EntityManager } from './engine/entities';
import { getRockVariant } from './engine/sprites';
import {
  advanceMacroDay,
  applyPurchaseFromRegion,
  applyTradeImpactToRegion,
  clearMacroState,
  createInitialMacroState,
  getRegionAtChunk,
  getRegionById,
  getRegionMurmur,
  getRegionWorldCenter,
  getSellPriceInRegion,
  loadMacroState,
  saveMacroState,
  type MacroState,
  type TradeOffer
} from './engine/macro';
import {
  canCraftRecipe,
  consumeMaterials,
  countAvailableItem,
  findPlacementTile,
  ITEM_TEMPLATES,
  RECIPES
} from './engine/crafting';
import { renderGame } from './engine/renderer';
import { HudOverlay, type RecipeViewState } from './ui/HudOverlay';

const SNAPSHOT_KEY = 'emsh_v04_snapshot';

function createInitialSnapshot(): WorldSnapshot {
  return {
    day: 1,
    minutesOfDay: 19 * 60 + 30,
    totalMinutes: 19 * 60 + 30,
    player: {
      x: 7.5,
      y: 11.4,
      lookAngle: -Math.PI / 2,
      sneaking: false,
      lanternOn: true,
      health: 100,
      hunger: 18,
      energy: 92,
      magic: 5,
      nightVisionUntilMin: 0,
      maxWeight: 8,
      inventory: [
        { id: 'waterskin', name: 'Cantimplora de cuero', weight: 0.7, kind: 'misc', qty: 1 },
        {
          id: 'berries_start',
          name: 'Bayas silvestres',
          weight: 0.2,
          kind: 'food',
          hungerRestore: 14,
          qty: 2
        },
        {
          id: 'bandage_linen',
          name: 'Vendaje de lino',
          weight: 0.2,
          kind: 'herb',
          healthRestore: 32,
          qty: 1
        },
        { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 10 }
      ]
    }
  };
}

function loadSnapshot(): WorldSnapshot {
  const fallback = createInitialSnapshot();
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorldSnapshot>;
      return {
        day: parsed.day ?? fallback.day,
        minutesOfDay: parsed.minutesOfDay ?? fallback.minutesOfDay,
        totalMinutes: parsed.totalMinutes ?? fallback.totalMinutes,
        player: {
          ...fallback.player,
          ...(parsed.player ?? {}),
          health: parsed.player?.health ?? 100,
          lanternOn: parsed.player?.lanternOn ?? true,
          nightVisionUntilMin: parsed.player?.nightVisionUntilMin ?? 0
        }
      };
    }
  } catch {
    // noop
  }
  return fallback;
}

function calcWeight(items: Item[]): number {
  return items.reduce((sum, it) => sum + it.weight * it.qty, 0);
}

function countCoins(items: Item[]): number {
  return items.filter((i) => i.id === 'coins').reduce((sum, i) => sum + i.qty, 0);
}

function addItemToList(list: Item[], incoming: Item, qty = 1): Item[] {
  const idx = list.findIndex((i) => i.id === incoming.id);
  if (idx >= 0) {
    return list.map((it, i) => (i === idx ? { ...it, qty: it.qty + qty } : it));
  }
  return [...list, { ...incoming, qty }];
}

function removeQtyFromList(
  list: Item[],
  id: string,
  qtyToRemove: number
): { next: Item[]; removed: Item | null } {
  let remaining = qtyToRemove;
  let removed: Item | null = null;
  const next: Item[] = [];
  for (const it of list) {
    if (it.id === id && remaining > 0) {
      const take = Math.min(it.qty, remaining);
      remaining -= take;
      removed = it;
      if (it.qty - take > 0) next.push({ ...it, qty: it.qty - take });
    } else {
      next.push(it);
    }
  }
  return { next, removed };
}

function hasClearStrikePath(
  world: WorldManager,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const tile = world.getTileIfLoaded(
      Math.floor(x0 + (x1 - x0) * t),
      Math.floor(y0 + (y1 - y0) * t)
    );
    if (!tile) return false;
    if (tile.obj === 'wall' || tile.obj === 'wood_wall' || tile.obj === 'door_closed') {
      return false;
    }
  }
  return true;
}

export default function App() {
  const initialSnap = useRef<WorldSnapshot>(loadSnapshot());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldManager>(new WorldManager());
  const entitiesRef = useRef<EntityManager>(new EntityManager());
  const stateRef = useRef<WorldSnapshot>(initialSnap.current);
  const macroRef = useRef<MacroState>(loadMacroState(initialSnap.current.day));

  const joyRef = useRef({ dx: 0, dy: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const aimPointerRef = useRef<{ id: number | null; x: number; y: number }>({
    id: null,
    x: 0,
    y: 0
  });
  const ripplesRef = useRef<NoiseRipple[]>([]);
  const attackArcsRef = useRef<AttackArc[]>([]);
  const attackCooldownRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const stepDistRef = useRef(0);
  const visibleRef = useRef<Set<string>>(new Set());
  const lastVisRef = useRef({ x: -999, y: -999, angle: -999, force: true });
  const activeChestPosRef = useRef<{ tx: number; ty: number } | null>(null);
  const nearbyActionRef = useRef<NearbyAction | null>(null);

  const [hudTick, setHudTick] = useState(0);
  const [fps, setFps] = useState(0);
  const [nearbyAction, setNearbyAction] = useState<NearbyAction | null>(null);
  const [modalMode, setModalMode] = useState<
    'none' | 'inventory' | 'chest' | 'dialogue' | 'craft' | 'codex' | 'trade'
  >('none');
  const [dialogueState, setDialogueState] = useState({ speaker: '', text: '' });
  const [tradeState, setTradeState] = useState<{ npcName: string; regionId: string } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(
    'Valceniza, Oromuerto y el Peaje crecen a pueblos reales'
  );

  const modalModeRef = useRef(modalMode);
  modalModeRef.current = modalMode;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  const emitNoise = (
    x: number,
    y: number,
    maxRadius: number,
    alpha: number,
    forceColor?: string
  ) => {
    if (worldRef.current.isSilencedAt(x, y) && !forceColor) {
      ripplesRef.current.push({
        x,
        y,
        radius: 0.14,
        maxRadius: 0.85,
        alpha: 0.36,
        color: '132, 189, 223'
      });
      return;
    }

    ripplesRef.current.push({
      x,
      y,
      radius: 0.18,
      maxRadius,
      alpha,
      color: forceColor
    });
    if (!forceColor) {
      entitiesRef.current.notifyNoise(x, y, maxRadius);
    }
  };

  const persistAll = () => {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(stateRef.current));
    } catch {
      // noop
    }
    saveMacroState(macroRef.current);
    worldRef.current.saveAllActive(stateRef.current.totalMinutes);
  };

  const syncMacroAndDiscovery = () => {
    const snap = stateRef.current;
    const macro = macroRef.current;

    if (snap.day > macro.lastSimulatedDay) {
      const news = advanceMacroDay(macro, snap.day);
      if (news.length > 0) {
        notify(`Códice: ${news[0].text}`);
      }
    }

    const { cx, cy } = worldToChunk(snap.player.x, snap.player.y);
    const region = getRegionAtChunk(cx, cy, macro);
    if (region && !region.discovered) {
      region.discovered = true;
      saveMacroState(macro);
      notify(`Descubriste ${region.name} — ${region.subtitle}`);
    }
  };

  const findAdjacentClosedDoor = (player: PlayerState): { tx: number; ty: number } | null => {
    const world = worldRef.current;
    const ptx = Math.floor(player.x);
    const pty = Math.floor(player.y);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        const t = world.getTileIfLoaded(tx, ty);
        if (t?.obj === 'door_closed' && (t.barricade ?? 0) < 3) {
          if (Math.hypot(tx + 0.5 - player.x, ty + 0.5 - player.y) <= 1.85) {
            return { tx, ty };
          }
        }
      }
    }
    return null;
  };

  const findNearbyAction = (player: PlayerState): NearbyAction | null => {
    const world = worldRef.current;

    const hostile = entitiesRef.current.findClosestHostile(player.x, player.y, 2.35);
    if (hostile && hasClearStrikePath(world, player.x, player.y, hostile.x, hostile.y)) {
      return {
        tx: Math.floor(hostile.x),
        ty: Math.floor(hostile.y),
        type: 'attack',
        label: `Atacar: ${hostile.name.split(' ')[0]}`,
        entityId: hostile.id
      };
    }

    let closestNpc: { e: (typeof entitiesRef.current.entities)[number]; d: number } | null = null;
    for (const e of entitiesRef.current.entities) {
      if (e.kind === 'villager' || e.kind === 'merchant' || e.kind === 'guard') {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d <= 2.35 && (!closestNpc || d < closestNpc.d)) {
          closestNpc = { e, d };
        }
      }
    }
    if (closestNpc) {
      const npc = closestNpc.e;
      const shortName = npc.name.split(',')[0];
      return {
        tx: Math.floor(npc.x),
        ty: Math.floor(npc.y),
        type: 'talk',
        label: npc.kind === 'merchant' ? `Trocar: ${shortName}` : `Hablar: ${shortName}`,
        entityId: npc.id
      };
    }

    const ptx = Math.floor(player.x);
    const pty = Math.floor(player.y);
    const lookX = player.x + Math.cos(player.lookAngle) * 0.7;
    const lookY = player.y + Math.sin(player.lookAngle) * 0.7;

    let best: NearbyAction | null = null;
    let bestScore = Infinity;

    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const tx = ptx + ox;
        const ty = pty + oy;
        const tile = world.getTileIfLoaded(tx, ty);
        if (!tile) continue;

        let candidate: NearbyAction | null = null;
        let priorityBias = 0;

        if (tile.groundItems && tile.groundItems.length > 0) {
          const first = tile.groundItems[0];
          candidate = { tx, ty, type: 'pickup', label: `Recoger: ${first.name.split(' ')[0]}` };
          priorityBias = -0.35;
        } else if (tile.obj === 'door_closed') {
          if ((tile.barricade ?? 0) > 0) {
            candidate = {
              tx,
              ty,
              type: 'unbarricade',
              label: `Quitar traba (${tile.barricade})`
            };
          } else {
            candidate = { tx, ty, type: 'door', label: 'Abrir puerta' };
          }
          priorityBias = -0.3;
        } else if (tile.obj === 'door_open') {
          candidate = { tx, ty, type: 'door', label: 'Cerrar puerta' };
          priorityBias = -0.25;
        } else if (tile.obj === 'chest') {
          candidate = { tx, ty, type: 'chest', label: 'Abrir arcón' };
          priorityBias = -0.3;
        } else if (tile.obj === 'campfire_out') {
          candidate = { tx, ty, type: 'ash', label: 'Recoger ceniza' };
          priorityBias = -0.25;
        } else if (tile.obj === 'bush' && tile.hasBerries) {
          candidate = { tx, ty, type: 'bush', label: 'Recolectar bayas' };
          priorityBias = -0.2;
        } else if (tile.obj === 'stump' && tile.hasMushrooms) {
          candidate = { tx, ty, type: 'stump', label: 'Cosechar hongos' };
          priorityBias = -0.2;
        } else if (tile.obj === 'rift') {
          candidate = { tx, ty, type: 'rift', label: 'Extraer esquirla' };
          priorityBias = -0.15;
        } else if (tile.obj === 'tree') {
          candidate = { tx, ty, type: 'tree', label: 'Talar árbol' };
          priorityBias = 0.25;
        } else if (tile.obj === 'rock') {
          const rv = getRockVariant(tx, ty);
          const label =
            rv === 'obsidian'
              ? 'Picar obsidiana'
              : rv === 'iron'
                ? 'Picar hierro'
                : rv === 'flint'
                  ? 'Picar pedernal'
                  : 'Picar peña';
          candidate = { tx, ty, type: 'rock', label };
          priorityBias = 0.25;
        }

        if (candidate) {
          const distToPlayer = Math.hypot(tx + 0.5 - player.x, ty + 0.5 - player.y);
          const distToLook = Math.hypot(tx + 0.5 - lookX, ty + 0.5 - lookY);
          const score = distToPlayer + distToLook * 0.45 + priorityBias;
          if (distToPlayer <= 1.85 && score < bestScore) {
            bestScore = score;
            best = candidate;
          }
        }
      }
    }

    return best;
  };

  const handleAttack = () => {
    const p = stateRef.current.player;
    const world = worldRef.current;
    if (p.health <= 0 || attackCooldownRef.current > 0) return;
    attackCooldownRef.current = 0.5;

    const hasObsidianBlade = p.inventory.some((i) => i.id === 'obsidian_blade');
    const hasIronPick = p.inventory.some((i) => i.id === 'iron_pick');
    const hasAxe = p.inventory.some((i) => i.id === 'stone_axe');
    const hasKnife = p.inventory.some((i) => i.id === 'knife');

    const baseDamage = hasObsidianBlade
      ? 42
      : hasIronPick
        ? 36
        : hasAxe
          ? 32
          : hasKnife
            ? 26
            : 12;

    const target = entitiesRef.current.findClosestHostile(p.x, p.y, 2.45);
    if (target && hasClearStrikePath(world, p.x, p.y, target.x, target.y)) {
      p.lookAngle = Math.atan2(target.y - p.y, target.x - p.x);
    }

    p.energy = Math.max(0, p.energy - 5);
    attackArcsRef.current.push({
      x: p.x,
      y: p.y,
      angle: p.lookAngle,
      life: 0.22,
      maxLife: 0.22,
      color: hasObsidianBlade
        ? '#dfb8ff'
        : hasIronPick
          ? '#d6e2f0'
          : hasAxe
            ? '#f2cf8d'
            : hasKnife
              ? '#f5ebd0'
              : '#b8c4d4'
    });
    emitNoise(p.x, p.y, 2.8, 0.55);

    let hitSomething = false;
    for (const e of [...entitiesRef.current.entities]) {
      if (e.kind === 'villager' || e.kind === 'merchant' || e.kind === 'guard') continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 2.45) continue;
      if (!hasClearStrikePath(world, p.x, p.y, e.x, e.y)) continue;
      const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.lookAngle));
      if (diff <= 1.25) {
        hitSomething = true;
        const finalDamage = hasObsidianBlade && e.kind === 'stalker' ? 64 : baseDamage;
        const killed = entitiesRef.current.damageEntity(e.id, finalDamage, p.x, p.y);
        if (killed) {
          if (killed.kind === 'stalker') {
            p.inventory = addItemToList(p.inventory, {
              ...ITEM_TEMPLATES.eclipse_shard,
              qty: 1
            });
            notify(`Abatiste a ${killed.name} (+Esquirla del Eclipse)`);
          } else {
            p.inventory = addItemToList(p.inventory, {
              id: 'bandage_linen',
              name: 'Vendaje de lino',
              weight: 0.2,
              kind: 'herb',
              healthRestore: 32,
              qty: 1
            });
            notify(`Abatiste a ${killed.name} (+Vendaje de lino)`);
          }
          persistAll();
        } else {
          notify(
            hasObsidianBlade && e.kind === 'stalker'
              ? `Tajo de obsidiana crítico (-${finalDamage})`
              : `Golpeaste a ${e.name} (-${finalDamage})`
          );
        }
        break;
      }
    }

    if (!hitSomething) {
      notify(hasObsidianBlade || hasIronPick || hasAxe || hasKnife ? 'Tajo al aire' : 'Golpe fallido');
    }
    setHudTick((t) => t + 1);
  };

  const handleBarricadeDoor = () => {
    const p = stateRef.current.player;
    const world = worldRef.current;
    const doorPos = findAdjacentClosedDoor(p);
    if (!doorPos) return;
    if (countAvailableItem(p, world, 'wood_log') < 1) {
      notify('Necesitas 1 Tronco (en mochila o en el suelo) para atrancar');
      return;
    }

    const tile = world.getTileIfLoaded(doorPos.tx, doorPos.ty);
    if (!tile) return;
    consumeMaterials([{ itemId: 'wood_log', qty: 1 }], p, world);
    tile.barricade = (tile.barricade ?? 0) + 1;
    world.markDirty(doorPos.tx, doorPos.ty);
    emitNoise(doorPos.tx + 0.5, doorPos.ty + 0.5, 5.4, 0.78);
    notify(`Puerta atrancada (${tile.barricade}/3 trabas)`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleBuyOffer = (offer: TradeOffer) => {
    if (!tradeState) return;
    const region = getRegionById(macroRef.current, tradeState.regionId);
    if (!region) return;
    const p = stateRef.current.player;

    if (offer.stock <= 0) {
      notify('No quedan existencias en el puesto hoy');
      return;
    }
    if (countCoins(p.inventory) < offer.buyPrice) {
      notify('No llevas suficientes monedas imperiales');
      return;
    }

    const ok = applyPurchaseFromRegion(region, offer.item.id, offer.buyPrice);
    if (!ok) {
      notify('Ese artículo se agotó');
      return;
    }

    const { next } = removeQtyFromList(p.inventory, 'coins', offer.buyPrice);
    p.inventory = addItemToList(next, { ...offer.item, qty: 1 }, 1);
    notify(`Compraste ${offer.item.name} (-${offer.buyPrice} monedas)`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleSellItem = (itemId: string) => {
    if (!tradeState || itemId === 'coins') return;
    const region = getRegionById(macroRef.current, tradeState.regionId);
    if (!region) return;
    const p = stateRef.current.player;
    const existing = p.inventory.find((i) => i.id === itemId);
    if (!existing) return;

    const { price } = getSellPriceInRegion(existing, region);
    if (region.coins < price) {
      notify(`Las arcas de ${region.name} no alcanzan para pagar ${price} monedas`);
      return;
    }

    const { next, removed } = removeQtyFromList(p.inventory, itemId, 1);
    if (!removed) return;

    p.inventory = addItemToList(
      next,
      { id: 'coins', name: 'Monedas imperiales', weight: 0.02, kind: 'misc', qty: 1 },
      price
    );

    const impactMsg = applyTradeImpactToRegion(region, removed, price);
    notify(impactMsg ?? `Vendiste ${removed.name} (+${price} monedas)`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleExecuteRecipe = (recipeId: string) => {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const snap = stateRef.current;
    const p = snap.player;
    const world = worldRef.current;
    const nearCampfire = world.hasLitCampfireNear(p.x, p.y);

    if (!canCraftRecipe(recipe, p, world, nearCampfire)) {
      notify('Faltan materiales o una hoguera cercana');
      return;
    }

    if (recipe.outputItem) {
      consumeMaterials(recipe.ingredients, p, world);
      p.inventory = addItemToList(p.inventory, { ...recipe.outputItem, qty: 1 });
      notify(`Fabricaste: ${recipe.name}`);
      persistAll();
      setHudTick((t) => t + 1);
      return;
    }

    if (recipe.buildObj) {
      const spot = findPlacementTile(p, world, false);
      if (!spot) {
        notify('Acércate a una casilla libre para colocar esta estructura');
        return;
      }
      const tile = world.getTileIfLoaded(spot.tx, spot.ty);
      if (!tile) return;

      consumeMaterials(recipe.ingredients, p, world);
      tile.obj = recipe.buildObj;
      tile.hasMushrooms = undefined;
      if (recipe.buildObj === 'campfire') {
        tile.burnUntilMin = snap.totalMinutes + 360;
      } else if (recipe.buildObj === 'brazier') {
        tile.burnUntilMin = snap.totalMinutes + 720;
      } else if (recipe.buildObj === 'chest') {
        tile.items = [];
      } else if (recipe.buildObj === 'wall' || recipe.buildObj === 'wood_wall') {
        tile.hp = 6;
      } else if (recipe.buildObj === 'door_closed') {
        tile.hp = 4;
        tile.barricade = 0;
      }

      world.markDirty(spot.tx, spot.ty);
      lastVisRef.current.force = true;
      emitNoise(spot.tx + 0.5, spot.ty + 0.5, 4.8, 0.72);
      notify(`Colocaste: ${recipe.name}`);
      setModalMode('none');
      persistAll();
      setHudTick((t) => t + 1);
      return;
    }

    if (recipe.edictType) {
      const spot = findPlacementTile(p, world, true);
      if (!spot) {
        notify('Esta casilla ya tiene un Edicto o no es tierra firme');
        return;
      }
      const tile = world.getTileIfLoaded(spot.tx, spot.ty);
      if (!tile) return;

      consumeMaterials(recipe.ingredients, p, world);
      tile.edict = recipe.edictType;
      if (recipe.edictType === 'silence') {
        tile.edictUntilMin = snap.totalMinutes + 1440;
      } else if (recipe.edictType === 'repel') {
        tile.edictUntilMin = snap.totalMinutes + 720;
      } else {
        tile.edictUntilMin = undefined;
      }

      world.markDirty(spot.tx, spot.ty);
      emitNoise(
        spot.tx + 0.5,
        spot.ty + 0.5,
        2.2,
        0.75,
        recipe.edictType === 'silence' ? '132, 189, 223' : '226, 174, 255'
      );
      notify(`Trazaste: ${recipe.name}`);
      setModalMode('none');
      persistAll();
      setHudTick((t) => t + 1);
    }
  };

  const handleTriggerAction = () => {
    const snap = stateRef.current;
    const p = snap.player;
    const action = findNearbyAction(p);
    if (!action) return;

    if (action.type === 'attack') {
      handleAttack();
      return;
    }

    if (action.type === 'talk' && action.entityId) {
      const npc = entitiesRef.current.entities.find((e) => e.id === action.entityId);
      if (!npc) return;

      const hour = (snap.minutesOfDay / 60) % 24;
      const isNightClosed = hour >= 21 || hour < 6;

      if (npc.kind === 'merchant' && npc.regionId) {
        if (isNightClosed) {
          setDialogueState({
            speaker: npc.name,
            text: 'El puesto está recogido hasta el alba (06:00). Puedes descansar junto a la hoguera de la plaza y volver cuando salga el sol.'
          });
          setModalMode('dialogue');
          return;
        }
        setTradeState({ npcName: npc.name, regionId: npc.regionId });
        setModalMode('trade');
        return;
      }

      const c = worldToChunk(npc.x, npc.y);
      const reg = getRegionAtChunk(c.cx, c.cy, macroRef.current);
      let text =
        npc.dialogue ??
        getRegionMurmur(reg, npc.role, isNightClosed, Math.floor(snap.totalMinutes + npc.x));

      if (npc.id === 'villager_maren' && !npc.gaveGift) {
        npc.gaveGift = true;
        p.inventory = addItemToList(p.inventory, {
          id: 'bandage_linen',
          name: 'Vendaje de lino',
          weight: 0.2,
          kind: 'herb',
          healthRestore: 32,
          qty: 1
        });
        text += ' Toma este vendaje de lino; en la cabaña encontrarás ceniza, salvia y un cuchillo.';
        persistAll();
      }
      setDialogueState({ speaker: npc.name, text });
      setModalMode('dialogue');
      return;
    }

    const world = worldRef.current;
    const tile = world.getTileIfLoaded(action.tx, action.ty);
    if (!tile) return;

    if (action.type === 'pickup' && tile.groundItems && tile.groundItems.length > 0) {
      const first = tile.groundItems[0];
      p.inventory = addItemToList(p.inventory, { ...first, qty: 1 }, 1);
      if (first.qty > 1) {
        first.qty -= 1;
      } else {
        tile.groundItems.shift();
        if (tile.groundItems.length === 0) tile.groundItems = undefined;
      }
      world.markDirty(action.tx, action.ty);
      notify(`Recogiste ${first.name}`);
      persistAll();
    } else if (action.type === 'unbarricade') {
      tile.barricade = Math.max(0, (tile.barricade ?? 1) - 1);
      world.dropGroundItem(Math.floor(p.x), Math.floor(p.y), { ...ITEM_TEMPLATES.wood_log, qty: 1 });
      world.markDirty(action.tx, action.ty);
      emitNoise(action.tx + 0.5, action.ty + 0.5, 4.0, 0.65);
      notify('Retiraste una traba (1 Tronco al suelo)');
      persistAll();
    } else if (action.type === 'door') {
      tile.obj = tile.obj === 'door_closed' ? 'door_open' : 'door_closed';
      world.markDirty(action.tx, action.ty);
      lastVisRef.current.force = true;
      emitNoise(action.tx + 0.5, action.ty + 0.5, 3.4, 0.72);
      notify(tile.obj === 'door_open' ? 'Puerta abierta' : 'Puerta cerrada');
      persistAll();
    } else if (action.type === 'chest') {
      activeChestPosRef.current = { tx: action.tx, ty: action.ty };
      setModalMode('chest');
    } else if (action.type === 'bush' && tile.hasBerries) {
      tile.hasBerries = false;
      world.markDirty(action.tx, action.ty);
      p.inventory = addItemToList(p.inventory, {
        id: 'berries_start',
        name: 'Bayas silvestres',
        weight: 0.2,
        kind: 'food',
        hungerRestore: 14,
        qty: 1
      });
      notify('Recolectaste bayas silvestres');
      persistAll();
    } else if (action.type === 'stump' && tile.hasMushrooms) {
      tile.hasMushrooms = false;
      world.markDirty(action.tx, action.ty);
      p.inventory = addItemToList(p.inventory, { ...ITEM_TEMPLATES.livid_shroom, qty: 1 });
      notify('Cosechaste Hongo lívido (+visión nocturna, +Eclipse)');
      persistAll();
    } else if (action.type === 'ash' && tile.obj === 'campfire_out') {
      tile.obj = 'none';
      world.markDirty(action.tx, action.ty);
      p.inventory = addItemToList(p.inventory, { ...ITEM_TEMPLATES.ash, qty: 2 }, 2);
      notify('Recogiste 2 de Ceniza fina');
      persistAll();
    } else if (action.type === 'tree') {
      if (p.energy < 6) {
        notify('Estás demasiado agotado para talar');
        return;
      }
      const hasAxe = p.inventory.some((i) => i.id === 'stone_axe' || i.id === 'iron_pick');
      const power = hasAxe ? 2 : 1;
      p.energy = Math.max(0, p.energy - 6);
      tile.hp = (tile.hp ?? 3) - power;
      attackArcsRef.current.push({
        x: p.x,
        y: p.y,
        angle: Math.atan2(action.ty + 0.5 - p.y, action.tx + 0.5 - p.x),
        life: 0.2,
        maxLife: 0.2,
        color: '#e5cf9c'
      });
      emitNoise(action.tx + 0.5, action.ty + 0.5, 6.8, 0.85);

      if (tile.hp <= 0) {
        tile.obj = 'stump';
        tile.hp = undefined;
        world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.wood_log, qty: 2 });
        lastVisRef.current.force = true;
        notify('Árbol derribado: 2 Troncos en el suelo');
      } else {
        notify(`Golpeas el tronco (${tile.hp} golpes restantes)`);
      }
      world.markDirty(action.tx, action.ty);
      persistAll();
    } else if (action.type === 'rock') {
      if (p.energy < 7) {
        notify('Estás demasiado agotado para picar');
        return;
      }
      const rv = getRockVariant(action.tx, action.ty);
      const hasPick = p.inventory.some((i) => i.id === 'iron_pick');
      const hasAxe = p.inventory.some((i) => i.id === 'stone_axe');
      const power = hasPick ? 3 : hasAxe ? 2 : 1;

      p.energy = Math.max(0, p.energy - 7);
      tile.hp = (tile.hp ?? 3) - power;
      attackArcsRef.current.push({
        x: p.x,
        y: p.y,
        angle: Math.atan2(action.ty + 0.5 - p.y, action.tx + 0.5 - p.x),
        life: 0.2,
        maxLife: 0.2,
        color: rv === 'obsidian' ? '#d4b2ff' : rv === 'iron' ? '#e39a5d' : '#c9d2e0'
      });
      emitNoise(action.tx + 0.5, action.ty + 0.5, 7.4, 0.88);

      if (tile.hp <= 0) {
        tile.obj = 'none';
        tile.hp = undefined;
        if (rv === 'obsidian') {
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.obsidian_shard, qty: 2 });
          p.magic = Math.min(100, p.magic + 6);
          notify('Obsidiana extraída: 2 fragmentos en el suelo');
        } else if (rv === 'iron') {
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.iron_ore, qty: 2 });
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.stone_chunk, qty: 1 });
          notify('Veta rota: 2 Mena de hierro y 1 Piedra');
        } else if (rv === 'flint') {
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.flint, qty: 2 });
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.stone_chunk, qty: 1 });
          notify('Losa partida: 2 Pedernal y 1 Piedra');
        } else {
          world.dropGroundItem(action.tx, action.ty, { ...ITEM_TEMPLATES.stone_chunk, qty: 2 });
          notify('Peña fracturada: 2 Piedras en el suelo');
        }
      } else {
        notify(`Picas el mineral (${tile.hp} golpes restantes)`);
      }
      world.markDirty(action.tx, action.ty);
      persistAll();
    } else if (action.type === 'rift') {
      const ready = snap.totalMinutes >= (tile.riftCooldownUntilMin ?? 0);
      if (ready) {
        tile.riftCooldownUntilMin = snap.totalMinutes + 720;
        world.markDirty(action.tx, action.ty);
        p.magic = Math.min(100, p.magic + 26);
        p.inventory = addItemToList(p.inventory, { ...ITEM_TEMPLATES.eclipse_shard, qty: 1 });
        emitNoise(action.tx + 0.5, action.ty + 0.5, 4.5, 0.8, '192, 108, 255');
        notify('Arrancaste una Esquirla del Eclipse (+26 saturación)');
        persistAll();
      } else {
        p.magic = Math.min(100, p.magic + 10);
        notify('La fisura ya fue drenada; tardará horas en condensarse');
      }
    }

    setHudTick((t) => t + 1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.add(k);
      if (k === 'e') handleTriggerAction();
      if (k === ' ') handleAttack();
      if (k === 'f') {
        stateRef.current.player.lanternOn = !stateRef.current.player.lanternOn;
        setHudTick((t) => t + 1);
      }
      if (k === 'c') {
        setModalMode((m) => (m === 'craft' ? 'none' : 'craft'));
      }
      if (k === 'm') {
        setModalMode((m) => (m === 'codex' ? 'none' : 'codex'));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    let hudAccum = 0;
    let actionAccum = 0;
    let saveAccum = 0;
    let frames = 0;
    let fpsTimer = performance.now();
    let rafId = 0;

    const canWalkTo = (nx: number, ny: number): boolean => {
      const r = 0.24;
      const w = worldRef.current;
      return (
        !w.isSolid(nx - r, ny - r) &&
        !w.isSolid(nx + r, ny - r) &&
        !w.isSolid(nx - r, ny + r) &&
        !w.isSolid(nx + r, ny + r)
      );
    };

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      frames++;
      if (now - fpsTimer >= 1000) {
        setFps(frames);
        frames = 0;
        fpsTimer = now;
      }

      const snap = stateRef.current;
      const p = snap.player;
      const world = worldRef.current;
      const entMgr = entitiesRef.current;

      world.updateStreaming(p.x, p.y, snap.totalMinutes);

      if (modalModeRef.current === 'none' && p.health > 0) {
        if (attackCooldownRef.current > 0) {
          attackCooldownRef.current = Math.max(0, attackCooldownRef.current - dt);
        }

        let sdx = joyRef.current.dx;
        let sdy = joyRef.current.dy;
        if (keysRef.current.has('w')) sdy -= 1;
        if (keysRef.current.has('s')) sdy += 1;
        if (keysRef.current.has('a')) sdx -= 1;
        if (keysRef.current.has('d')) sdx += 1;

        const mag = Math.hypot(sdx, sdy);
        if (mag > 0.08) {
          const normX = sdx / Math.max(mag, 1);
          const normY = sdy / Math.max(mag, 1);
          const worldDir = screenDeltaToWorld(normX, normY);
          const wLen = Math.hypot(worldDir.wx, worldDir.wy) || 1;
          const vx = worldDir.wx / wLen;
          const vy = worldDir.wy / wLen;

          const weight = calcWeight(p.inventory);
          let speed = p.sneaking ? 1.85 : 3.45;
          if (weight > p.maxWeight) speed *= 0.62;
          if (p.energy < 20) speed *= 0.72;
          if (p.health < 35) speed *= 0.82;

          const moveDist = speed * Math.min(mag, 1) * dt;
          const nextX = p.x + vx * moveDist;
          const nextY = p.y + vy * moveDist;

          let moved = false;
          if (canWalkTo(nextX, p.y)) {
            p.x = nextX;
            moved = true;
          }
          if (canWalkTo(p.x, nextY)) {
            p.y = nextY;
            moved = true;
          }

          if (moved) {
            walkPhaseRef.current += moveDist * 5.8;
          }

          if (aimPointerRef.current.id === null) {
            p.lookAngle = Math.atan2(vy, vx);
          }

          p.energy = Math.max(0, p.energy - dt * (p.sneaking ? 0.35 : 0.75));
          stepDistRef.current += moveDist;
          const stepThreshold = p.sneaking ? 2.1 : 1.15;
          if (stepDistRef.current >= stepThreshold) {
            stepDistRef.current = 0;
            emitNoise(p.x, p.y, p.sneaking ? 1.0 : 2.8, p.sneaking ? 0.28 : 0.55);
          }
        }

        const gameMinDelta = dt * 2;
        snap.totalMinutes += gameMinDelta;
        snap.minutesOfDay += gameMinDelta;
        if (snap.minutesOfDay >= 1440) {
          snap.minutesOfDay -= 1440;
          snap.day += 1;
        }

        p.hunger = Math.min(100, p.hunger + gameMinDelta * 0.045);
        p.energy = Math.max(0, p.energy - gameMinDelta * 0.025);

        let nearRift = false;
        const ptx = Math.floor(p.x);
        const pty = Math.floor(p.y);
        for (let oy = -3; oy <= 3; oy++) {
          for (let ox = -3; ox <= 3; ox++) {
            const t = world.getTileIfLoaded(ptx + ox, pty + oy);
            if (t?.obj === 'rift') {
              const d = Math.hypot(ptx + ox + 0.5 - p.x, pty + oy + 0.5 - p.y);
              if (d < 3.6) nearRift = true;
            }
          }
        }

        if (nearRift) {
          p.magic = Math.min(100, p.magic + dt * 5.2);
        } else {
          p.magic = Math.max(0, p.magic - dt * 0.45);
        }

        if (p.magic >= 95) {
          p.health = Math.max(0, p.health - dt * 2.5);
        }

        entMgr.update(dt, timeSec, snap.minutesOfDay, world, p, macroRef.current, {
          onPlayerHit: (dmg, sourceName) => {
            p.health = Math.max(0, p.health - dmg);
            attackArcsRef.current.push({
              x: p.x,
              y: p.y,
              angle: p.lookAngle + Math.PI,
              life: 0.25,
              maxLife: 0.25,
              color: '#c9385b'
            });
            notify(`${sourceName} te hirió (-${dmg} salud)`);
            setHudTick((t) => t + 1);
          },
          onWatcherTriggered: (tx, ty, entity) => {
            emitNoise(tx + 0.5, ty + 0.5, 4.6, 0.9, '246, 212, 134');
            notify(`Edicto de Vigía roto: ${entity.name} revelado`);
          },
          onBarricadeHit: (tx, ty, remaining) => {
            emitNoise(tx + 0.5, ty + 0.5, 3.6, 0.8, '214, 152, 92');
            notify(
              remaining > 0
                ? `Golpean tu puerta atrancada (${remaining} trabas)`
                : 'Rompieron las trabas de la puerta'
            );
          },
          onEntityKilledByHazard: (entity) => {
            const loot =
              entity.kind === 'stalker'
                ? { ...ITEM_TEMPLATES.eclipse_shard, qty: 1 }
                : {
                    id: 'bandage_linen',
                    name: 'Vendaje de lino',
                    weight: 0.2,
                    kind: 'herb' as const,
                    healthRestore: 32,
                    qty: 1
                  };
            world.dropGroundItem(Math.floor(entity.x), Math.floor(entity.y), loot);
            notify(`${entity.name} cayó ante tus defensas`);
          },
          onGuardStrike: (guard, target, killed) => {
            attackArcsRef.current.push({
              x: guard.x,
              y: guard.y,
              angle: Math.atan2(target.y - guard.y, target.x - guard.x),
              life: 0.2,
              maxLife: 0.2,
              color: '#d4e4f7'
            });
            if (killed) {
              const loot =
                target.kind === 'stalker'
                  ? { ...ITEM_TEMPLATES.eclipse_shard, qty: 1 }
                  : {
                      id: 'bandage_linen',
                      name: 'Vendaje de lino',
                      weight: 0.2,
                      kind: 'herb' as const,
                      healthRestore: 32,
                      qty: 1
                    };
              world.dropGroundItem(Math.floor(target.x), Math.floor(target.y), loot);
              notify(`${guard.name} abatió a ${target.name}`);
            }
          }
        });

        for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
          const r = ripplesRef.current[i];
          r.radius += dt * 3.5;
          r.alpha -= dt * 0.85;
          if (r.alpha <= 0 || r.radius >= r.maxRadius) {
            ripplesRef.current.splice(i, 1);
          }
        }

        for (let i = attackArcsRef.current.length - 1; i >= 0; i--) {
          const a = attackArcsRef.current[i];
          a.life -= dt;
          if (a.life <= 0) attackArcsRef.current.splice(i, 1);
        }
      }

      const lv = lastVisRef.current;
      if (
        lv.force ||
        Math.hypot(p.x - lv.x, p.y - lv.y) > 0.05 ||
        Math.abs(p.lookAngle - lv.angle) > 0.03
      ) {
        visibleRef.current = computeVisibility(world, p.x, p.y, p.lookAngle);
        lv.x = p.x;
        lv.y = p.y;
        lv.angle = p.lookAngle;
        lv.force = false;
      }

      actionAccum += dt;
      if (actionAccum >= 0.14) {
        actionAccum = 0;
        const found = findNearbyAction(p);
        const prev = nearbyActionRef.current;
        const changed =
          prev?.type !== found?.type ||
          prev?.tx !== found?.tx ||
          prev?.ty !== found?.ty ||
          prev?.entityId !== found?.entityId ||
          prev?.label !== found?.label;
        nearbyActionRef.current = found;
        if (changed) {
          setNearbyAction(found);
        }
      }

      const trackedRegion = getRegionById(macroRef.current, macroRef.current.trackedRegionId);
      const trackedTarget = trackedRegion ? getRegionWorldCenter(trackedRegion) : null;

      renderGame(
        ctx,
        window.innerWidth,
        window.innerHeight,
        world,
        p,
        walkPhaseRef.current,
        entMgr.entities,
        macroRef.current,
        visibleRef.current,
        ripplesRef.current,
        attackArcsRef.current,
        nearbyActionRef.current,
        modalModeRef.current === 'none',
        trackedTarget,
        snap.minutesOfDay,
        snap.totalMinutes,
        timeSec
      );

      hudAccum += dt;
      if (hudAccum >= 0.4) {
        hudAccum = 0;
        world.tickActiveWorld(snap.totalMinutes);
        syncMacroAndDiscovery();
        setHudTick((t) => t + 1);
      }

      saveAccum += dt;
      if (saveAccum >= 8) {
        saveAccum = 0;
        persistAll();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      persistAll();
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalMode !== 'none') return;
    if (aimPointerRef.current.id !== null) return;
    aimPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (aimPointerRef.current.id !== e.pointerId) return;
    const dx = e.clientX - aimPointerRef.current.x;
    const dy = e.clientY - aimPointerRef.current.y;
    if (Math.hypot(dx, dy) > 8) {
      const worldDir = screenDeltaToWorld(dx, dy);
      stateRef.current.player.lookAngle = Math.atan2(worldDir.wy, worldDir.wx);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (aimPointerRef.current.id === e.pointerId) {
      aimPointerRef.current.id = null;
    }
  };

  const getActiveChestTile = () => {
    const pos = activeChestPosRef.current;
    if (!pos) return null;
    return worldRef.current.getTileIfLoaded(pos.tx, pos.ty);
  };

  const handleUseItem = (itemId: string) => {
    const snap = stateRef.current;
    const p = snap.player;
    const { next, removed } = removeQtyFromList(p.inventory, itemId, 1);
    if (!removed) return;
    p.inventory = next;
    if (removed.healthRestore) p.health = Math.min(100, p.health + removed.healthRestore);
    if (removed.hungerRestore) p.hunger = Math.max(0, p.hunger - removed.hungerRestore);
    if (removed.magicRestore) p.magic = Math.max(0, p.magic - removed.magicRestore);
    if (removed.magicAdd) p.magic = Math.min(100, p.magic + removed.magicAdd);
    if (removed.energyRestore) p.energy = Math.min(100, p.energy + removed.energyRestore);
    if (removed.nightVisionMin) {
      p.nightVisionUntilMin = Math.max(
        p.nightVisionUntilMin,
        snap.totalMinutes + removed.nightVisionMin
      );
    }
    notify(`Usaste ${removed.name}`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleDropItem = (itemId: string) => {
    const p = stateRef.current.player;
    const { next, removed } = removeQtyFromList(p.inventory, itemId, 1);
    if (!removed) return;
    p.inventory = next;
    worldRef.current.dropGroundItem(Math.floor(p.x), Math.floor(p.y), { ...removed, qty: 1 });
    notify(`Dejaste ${removed.name} en el suelo`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleTakeFromChest = (itemId: string) => {
    const tile = getActiveChestTile();
    if (!tile || !tile.items) return;
    const { next, removed } = removeQtyFromList(tile.items, itemId, 1);
    if (!removed) return;
    tile.items = next;
    stateRef.current.player.inventory = addItemToList(stateRef.current.player.inventory, removed);
    if (activeChestPosRef.current) {
      worldRef.current.markDirty(activeChestPosRef.current.tx, activeChestPosRef.current.ty);
    }
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleStoreInChest = (itemId: string) => {
    const tile = getActiveChestTile();
    if (!tile) return;
    const p = stateRef.current.player;
    const { next, removed } = removeQtyFromList(p.inventory, itemId, 1);
    if (!removed) return;
    p.inventory = next;
    tile.items = addItemToList(tile.items ?? [], removed);
    if (activeChestPosRef.current) {
      worldRef.current.markDirty(activeChestPosRef.current.tx, activeChestPosRef.current.ty);
    }
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleRest = () => {
    const snap = stateRef.current;
    if (entitiesRef.current.findClosestHostile(snap.player.x, snap.player.y, 4.5)) {
      notify('No puedes descansar con una amenaza acechando cerca');
      return;
    }
    const nearFire = worldRef.current.hasLitCampfireNear(snap.player.x, snap.player.y);
    snap.totalMinutes += 120;
    snap.minutesOfDay += 120;
    if (snap.minutesOfDay >= 1440) {
      snap.minutesOfDay -= 1440;
      snap.day += 1;
    }
    snap.player.energy = Math.min(100, snap.player.energy + (nearFire ? 50 : 35));
    snap.player.hunger = Math.min(100, snap.player.hunger + 10);
    snap.player.magic = Math.max(0, snap.player.magic - 10);
    snap.player.health = Math.min(100, snap.player.health + (nearFire ? 16 : 8));
    worldRef.current.tickActiveWorld(snap.totalMinutes);
    syncMacroAndDiscovery();
    notify(nearFire ? 'Descansaste 2h junto al calor del fuego' : 'Descansaste 2 horas');
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleRespawn = () => {
    const p = stateRef.current.player;
    p.x = 7.5;
    p.y = 7.2;
    p.health = 70;
    p.energy = 60;
    p.magic = 5;
    lastVisRef.current.force = true;
    notify('Despertaste maltrecho dentro de la cabaña');
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleResetWorld = () => {
    worldRef.current.clearAllSaved();
    entitiesRef.current.reset();
    clearMacroState();
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
    } catch {
      // noop
    }
    stateRef.current = createInitialSnapshot();
    macroRef.current = createInitialMacroState(1);
    lastVisRef.current.force = true;
    nearbyActionRef.current = null;
    setNearbyAction(null);
    setTradeState(null);
    setModalMode('none');
    notify('Nueva crónica sellada');
    setHudTick((t) => t + 1);
  };

  void hudTick;
  const snap = stateRef.current;
  const p = snap.player;
  const world = worldRef.current;
  const chunkCoord = worldToChunk(p.x, p.y);
  const currentRegion = getRegionAtChunk(chunkCoord.cx, chunkCoord.cy, macroRef.current);
  const standingGround = world.getTileIfLoaded(Math.floor(p.x), Math.floor(p.y))?.ground ?? 'grass';
  const activeChestItems = modalMode === 'chest' ? (getActiveChestTile()?.items ?? []) : [];
  const nearCampfire = world.hasLitCampfireNear(p.x, p.y);
  const isSilenced = world.isSilencedAt(p.x, p.y);
  const isChased = entitiesRef.current.entities.some(
    (e) => (e.kind === 'bandit' || e.kind === 'stalker') && e.aiState === 'chase'
  );
  const nightVisionActive = p.nightVisionUntilMin > snap.totalMinutes;
  const canBarricadeDoor =
    modalMode === 'none' &&
    findAdjacentClosedDoor(p) !== null &&
    countAvailableItem(p, world, 'wood_log') >= 1;

  const activeTradeRegion = tradeState
    ? getRegionById(macroRef.current, tradeState.regionId)
    : null;

  const recipeStates: RecipeViewState[] =
    modalMode === 'craft'
      ? RECIPES.map((recipe) => ({
          recipe,
          canCraft: canCraftRecipe(recipe, p, world, nearCampfire),
          ingredients: recipe.ingredients.map((ing) => ({
            label: ing.label,
            have: countAvailableItem(p, world, ing.itemId),
            need: ing.qty
          }))
        }))
      : [];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
      />
      <HudOverlay
        day={snap.day}
        minutesOfDay={snap.minutesOfDay}
        fps={fps}
        chunkCoord={{ cx: chunkCoord.cx, cy: chunkCoord.cy }}
        loadedChunks={world.getLoadedChunkCount()}
        currentRegionName={currentRegion?.name ?? null}
        player={p}
        playerCoins={countCoins(p.inventory)}
        standingGround={standingGround}
        currentWeight={calcWeight(p.inventory)}
        nearbyAction={nearbyAction}
        isChased={isChased}
        canBarricadeDoor={canBarricadeDoor}
        nearCampfire={nearCampfire}
        isSilenced={isSilenced}
        nightVisionActive={nightVisionActive}
        statusMessage={statusMessage}
        modalMode={modalMode}
        dialogueSpeaker={dialogueState.speaker}
        dialogueText={dialogueState.text}
        tradeNpcName={tradeState?.npcName ?? ''}
        tradeRegion={activeTradeRegion}
        macroState={macroRef.current}
        chestItems={activeChestItems}
        recipeStates={recipeStates}
        onJoystickChange={(dx, dy) => {
          joyRef.current = { dx, dy };
        }}
        onTriggerAction={handleTriggerAction}
        onBarricadeDoor={handleBarricadeDoor}
        onToggleSneak={() => {
          p.sneaking = !p.sneaking;
          setHudTick((t) => t + 1);
        }}
        onToggleLantern={() => {
          p.lanternOn = !p.lanternOn;
          notify(p.lanternOn ? 'Farol encendido' : 'Farol apagado (oculto en la sombra)');
          persistAll();
          setHudTick((t) => t + 1);
        }}
        onRest={handleRest}
        onOpenInventory={() => setModalMode('inventory')}
        onOpenCraft={() => setModalMode('craft')}
        onOpenCodex={() => setModalMode('codex')}
        onTrackRegion={(regionId) => {
          macroRef.current.trackedRegionId = regionId;
          saveMacroState(macroRef.current);
          const reg = getRegionById(macroRef.current, regionId);
          notify(reg ? `Rumbo sellado hacia ${reg.name}` : 'Rumbo liberado');
          setHudTick((t) => t + 1);
        }}
        onBuyOffer={handleBuyOffer}
        onSellItem={handleSellItem}
        onExecuteRecipe={handleExecuteRecipe}
        onCloseModal={() => setModalMode('none')}
        onUseItem={handleUseItem}
        onDropItem={handleDropItem}
        onTakeFromChest={handleTakeFromChest}
        onStoreInChest={handleStoreInChest}
        onRespawn={handleRespawn}
        onResetWorld={handleResetWorld}
      />
    </div>
  );
}
