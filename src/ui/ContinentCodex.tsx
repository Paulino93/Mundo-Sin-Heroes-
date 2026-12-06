import React, { useState } from 'react';
import {
  MACRO_ROUTES,
  type MacroRegion,
  type MacroState,
  type RegionCondition
} from '../engine/macro';
import { CloseSigil, WaxSealMoodle } from './Sigils';

interface ContinentCodexProps {
  day: number;
  playerChunk: { cx: number; cy: number };
  macroState: MacroState;
  onTrackRegion: (regionId: string | null) => void;
  onClose: () => void;
}

function conditionMeta(cond: RegionCondition): { label: string; color: string; bg: string } {
  switch (cond) {
    case 'bonanza':
      return { label: 'Bonanza', color: '#f6df9b', bg: 'rgba(204, 166, 78, 0.2)' };
    case 'hambruna':
      return { label: 'Hambruna', color: '#f29579', bg: 'rgba(182, 68, 42, 0.24)' };
    case 'asedio':
      return { label: 'Asedio', color: '#ff8da4', bg: 'rgba(168, 32, 64, 0.28)' };
    case 'brote_arcano':
      return { label: 'Brote del Eclipse', color: '#dbb0ff', bg: 'rgba(148, 66, 224, 0.26)' };
    default:
      return { label: 'Estable', color: '#b4d6ea', bg: 'rgba(110, 166, 204, 0.16)' };
  }
}

function nodeAccent(r: MacroRegion): string {
  if (r.kind === 'ruin' || r.condition === 'brote_arcano') return '#c57aff';
  if (r.condition === 'asedio' || r.condition === 'hambruna') return '#e35b79';
  if (r.condition === 'bonanza') return '#f5db8c';
  if (r.kind === 'haven') return '#9cd0ee';
  return '#d6c394';
}

function mapCoord(cx: number, cy: number) {
  const clampedX = Math.max(-3.6, Math.min(3.6, cx));
  const clampedY = Math.max(-4.5, Math.min(4.5, cy));
  return {
    x: 170 + clampedX * 40,
    y: 124 + clampedY * 23
  };
}

export function ContinentCodex({
  day,
  playerChunk,
  macroState,
  onTrackRegion,
  onClose
}: ContinentCodexProps) {
  const [tab, setTab] = useState<'map' | 'rumors'>('map');
  const [selectedId, setSelectedId] = useState<string>(
    macroState.trackedRegionId ?? 'village_valceniza'
  );

  const selected =
    macroState.regions.find((r) => r.id === selectedId) ?? macroState.regions[0];
  const discoveredCount = macroState.regions.filter((r) => r.discovered).length;
  const pPos = mapCoord(playerChunk.cx, playerChunk.cy);
  const distChunks = Math.hypot(selected.cx - playerChunk.cx, selected.cy - playerChunk.cy);
  const meta = conditionMeta(selected.condition);
  const isTracked = macroState.trackedRegionId === selected.id;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(4, 3, 8, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        pointerEvents: 'auto'
      }}
    >
      <div
        className="eclipse-parchment"
        style={{
          width: '100%',
          maxWidth: 452,
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '15px 16px 26px'
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div className="eclipse-font-display gold-ink" style={{ fontSize: 15, fontWeight: 700 }}>
              Códice del Continente
            </div>
            <div className="eclipse-tabular" style={{ fontSize: 12.5, color: '#a59eb0', marginTop: 2 }}>
              Día {day} · {discoveredCount}/{macroState.regions.length} regiones visitadas
            </div>
          </div>

          <button className="wax-seal-btn" onClick={onClose} aria-label="Cerrar códice">
            <WaxSealMoodle severity="seal" size={38}>
              <CloseSigil size={14} />
            </WaxSealMoodle>
          </button>
        </div>

        {/* Pestañas */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 11 }}>
          <button
            className={`talisman-btn ${tab === 'map' ? 'is-amber' : ''}`}
            onClick={() => setTab('map')}
          >
            Carta Regional
          </button>
          <button
            className={`talisman-btn ${tab === 'rumors' ? 'is-lunar' : ''}`}
            onClick={() => setTab('rumors')}
          >
            Rumores ({macroState.rumors.length})
          </button>
        </div>

        {tab === 'map' ? (
          <div style={{ marginTop: 11, display: 'grid', gap: 10 }}>
            {/* Mapa Cartográfico SVG */}
            <div
              style={{
                position: 'relative',
                background:
                  'radial-gradient(circle at 50% 48%, rgba(30, 26, 44, 0.72) 0%, rgba(8, 7, 13, 0.96) 100%)',
                border: '1px solid rgba(203, 184, 136, 0.28)',
                borderRadius: 4,
                overflow: 'hidden'
              }}
            >
              <svg width="100%" viewBox="0 0 340 248" style={{ display: 'block' }}>
                {/* Cuadrícula astronómica y rosa de los vientos */}
                <g stroke="rgba(203, 184, 136, 0.08)" strokeWidth="1">
                  <line x1="170" y1="6" x2="170" y2="242" />
                  <line x1="10" y1="124" x2="330" y2="124" />
                  <circle cx="170" cy="124" r="58" fill="none" />
                  <circle cx="170" cy="124" r="106" fill="none" strokeDasharray="3 5" />
                </g>

                <text
                  x="170"
                  y="14"
                  textAnchor="middle"
                  fill="rgba(214, 194, 144, 0.45)"
                  fontSize="8"
                  fontFamily="Cinzel, serif"
                >
                  N
                </text>
                <text
                  x="170"
                  y="243"
                  textAnchor="middle"
                  fill="rgba(214, 194, 144, 0.45)"
                  fontSize="8"
                  fontFamily="Cinzel, serif"
                >
                  S
                </text>

                {/* Rutas entre regiones */}
                {MACRO_ROUTES.map(([idA, idB]) => {
                  const a = macroState.regions.find((r) => r.id === idA);
                  const b = macroState.regions.find((r) => r.id === idB);
                  if (!a || !b) return null;
                  const pa = mapCoord(a.cx, a.cy);
                  const pb = mapCoord(b.cx, b.cy);
                  return (
                    <line
                      key={`${idA}_${idB}`}
                      x1={pa.x}
                      y1={pa.y}
                      x2={pb.x}
                      y2={pb.y}
                      stroke="rgba(203, 184, 136, 0.26)"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {/* Nodos de regiones */}
                {macroState.regions.map((r) => {
                  const pos = mapCoord(r.cx, r.cy);
                  const accent = nodeAccent(r);
                  const isSel = r.id === selected.id;
                  const isTrk = r.id === macroState.trackedRegionId;

                  return (
                    <g
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      {isSel && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="14"
                          fill="none"
                          stroke="rgba(246, 224, 162, 0.8)"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                      )}

                      {isTrk && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="10"
                          fill="rgba(168, 32, 66, 0.35)"
                          stroke="#e66b85"
                          strokeWidth="1.2"
                        />
                      )}

                      {r.kind === 'ruin' ? (
                        <polygon
                          points={`${pos.x},${pos.y - 7} ${pos.x + 7},${pos.y} ${pos.x},${pos.y + 7} ${pos.x - 7},${pos.y}`}
                          fill="#1a1126"
                          stroke={accent}
                          strokeWidth="1.5"
                        />
                      ) : (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="6.2"
                          fill={r.discovered ? '#261e30' : '#100e17'}
                          stroke={accent}
                          strokeWidth="1.5"
                        />
                      )}

                      <text
                        x={pos.x}
                        y={pos.y + 17}
                        textAnchor="middle"
                        fill={isSel ? '#fff2d0' : '#c9beab'}
                        fontSize="8.5"
                        fontFamily="Cinzel, serif"
                      >
                        {r.name.replace('Cabaña del ', '').replace('Burgo de ', '').replace('Puente del ', '').replace('Grieta del ', '').replace('Lago de los ', '')}
                      </text>
                    </g>
                  );
                })}

                {/* Posición actual del viajero */}
                <g transform={`translate(${pPos.x.toFixed(1)}, ${pPos.y.toFixed(1)})`}>
                  <circle r="7" fill="rgba(132, 189, 223, 0.25)" />
                  <circle r="3.2" fill="#e8f6ff" stroke="#101522" strokeWidth="1" />
                </g>
              </svg>
            </div>

            {/* Ficha detallada de la región seleccionada */}
            <div className="eclipse-item-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div className="eclipse-font-display" style={{ fontSize: 13, color: '#f6ebd0', fontWeight: 700 }}>
                    {selected.name}
                  </div>
                  <div style={{ fontSize: 13, fontStyle: 'italic', color: '#a8a0b4' }}>
                    {selected.subtitle} · Chunk ({selected.cx}, {selected.cy}) ·{' '}
                    <span className="eclipse-tabular">
                      {distChunks < 0.8 ? 'Aquí' : `a ${distChunks.toFixed(1)} ch`}
                    </span>
                  </div>
                </div>

                <span
                  className="eclipse-font-display"
                  style={{
                    fontSize: 8.5,
                    padding: '3px 8px',
                    borderRadius: 2,
                    color: meta.color,
                    background: meta.bg,
                    border: `1px solid ${meta.color}66`,
                    whiteSpace: 'nowrap'
                  }}
                >
                  {meta.label}
                </span>
              </div>

              {/* Barras de simulación Macro */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px' }}>
                <MacroStatBar label="Víveres" value={selected.food} color="#d4b56a" />
                <MacroStatBar label="Riqueza" value={selected.wealth} color="#e8d6a0" />
                <MacroStatBar label="Seguridad" value={selected.security} color="#7eb8da" />
                <MacroStatBar label="Eclipse" value={selected.eclipsePressure} color="#b86bff" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 2 }}>
                <span style={{ fontSize: 12.5, color: '#9c94a8' }}>
                  {selected.npcName ? `Contacto: ${selected.npcName}` : 'Sin comerciante estable'}
                </span>

                <button
                  className={`talisman-btn ${isTracked ? 'is-crimson' : 'is-amber'}`}
                  style={{ height: 30, padding: '0 12px', fontSize: 9 }}
                  onClick={() => onTrackRegion(isTracked ? null : selected.id)}
                >
                  {isTracked ? 'Quitar rumbo' : 'Sellar rumbo'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Pestaña de Rumores */
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {macroState.rumors.map((rm) => {
              const borderCol =
                rm.tone === 'arcane'
                  ? '#b86bff'
                  : rm.tone === 'warn'
                    ? '#d95572'
                    : rm.tone === 'gold'
                      ? '#e3c474'
                      : 'rgba(203, 184, 136, 0.45)';
              return (
                <div
                  key={rm.id}
                  className="eclipse-item-row"
                  style={{
                    borderLeft: `3px solid ${borderCol}`,
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div className="eclipse-font-display" style={{ fontSize: 9, color: '#b4abbe' }}>
                      DÍA {rm.day}
                    </div>
                    <div style={{ fontSize: 14, color: '#eee2c8', lineHeight: 1.35, marginTop: 2 }}>
                      {rm.text}
                    </div>
                  </div>
                  <button
                    className="eclipse-mini-btn"
                    onClick={() => {
                      onTrackRegion(rm.regionId);
                      setSelectedId(rm.regionId);
                      setTab('map');
                    }}
                  >
                    Rumbo
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MacroStatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: 'grid', gap: 2 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#b8af9e' }}>
        <span>{label}</span>
        <span className="eclipse-tabular">{value}%</span>
      </div>
      <div style={{ height: 4, background: '#07060b', borderRadius: 2, overflow: 'hidden' }}>
        <div
          style={{
            width: `${Math.max(0, Math.min(100, value))}%`,
            height: '100%',
            background: color
          }}
        />
      </div>
    </div>
  );
}
