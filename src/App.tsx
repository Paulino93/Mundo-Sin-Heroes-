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
import { renderGame } from './engine/renderer';
import { HudOverlay } from './ui/HudOverlay';

const SNAPSHOT_KEY = 'emsh_v01_snapshot';

function createInitialSnapshot(): WorldSnapshot {
  return {
    day: 1,
    minutesOfDay: 19 * 60 + 30, // 19:30 (ocaso para lucir el farol enseguida)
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
        }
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
          lanternOn: parsed.player?.lanternOn ?? true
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

function addItemToList(list: Item[], incoming: Item): Item[] {
  const idx = list.findIndex((i) => i.id === incoming.id);
  if (idx >= 0) {
    return list.map((it, i) => (i === idx ? { ...it, qty: it.qty + 1 } : it));
  }
  return [...list, { ...incoming, qty: 1 }];
}

function removeOneFromList(list: Item[], id: string): { next: Item[]; removed: Item | null } {
  let removed: Item | null = null;
  const next: Item[] = [];
  for (const it of list) {
    if (it.id === id && !removed) {
      removed = it;
      if (it.qty > 1) next.push({ ...it, qty: it.qty - 1 });
    } else {
      next.push(it);
    }
  }
  return { next, removed };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldManager>(new WorldManager());
  const entitiesRef = useRef<EntityManager>(new EntityManager());
  const stateRef = useRef<WorldSnapshot>(loadSnapshot());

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

  const [hudTick, setHudTick] = useState(0);
  const [fps, setFps] = useState(0);
  const [nearbyAction, setNearbyAction] = useState<NearbyAction | null>(null);
  const [hostileNear, setHostileNear] = useState(false);
  const [modalMode, setModalMode] = useState<'none' | 'inventory' | 'chest' | 'dialogue'>('none');
  const [dialogueState, setDialogueState] = useState({ speaker: '', text: '' });
  const [statusMessage, setStatusMessage] = useState<string | null>(
    'Prueba el Farol de noche o explora los nuevos lagos'
  );

  const modalModeRef = useRef(modalMode);
  modalModeRef.current = modalMode;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const emitNoise = (x: number, y: number, maxRadius: number, alpha: number) => {
    ripplesRef.current.push({ x, y, radius: 0.18, maxRadius, alpha });
    entitiesRef.current.notifyNoise(x, y, maxRadius);
  };

  const persistAll = () => {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(stateRef.current));
    } catch {
      // noop
    }
    worldRef.current.saveAllActive(stateRef.current.totalMinutes);
  };

  // Detecta aldeanos y objetos en las 8 direcciones (cardinales + diagonales)
  const findNearbyAction = (player: PlayerState): NearbyAction | null => {
    for (const e of entitiesRef.current.entities) {
      if (e.kind === 'villager') {
        const d = Math.hypot(e.x - player.x, e.y - player.y);
        if (d <= 2.2) {
          return {
            tx: Math.floor(e.x),
            ty: Math.floor(e.y),
            type: 'talk',
            label: `Hablar: ${e.name.split(',')[0]}`,
            entityId: e.id
          };
        }
      }
    }

    const world = worldRef.current;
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
        if (tile.obj === 'door_closed') {
          candidate = { tx, ty, type: 'door', label: 'Abrir puerta' };
        } else if (tile.obj === 'door_open') {
          candidate = { tx, ty, type: 'door', label: 'Cerrar puerta' };
        } else if (tile.obj === 'chest') {
          candidate = { tx, ty, type: 'chest', label: 'Abrir arcón' };
        } else if (tile.obj === 'bush' && tile.hasBerries) {
          candidate = { tx, ty, type: 'bush', label: 'Recolectar bayas' };
        } else if (tile.obj === 'rift') {
          candidate = { tx, ty, type: 'rift', label: 'Sondear grieta' };
        }

        if (candidate) {
          const distToPlayer = Math.hypot(tx + 0.5 - player.x, ty + 0.5 - player.y);
          const distToLook = Math.hypot(tx + 0.5 - lookX, ty + 0.5 - lookY);
          const score = distToPlayer + distToLook * 0.45;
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
    if (p.health <= 0 || attackCooldownRef.current > 0) return;
    attackCooldownRef.current = 0.55;

    const hasKnife = p.inventory.some((i) => i.id === 'knife');
    const damage = hasKnife ? 26 : 12;

    const target = entitiesRef.current.findClosestHostile(p.x, p.y, 2.2);
    if (target) {
      p.lookAngle = Math.atan2(target.y - p.y, target.x - p.x);
    }

    p.energy = Math.max(0, p.energy - 5);
    attackArcsRef.current.push({
      x: p.x,
      y: p.y,
      angle: p.lookAngle,
      life: 0.22,
      maxLife: 0.22,
      color: hasKnife ? '#f5ebd0' : '#b8c4d4'
    });
    emitNoise(p.x, p.y, 2.8, 0.55);

    let hitSomething = false;
    for (const e of [...entitiesRef.current.entities]) {
      if (e.kind === 'villager') continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 1.85) continue;
      const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.lookAngle));
      if (diff <= 1.15) {
        hitSomething = true;
        const killed = entitiesRef.current.damageEntity(e.id, damage, p.x, p.y);
        if (killed) {
          if (killed.kind === 'stalker') {
            p.inventory = addItemToList(p.inventory, {
              id: 'eclipse_shard',
              name: 'Esquirla del Eclipse',
              weight: 0.3,
              kind: 'misc',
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
          notify(`Golpeaste a ${e.name} (-${damage})`);
        }
        break;
      }
    }

    if (!hitSomething) {
      notify(hasKnife ? 'Tajo al aire' : 'Golpe fallido');
    }
    setHudTick((t) => t + 1);
  };

  const handleTriggerAction = () => {
    const action = findNearbyAction(stateRef.current.player);
    if (!action) return;

    if (action.type === 'talk' && action.entityId) {
      const npc = entitiesRef.current.entities.find((e) => e.id === action.entityId);
      if (!npc) return;
      let text = npc.dialogue ?? 'Los caminos están silenciosos.';
      if (!npc.gaveGift) {
        npc.gaveGift = true;
        stateRef.current.player.inventory = addItemToList(stateRef.current.player.inventory, {
          id: 'bandage_linen',
          name: 'Vendaje de lino',
          weight: 0.2,
          kind: 'herb',
          healthRestore: 32,
          qty: 1
        });
        text += ' Toma este vendaje de lino; en la cabaña encontrarás un cuchillo viejo dentro del arcón.';
        persistAll();
      }
      setDialogueState({ speaker: npc.name, text });
      setModalMode('dialogue');
      return;
    }

    const world = worldRef.current;
    const tile = world.getTileIfLoaded(action.tx, action.ty);
    if (!tile) return;

    if (action.type === 'door') {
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
      stateRef.current.player.inventory = addItemToList(stateRef.current.player.inventory, {
        id: 'berries_start',
        name: 'Bayas silvestres',
        weight: 0.2,
        kind: 'food',
        hungerRestore: 14,
        qty: 1
      });
      notify('Recolectaste bayas silvestres');
      persistAll();
    } else if (action.type === 'rift') {
      stateRef.current.player.magic = Math.min(100, stateRef.current.player.magic + 15);
      notify('La fisura resuena con un pulso frío del antiguo imperio');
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
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    let hudAccum = 0;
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

        entMgr.update(dt, world, p, (dmg, sourceName) => {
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

      renderGame(
        ctx,
        window.innerWidth,
        window.innerHeight,
        world,
        p,
        walkPhaseRef.current,
        entMgr.entities,
        visibleRef.current,
        ripplesRef.current,
        attackArcsRef.current,
        snap.minutesOfDay,
        now / 1000
      );

      // Refresco de HUD optimizado (~2.5 veces por segundo para mantener 60 FPS en móvil)
      hudAccum += dt;
      if (hudAccum >= 0.4) {
        hudAccum = 0;
        setNearbyAction(findNearbyAction(p));
        setHostileNear(entMgr.findClosestHostile(p.x, p.y, 2.8) !== null);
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
    const p = stateRef.current.player;
    const { next, removed } = removeOneFromList(p.inventory, itemId);
    if (!removed) return;
    p.inventory = next;
    if (removed.healthRestore) p.health = Math.min(100, p.health + removed.healthRestore);
    if (removed.hungerRestore) p.hunger = Math.max(0, p.hunger - removed.hungerRestore);
    if (removed.magicRestore) p.magic = Math.max(0, p.magic - removed.magicRestore);
    if (removed.energyRestore) p.energy = Math.min(100, p.energy + removed.energyRestore);
    notify(`Usaste ${removed.name}`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleDropItem = (itemId: string) => {
    const p = stateRef.current.player;
    const { next, removed } = removeOneFromList(p.inventory, itemId);
    if (!removed) return;
    p.inventory = next;
    notify(`Descartaste ${removed.name}`);
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleTakeFromChest = (itemId: string) => {
    const tile = getActiveChestTile();
    if (!tile || !tile.items) return;
    const { next, removed } = removeOneFromList(tile.items, itemId);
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
    const { next, removed } = removeOneFromList(p.inventory, itemId);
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
    snap.totalMinutes += 120;
    snap.minutesOfDay += 120;
    if (snap.minutesOfDay >= 1440) {
      snap.minutesOfDay -= 1440;
      snap.day += 1;
    }
    snap.player.energy = Math.min(100, snap.player.energy + 35);
    snap.player.hunger = Math.min(100, snap.player.hunger + 10);
    snap.player.magic = Math.max(0, snap.player.magic - 10);
    snap.player.health = Math.min(100, snap.player.health + 8);
    notify('Descansaste 2 horas');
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
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
    } catch {
      // noop
    }
    stateRef.current = createInitialSnapshot();
    lastVisRef.current.force = true;
    setModalMode('none');
    notify('Nueva crónica sellada');
    setHudTick((t) => t + 1);
  };

  void hudTick;
  const snap = stateRef.current;
  const chunkCoord = worldToChunk(snap.player.x, snap.player.y);
  const activeChestItems = modalMode === 'chest' ? (getActiveChestTile()?.items ?? []) : [];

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
        loadedChunks={worldRef.current.getLoadedChunkCount()}
        player={snap.player}
        currentWeight={calcWeight(snap.player.inventory)}
        nearbyAction={nearbyAction}
        hostileNear={hostileNear}
        statusMessage={statusMessage}
        modalMode={modalMode}
        dialogueSpeaker={dialogueState.speaker}
        dialogueText={dialogueState.text}
        chestItems={activeChestItems}
        onJoystickChange={(dx, dy) => {
          joyRef.current = { dx, dy };
        }}
        onTriggerAction={handleTriggerAction}
        onAttack={handleAttack}
        onToggleSneak={() => {
          snap.player.sneaking = !snap.player.sneaking;
          setHudTick((t) => t + 1);
        }}
        onToggleLantern={() => {
          snap.player.lanternOn = !snap.player.lanternOn;
          notify(snap.player.lanternOn ? 'Farol encendido' : 'Farol apagado (oculto en la sombra)');
          persistAll();
          setHudTick((t) => t + 1);
        }}
        onRest={handleRest}
        onOpenInventory={() => setModalMode('inventory')}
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
