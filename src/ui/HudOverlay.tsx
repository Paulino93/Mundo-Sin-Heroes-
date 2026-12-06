import React, { useRef, useState } from 'react';
import type { Item, NearbyAction, PlayerState, TileGround } from '../engine/types';
import type { Recipe, RecipeCategory } from '../engine/crafting';
import type { MacroRegion, MacroState, TradeOffer } from '../engine/macro';
import { ContinentCodex } from './ContinentCodex';
import { TradeModal } from './TradeModal';
import {
  AstrolabeStar,
  AxeSigil,
  BagSigil,
  BarricadeSigil,
  BerrySigil,
  BladeSigil,
  CampfireSigil,
  ChestSigil,
  CloseSigil,
  CodexSigil,
  CraftSigil,
  EnergySigil,
  EyeSigil,
  GearSigil,
  HealthSigil,
  HungerSigil,
  KeySigil,
  LanternSigil,
  MagicSigil,
  MushroomSigil,
  PickupSigil,
  StealthSigil,
  TalkSigil,
  WaxSealMoodle,
  WeightSigil
} from './Sigils';

export interface RecipeViewState {
  recipe: Recipe;
  canCraft: boolean;
  ingredients: { label: string; have: number; need: number }[];
}

interface HudProps {
  day: number;
  minutesOfDay: number;
  fps: number;
  chunkCoord: { cx: number; cy: number };
  loadedChunks: number;
  currentRegionName: string | null;
  player: PlayerState;
  playerCoins: number;
  standingGround: TileGround;
  currentWeight: number;
  nearbyAction: NearbyAction | null;
  isChased: boolean;
  canBarricadeDoor: boolean;
  nearCampfire: boolean;
  isSilenced: boolean;
  nightVisionActive: boolean;
  statusMessage: string | null;
  modalMode: 'none' | 'inventory' | 'chest' | 'dialogue' | 'craft' | 'codex' | 'trade';
  dialogueSpeaker: string;
  dialogueText: string;
  tradeNpcName: string;
  tradeRegion: MacroRegion | null;
  macroState: MacroState;
  chestItems: Item[];
  recipeStates: RecipeViewState[];
  onJoystickChange: (dx: number, dy: number) => void;
  onTriggerAction: () => void;
  onBarricadeDoor: () => void;
  onToggleSneak: () => void;
  onToggleLantern: () => void;
  onRest: () => void;
  onOpenInventory: () => void;
  onOpenCraft: () => void;
  onOpenCodex: () => void;
  onTrackRegion: (regionId: string | null) => void;
  onBuyOffer: (offer: TradeOffer) => void;
  onSellItem: (itemId: string) => void;
  onExecuteRecipe: (recipeId: string) => void;
  onCloseModal: () => void;
  onUseItem: (itemId: string) => void;
  onDropItem: (itemId: string) => void;
  onTakeFromChest: (itemId: string) => void;
  onStoreInChest: (itemId: string) => void;
  onRespawn: () => void;
  onResetWorld: () => void;
}

interface MoodleItem {
  key: string;
  label: string;
  severity: 'warn' | 'danger' | 'arcane' | 'lunar';
  icon: React.ReactNode;
}

function formatClock(minutesOfDay: number): string {
  const h = Math.floor(minutesOfDay / 60) % 24;
  const m = Math.floor(minutesOfDay % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function toRoman(n: number): string {
  const map: [number, string][] = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ];
  let rem = Math.max(1, Math.floor(n));
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function polarToXY(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  sweep: 0 | 1
): string {
  const start = polarToXY(cx, cy, r, startDeg);
  const end = polarToXY(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function renderActionSigil(type?: NearbyAction['type']) {
  switch (type) {
    case 'attack':
      return <BladeSigil size={20} color="#ffe0e8" />;
    case 'door':
      return <KeySigil size={18} />;
    case 'unbarricade':
      return <BarricadeSigil size={18} color="#f6e7c1" />;
    case 'chest':
      return <ChestSigil size={18} />;
    case 'bush':
      return <BerrySigil size={18} />;
    case 'stump':
      return <MushroomSigil size={18} />;
    case 'tree':
    case 'rock':
      return <AxeSigil size={18} />;
    case 'pickup':
    case 'ash':
      return <PickupSigil size={18} />;
    case 'rift':
      return <MagicSigil size={18} color="#e9c8ff" />;
    case 'talk':
      return <TalkSigil size={18} />;
    default:
      return <AstrolabeStar size={20} />;
  }
}

function getTerrainRingColor(ground: TileGround, isSilenced: boolean, magic: number): string {
  if (isSilenced) return 'rgba(132, 206, 245, 0.72)';
  if (magic >= 50) return 'rgba(196, 118, 255, 0.65)';
  switch (ground) {
    case 'wood_floor':
      return 'rgba(218, 178, 118, 0.58)';
    case 'stone_floor':
      return 'rgba(176, 186, 214, 0.58)';
    case 'dirt':
      return 'rgba(186, 152, 108, 0.48)';
    default:
      return 'rgba(154, 188, 134, 0.42)';
  }
}

export function HudOverlay(props: HudProps) {
  const {
    day,
    minutesOfDay,
    fps,
    chunkCoord,
    loadedChunks,
    currentRegionName,
    player,
    playerCoins,
    standingGround,
    currentWeight,
    nearbyAction,
    isChased,
    canBarricadeDoor,
    nearCampfire,
    isSilenced,
    nightVisionActive,
    statusMessage,
    modalMode,
    dialogueSpeaker,
    dialogueText,
    tradeNpcName,
    tradeRegion,
    macroState,
    chestItems,
    recipeStates,
    onJoystickChange,
    onTriggerAction,
    onBarricadeDoor,
    onToggleSneak,
    onToggleLantern,
    onRest,
    onOpenInventory,
    onOpenCraft,
    onOpenCodex,
    onTrackRegion,
    onBuyOffer,
    onSellItem,
    onExecuteRecipe,
    onCloseModal,
    onUseItem,
    onDropItem,
    onTakeFromChest,
    onStoreInChest,
    onRespawn,
    onResetWorld
  } = props;

  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [activeMoodleTip, setActiveMoodleTip] = useState<string | null>(null);
  const [showChronicleMeta, setShowChronicleMeta] = useState(false);
  const [showVitalDetails, setShowVitalDetails] = useState(false);
  const [craftTab, setCraftTab] = useState<RecipeCategory>('build');

  const maxJoyRadius = 38;
  const hour = (minutesOfDay / 60) % 24;
  const isNight = hour >= 18 || hour < 6;

  const celestialProgress = isNight
    ? ((minutesOfDay >= 1080 ? minutesOfDay - 1080 : minutesOfDay + 360) % 720) / 720
    : Math.max(0, Math.min(1, (minutesOfDay - 360) / 720));

  const crownCx = 172;
  const crownCy = -126;
  const celStart = 124;
  const celEnd = 56;
  const celDeg = celStart - celestialProgress * (celStart - celEnd);
  const orbPos = polarToXY(crownCx, crownCy, 174, celDeg);

  const vitalStart = 119;
  const vitalEnd = 61;
  const vitalSpan = vitalStart - vitalEnd;

  const vitalRings = [
    {
      key: 'health',
      r: 185,
      pct: Math.max(0, Math.min(1, player.health / 100)),
      color: 'url(#grad-health)',
      width: 3.1,
      fractured: player.health < 40,
      glow: false
    },
    {
      key: 'vigor',
      r: 193,
      pct: Math.max(0, Math.min(1, (100 - player.hunger) / 100)),
      color: 'url(#grad-vigor)',
      width: 2.6,
      fractured: false,
      glow: false
    },
    {
      key: 'energy',
      r: 201,
      pct: Math.max(0, Math.min(1, player.energy / 100)),
      color: 'url(#grad-energy)',
      width: 2.5,
      fractured: false,
      glow: false
    },
    {
      key: 'magic',
      r: 209,
      pct: Math.max(0, Math.min(1, player.magic / 100)),
      color: 'url(#grad-eclipse)',
      width: player.magic > 18 ? 3.1 : 1.8,
      fractured: false,
      glow: player.magic > 18
    }
  ];

  const resonanceClass = isChased
    ? 'hud-resonance-threat'
    : isSilenced
      ? 'hud-resonance-silence'
      : player.sneaking && !player.lanternOn
        ? 'hud-resonance-stealth'
        : nearCampfire || player.lanternOn
          ? 'hud-resonance-fire'
          : '';

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyRadius) {
      dx = (dx / dist) * maxJoyRadius;
      dy = (dy / dist) * maxJoyRadius;
    }
    setKnob({ x: dx, y: dy });
    onJoystickChange(dx / maxJoyRadius, dy / maxJoyRadius);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    setJoyActive(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const moodles: MoodleItem[] = [];
  if (player.health <= 75) {
    moodles.push({
      key: 'health',
      label: player.health <= 35 ? 'Herida grave' : 'Herido',
      severity: player.health <= 35 ? 'danger' : 'warn',
      icon: <HealthSigil size={16} />
    });
  }
  if (player.hunger >= 30) {
    moodles.push({
      key: 'hunger',
      label: player.hunger >= 70 ? 'Inanición' : 'Hambriento',
      severity: player.hunger >= 70 ? 'danger' : 'warn',
      icon: <HungerSigil size={16} />
    });
  }
  if (player.energy <= 65) {
    moodles.push({
      key: 'energy',
      label: player.energy <= 30 ? 'Extenuado' : 'Fatigado',
      severity: player.energy <= 30 ? 'danger' : 'warn',
      icon: <EnergySigil size={16} />
    });
  }
  if (currentWeight > player.maxWeight * 0.75) {
    moodles.push({
      key: 'weight',
      label: currentWeight > player.maxWeight ? 'Sobrecarga (lento)' : 'Carga pesada',
      severity: currentWeight > player.maxWeight ? 'danger' : 'warn',
      icon: <WeightSigil size={16} />
    });
  }
  if (player.magic >= 18) {
    moodles.push({
      key: 'magic',
      label: player.magic >= 60 ? 'Saturación del Eclipse' : 'Eco arcano inestable',
      severity: 'arcane',
      icon: <MagicSigil size={16} />
    });
  }
  if (isSilenced) {
    moodles.push({
      key: 'silenced',
      label: 'Bajo Edicto de Silencio',
      severity: 'lunar',
      icon: <StealthSigil size={16} color="#b8e0ff" />
    });
  }
  if (nightVisionActive) {
    moodles.push({
      key: 'nightvision',
      label: 'Visión lívida nocturna',
      severity: 'arcane',
      icon: <EyeSigil size={16} color="#e5c2ff" />
    });
  }

  const fanCx = 158;
  const fanCy = 158;
  const fanR = 94;
  const runeAngles = [174, 207, 240, 273];
  const runePositions = runeAngles.map((deg) => polarToXY(fanCx, fanCy, fanR, deg));
  const overloaded = currentWeight > player.maxWeight;
  const actionIsCombat = nearbyAction?.type === 'attack';
  const actionIsArcane = nearbyAction?.type === 'rift' || nearbyAction?.type === 'stump';

  const joyAngleDeg = (Math.atan2(knob.y, knob.x) * 180) / Math.PI + 90;
  const terrainRingColor = getTerrainRingColor(standingGround, isSilenced, player.magic);
  const visibleRecipes = recipeStates.filter((r) => r.recipe.category === craftTab);

  return (
    <div className={`hud-living-root ${resonanceClass}`}>
      {/* ==================== LA CORONA DEL ECLIPSE ==================== */}
      <div className="eclipse-crown-wrap">
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 344 108"
          style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}
        >
          <defs>
            <linearGradient id="grad-health" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6b142c" />
              <stop offset="65%" stopColor="#bd2f52" />
              <stop offset="100%" stopColor="#f07892" />
            </linearGradient>
            <linearGradient id="grad-vigor" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6e5a33" />
              <stop offset="65%" stopColor="#d1b574" />
              <stop offset="100%" stopColor="#faecc6" />
            </linearGradient>
            <linearGradient id="grad-energy" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2e506e" />
              <stop offset="65%" stopColor="#72add6" />
              <stop offset="100%" stopColor="#cceaff" />
            </linearGradient>
            <linearGradient id="grad-eclipse" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5b248f" />
              <stop offset="60%" stopColor="#b463fa" />
              <stop offset="100%" stopColor="#f2d6ff" />
            </linearGradient>
            <radialGradient id="crown-backdrop" cx="50%" cy="22%" r="54%">
              <stop offset="0%" stopColor="rgba(8, 7, 14, 0.82)" />
              <stop offset="65%" stopColor="rgba(8, 7, 14, 0.36)" />
              <stop offset="100%" stopColor="rgba(8, 7, 14, 0)" />
            </radialGradient>
          </defs>

          <ellipse cx="172" cy="36" rx="156" ry="52" fill="url(#crown-backdrop)" />

          <path
            className="magic-thread-path"
            d="M 42 31 Q 62 34 74 22"
            fill="none"
            stroke="var(--hud-thread)"
            strokeWidth="1"
          />
          <path
            className="magic-thread-path"
            d="M 302 31 Q 282 34 270 22"
            fill="none"
            stroke="var(--hud-thread)"
            strokeWidth="1"
          />

          <path
            className="magic-thread-path"
            d={describeArc(crownCx, crownCy, 174, celStart, celEnd, 0)}
            fill="none"
            stroke="var(--hud-thread)"
            strokeWidth="1.25"
          />

          <path
            d={describeArc(crownCx, crownCy, 174, celStart, celDeg, 0)}
            fill="none"
            stroke={isNight ? 'rgba(148, 206, 240, 0.72)' : 'rgba(246, 222, 162, 0.75)'}
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {[124, 90, 56].map((deg) => {
            const p1 = polarToXY(crownCx, crownCy, 170, deg);
            const p2 = polarToXY(crownCx, crownCy, 178, deg);
            return (
              <line
                key={deg}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="var(--hud-thread-strong)"
                strokeWidth="1.1"
              />
            );
          })}

          {vitalRings.map((ring) => {
            const fullPath = describeArc(crownCx, crownCy, ring.r, vitalStart, vitalEnd, 0);
            const fillEndDeg = vitalStart - vitalSpan * ring.pct;
            const fillPath =
              ring.pct > 0.01
                ? describeArc(crownCx, crownCy, ring.r, vitalStart, fillEndDeg, 0)
                : '';

            return (
              <g key={ring.key}>
                <path
                  d={fullPath}
                  fill="none"
                  stroke="rgba(6, 5, 11, 0.78)"
                  strokeWidth={ring.width + 2}
                  strokeLinecap="round"
                />
                <path
                  d={fullPath}
                  fill="none"
                  stroke="rgba(203, 184, 136, 0.14)"
                  strokeWidth={ring.width}
                  strokeLinecap="round"
                />
                {fillPath && (
                  <path
                    d={fillPath}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth={ring.width}
                    strokeLinecap="round"
                    className={ring.fractured ? 'vital-arc-fractured' : undefined}
                    strokeDasharray={ring.fractured ? '6 4 2 4' : undefined}
                    style={{
                      filter: ring.glow ? 'drop-shadow(0 0 6px rgba(192, 108, 255, 0.85))' : undefined
                    }}
                  />
                )}
              </g>
            );
          })}

          {player.magic > 35 && (
            <path
              d={describeArc(crownCx, crownCy, 213, 115, 65, 0)}
              fill="none"
              stroke={`rgba(196, 112, 255, ${Math.min(0.65, (player.magic - 35) / 90)})`}
              strokeWidth="4"
              strokeLinecap="round"
              style={{ filter: 'blur(3px)' }}
            />
          )}

          <g transform={`translate(${orbPos.x.toFixed(1)}, ${orbPos.y.toFixed(1)})`}>
            <circle
              r="9"
              fill={isNight ? 'rgba(132, 189, 223, 0.24)' : 'rgba(246, 212, 134, 0.28)'}
            />
            {isNight ? (
              <g>
                <circle r="4.6" fill="#d8efff" />
                <circle cx="2.2" cy="-1.2" r="3.8" fill="#0d0c16" />
              </g>
            ) : (
              <g>
                <circle r="4.5" fill="#fff1c4" stroke="#e3bf72" strokeWidth="1" />
                <circle r="2" fill="#ffffff" />
              </g>
            )}
          </g>
        </svg>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowVitalDetails((v) => !v);
            setShowChronicleMeta(false);
          }}
          style={{
            position: 'absolute',
            top: 8,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'transparent',
            border: 'none',
            padding: '2px 10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            cursor: 'pointer',
            pointerEvents: 'auto'
          }}
        >
          <span className="eclipse-font-display gold-ink" style={{ fontSize: 12, fontWeight: 700 }}>
            DÍA {toRoman(day)}
          </span>
          <span
            className="eclipse-tabular"
            style={{
              fontSize: 11,
              color: isNight ? '#b9daf0' : '#dfd2b4',
              letterSpacing: '0.08em',
              marginTop: -1,
              textShadow: '0 1px 5px #000'
            }}
          >
            {formatClock(minutesOfDay)}
          </span>
        </button>

        {/* Ala izquierda: Códice del Continente */}
        <button
          className={`crown-wing-btn ${macroState.trackedRegionId ? 'is-active' : ''}`}
          style={{ left: 10 }}
          onClick={(e) => {
            e.stopPropagation();
            setShowChronicleMeta(false);
            setShowVitalDetails(false);
            onOpenCodex();
          }}
          aria-label="Códice del Continente"
        >
          <CodexSigil size={16} />
          <span className="crown-wing-tag">CÓDICE</span>
        </button>

        {/* Botón secundario bajo el Códice: Descansar 2h */}
        <button
          className={`crown-wing-btn ${nearCampfire ? 'is-active' : ''}`}
          style={{ left: 10, top: 68 }}
          onClick={(e) => {
            e.stopPropagation();
            onRest();
          }}
          aria-label="Descansar 2 horas"
        >
          <CampfireSigil size={15} color={nearCampfire ? '#ffd98a' : '#e0cfa4'} />
          <span className="crown-wing-tag">2H</span>
        </button>

        {/* Ala derecha: Crónica y FPS */}
        <button
          className={`crown-wing-btn ${showChronicleMeta ? 'is-active' : ''}`}
          style={{ right: 10 }}
          onClick={(e) => {
            e.stopPropagation();
            setShowChronicleMeta((v) => !v);
            setShowVitalDetails(false);
          }}
          aria-label="Crónica y opciones"
        >
          <GearSigil size={15} />
          <span className="crown-wing-tag eclipse-tabular">{fps}</span>
        </button>
      </div>

      {/* Nombre de la región si el jugador está dentro de un asentamiento o ruina */}
      {currentRegionName && !statusMessage && !showChronicleMeta && !showVitalDetails && (
        <div
          className="eclipse-font-display"
          style={{
            position: 'absolute',
            top: 95,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: 9.5,
            color: 'rgba(232, 214, 168, 0.78)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            textShadow: '0 1px 6px #000',
            pointerEvents: 'none',
            whiteSpace: 'nowrap'
          }}
        >
          ◆ {currentRegionName} ◆
        </div>
      )}

      {showVitalDetails && modalMode === 'none' && (
        <div
          className="eclipse-parchment"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 98,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            justifyContent: 'center',
            fontSize: 12,
            pointerEvents: 'auto',
            maxWidth: '90vw'
          }}
        >
          <span className="eclipse-tabular" style={{ color: '#e67891' }}>
            Salud {Math.round(player.health)}%
          </span>
          <span className="eclipse-tabular" style={{ color: '#e6cf95' }}>
            Vigor {Math.round(100 - player.hunger)}%
          </span>
          <span className="eclipse-tabular" style={{ color: '#9ed0f0' }}>
            Aliento {Math.round(player.energy)}%
          </span>
          <span className="eclipse-tabular" style={{ color: '#cfa0ff' }}>
            Eclipse {Math.round(player.magic)}%
          </span>
        </div>
      )}

      {showChronicleMeta && modalMode === 'none' && (
        <div
          className="eclipse-parchment"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 96,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 228,
            padding: '10px 14px 12px',
            display: 'grid',
            gap: 8,
            pointerEvents: 'auto'
          }}
        >
          <div
            className="eclipse-tabular"
            style={{ fontSize: 12, color: '#cfc6d9', display: 'flex', justifyContent: 'space-between' }}
          >
            <span>
              Chunk ({chunkCoord.cx}, {chunkCoord.cy})
            </span>
            <span>
              {loadedChunks} · {fps} FPS
            </span>
          </div>
          <button
            className="talisman-btn is-crimson"
            style={{ width: '100%', height: 30, fontSize: 9.5 }}
            onClick={(e) => {
              e.stopPropagation();
              if (window.confirm('¿Sellar esta crónica y generar un mundo nuevo desde cero?')) {
                setShowChronicleMeta(false);
                onResetWorld();
              }
            }}
          >
            Reiniciar crónica
          </button>
        </div>
      )}

      {/* ==================== NODOS DE LACRE (MOODLES) ==================== */}
      {moodles.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 66,
            right: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 6,
            pointerEvents: 'auto'
          }}
        >
          {moodles.length > 1 && (
            <div
              style={{
                position: 'absolute',
                top: 16,
                bottom: 24,
                right: 21,
                width: 1,
                background: 'linear-gradient(180deg, var(--hud-thread), transparent)',
                pointerEvents: 'none'
              }}
            />
          )}

          {moodles.map((m) => (
            <button
              key={m.key}
              className="wax-seal-btn wax-moodle-enter"
              onClick={(e) => {
                e.stopPropagation();
                setActiveMoodleTip(activeMoodleTip === m.label ? null : m.label);
              }}
            >
              <WaxSealMoodle severity={m.severity} size={42}>
                {m.icon}
              </WaxSealMoodle>
            </button>
          ))}

          {activeMoodleTip && (
            <div
              className="eclipse-parchment"
              style={{
                padding: '6px 15px',
                fontSize: 13,
                color: '#f0e4c8',
                maxWidth: 175,
                textAlign: 'center'
              }}
            >
              {activeMoodleTip}
            </div>
          )}
        </div>
      )}

      {/* ==================== AVISO NARRATIVO ==================== */}
      {statusMessage && !showChronicleMeta && !showVitalDetails && (
        <div
          style={{
            position: 'absolute',
            top: 98,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '4px 18px',
            background:
              'linear-gradient(90deg, transparent 0%, rgba(9, 8, 15, 0.86) 18%, rgba(9, 8, 15, 0.86) 82%, transparent 100%)',
            borderTop: '1px solid rgba(212, 192, 142, 0.25)',
            borderBottom: '1px solid rgba(212, 192, 142, 0.16)',
            fontSize: 13.5,
            fontStyle: 'italic',
            color: '#f2e6ca',
            maxWidth: '72vw',
            textAlign: 'center',
            textShadow: '0 1px 6px #000',
            pointerEvents: 'none'
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* ==================== ASTROLABIO IZQUIERDO ==================== */}
      {modalMode === 'none' && player.health > 0 && (
        <div
          ref={joyRef}
          className="astrolabe-base"
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          style={{
            position: 'absolute',
            bottom: 20,
            left: 16,
            pointerEvents: 'auto',
            opacity: joyActive ? 1 : player.sneaking && !player.lanternOn ? 0.56 : 0.76,
            transition: 'opacity 0.25s ease'
          }}
        >
          <svg
            width="116"
            height="116"
            viewBox="0 0 116 116"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <circle
              cx="58"
              cy="58"
              r="38"
              fill="none"
              stroke={terrainRingColor}
              strokeWidth="1.2"
              strokeDasharray="4 6"
              className="orbital-ring-spin"
            />
            <g stroke="var(--hud-thread)" strokeWidth="1.2">
              <line x1="58" y1="3" x2="58" y2="11" />
              <line x1="58" y1="105" x2="58" y2="113" />
              <line x1="3" y1="58" x2="11" y2="58" />
              <line x1="105" y1="58" x2="113" y2="58" />
            </g>
            {joyActive && Math.hypot(knob.x, knob.y) > 5 && (
              <path
                d="M 41 7 A 54 54 0 0 1 75 7"
                fill="none"
                stroke={player.sneaking ? '#84bddf' : '#f2dfab'}
                strokeWidth="2.5"
                strokeLinecap="round"
                transform={`rotate(${joyAngleDeg} 58 58)`}
              />
            )}
          </svg>

          <div
            className="astrolabe-knob"
            style={{
              transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`
            }}
          >
            <AstrolabeStar size={17} />
          </div>
        </div>
      )}

      {/* ==================== BARRICADA DE PUERTA ==================== */}
      {modalMode === 'none' && player.health > 0 && canBarricadeDoor && (
        <div
          style={{
            position: 'absolute',
            bottom: 222,
            right: 14,
            pointerEvents: 'none'
          }}
        >
          <button
            className="orbital-bloom-btn is-amber"
            onClick={(e) => {
              e.stopPropagation();
              onBarricadeDoor();
            }}
          >
            <BarricadeSigil size={14} />
            <span>Atrancar</span>
          </button>
        </div>
      )}

      {/* ==================== ABANICO ORBITAL DEL PULGAR ==================== */}
      {modalMode === 'none' && player.health > 0 && (
        <div className="orbital-fan-wrap">
          <svg
            width="214"
            height="214"
            viewBox="0 0 214 214"
            style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}
          >
            <path
              className="magic-thread-path"
              d={describeArc(fanCx, fanCy, fanR, 174, 273, 1)}
              fill="none"
              stroke="var(--hud-thread)"
              strokeWidth="1.15"
            />

            {runePositions.map((pos, idx) => (
              <line
                key={idx}
                className="magic-thread-path"
                x1={fanCx}
                y1={fanCy}
                x2={pos.x}
                y2={pos.y}
                stroke="var(--hud-thread)"
                strokeWidth="0.9"
                strokeOpacity={nearbyAction ? 0.65 : 0.28}
              />
            ))}

            {nearbyAction && (
              <circle
                cx={fanCx}
                cy={fanCy}
                r="45"
                fill="none"
                stroke={
                  actionIsCombat
                    ? 'rgba(236, 84, 118, 0.88)'
                    : actionIsArcane
                      ? 'rgba(204, 134, 255, 0.78)'
                      : 'var(--hud-thread-strong)'
                }
                strokeWidth="1.25"
                strokeDasharray="6 5 2 5"
                className="orbital-ring-spin"
              />
            )}
          </svg>

          <button
            className={`orbital-rune-btn ${player.sneaking ? 'is-lunar' : ''}`}
            style={{ left: runePositions[0].x, top: runePositions[0].y }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSneak();
            }}
            aria-label="Sigilo"
          >
            <StealthSigil size={16} />
            <span className="orbital-rune-caption">Sigilo</span>
          </button>

          <button
            className={`orbital-rune-btn ${player.lanternOn ? 'is-amber' : ''}`}
            style={{ left: runePositions[1].x, top: runePositions[1].y }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleLantern();
            }}
            aria-label="Farol"
          >
            <LanternSigil size={16} />
            <span className="orbital-rune-caption">Farol</span>
          </button>

          <button
            className="orbital-rune-btn"
            style={{ left: runePositions[2].x, top: runePositions[2].y }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenCraft();
            }}
            aria-label="Oficios y Trazos"
          >
            <CraftSigil size={16} />
            <span className="orbital-rune-caption">Trazos</span>
          </button>

          <button
            className={`orbital-rune-btn ${overloaded ? 'is-heavy' : ''}`}
            style={{
              left: runePositions[3].x,
              top: runePositions[3].y + (overloaded ? 4 : 0)
            }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenInventory();
            }}
            aria-label="Mochila"
          >
            <BagSigil size={16} color={overloaded ? '#f59ab0' : 'currentColor'} />
            <span
              className="orbital-rune-caption eclipse-tabular"
              style={{ color: overloaded ? '#f59ab0' : undefined }}
            >
              {currentWeight.toFixed(1)}kg
            </span>
          </button>

          <button
            className={`action-medallion-btn ${nearbyAction ? 'is-ready' : ''} ${
              actionIsCombat ? 'is-combat' : actionIsArcane ? 'is-arcane' : ''
            }`}
            disabled={!nearbyAction}
            onClick={(e) => {
              e.stopPropagation();
              onTriggerAction();
            }}
            aria-label={nearbyAction ? nearbyAction.label : 'Sin objeto'}
          >
            <WaxSealMoodle
              severity={
                actionIsCombat
                  ? 'danger'
                  : actionIsArcane
                    ? 'arcane'
                    : nearbyAction
                      ? 'seal'
                      : 'lunar'
              }
              size={nearbyAction ? 50 : 38}
            >
              {renderActionSigil(nearbyAction?.type)}
            </WaxSealMoodle>
          </button>

          {nearbyAction && (
            <div className={`action-ribbon ${actionIsCombat ? 'is-combat' : ''}`}>
              {nearbyAction.label}
            </div>
          )}
        </div>
      )}

      {/* ==================== CÓDICE DEL CONTINENTE ==================== */}
      {modalMode === 'codex' && (
        <ContinentCodex
          day={day}
          playerChunk={chunkCoord}
          macroState={macroState}
          onTrackRegion={onTrackRegion}
          onClose={onCloseModal}
        />
      )}

      {/* ==================== TRUEQUE EN ASENTAMIENTO ==================== */}
      {modalMode === 'trade' && tradeRegion && (
        <TradeModal
          npcName={tradeNpcName}
          region={tradeRegion}
          playerCoins={playerCoins}
          playerInventory={player.inventory}
          onBuyOffer={onBuyOffer}
          onSellItem={onSellItem}
          onClose={onCloseModal}
        />
      )}

      {/* ==================== MODAL DE OFICIOS Y TRAZOS ==================== */}
      {modalMode === 'craft' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(4, 3, 8, 0.84)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 14,
            pointerEvents: 'auto'
          }}
        >
          <div
            className="eclipse-parchment"
            style={{
              width: '100%',
              maxWidth: 450,
              maxHeight: '86vh',
              overflowY: 'auto',
              padding: '16px 18px 28px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div className="eclipse-font-display gold-ink" style={{ fontSize: 15, fontWeight: 700 }}>
                  Oficios y Trazos
                </div>
                <div style={{ fontSize: 13, color: '#a59eb0', marginTop: 2 }}>
                  Lee tu mochila y materiales del suelo cercano ·{' '}
                  <span style={{ color: nearCampfire ? '#f2c878' : '#7e788a' }}>
                    {nearCampfire ? 'Hoguera activa' : 'Sin hoguera'}
                  </span>
                </div>
              </div>

              <button className="wax-seal-btn" onClick={onCloseModal} aria-label="Cerrar">
                <WaxSealMoodle severity="seal" size={40}>
                  <CloseSigil size={14} />
                </WaxSealMoodle>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 12 }}>
              <button
                className={`talisman-btn ${craftTab === 'build' ? 'is-amber' : ''}`}
                onClick={() => setCraftTab('build')}
              >
                Refugio
              </button>
              <button
                className={`talisman-btn ${craftTab === 'edict' ? 'is-lunar' : ''}`}
                onClick={() => setCraftTab('edict')}
              >
                Edictos
              </button>
              <button
                className={`talisman-btn ${craftTab === 'craft' ? 'is-amber' : ''}`}
                onClick={() => setCraftTab('craft')}
              >
                Oficios
              </button>
            </div>

            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {visibleRecipes.map(({ recipe, canCraft, ingredients }) => (
                <div
                  key={recipe.id}
                  className="eclipse-item-row"
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 7 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 15, color: '#f3e7cb', fontWeight: 600 }}>
                      {recipe.name}
                    </strong>
                    <button
                      className="eclipse-mini-btn"
                      disabled={!canCraft}
                      onClick={() => onExecuteRecipe(recipe.id)}
                      style={{
                        opacity: canCraft ? 1 : 0.38,
                        borderColor: canCraft ? 'rgba(232, 206, 146, 0.78)' : undefined
                      }}
                    >
                      {recipe.category === 'edict'
                        ? 'Trazar'
                        : recipe.category === 'build'
                          ? 'Colocar'
                          : 'Crear'}
                    </button>
                  </div>

                  <div style={{ fontSize: 13, color: '#b4acc0', lineHeight: 1.3 }}>
                    {recipe.description}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {ingredients.map((ing) => (
                      <span
                        key={ing.label}
                        className="eclipse-tabular"
                        style={{
                          fontSize: 12,
                          padding: '2px 7px',
                          borderRadius: 2,
                          background: 'rgba(0,0,0,0.35)',
                          border: `1px solid ${
                            ing.have >= ing.need
                              ? 'rgba(203, 184, 136, 0.45)'
                              : 'rgba(176, 54, 86, 0.45)'
                          }`,
                          color: ing.have >= ing.need ? '#e8d8ad' : '#d68295'
                        }}
                      >
                        {ing.label}: {ing.have}/{ing.need}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL DE MOCHILA / COFRE ==================== */}
      {(modalMode === 'inventory' || modalMode === 'chest') && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(4, 3, 8, 0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            pointerEvents: 'auto'
          }}
        >
          <div
            className="eclipse-parchment"
            style={{
              width: '100%',
              maxWidth: 440,
              maxHeight: '84vh',
              overflowY: 'auto',
              padding: '16px 18px 28px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div className="eclipse-font-display gold-ink" style={{ fontSize: 15, fontWeight: 700 }}>
                  {modalMode === 'chest' ? 'Arcón y Pertrechos' : 'Pertrechos del Viajero'}
                </div>
                <div className="eclipse-tabular" style={{ fontSize: 13, color: '#a59eb0', marginTop: 2 }}>
                  Carga {currentWeight.toFixed(1)} / {player.maxWeight} kg ·{' '}
                  <span style={{ color: '#f2da99' }}>{playerCoins} monedas</span>
                </div>
              </div>

              <button className="wax-seal-btn" onClick={onCloseModal} aria-label="Cerrar">
                <WaxSealMoodle severity="seal" size={40}>
                  <CloseSigil size={14} />
                </WaxSealMoodle>
              </button>
            </div>

            {modalMode === 'chest' && (
              <div style={{ marginTop: 14 }}>
                <div
                  className="eclipse-font-display"
                  style={{ fontSize: 11, color: '#d8c593', marginBottom: 6 }}
                >
                  CONTENIDO DEL ARCÓN
                </div>
                {chestItems.length === 0 ? (
                  <div style={{ fontSize: 14, fontStyle: 'italic', color: '#7e788a', padding: 6 }}>
                    El arcón está vacío.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 6 }}>
                    {chestItems.map((it) => (
                      <div key={it.id} className="eclipse-item-row">
                        <div>
                          <div style={{ fontSize: 15, color: '#f0e4c8' }}>
                            {it.name} ×{it.qty}
                          </div>
                          <div className="eclipse-tabular" style={{ fontSize: 12, color: '#9c95a6' }}>
                            {(it.weight * it.qty).toFixed(1)} kg
                          </div>
                        </div>
                        <button className="eclipse-mini-btn" onClick={() => onTakeFromChest(it.id)}>
                          Tomar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 14 }}>
              <div
                className="eclipse-font-display"
                style={{ fontSize: 11, color: '#9cc4de', marginBottom: 6 }}
              >
                TU MOCHILA
              </div>
              {player.inventory.length === 0 ? (
                <div style={{ fontSize: 14, fontStyle: 'italic', color: '#7e788a', padding: 6 }}>
                  No cargas objeto alguno.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 6 }}>
                  {player.inventory.map((it) => (
                    <div key={it.id} className="eclipse-item-row">
                      <div>
                        <div style={{ fontSize: 15, color: '#f0e4c8' }}>
                          {it.name} ×{it.qty}
                        </div>
                        <div className="eclipse-tabular" style={{ fontSize: 12, color: '#9c95a6' }}>
                          {(it.weight * it.qty).toFixed(1)} kg
                          {it.healthRestore ? ` · +${it.healthRestore} salud` : ''}
                          {it.hungerRestore ? ` · -${it.hungerRestore} hambre` : ''}
                          {it.magicRestore ? ` · -${it.magicRestore} eclipse` : ''}
                          {it.magicAdd ? ` · +${it.magicAdd} eclipse` : ''}
                          {it.energyRestore ? ` · +${it.energyRestore} aliento` : ''}
                          {it.nightVisionMin ? ` · visión nocturna` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {(it.kind === 'food' || it.kind === 'herb') && (
                          <button className="eclipse-mini-btn" onClick={() => onUseItem(it.id)}>
                            Usar
                          </button>
                        )}
                        {modalMode === 'chest' ? (
                          <button className="eclipse-mini-btn" onClick={() => onStoreInChest(it.id)}>
                            Guardar
                          </button>
                        ) : (
                          <button className="eclipse-mini-btn" onClick={() => onDropItem(it.id)}>
                            Soltar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL DE DIÁLOGO ==================== */}
      {modalMode === 'dialogue' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(4, 3, 8, 0.72)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '16px 16px 26px',
            pointerEvents: 'auto'
          }}
        >
          <div className="eclipse-parchment" style={{ width: '100%', maxWidth: 460, padding: '16px 18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="eclipse-font-display gold-ink" style={{ fontSize: 14, fontWeight: 700 }}>
                {dialogueSpeaker}
              </div>
              <button className="wax-seal-btn" onClick={onCloseModal} aria-label="Cerrar diálogo">
                <WaxSealMoodle severity="seal" size={36}>
                  <CloseSigil size={13} />
                </WaxSealMoodle>
              </button>
            </div>
            <p
              style={{
                margin: '10px 0 4px',
                fontSize: 16,
                lineHeight: 1.48,
                fontStyle: 'italic',
                color: '#ece0c7'
              }}
            >
              “{dialogueText}”
            </p>
          </div>
        </div>
      )}

      {/* ==================== PANTALLA DE CAÍDA ==================== */}
      {player.health <= 0 && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(5, 3, 8, 0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            pointerEvents: 'auto'
          }}
        >
          <div
            className="eclipse-parchment"
            style={{ width: '100%', maxWidth: 360, padding: '22px 20px', textAlign: 'center' }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
              <WaxSealMoodle severity="danger" size={56}>
                <HealthSigil size={22} />
              </WaxSealMoodle>
            </div>
            <div className="eclipse-font-display gold-ink" style={{ fontSize: 17, fontWeight: 700 }}>
              Caíste en la penumbra
            </div>
            <p style={{ fontSize: 15, color: '#b8b0c2', margin: '8px 0 18px', lineHeight: 1.4 }}>
              El mundo continúa girando sin héroes que reclamen tu nombre.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                className="talisman-btn is-lunar"
                style={{ height: 40, padding: '0 16px' }}
                onClick={onRespawn}
              >
                Despertar en cabaña
              </button>
              <button
                className="talisman-btn is-crimson"
                style={{ height: 40, padding: '0 16px' }}
                onClick={onResetWorld}
              >
                Nueva crónica
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
