import React, { useRef, useState } from 'react';
import type { Item, NearbyAction, PlayerState } from '../engine/types';

interface HudProps {
  day: number;
  minutesOfDay: number;
  fps: number;
  chunkCoord: { cx: number; cy: number };
  loadedChunks: number;
  player: PlayerState;
  currentWeight: number;
  nearbyAction: NearbyAction | null;
  statusMessage: string | null;
  modalMode: 'none' | 'inventory' | 'chest';
  chestItems: Item[];
  onJoystickChange: (dx: number, dy: number) => void;
  onTriggerAction: () => void;
  onToggleSneak: () => void;
  onRest: () => void;
  onOpenInventory: () => void;
  onCloseModal: () => void;
  onUseItem: (itemId: string) => void;
  onDropItem: (itemId: string) => void;
  onTakeFromChest: (itemId: string) => void;
  onStoreInChest: (itemId: string) => void;
  onResetWorld: () => void;
}

interface MoodleBadge {
  key: string;
  icon: string;
  label: string;
  severity: 'warn' | 'danger' | 'arcane';
}

function formatClock(minutesOfDay: number): string {
  const h = Math.floor(minutesOfDay / 60) % 24;
  const m = Math.floor(minutesOfDay % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
    statusMessage,
    modalMode,
    chestItems,
    onJoystickChange,
    onTriggerAction,
    onToggleSneak,
    onRest,
    onOpenInventory,
    onCloseModal,
    onUseItem,
    onDropItem,
    onTakeFromChest,
    onStoreInChest,
    onResetWorld
  } = props;

  // Estado visual del joystick izquierdo
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [activeMoodleTip, setActiveMoodleTip] = useState<string | null>(null);

  const maxJoyRadius = 42;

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
    setKnob({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  // Construcción de Moodles activos estilo Zomboid
  const moodles: MoodleBadge[] = [];
  if (player.hunger >= 30) {
    moodles.push({
      key: 'hunger',
      icon: '🍖',
      label: player.hunger >= 70 ? 'Hambre severa' : 'Hambriento',
      severity: player.hunger >= 70 ? 'danger' : 'warn'
    });
  }
  if (player.energy <= 65) {
    moodles.push({
      key: 'energy',
      icon: '🌙',
      label: player.energy <= 30 ? 'Agotado' : 'Cansado',
      severity: player.energy <= 30 ? 'danger' : 'warn'
    });
  }
  if (currentWeight > player.maxWeight * 0.75) {
    moodles.push({
      key: 'weight',
      icon: '🎒',
      label: currentWeight > player.maxWeight ? 'Sobrecargado (lento)' : 'Carga pesada',
      severity: currentWeight > player.maxWeight ? 'danger' : 'warn'
    });
  }
  if (player.magic >= 18) {
    moodles.push({
      key: 'magic',
      icon: '✦',
      label: player.magic >= 60 ? 'Saturación arcana' : 'Eco mágico inestable',
      severity: 'arcane'
    });
  }

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Barra superior izquierda: Reloj, Chunk y barras compactas */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 12,
          padding: '8px 11px',
          background: 'rgba(13, 16, 21, 0.82)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 10,
          pointerEvents: 'auto',
          minWidth: 170
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <strong style={{ fontSize: 13, letterSpacing: 0.3 }}>
            Día {day} · {formatClock(minutesOfDay)}
          </strong>
          <span style={{ fontSize: 11, color: '#9aa4b2' }}>{fps} FPS</span>
        </div>
        <div style={{ fontSize: 11, color: '#9aa4b2', marginTop: 2 }}>
          Chunk ({chunkCoord.cx}, {chunkCoord.cy}) · {loadedChunks} activos
        </div>

        {/* Mini barras de estado */}
        <div style={{ display: 'grid', gap: 4, marginTop: 7 }}>
          <StatBar label="Saciedad" value={100 - player.hunger} color="#8ab86b" />
          <StatBar label="Energía" value={player.energy} color="#6ea5d8" />
          <StatBar label="Magia" value={player.magic} color="#a96be8" />
        </div>

        <button
          onClick={() => {
            if (window.confirm('¿Reiniciar el mundo y tu personaje desde cero?')) {
              onResetWorld();
            }
          }}
          style={{
            marginTop: 7,
            width: '100%',
            padding: '4px 6px',
            fontSize: 11,
            background: 'rgba(255,255,255,0.06)',
            color: '#c4cbd4',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 6
          }}
        >
          Reiniciar mundo
        </button>
      </div>

      {/* Columna superior derecha: Moodles */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
          pointerEvents: 'auto'
        }}
      >
        {moodles.map((m) => {
          const bg =
            m.severity === 'arcane'
              ? 'rgba(116, 46, 196, 0.88)'
              : m.severity === 'danger'
                ? 'rgba(176, 46, 46, 0.9)'
                : 'rgba(179, 126, 36, 0.88)';
          return (
            <button
              key={m.key}
              onClick={() => setActiveMoodleTip(activeMoodleTip === m.label ? null : m.label)}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: '2px solid rgba(255,255,255,0.28)',
                background: bg,
                color: '#fff',
                fontSize: 19,
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
              }}
            >
              {m.icon}
            </button>
          );
        })}
        {activeMoodleTip && (
          <div
            style={{
              background: 'rgba(13,16,21,0.92)',
              border: '1px solid rgba(255,255,255,0.2)',
              padding: '5px 9px',
              borderRadius: 6,
              fontSize: 12
            }}
          >
            {activeMoodleTip}
          </div>
        )}
      </div>

      {/* Aviso temporal en el centro superior */}
      {statusMessage && (
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 19, 25, 0.88)',
            border: '1px solid rgba(232, 204, 144, 0.35)',
            color: '#f2e5c6',
            padding: '6px 14px',
            borderRadius: 20,
            fontSize: 12,
            whiteSpace: 'nowrap'
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Joystick izquierdo */}
      {modalMode === 'none' && (
        <div
          ref={joyRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          style={{
            position: 'absolute',
            bottom: 26,
            left: 24,
            width: 124,
            height: 124,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
            border: '2px solid rgba(255,255,255,0.18)',
            pointerEvents: 'auto',
            touchAction: 'none'
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: 'rgba(229, 214, 178, 0.72)',
              border: '2px solid rgba(255,255,255,0.5)',
              transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`
            }}
          />
        </div>
      )}

      {/* Controles derechos: Acción contextual + Botones secundarios */}
      {modalMode === 'none' && (
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            right: 20,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 10,
            pointerEvents: 'auto'
          }}
        >
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', pointerEvents: 'none' }}>
            Arrastra aquí para girar mirada
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <ActionChip active={player.sneaking} onClick={onToggleSneak}>
              {player.sneaking ? 'Sigilo ON' : 'Sigilo'}
            </ActionChip>
            <ActionChip active={false} onClick={onRest}>
              Descansar 2h
            </ActionChip>
            <ActionChip active={false} onClick={onOpenInventory}>
              Mochila ({currentWeight.toFixed(1)}kg)
            </ActionChip>
          </div>

          <button
            disabled={!nearbyAction}
            onClick={(e) => {
              e.stopPropagation();
              onTriggerAction();
            }}
            style={{
              minWidth: 168,
              height: 54,
              padding: '0 18px',
              borderRadius: 28,
              border: nearbyAction
                ? '2px solid #e6c67e'
                : '1px solid rgba(255,255,255,0.15)',
              background: nearbyAction
                ? 'rgba(133, 98, 41, 0.92)'
                : 'rgba(20, 24, 30, 0.65)',
              color: nearbyAction ? '#fff7e6' : '#6c7582',
              fontSize: 14,
              fontWeight: 600
            }}
          >
            {nearbyAction ? nearbyAction.label : 'Sin objeto cerca'}
          </button>
        </div>
      )}

      {/* Modal de Mochila / Cofre (pausa la simulación) */}
      {modalMode !== 'none' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(8, 10, 14, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 14,
            pointerEvents: 'auto'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              maxHeight: '85vh',
              overflowY: 'auto',
              background: '#161a21',
              border: '1px solid #383f4d',
              borderRadius: 14,
              padding: 14
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: 16 }}>
                  {modalMode === 'chest' ? 'Cofre de madera y Mochila' : 'Mochila del superviviente'}
                </strong>
                <div style={{ fontSize: 12, color: '#9aa4b2' }}>
                  Tiempo pausado · Carga {currentWeight.toFixed(1)} / {player.maxWeight} kg
                </div>
              </div>
              <button
                onClick={onCloseModal}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid #495264',
                  background: '#262c38',
                  color: '#fff'
                }}
              >
                Cerrar
              </button>
            </div>

            {modalMode === 'chest' && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#d8bc7e', marginBottom: 6 }}>
                  CONTENIDO DEL COFRE
                </div>
                {chestItems.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#7d8694', padding: 8 }}>Cofre vacío.</div>
                ) : (
                  <div style={{ display: 'grid', gap: 6 }}>
                    {chestItems.map((it) => (
                      <div key={it.id} style={itemRowStyle}>
                        <div>
                          <div style={{ fontSize: 13 }}>
                            {it.name} ×{it.qty}
                          </div>
                          <div style={{ fontSize: 11, color: '#9aa4b2' }}>
                            {(it.weight * it.qty).toFixed(1)} kg
                          </div>
                        </div>
                        <button onClick={() => onTakeFromChest(it.id)} style={smallBtnStyle}>
                          Tomar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#9ec5e6', marginBottom: 6 }}>
                TU INVENTARIO
              </div>
              {player.inventory.length === 0 ? (
                <div style={{ fontSize: 12, color: '#7d8694', padding: 8 }}>No llevas nada.</div>
              ) : (
                <div style={{ display: 'grid', gap: 6 }}>
                  {player.inventory.map((it) => (
                    <div key={it.id} style={itemRowStyle}>
                      <div>
                        <div style={{ fontSize: 13 }}>
                          {it.name} ×{it.qty}
                        </div>
                        <div style={{ fontSize: 11, color: '#9aa4b2' }}>
                          {(it.weight * it.qty).toFixed(1)} kg
                          {it.hungerRestore ? ` · -${it.hungerRestore} hambre` : ''}
                          {it.magicRestore ? ` · -${it.magicRestore} magia` : ''}
                          {it.energyRestore ? ` · +${it.energyRestore} energía` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {(it.kind === 'food' || it.kind === 'herb') && (
                          <button onClick={() => onUseItem(it.id)} style={smallBtnStyle}>
                            Usar
                          </button>
                        )}
                        {modalMode === 'chest' ? (
                          <button onClick={() => onStoreInChest(it.id)} style={smallBtnStyle}>
                            Guardar
                          </button>
                        ) : (
                          <button onClick={() => onDropItem(it.id)} style={smallBtnStyle}>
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
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 10, color: '#aeb7c4', width: 52 }}>{label}</span>
      <div
        style={{
          flex: 1,
          height: 6,
          background: 'rgba(255,255,255,0.1)',
          borderRadius: 4,
          overflow: 'hidden'
        }}
      >
        <div style={{ width: `${clamped}%`, height: '100%', background: color }} />
      </div>
    </div>
  );
}

function ActionChip({
  active,
  onClick,
  children
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        padding: '8px 11px',
        borderRadius: 10,
        border: active ? '1px solid #8fc1e3' : '1px solid rgba(255,255,255,0.16)',
        background: active ? 'rgba(54, 96, 130, 0.85)' : 'rgba(18, 22, 29, 0.84)',
        color: '#edf2f7',
        fontSize: 12
      }}
    >
      {children}
    </button>
  );
}

const itemRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '8px 10px',
  background: 'rgba(255,255,255,0.04)',
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.08)'
};

const smallBtnStyle: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 7,
  border: '1px solid rgba(255,255,255,0.2)',
  background: '#2a3240',
  color: '#fff',
  fontSize: 12
};
