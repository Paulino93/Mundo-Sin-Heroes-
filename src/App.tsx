import React, { useEffect, useRef, useState } from 'react';
import type { Item, NearbyAction, NoiseRipple, PlayerState, WorldSnapshot } from './engine/types';
import { computeVisibility, screenDeltaToWorld } from './engine/vision';
import { WorldManager, worldToChunk } from './engine/world';
import { renderGame } from './engine/renderer';
import { HudOverlay } from './ui/HudOverlay';

const SNAPSHOT_KEY = 'emsh_v01_snapshot';

function createInitialSnapshot(): WorldSnapshot {
  return {
    day: 1,
    minutesOfDay: 8 * 60 + 15, // 08:15 AM
    totalMinutes: 8 * 60 + 15,
    player: {
      x: 7.5,
      y: 11.4,
      lookAngle: -Math.PI / 2,
      sneaking: false,
      hunger: 18,
      energy: 92,
      magic: 5,
      maxWeight: 8,
      inventory: [
        { id: 'waterskin', name: 'Cantimplora de cuero', weight: 0.7, kind: 'misc', qty: 1 },
        { id: 'berries_start', name: 'Bayas silvestres', weight: 0.2, kind: 'food', hungerRestore: 14, qty: 2 }
      ]
    }
  };
}

function loadSnapshot(): WorldSnapshot {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (raw) return JSON.parse(raw) as WorldSnapshot;
  } catch {
    // noop
  }
  return createInitialSnapshot();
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
  const stateRef = useRef<WorldSnapshot>(loadSnapshot());

  // Referencias de entrada y simulación sin provocar re-renders a 60 FPS
  const joyRef = useRef({ dx: 0, dy: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const aimPointerRef = useRef<{ id: number | null; x: number; y: number }>({
    id: null,
    x: 0,
    y: 0
  });
  const ripplesRef = useRef<NoiseRipple[]>([]);
  const stepDistRef = useRef(0);
  const visibleRef = useRef<Set<string>>(new Set());
  const lastVisRef = useRef({ x: -999, y: -999, angle: -999, force: true });
  const activeChestPosRef = useRef<{ tx: number; ty: number } | null>(null);

  // Estado sincronizado con la interfaz React (HUD)
  const [hudTick, setHudTick] = useState(0);
  const [fps, setFps] = useState(0);
  const [nearbyAction, setNearbyAction] = useState<NearbyAction | null>(null);
  const [modalMode, setModalMode] = useState<'none' | 'inventory' | 'chest'>('none');
  const [statusMessage, setStatusMessage] = useState<string | null>(
    'Acércate a la puerta o explora hacia la grieta arcana'
  );

  const modalModeRef = useRef(modalMode);
  modalModeRef.current = modalMode;

  const notify = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const persistAll = () => {
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(stateRef.current));
    } catch {
      // noop
    }
    worldRef.current.saveAllActive(stateRef.current.totalMinutes);
  };

  const findNearbyAction = (player: PlayerState): NearbyAction | null => {
    const world = worldRef.current;
    const fx = Math.floor(player.x + Math.cos(player.lookAngle) * 0.95);
    const fy = Math.floor(player.y + Math.sin(player.lookAngle) * 0.95);
    const ptx = Math.floor(player.x);
    const pty = Math.floor(player.y);

    const candidates = [
      { tx: fx, ty: fy },
      { tx: ptx, ty: pty - 1 },
      { tx: ptx, ty: pty + 1 },
      { tx: ptx - 1, ty: pty },
      { tx: ptx + 1, ty: pty }
    ];

    for (const c of candidates) {
      const tile = world.getTileIfLoaded(c.tx, c.ty);
      if (!tile) continue;
      if (tile.obj === 'door_closed') {
        return { tx: c.tx, ty: c.ty, type: 'door', label: 'Abrir puerta' };
      }
      if (tile.obj === 'door_open') {
        return { tx: c.tx, ty: c.ty, type: 'door', label: 'Cerrar puerta' };
      }
      if (tile.obj === 'chest') {
        return { tx: c.tx, ty: c.ty, type: 'chest', label: 'Saquear cofre' };
      }
      if (tile.obj === 'bush' && tile.hasBerries) {
        return { tx: c.tx, ty: c.ty, type: 'bush', label: 'Recolectar bayas' };
      }
      if (tile.obj === 'rift') {
        return { tx: c.tx, ty: c.ty, type: 'rift', label: 'Examinar grieta' };
      }
    }
    return null;
  };

  const handleTriggerAction = () => {
    const action = findNearbyAction(stateRef.current.player);
    if (!action) return;
    const world = worldRef.current;
    const tile = world.getTileIfLoaded(action.tx, action.ty);
    if (!tile) return;

    if (action.type === 'door') {
      tile.obj = tile.obj === 'door_closed' ? 'door_open' : 'door_closed';
      world.markDirty(action.tx, action.ty);
      lastVisRef.current.force = true;
      ripplesRef.current.push({
        x: action.tx + 0.5,
        y: action.ty + 0.5,
        radius: 0.2,
        maxRadius: 3.2,
        alpha: 0.75
      });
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
      notify('El aire vibra con energía residual del imperio caído');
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
      keysRef.current.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === 'e') handleTriggerAction();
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

      world.updateStreaming(p.x, p.y, snap.totalMinutes);

      // Si un menú está abierto, pausar simulación física y tiempo
      if (modalModeRef.current === 'none') {
        // 1. Entrada combinada (joystick táctil + teclado WASD)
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
          let speed = p.sneaking ? 1.85 : 3.4;
          if (weight > p.maxWeight) speed *= 0.62;
          if (p.energy < 20) speed *= 0.72;

          const moveDist = speed * Math.min(mag, 1) * dt;
          const nextX = p.x + vx * moveDist;
          const nextY = p.y + vy * moveDist;

          if (canWalkTo(nextX, p.y)) p.x = nextX;
          if (canWalkTo(p.x, nextY)) p.y = nextY;

          // Si no está arrastrando el lado derecho, orientar mirada al movimiento
          if (aimPointerRef.current.id === null) {
            p.lookAngle = Math.atan2(vy, vx);
          }

          // Consumo de energía y emisión de ondas de ruido
          p.energy = Math.max(0, p.energy - dt * (p.sneaking ? 0.35 : 0.75));
          stepDistRef.current += moveDist;
          const stepThreshold = p.sneaking ? 2.1 : 1.15;
          if (stepDistRef.current >= stepThreshold) {
            stepDistRef.current = 0;
            ripplesRef.current.push({
              x: p.x,
              y: p.y,
              radius: 0.15,
              maxRadius: p.sneaking ? 1.1 : 2.7,
              alpha: p.sneaking ? 0.32 : 0.55
            });
          }
        }

        // 2. Paso del tiempo (1 segundo real = 2 minutos de juego)
        const gameMinDelta = dt * 2;
        snap.totalMinutes += gameMinDelta;
        snap.minutesOfDay += gameMinDelta;
        if (snap.minutesOfDay >= 1440) {
          snap.minutesOfDay -= 1440;
          snap.day += 1;
        }

        // 3. Moodles pasivos (hambre, fatiga y proximidad a grieta arcana)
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

        // 4. Actualizar ondas de ruido
        for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
          const r = ripplesRef.current[i];
          r.radius += dt * 3.5;
          r.alpha -= dt * 0.85;
          if (r.alpha <= 0 || r.radius >= r.maxRadius) {
            ripplesRef.current.splice(i, 1);
          }
        }
      }

      // 5. Recalcular cono de visión solo cuando hay movimiento o giro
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

      // 6. Render isométrico
      renderGame(
        ctx,
        window.innerWidth,
        window.innerHeight,
        world,
        p,
        visibleRef.current,
        ripplesRef.current,
        snap.minutesOfDay,
        now / 1000
      );

      // Refrescar HUD ~5 veces por segundo
      hudAccum += dt;
      if (hudAccum >= 0.2) {
        hudAccum = 0;
        setNearbyAction(findNearbyAction(p));
        setHudTick((t) => t + 1);
      }

      // Autoguardado cada 8 segundos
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

  // Arrastre en el canvas para girar el cono de visión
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

  // Acciones de inventario, descanso y cofre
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
    snap.totalMinutes += 120;
    snap.minutesOfDay += 120;
    if (snap.minutesOfDay >= 1440) {
      snap.minutesOfDay -= 1440;
      snap.day += 1;
    }
    snap.player.energy = Math.min(100, snap.player.energy + 35);
    snap.player.hunger = Math.min(100, snap.player.hunger + 10);
    snap.player.magic = Math.max(0, snap.player.magic - 10);
    notify('Descansaste 2 horas');
    persistAll();
    setHudTick((t) => t + 1);
  };

  const handleResetWorld = () => {
    worldRef.current.clearAllSaved();
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
    } catch {
      // noop
    }
    stateRef.current = createInitialSnapshot();
    lastVisRef.current.force = true;
    setModalMode('none');
    notify('Nuevo mundo generado');
    setHudTick((t) => t + 1);
  };

  // Variable usada para refrescar HUD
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
        statusMessage={statusMessage}
        modalMode={modalMode}
        chestItems={activeChestItems}
        onJoystickChange={(dx, dy) => {
          joyRef.current = { dx, dy };
        }}
        onTriggerAction={handleTriggerAction}
        onToggleSneak={() => {
          snap.player.sneaking = !snap.player.sneaking;
          setHudTick((t) => t + 1);
        }}
        onRest={handleRest}
        onOpenInventory={() => setModalMode('inventory')}
        onCloseModal={() => setModalMode('none')}
        onUseItem={handleUseItem}
        onDropItem={handleDropItem}
        onTakeFromChest={handleTakeFromChest}
        onStoreInChest={handleStoreInChest}
        onResetWorld={handleResetWorld}
      />
    </div>
  );
}
