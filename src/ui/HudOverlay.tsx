import React, { useRef, useState } from 'react';
import type { Item, NearbyAction, PlayerState } from '../engine/types';
import type { Recipe, RecipeCategory } from '../engine/crafting';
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
  CraftSigil,
  EnergySigil,
  EyeSigil,
  GearSigil,
  HealthSigil,
  HungerSigil,
  KeySigil,
  LanternSigil,
  MagicSigil,
  MoonSigil,
  MushroomSigil,
  PickupSigil,
  StealthSigil,
  SunSigil,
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
  player: PlayerState;
  currentWeight: number;
  nearbyAction: NearbyAction | null;
  hostileNear: boolean;
  canBarricadeDoor: boolean;
  nearCampfire: boolean;
  isSilenced: boolean;
  nightVisionActive: boolean;
  statusMessage: string | null;
  modalMode: 'none' | 'inventory' | 'chest' | 'dialogue' | 'craft';
  dialogueSpeaker: string;
  dialogueText: string;
  chestItems: Item[];
  recipeStates: RecipeViewState[];
  onJoystickChange: (dx: number, dy: number) => void;
  onTriggerAction: () => void;
  onAttack: () => void;
  onBarricadeDoor: () => void;
  onToggleSneak: () => void;
  onToggleLantern: () => void;
  onRest: () => void;
  onOpenInventory: () => void;
  onOpenCraft: () => void;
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

function renderActionSigil(type?: NearbyAction['type']) {
  switch (type) {
    case 'door':
      return <KeySigil size={15} />;
    case 'unbarricade':
      return <BarricadeSigil size={15} color="#f6e7c1" />;
    case 'chest':
      return <ChestSigil size={15} />;
    case 'bush':
      return <BerrySigil size={15} />;
    case 'stump':
      return <MushroomSigil size={15} />;
    case 'tree':
    case 'rock':
      return <AxeSigil size={15} />;
    case 'pickup':
    case 'ash':
      return <PickupSigil size={15} />;
    case 'rift':
      return <MagicSigil size={15} color="#e9c8ff" />;
    case 'talk':
      return <TalkSigil size={15} />;
    default:
      return <AstrolabeStar size={14} />;
  }
}

export function HudOverlay(props: HudProps) {
  const {
    day,
    minutesOfDay,
    fps,
    chunkCoord,
    loadedChunks,
    player,
    currentWeight,
    nearbyAction,
    hostileNear,
    canBarricadeDoor,
    nearCampfire,
    isSilenced,
    nightVisionActive,
    statusMessage,
    modalMode,
    dialogueSpeaker,
    dialogueText,
    chestItems,
    recipeStates,
    onJoystickChange,
    onTriggerAction,
    onAttack,
    onBarricadeDoor,
    onToggleSneak,
    onToggleLantern,
    onRest,
    onOpenInventory,
    onOpenCraft,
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
  const [craftTab, setCraftTab] = useState<RecipeCategory>('build');

  const maxJoyRadius = 38;
  const hour = (minutesOfDay / 60) % 24;
  const isNight = hour >= 20 || hour < 6;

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
      icon: <HealthSigil size={17} />
    });
  }
  if (player.hunger >= 30) {
    moodles.push({
      key: 'hunger',
      label: player.hunger >= 70 ? 'Inanición' : 'Hambriento',
      severity: player.hunger >= 70 ? 'danger' : 'warn',
      icon: <HungerSigil size={17} />
    });
  }
  if (player.energy <= 65) {
    moodles.push({
      key: 'energy',
      label: player.energy <= 30 ? 'Extenuado' : 'Fatigado',
      severity: player.energy <= 30 ? 'danger' : 'warn',
      icon: <EnergySigil size={17} />
    });
  }
  if (currentWeight > player.maxWeight * 0.75) {
    moodles.push({
      key: 'weight',
      label: currentWeight > player.maxWeight ? 'Sobrecarga (lento)' : 'Carga pesada',
      severity: currentWeight > player.maxWeight ? 'danger' : 'warn',
      icon: <WeightSigil size={17} />
    });
  }
  if (player.magic >= 18) {
    moodles.push({
      key: 'magic',
      label: player.magic >= 60 ? 'Saturación del Eclipse' : 'Eco arcano inestable',
      severity: 'arcane',
      icon: <MagicSigil size={17} />
    });
  }
  if (isSilenced) {
    moodles.push({
      key: 'silenced',
      label: 'Bajo Edicto de Silencio',
      severity: 'lunar',
      icon: <StealthSigil size={17} color="#b8e0ff" />
    });
  }
  if (nightVisionActive) {
    moodles.push({
      key: 'nightvision',
      label: 'Visión lívida nocturna',
      severity: 'arcane',
      icon: <EyeSigil size={17} color="#e5c2ff" />
    });
  }

  const joyAngleDeg = (Math.atan2(knob.y, knob.x) * 180) / Math.PI + 90;
  const visibleRecipes = recipeStates.filter((r) => r.recipe.category === craftTab);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* PANEL SUPERIOR IZQUIERDO */}
      <div
        className="eclipse-parchment"
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          padding: '10px 14px 11px',
          pointerEvents: 'auto',
          width: 194
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isNight ? <MoonSigil size={14} /> : <SunSigil size={14} />}
            <span className="eclipse-font-display gold-ink" style={{ fontSize: 12, fontWeight: 700 }}>
              DÍA {day}
            </span>
            <span className="eclipse-tabular" style={{ fontSize: 12, color: '#cfc4ad', opacity: 0.9 }}>
              {formatClock(minutesOfDay)}
            </span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowChronicleMeta((v) => !v);
            }}
            aria-label="Opciones y métricas"
            style={{
              background: 'transparent',
              border: 'none',
              padding: 2,
              display: 'grid',
              placeItems: 'center',
              opacity: showChronicleMeta ? 1 : 0.65,
              cursor: 'pointer'
            }}
          >
            <GearSigil size={14} />
          </button>
        </div>

        <div style={{ display: 'grid', gap: 5, marginTop: 8 }}>
          <ChanneledBar
            label="Salud"
            value={player.health}
            gradient="linear-gradient(90deg, #5c1327 0%, #a82848 70%, #d45270 100%)"
          />
          <ChanneledBar
            label="Vigor"
            value={100 - player.hunger}
            gradient="linear-gradient(90deg, #6b5832 0%, #bfa15f 75%, #e8d39c 100%)"
          />
          <ChanneledBar
            label="Aliento"
            value={player.energy}
            gradient="linear-gradient(90deg, #32506b 0%, #6ba3c9 75%, #b2dbf5 100%)"
          />
          <ChanneledBar
            label="Eclipse"
            value={player.magic}
            glow={player.magic > 20 ? '0 0 8px rgba(192, 108, 255, 0.7)' : undefined}
            gradient="linear-gradient(90deg, #4b1d78 0%, #9b4ce0 65%, #e5b8ff 100%)"
          />
        </div>

        {showChronicleMeta && (
          <div
            style={{
              marginTop: 9,
              paddingTop: 7,
              borderTop: '1px solid rgba(203, 184, 136, 0.2)',
              display: 'grid',
              gap: 6
            }}
          >
            <div
              className="eclipse-tabular"
              style={{ fontSize: 11, color: '#9c95a6', display: 'flex', justifyContent: 'space-between' }}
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
              style={{ width: '100%', height: 28, fontSize: 9 }}
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm('¿Sellar esta crónica y generar un mundo nuevo desde cero?')) {
                  onResetWorld();
                }
              }}
            >
              Reiniciar crónica
            </button>
          </div>
        )}
      </div>

      {/* COLUMNA SUPERIOR DERECHA: Moodles en lacre */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 7,
          pointerEvents: 'auto'
        }}
      >
        {moodles.map((m) => (
          <button
            key={m.key}
            className="wax-seal-btn"
            onClick={(e) => {
              e.stopPropagation();
              setActiveMoodleTip(activeMoodleTip === m.label ? null : m.label);
            }}
          >
            <WaxSealMoodle severity={m.severity} size={44}>
              {m.icon}
            </WaxSealMoodle>
          </button>
        ))}

        {activeMoodleTip && (
          <div
            className="eclipse-parchment"
            style={{
              padding: '7px 16px',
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

      {/* AVISO NARRATIVO CENTRAL */}
      {statusMessage && (
        <div
          className="eclipse-parchment"
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '7px 18px',
            fontSize: 13,
            fontStyle: 'italic',
            color: '#f2e6ca',
            maxWidth: '58vw',
            textAlign: 'center',
            pointerEvents: 'none'
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* JOYSTICK IZQUIERDO: Astrolabio */}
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
            opacity: joyActive ? 1 : 0.72,
            transition: 'opacity 0.2s ease'
          }}
        >
          <svg
            width="118"
            height="118"
            viewBox="0 0 118 118"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <g stroke="rgba(203, 184, 136, 0.45)" strokeWidth="1.2">
              <line x1="59" y1="3" x2="59" y2="11" />
              <line x1="59" y1="107" x2="59" y2="115" />
              <line x1="3" y1="59" x2="11" y2="59" />
              <line x1="107" y1="59" x2="115" y2="59" />
            </g>
            {joyActive && Math.hypot(knob.x, knob.y) > 5 && (
              <path
                d="M 42 7 A 55 55 0 0 1 76 7"
                fill="none"
                stroke={player.sneaking ? '#84bddf' : '#f2dfab'}
                strokeWidth="2.5"
                strokeLinecap="round"
                transform={`rotate(${joyAngleDeg} 59 59)`}
              />
            )}
          </svg>

          <div
            className="astrolabe-knob"
            style={{
              transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`
            }}
          >
            <AstrolabeStar size={18} />
          </div>
        </div>
      )}

      {/* CONTROLES DERECHOS */}
      {modalMode === 'none' && player.health > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            right: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 6,
            pointerEvents: 'auto'
          }}
        >
          {hostileNear && (
            <button
              className="talisman-btn is-crimson"
              style={{ width: 190, height: 36 }}
              onClick={(e) => {
                e.stopPropagation();
                onAttack();
              }}
            >
              <BladeSigil size={15} />
              <span>Asestar golpe</span>
            </button>
          )}

          {canBarricadeDoor && (
            <button
              className="talisman-btn is-amber"
              style={{ width: 190, height: 34 }}
              onClick={(e) => {
                e.stopPropagation();
                onBarricadeDoor();
              }}
            >
              <BarricadeSigil size={14} />
              <span>Atrancar puerta</span>
            </button>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 92px)',
              gap: 6
            }}
          >
            <button
              className={`talisman-btn ${player.sneaking ? 'is-lunar' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSneak();
              }}
            >
              <StealthSigil size={14} />
              <span>Sigilo</span>
            </button>

            <button
              className={`talisman-btn ${player.lanternOn ? 'is-amber' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleLantern();
              }}
            >
              <LanternSigil size={14} />
              <span>Farol</span>
            </button>

            <button
              className="talisman-btn"
              onClick={(e) => {
                e.stopPropagation();
                onRest();
              }}
            >
              <CampfireSigil size={14} />
              <span>2h</span>
            </button>

            <button
              className="talisman-btn"
              onClick={(e) => {
                e.stopPropagation();
                onOpenInventory();
              }}
            >
              <BagSigil size={14} />
              <span className="eclipse-tabular">{currentWeight.toFixed(1)}kg</span>
            </button>
          </div>

          <button
            className="talisman-btn"
            style={{
              width: 190,
              height: 34,
              borderColor: 'rgba(214, 192, 138, 0.52)'
            }}
            onClick={(e) => {
              e.stopPropagation();
              onOpenCraft();
            }}
          >
            <CraftSigil size={14} />
            <span>Oficios y Trazos</span>
          </button>

          <button
            className={`heraldic-action-btn ${nearbyAction ? 'is-ready' : ''}`}
            disabled={!nearbyAction}
            onClick={(e) => {
              e.stopPropagation();
              onTriggerAction();
            }}
          >
            <span style={{ flexShrink: 0, opacity: nearbyAction ? 1 : 0.45 }}>
              <WaxSealMoodle severity={nearbyAction?.type === 'rift' ? 'arcane' : 'seal'} size={32}>
                {renderActionSigil(nearbyAction?.type)}
              </WaxSealMoodle>
            </span>
            <span
              style={{
                flex: 1,
                textAlign: 'left',
                lineHeight: 1.15,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {nearbyAction ? nearbyAction.label : 'Sin objeto'}
            </span>
          </button>
        </div>
      )}

      {/* MODAL DE OFICIOS, REFUGIO Y EDICTOS */}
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

            {/* Pestañas */}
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

      {/* MODAL DE MOCHILA / COFRE */}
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
                  Tiempo suspendido · Carga {currentWeight.toFixed(1)} / {player.maxWeight} kg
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

      {/* MODAL DE DIÁLOGO */}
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

      {/* PANTALLA DE CAÍDA */}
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

function ChanneledBar({
  label,
  value,
  gradient,
  glow
}: {
  label: string;
  value: number;
  gradient: string;
  glow?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <span
        className="eclipse-font-display"
        style={{ fontSize: 9, color: '#b8af9e', width: 48, textTransform: 'uppercase' }}
      >
        {label}
      </span>
      <div className="eclipse-bar-track" style={{ boxShadow: glow }}>
        <div
          className="eclipse-bar-fill"
          style={{
            width: `${clamped}%`,
            background: gradient
          }}
        />
        <div className="eclipse-bar-ticks" />
      </div>
    </div>
  );
}
