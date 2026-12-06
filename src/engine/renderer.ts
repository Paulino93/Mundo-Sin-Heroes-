import type {
  AttackArc,
  Entity,
  NearbyAction,
  NoiseRipple,
  PlayerState,
  Tile,
  TileEdictType
} from './types';
import { worldToChunk, type WorldManager } from './world';
import { getRegionAtChunk, type MacroState } from './macro';
import { CONE_HALF_ANGLE, TILE_H, TILE_W, tileKey, worldToIso } from './vision';
import { getRockVariant, getSpriteAtlas, tileHash, type Sprite } from './sprites';

interface Drawable {
  depth: number;
  draw: () => void;
}

interface LightSource {
  sx: number;
  sy: number;
  radius: number;
  warmColor?: string;
}

interface FireflyNode {
  sx: number;
  sy: number;
  seed: number;
  count: number;
  tint: 'warm' | 'arcane';
}

interface MurmurBubble {
  sx: number;
  sy: number;
  text: string;
  alpha: number;
}

let lightCanvas: HTMLCanvasElement | null = null;

function ensureLightCanvas(w: number, h: number): HTMLCanvasElement {
  const lw = Math.max(1, Math.ceil(w / 4));
  const lh = Math.max(1, Math.ceil(h / 4));
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
  }
  if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
    lightCanvas.width = lw;
    lightCanvas.height = lh;
  }
  return lightCanvas;
}

function drawSprite(ctx: CanvasRenderingContext2D, sp: Sprite, sx: number, sy: number) {
  ctx.drawImage(sp.canvas, Math.round(sx - sp.ax), Math.round(sy - sp.ay));
}

function isBridge(t: Tile | null): boolean {
  return Boolean(t && t.ground === 'wood_floor' && !t.roomId);
}

function isLand(t: Tile | null): boolean {
  return Boolean(t && t.ground !== 'water' && !isBridge(t));
}

function isWaterSurface(t: Tile | null): boolean {
  return Boolean(t && (t.ground === 'water' || isBridge(t)));
}

function getNightOverlayAlpha(minutesOfDay: number): number {
  const hour = minutesOfDay / 60;
  if (hour >= 7 && hour <= 17) return 0.08;
  if (hour > 17 && hour < 21) return 0.08 + ((hour - 17) / 4) * 0.68;
  if (hour >= 21 || hour < 5) return 0.76;
  return 0.76 - ((hour - 5) / 2) * 0.68;
}

function getFireflyVisibility(minutesOfDay: number): number {
  const hour = minutesOfDay / 60;
  if (hour >= 19 || hour < 5.5) return 1.0;
  if (hour >= 17 && hour < 19) return 0.25 + ((hour - 17) / 2) * 0.75;
  if (hour >= 5.5 && hour < 7.5) return 1.0 - ((hour - 5.5) / 2) * 0.75;
  return 0.24;
}

function drawWaterShoreline(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  nLand: boolean,
  eLand: boolean,
  sLand: boolean,
  wLand: boolean
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const bankH = 5;

  if (nLand) {
    ctx.fillStyle = '#2d231b';
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh - 0.5);
    ctx.lineTo(sx + hw + 0.5, sy);
    ctx.lineTo(sx + hw + 0.5, sy + bankH);
    ctx.quadraticCurveTo(sx + hw * 0.5, sy - hh * 0.5 + bankH + 1.5, sx, sy - hh + bankH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3c3024';
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh - 0.5);
    ctx.lineTo(sx + hw + 0.5, sy);
    ctx.quadraticCurveTo(sx + hw * 0.45, sy - hh * 0.45 + 2.8, sx, sy - hh + 2.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(176, 222, 240, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx + 4, sy - hh + bankH + 2.5);
    ctx.quadraticCurveTo(sx + hw * 0.5, sy - hh * 0.5 + bankH + 3.8, sx + hw - 4, sy + bankH + 1.2);
    ctx.stroke();
  }

  if (wLand) {
    ctx.fillStyle = '#382c22';
    ctx.beginPath();
    ctx.moveTo(sx - hw - 0.5, sy);
    ctx.lineTo(sx, sy - hh - 0.5);
    ctx.lineTo(sx, sy - hh + bankH);
    ctx.quadraticCurveTo(sx - hw * 0.5, sy - hh * 0.5 + bankH + 1.5, sx - hw - 0.5, sy + bankH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#47392b';
    ctx.beginPath();
    ctx.moveTo(sx - hw - 0.5, sy);
    ctx.lineTo(sx, sy - hh - 0.5);
    ctx.lineTo(sx, sy - hh + 2.2);
    ctx.quadraticCurveTo(sx - hw * 0.45, sy - hh * 0.45 + 2.8, sx - hw - 0.5, sy + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(176, 222, 240, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx - hw + 4, sy + bankH + 1.2);
    ctx.quadraticCurveTo(sx - hw * 0.5, sy - hh * 0.5 + bankH + 3.8, sx - 4, sy - hh + bankH + 2.5);
    ctx.stroke();
  }

  if (eLand) {
    ctx.fillStyle = '#33281f';
    ctx.beginPath();
    ctx.moveTo(sx + hw + 0.5, sy);
    ctx.lineTo(sx, sy + hh + 0.5);
    ctx.quadraticCurveTo(sx + hw * 0.44, sy + hh * 0.44 - 2.6, sx + hw + 0.5, sy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(164, 214, 236, 0.2)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx + hw - 6, sy + 1.5);
    ctx.quadraticCurveTo(sx + hw * 0.42, sy + hh * 0.42 - 3.6, sx + 5, sy + hh - 3.5);
    ctx.stroke();
  }

  if (sLand) {
    ctx.fillStyle = '#372b21';
    ctx.beginPath();
    ctx.moveTo(sx, sy + hh + 0.5);
    ctx.lineTo(sx - hw - 0.5, sy);
    ctx.quadraticCurveTo(sx - hw * 0.44, sy + hh * 0.44 - 2.6, sx, sy + hh + 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(164, 214, 236, 0.2)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx - 5, sy + hh - 3.5);
    ctx.quadraticCurveTo(sx - hw * 0.42, sy + hh * 0.42 - 3.6, sx - hw + 6, sy + 1.5);
    ctx.stroke();
  }

  ctx.fillStyle = '#362a20';
  if (nLand && wLand) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh - 0.5);
    ctx.lineTo(sx + 15, sy - 8.5);
    ctx.quadraticCurveTo(sx, sy - 4, sx - 15, sy - 8.5);
    ctx.closePath();
    ctx.fill();
  }
  if (nLand && eLand) {
    ctx.beginPath();
    ctx.moveTo(sx + hw + 0.5, sy);
    ctx.lineTo(sx + 16, sy - 8);
    ctx.quadraticCurveTo(sx + 14, sy, sx + 16, sy + 8);
    ctx.closePath();
    ctx.fill();
  }
  if (eLand && sLand) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + hh + 0.5);
    ctx.lineTo(sx + 15, sy + 8.5);
    ctx.quadraticCurveTo(sx, sy + 5.5, sx - 15, sy + 8.5);
    ctx.closePath();
    ctx.fill();
  }
  if (sLand && wLand) {
    ctx.beginPath();
    ctx.moveTo(sx - hw - 0.5, sy);
    ctx.lineTo(sx - 16, sy - 8);
    ctx.quadraticCurveTo(sx - 14, sy, sx - 16, sy + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRoundedLandCorners(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  nWater: boolean,
  eWater: boolean,
  sWater: boolean,
  wWater: boolean
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  ctx.fillStyle = '#163448';

  if (nWater && wWater) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh - 0.6);
    ctx.lineTo(sx + 14, sy - 9);
    ctx.quadraticCurveTo(sx, sy - 7.5, sx - 14, sy - 9);
    ctx.closePath();
    ctx.fill();
  }
  if (nWater && eWater) {
    ctx.beginPath();
    ctx.moveTo(sx + hw + 0.6, sy);
    ctx.lineTo(sx + 17, sy - 7.5);
    ctx.quadraticCurveTo(sx + 19, sy, sx + 17, sy + 7.5);
    ctx.closePath();
    ctx.fill();
  }
  if (eWater && sWater) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + hh + 0.6);
    ctx.lineTo(sx + 14, sy + 9);
    ctx.quadraticCurveTo(sx, sy + 7.5, sx - 14, sy + 9);
    ctx.closePath();
    ctx.fill();
  }
  if (sWater && wWater) {
    ctx.beginPath();
    ctx.moveTo(sx - hw - 0.6, sy);
    ctx.lineTo(sx - 17, sy - 7.5);
    ctx.quadraticCurveTo(sx - 19, sy, sx - 17, sy + 7.5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGrassOverDirt(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  nGrass: boolean,
  eGrass: boolean,
  sGrass: boolean,
  wGrass: boolean
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  ctx.fillStyle = '#243525';

  const tuftEdge = (x1: number, y1: number, x2: number, y2: number, inX: number, inY: number) => {
    for (let i = 1; i <= 3; i++) {
      const t = i / 4;
      const mx = x1 + (x2 - x1) * t + inX * 2.2;
      const my = y1 + (y2 - y1) * t + inY * 1.4;
      ctx.beginPath();
      ctx.ellipse(mx, my, 4.4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  if (nGrass) tuftEdge(sx, sy - hh, sx + hw, sy, -1, 1);
  if (wGrass) tuftEdge(sx - hw, sy, sx, sy - hh, 1, 1);
  if (eGrass) tuftEdge(sx + hw, sy, sx, sy + hh, -1, -1);
  if (sGrass) tuftEdge(sx, sy + hh, sx - hw, sy, 1, -1);
}

function drawBridgeRailingEdge(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const postH = 11;
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;

  ctx.strokeStyle = '#8b6f47';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - postH + 2);
  ctx.quadraticCurveTo(mx, my - postH + 4.5, x2, y2 - postH + 2);
  ctx.stroke();

  ctx.strokeStyle = '#573c24';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - postH * 0.45);
  ctx.lineTo(x2, y2 - postH * 0.45);
  ctx.stroke();

  const posts: [number, number][] = [
    [x1, y1],
    [mx, my],
    [x2, y2]
  ];
  for (const [px, py] of posts) {
    ctx.strokeStyle = '#382517';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py + 1);
    ctx.lineTo(px, py - postH);
    ctx.stroke();

    ctx.fillStyle = '#876340';
    ctx.fillRect(px - 1.2, py - postH - 1, 2.4, 2);
  }
}

function drawBridgeBaseAndBackRails(
  ctx: CanvasRenderingContext2D,
  atlas: ReturnType<typeof getSpriteAtlas>,
  sx: number,
  sy: number,
  nWater: boolean,
  eWater: boolean,
  sWater: boolean,
  wWater: boolean
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const lift = 4;

  ctx.fillStyle = 'rgba(4, 10, 18, 0.48)';
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh + 4);
  ctx.lineTo(sx + hw, sy + 4);
  ctx.lineTo(sx, sy + hh + 5);
  ctx.lineTo(sx - hw, sy + 4);
  ctx.closePath();
  ctx.fill();

  const drawPiling = (px: number, py: number) => {
    ctx.fillStyle = '#2c1e14';
    ctx.fillRect(px - 2.2, py - lift, 4.4, 10);
    ctx.strokeStyle = 'rgba(164, 214, 236, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(px, py + 5, 4.5, 1.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  };

  if (eWater || sWater) drawPiling(sx, sy + hh - 2);
  if (eWater) drawPiling(sx + hw - 3, sy);
  if (sWater) drawPiling(sx - hw + 3, sy);

  if (eWater) {
    ctx.fillStyle = '#382517';
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy - lift);
    ctx.lineTo(sx, sy + hh - lift);
    ctx.lineTo(sx, sy + hh + 1);
    ctx.lineTo(sx + hw, sy + 1);
    ctx.closePath();
    ctx.fill();
  }
  if (sWater) {
    ctx.fillStyle = '#47301e';
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy - lift);
    ctx.lineTo(sx, sy + hh - lift);
    ctx.lineTo(sx, sy + hh + 1);
    ctx.lineTo(sx - hw, sy + 1);
    ctx.closePath();
    ctx.fill();
  }

  drawSprite(ctx, atlas.bridgeDeck, sx, sy - lift);

  if (nWater) {
    drawBridgeRailingEdge(ctx, sx + 2, sy - hh - lift + 1, sx + hw - 2, sy - lift - 1);
  }
  if (wWater) {
    drawBridgeRailingEdge(ctx, sx - hw + 2, sy - lift - 1, sx - 2, sy - hh - lift + 1);
  }
}

function drawTargetRing(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  action: NearbyAction,
  entities: Entity[],
  timeSec: number
) {
  let sx: number;
  let sy: number;

  if (action.entityId) {
    const ent = entities.find((e) => e.id === action.entityId);
    if (!ent) return;
    const iso = worldToIso(ent.x, ent.y);
    sx = iso.x + camX;
    sy = iso.y + camY;
  } else {
    const iso = worldToIso(action.tx + 0.5, action.ty + 0.5);
    sx = iso.x + camX;
    sy = iso.y + camY;
  }

  const isCombat = action.type === 'attack';
  const isArcane = action.type === 'rift' || action.type === 'stump';
  const rgb = isCombat ? '232, 74, 110' : isArcane ? '204, 134, 255' : '226, 206, 154';
  const pulse = 0.55 + Math.sin(timeSec * 4.5) * 0.25;

  ctx.save();
  ctx.strokeStyle = `rgba(${rgb}, ${pulse})`;
  ctx.lineWidth = isCombat ? 1.8 : 1.25;
  ctx.setLineDash(isCombat ? [5, 3] : [4, 4]);
  ctx.beginPath();
  ctx.ellipse(sx, sy, isCombat ? 18 : 21, isCombat ? 9 : 10.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawDiegeticCompassPip(
  ctx: CanvasRenderingContext2D,
  psx: number,
  psy: number,
  player: PlayerState,
  target: { x: number; y: number },
  timeSec: number
) {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  if (Math.hypot(dx, dy) < 6) return;

  const iso = worldToIso(dx, dy);
  const ang = Math.atan2(iso.y, iso.x);
  const px = psx + Math.cos(ang) * 33;
  const py = psy + Math.sin(ang) * 19;
  const pulse = 0.7 + Math.sin(timeSec * 3.6) * 0.25;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(ang);
  ctx.fillStyle = `rgba(246, 224, 162, ${pulse})`;
  ctx.strokeStyle = 'rgba(12, 10, 18, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6.5, 0);
  ctx.lineTo(-2.5, -4);
  ctx.lineTo(-0.5, 0);
  ctx.lineTo(-2.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawEdictGlyph(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  edict: TileEdictType,
  timeSec: number
) {
  const pulse = 0.68 + Math.sin(timeSec * 3.4) * 0.25;
  ctx.save();

  if (edict === 'silence') {
    ctx.strokeStyle = `rgba(132, 189, 223, ${0.75 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 22, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(196, 232, 255, ${0.55 * pulse})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy);
    ctx.lineTo(sx, sy - 6);
    ctx.lineTo(sx + 12, sy);
    ctx.lineTo(sx, sy + 6);
    ctx.closePath();
    ctx.stroke();
  } else if (edict === 'watcher') {
    ctx.fillStyle = `rgba(138, 28, 56, ${0.52 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(242, 212, 140, ${0.82 * pulse})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fff0c8';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (edict === 'repel') {
    ctx.strokeStyle = `rgba(218, 134, 255, ${0.8 * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 21, 10.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(242, 218, 152, ${0.72 * pulse})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx - 15, sy - 4);
    ctx.lineTo(sx + 15, sy + 4);
    ctx.moveTo(sx - 15, sy + 4);
    ctx.lineTo(sx + 15, sy - 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMedievalFigure(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  walkPhase: number,
  sneaking: boolean,
  cloakColor: string,
  hoodColor: string,
  trimColor: string,
  lookAngle: number,
  options: {
    hasLantern?: boolean;
    hasBlade?: boolean;
    hitFlash?: boolean;
    timeSec: number;
  }
) {
  const stride = Math.sin(walkPhase) * 3.4;
  const bob = Math.abs(Math.cos(walkPhase)) * 1.4;
  const crouch = sneaking ? 4 : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 11.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1d1b24';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 3, sy - 9 + crouch);
  ctx.lineTo(sx - 3 - stride * 0.5, sy - 1 + stride * 0.35);
  ctx.moveTo(sx + 3, sy - 9 + crouch);
  ctx.lineTo(sx + 3 + stride * 0.5, sy - 1 - stride * 0.35);
  ctx.stroke();

  ctx.fillStyle = options.hitFlash ? '#ffffff' : cloakColor;
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy - 6 + crouch - bob);
  ctx.lineTo(sx - 6.5, sy - 25 + crouch - bob);
  ctx.lineTo(sx + 6.5, sy - 25 + crouch - bob);
  ctx.lineTo(sx + 8, sy - 6 + crouch - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = trimColor;
  ctx.fillRect(sx - 6.5, sy - 15 + crouch - bob, 13, 2);

  ctx.fillStyle = options.hitFlash ? '#ffffff' : hoodColor;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 23 + crouch - bob, 8.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d6b496';
  ctx.beginPath();
  ctx.arc(sx, sy - 30 + crouch - bob, 5.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hoodColor;
  ctx.beginPath();
  ctx.arc(sx, sy - 31 + crouch - bob, 5.8, Math.PI, Math.PI * 2);
  ctx.fill();

  const lookIso = worldToIso(Math.cos(lookAngle), Math.sin(lookAngle));
  const len = Math.hypot(lookIso.x, lookIso.y) || 1;
  const dirX = lookIso.x / len;
  const dirY = lookIso.y / len;

  if (options.hasLantern) {
    const lx = sx + dirX * 10 + 4;
    const ly = sy - 16 + crouch - bob + dirY * 4;
    const flicker = 0.88 + Math.sin(options.timeSec * 14) * 0.12;

    ctx.fillStyle = '#232028';
    ctx.fillRect(lx - 2.2, ly - 3.5, 4.4, 7);
    ctx.fillStyle = `rgba(255, 224, 146, ${flicker})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options.hasBlade) {
    ctx.strokeStyle = '#dbe2eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + dirX * 6, sy - 16 + crouch - bob);
    ctx.lineTo(sx + dirX * 14, sy - 23 + crouch - bob + dirY * 4);
    ctx.stroke();
  }
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldManager,
  player: PlayerState,
  playerWalkPhase: number,
  entities: Entity[],
  macroState: MacroState,
  visibleTiles: Set<string>,
  ripples: NoiseRipple[],
  attackArcs: AttackArc[],
  nearbyAction: NearbyAction | null,
  showTargetRing: boolean,
  trackedTarget: { x: number; y: number } | null,
  minutesOfDay: number,
  totalMinutes: number,
  timeSec: number
) {
  const atlas = getSpriteAtlas();
  ctx.fillStyle = '#08070c';
  ctx.fillRect(0, 0, width, height);

  const playerIso = worldToIso(player.x, player.y);
  const camX = width / 2 - playerIso.x;
  const camY = height / 2 - playerIso.y;

  const ptx = Math.floor(player.x);
  const pty = Math.floor(player.y);
  const playerTile = world.getTileIfLoaded(ptx, pty);
  const insideRoomId = playerTile?.roomId ?? 0;

  const hour = (minutesOfDay / 60) % 24;
  const lampsLit = hour >= 17 || hour < 7;

  const viewRange = 13;
  const waterPhase = Math.floor(timeSec * 0.9);
  const drawables: Drawable[] = [];
  const lights: LightSource[] = [];
  const fireflies: FireflyNode[] = [];
  const murmurs: MurmurBubble[] = [];
  const revealedThroughFog: { esx: number; esy: number; kind: Entity['kind'] }[] = [];

  const flicker = 1 + Math.sin(timeSec * 11) * 0.025 + Math.sin(timeSec * 23) * 0.015;
  lights.push({
    sx: width / 2,
    sy: height / 2 - 14,
    radius: player.lanternOn ? 185 * flicker : 76,
    warmColor: player.lanternOn ? 'rgba(246, 194, 102, 0.16)' : undefined
  });

  // 1. Suelo, orillas, puentes y objetos estáticos
  for (let ty = pty - viewRange; ty <= pty + viewRange; ty++) {
    for (let tx = ptx - viewRange; tx <= ptx + viewRange; tx++) {
      const tile = world.getTileIfLoaded(tx, ty);
      if (!tile || !tile.explored) continue;

      const iso = worldToIso(tx + 0.5, ty + 0.5);
      const sx = iso.x + camX;
      const sy = iso.y + camY;

      if (sx < -TILE_W || sx > width + TILE_W || sy < -TILE_H * 4 || sy > height + TILE_H * 4) {
        continue;
      }

      const isVisible = visibleTiles.has(tileKey(tx, ty));
      const h = tileHash(tx, ty);

      const nTile = world.getTileIfLoaded(tx, ty - 1);
      const eTile = world.getTileIfLoaded(tx + 1, ty);
      const sTile = world.getTileIfLoaded(tx, ty + 1);
      const wTile = world.getTileIfLoaded(tx - 1, ty);

      const nWater = nTile?.ground === 'water';
      const eWater = eTile?.ground === 'water';
      const sWater = sTile?.ground === 'water';
      const wWater = wTile?.ground === 'water';

      if (!isVisible) ctx.globalAlpha = 0.28;

      if (isBridge(tile)) {
        const deepWater =
          isWaterSurface(nTile) &&
          isWaterSurface(eTile) &&
          isWaterSurface(sTile) &&
          isWaterSurface(wTile);
        const waterArr = deepWater ? atlas.waterDeep : atlas.waterShallow;
        drawSprite(ctx, waterArr[(h + waterPhase) & 3], sx, sy);

        drawBridgeBaseAndBackRails(ctx, atlas, sx, sy, nWater, eWater, sWater, wWater);

        if (eWater || sWater) {
          const hw = TILE_W / 2;
          const hh = TILE_H / 2;
          const lift = 4;
          const vis = isVisible;
          drawables.push({
            depth: tx + ty + 0.92,
            draw: () => {
              if (!vis) ctx.globalAlpha = 0.28;
              if (eWater) {
                drawBridgeRailingEdge(ctx, sx + hw - 2, sy - lift + 1, sx + 2, sy + hh - lift - 1);
              }
              if (sWater) {
                drawBridgeRailingEdge(ctx, sx - 2, sy + hh - lift - 1, sx - hw + 2, sy - lift + 1);
              }
              if (!vis) ctx.globalAlpha = 1;
            }
          });
        }
      } else if (tile.ground === 'water') {
        const nLand = isLand(nTile);
        const eLand = isLand(eTile);
        const sLand = isLand(sTile);
        const wLand = isLand(wTile);
        const nearLand = nLand || eLand || sLand || wLand;

        const waterArr = nearLand ? atlas.waterShallow : atlas.waterDeep;
        drawSprite(ctx, waterArr[(h + waterPhase) & 3], sx, sy);

        if (nearLand) {
          drawWaterShoreline(ctx, sx, sy, nLand, eLand, sLand, wLand);
        }

        if (!nearLand && h % 19 === 0) {
          drawSprite(ctx, atlas.lilyPad[h % 3 === 0 ? 1 : 0], sx, sy);
        } else if (nearLand && h % 7 === 0) {
          const reedSp = atlas.reeds[h & 1];
          const vis = isVisible;
          const rx = sx + (wLand ? -10 : eLand ? 10 : 0);
          const ry = sy + (nLand ? -4 : sLand ? 6 : 0);
          drawables.push({
            depth: tx + ty + 0.35,
            draw: () => {
              if (!vis) ctx.globalAlpha = 0.28;
              drawSprite(ctx, reedSp, rx, ry);
              if (!vis) ctx.globalAlpha = 1;
            }
          });
        }
      } else if (tile.ground === 'grass') {
        const patch = Math.sin(tx * 0.29 + ty * 0.21) + Math.cos(tx * 0.17 - ty * 0.31);
        let gIdx: number;
        if (patch > 1.05 && h % 3 === 0) {
          gIdx = h % 2 === 0 ? 5 : 4;
        } else if (patch > 0.35 && h % 7 === 0) {
          gIdx = 4;
        } else if (patch < -0.75) {
          gIdx = h % 3 === 0 ? 3 : 6;
        } else {
          const baseSet = [0, 1, 2, 7];
          gIdx = baseSet[h & 3];
        }
        drawSprite(ctx, atlas.grass[gIdx], sx, sy);

        if ((nWater && wWater) || (nWater && eWater) || (eWater && sWater) || (sWater && wWater)) {
          drawRoundedLandCorners(ctx, sx, sy, nWater, eWater, sWater, wWater);
        }
      } else if (tile.ground === 'dirt') {
        const nearWater = nWater || eWater || sWater || wWater;
        const dIdx = nearWater ? (h % 3 === 0 ? 1 : 4) : h % 6;
        drawSprite(ctx, atlas.dirt[dIdx], sx, sy);

        const nGrass = nTile?.ground === 'grass';
        const eGrass = eTile?.ground === 'grass';
        const sGrass = sTile?.ground === 'grass';
        const wGrass = wTile?.ground === 'grass';
        if (nGrass || eGrass || sGrass || wGrass) {
          drawGrassOverDirt(ctx, sx, sy, nGrass, eGrass, sGrass, wGrass);
        }

        if ((nWater && wWater) || (nWater && eWater) || (eWater && sWater) || (sWater && wWater)) {
          drawRoundedLandCorners(ctx, sx, sy, nWater, eWater, sWater, wWater);
        }
      } else if (tile.ground === 'wood_floor') {
        drawSprite(ctx, atlas.woodFloor, sx, sy);
      } else {
        drawSprite(ctx, atlas.stoneFloor, sx, sy);
      }

      if (tile.edict && tile.edict !== 'none') {
        drawEdictGlyph(ctx, sx, sy, tile.edict, timeSec);
        if (tile.edict === 'silence' && isVisible) {
          lights.push({
            sx,
            sy,
            radius: 75,
            warmColor: 'rgba(132, 189, 223, 0.1)'
          });
        }
      }

      if (!isVisible) ctx.globalAlpha = 1;

      const rockKind = tile.obj === 'rock' ? getRockVariant(tx, ty) : null;

      if (isVisible) {
        if (tile.obj === 'stump' && tile.hasMushrooms) {
          fireflies.push({ sx, sy: sy - 10, seed: h, count: 2, tint: 'arcane' });
        } else if (rockKind === 'obsidian') {
          fireflies.push({ sx, sy: sy - 18, seed: h, count: 1, tint: 'arcane' });
        } else if (tile.obj === 'bush' && h % 3 === 0) {
          fireflies.push({ sx, sy: sy - 14, seed: h, count: 2, tint: 'warm' });
        } else if (tile.ground === 'water' && h % 7 === 0) {
          fireflies.push({ sx, sy: sy - 10, seed: h, count: 1, tint: 'warm' });
        } else if (tile.ground === 'grass' && tile.obj === 'none' && h % 23 === 0) {
          fireflies.push({ sx, sy: sy - 14, seed: h, count: 2, tint: 'warm' });
        }
      }

      if (tile.groundItems && tile.groundItems.length > 0 && isVisible) {
        drawables.push({
          depth: tx + ty + 0.2,
          draw: () => {
            drawSprite(ctx, atlas.groundPile, sx, sy);
          }
        });
      }

      if (tile.obj !== 'none') {
        const objType = tile.obj;
        const hasBerries = tile.hasBerries;
        const hasMushrooms = tile.hasMushrooms;
        const barricade = tile.barricade ?? 0;
        const tileRoom = tile.roomId ?? 0;

        // Estado económico local para cultivos y puestos de mercado
        let isFamineHere = false;
        if (objType === 'market_stall' || objType === 'wheat') {
          const cc = worldToChunk(tx, ty);
          const reg = getRegionAtChunk(cc.cx, cc.cy, macroState);
          isFamineHere = reg?.condition === 'hambruna';
        }

        if (objType === 'rift' && isVisible) {
          lights.push({
            sx,
            sy: sy - 18,
            radius: 112 * (0.92 + Math.sin(timeSec * 4) * 0.08),
            warmColor: 'rgba(182, 92, 255, 0.16)'
          });
        } else if (rockKind === 'obsidian' && isVisible) {
          lights.push({
            sx,
            sy: sy - 14,
            radius: 62,
            warmColor: 'rgba(156, 126, 224, 0.09)'
          });
        } else if (objType === 'campfire' && isVisible) {
          lights.push({
            sx,
            sy: sy - 10,
            radius: 180 * flicker,
            warmColor: 'rgba(255, 168, 72, 0.2)'
          });
        } else if (objType === 'oven' && isVisible) {
          lights.push({
            sx,
            sy: sy - 10,
            radius: 135 * flicker,
            warmColor: 'rgba(255, 152, 64, 0.16)'
          });
        } else if (objType === 'lamp_post' && isVisible && lampsLit) {
          lights.push({
            sx: sx + 6,
            sy: sy - 34,
            radius: 155 * flicker,
            warmColor: 'rgba(248, 206, 118, 0.16)'
          });
        } else if (objType === 'brazier' && isVisible) {
          lights.push({
            sx,
            sy: sy - 14,
            radius: 170 * flicker,
            warmColor: 'rgba(196, 134, 255, 0.19)'
          });
        }

        // El trigo se dibuja con poca profundidad para que el jugador camine entre las espigas
        const objDepth = objType === 'wheat' ? tx + ty + 0.15 : tx + ty + 0.5;

        drawables.push({
          depth: objDepth,
          draw: () => {
            const isFrontWall =
              insideRoomId > 0 &&
              tileRoom === insideRoomId &&
              (tx >= ptx || ty >= pty) &&
              (objType === 'wall' ||
                objType === 'wood_wall' ||
                objType === 'door_closed' ||
                objType === 'door_open');

            const occludingPlayer =
              objType === 'tree' && tx >= ptx && ty >= pty && tx - ptx <= 2 && ty - pty <= 2;

            let alpha = isVisible ? 1 : 0.28;
            if (isFrontWall) alpha *= 0.36;
            if (occludingPlayer) alpha *= 0.45;
            if (alpha !== 1) ctx.globalAlpha = alpha;

            if (objType === 'wall') {
              drawSprite(ctx, isFrontWall ? atlas.wallCut : atlas.wallTall, sx, sy);
            } else if (objType === 'wood_wall') {
              drawSprite(ctx, isFrontWall ? atlas.woodWallCut : atlas.woodWallTall, sx, sy);
            } else if (objType === 'door_closed') {
              drawSprite(ctx, isFrontWall ? atlas.doorCut : atlas.doorClosed, sx, sy);
              if (barricade > 0 && !isFrontWall) {
                ctx.strokeStyle = '#9c7143';
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(sx - 18, sy - 10);
                ctx.lineTo(sx + 16, sy - 22);
                if (barricade >= 2) {
                  ctx.moveTo(sx - 16, sy - 26);
                  ctx.lineTo(sx + 18, sy - 12);
                }
                if (barricade >= 3) {
                  ctx.moveTo(sx - 14, sy - 33);
                  ctx.lineTo(sx + 14, sy - 33);
                }
                ctx.stroke();
              }
            } else if (objType === 'door_open') {
              drawSprite(ctx, atlas.doorOpen, sx, sy);
            } else if (objType === 'chest') {
              drawSprite(ctx, atlas.chest, sx, sy);
            } else if (objType === 'market_stall') {
              drawSprite(ctx, isFamineHere ? atlas.marketStallEmpty : atlas.marketStallFull, sx, sy);
            } else if (objType === 'well') {
              drawSprite(ctx, atlas.well, sx, sy);
            } else if (objType === 'oven') {
              drawSprite(ctx, atlas.oven, sx, sy);
              if (isVisible) {
                // Volutas de humo ascendiendo de la chimenea
                for (let k = 0; k < 2; k++) {
                  const phase = (timeSec * 0.55 + k * 0.5) % 1;
                  const smX = sx + Math.sin(timeSec * 1.8 + k * 2) * 3.5;
                  const smY = sy - 41 - phase * 18;
                  ctx.fillStyle = `rgba(186, 182, 196, ${(1 - phase) * 0.28})`;
                  ctx.beginPath();
                  ctx.arc(smX, smY, 2.5 + phase * 4.5, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else if (objType === 'lamp_post') {
              drawSprite(ctx, atlas.lampPost, sx, sy);
              if (isVisible && lampsLit) {
                ctx.fillStyle = 'rgba(255, 232, 166, 0.9)';
                ctx.beginPath();
                ctx.arc(sx + 7, sy - 35, 2.6, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (objType === 'cart') {
              drawSprite(ctx, atlas.cart, sx, sy);
            } else if (objType === 'wheat') {
              drawSprite(ctx, isFamineHere ? atlas.wheatDry : atlas.wheatLush, sx, sy);
            } else if (objType === 'fence') {
              drawSprite(ctx, atlas.fence, sx, sy);
            } else if (objType === 'barrel') {
              drawSprite(ctx, atlas.barrel, sx, sy);
            } else if (objType === 'rock') {
              const rockSp =
                rockKind === 'obsidian'
                  ? atlas.rockObsidian
                  : rockKind === 'iron'
                    ? atlas.rockIron
                    : rockKind === 'flint'
                      ? atlas.rockFlint
                      : atlas.rockBoulder;
              drawSprite(ctx, rockSp, sx, sy);
            } else if (objType === 'bush') {
              drawSprite(
                ctx,
                hasBerries && isVisible ? atlas.bushBerries : atlas.bushEmpty,
                sx,
                sy
              );
            } else if (objType === 'tree') {
              const treeKind = h % 12;
              const treeSp =
                treeKind <= 2
                  ? atlas.treePine
                  : treeKind <= 4
                    ? atlas.treeOak
                    : treeKind <= 6
                      ? atlas.treeWillow
                      : treeKind <= 8
                        ? atlas.treeBirch
                        : treeKind <= 10
                          ? atlas.treeDead
                          : atlas.treeCursed;
              drawSprite(ctx, treeSp, sx, sy);
            } else if (objType === 'stump') {
              drawSprite(
                ctx,
                hasMushrooms && isVisible ? atlas.stumpMushrooms : atlas.stumpEmpty,
                sx,
                sy
              );
            } else if (objType === 'stakes') {
              drawSprite(ctx, atlas.stakes, sx, sy);
            } else if (objType === 'campfire_out') {
              drawSprite(ctx, atlas.campfireOut, sx, sy);
            } else if (objType === 'campfire') {
              drawSprite(ctx, atlas.campfireBase, sx, sy);
              if (isVisible) {
                const fl = Math.sin(timeSec * 14 + tx) * 2.5;
                ctx.fillStyle = '#e86825';
                ctx.beginPath();
                ctx.moveTo(sx - 7, sy - 1);
                ctx.quadraticCurveTo(sx - 4, sy - 16 + fl, sx, sy - 21 - fl);
                ctx.quadraticCurveTo(sx + 6, sy - 15 - fl, sx + 7, sy - 1);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = '#ffe082';
                ctx.beginPath();
                ctx.moveTo(sx - 3.5, sy - 1);
                ctx.quadraticCurveTo(sx, sy - 13 - fl * 0.6, sx + 3.5, sy - 1);
                ctx.closePath();
                ctx.fill();
              }
            } else if (objType === 'brazier') {
              drawSprite(ctx, atlas.brazierBase, sx, sy);
              if (isVisible) {
                const fl = Math.sin(timeSec * 10 + ty) * 2.5;
                ctx.fillStyle = '#9d4edd';
                ctx.beginPath();
                ctx.moveTo(sx - 7, sy - 12);
                ctx.quadraticCurveTo(sx - 2, sy - 28 + fl, sx, sy - 34 - fl);
                ctx.quadraticCurveTo(sx + 5, sy - 26 - fl, sx + 7, sy - 12);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = '#f8eed2';
                ctx.beginPath();
                ctx.moveTo(sx - 3, sy - 12);
                ctx.quadraticCurveTo(sx, sy - 25 - fl * 0.5, sx + 3, sy - 12);
                ctx.closePath();
                ctx.fill();
              }
            } else if (objType === 'rift' && isVisible) {
              const pulse = 0.82 + Math.sin(timeSec * 4.2) * 0.2;
              const grad = ctx.createRadialGradient(sx, sy - 18, 2, sx, sy - 18, 30 * pulse);
              grad.addColorStop(0, 'rgba(246, 224, 255, 0.96)');
              grad.addColorStop(0.42, 'rgba(176, 86, 252, 0.72)');
              grad.addColorStop(1, 'rgba(92, 24, 168, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(sx, sy - 18, 30 * pulse, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#f8eeff';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(sx, sy - 40);
              ctx.lineTo(sx + 4, sy - 20);
              ctx.lineTo(sx - 3, sy - 2);
              ctx.stroke();

              ctx.fillStyle = '#ebd0ff';
              for (let k = 0; k < 3; k++) {
                const ang = timeSec * 2 + k * 2.1;
                const px = sx + Math.cos(ang) * 10;
                const py = sy - 18 + Math.sin(ang * 1.4) * 14;
                ctx.fillRect(px, py, 2, 2);
              }
            }

            if (alpha !== 1) ctx.globalAlpha = 1;
          }
        });
      }
    }
  }

  if (showTargetRing && nearbyAction && player.health > 0) {
    drawTargetRing(ctx, camX, camY, nearbyAction, entities, timeSec);
  }

  // 2. Entidades vivas
  for (const e of entities) {
    const etx = Math.floor(e.x);
    const ety = Math.floor(e.y);
    const isVisible = visibleTiles.has(tileKey(etx, ety));
    const isRevealed = e.revealedUntilSec > timeSec;
    const dist = Math.hypot(e.x - player.x, e.y - player.y);

    const eIso = worldToIso(e.x, e.y);
    const esx = eIso.x + camX;
    const esy = eIso.y + camY;

    if (!isVisible && isRevealed && dist < 20) {
      revealedThroughFog.push({ esx, esy, kind: e.kind });
      continue;
    }

    if (!isVisible && dist > 2.4) continue;

    const friendly = e.kind === 'villager' || e.kind === 'merchant' || e.kind === 'guard';

    if (friendly && isVisible) {
      if (lampsLit || e.kind === 'merchant') {
        lights.push({
          sx: esx + 6,
          sy: esy - 16,
          radius: 105 * flicker,
          warmColor: 'rgba(244, 198, 112, 0.12)'
        });
      }
      if (e.murmur && dist < 10) {
        const fade = Math.min(1, (e.murmurTimer ?? 1) / 0.8);
        murmurs.push({ sx: esx, sy: esy - 46, text: e.murmur, alpha: fade });
      }
    }

    drawables.push({
      depth: e.x + e.y,
      draw: () => {
        if (!isVisible) ctx.globalAlpha = 0.28;

        if (isVisible && !friendly) {
          const leftIso = worldToIso(
            Math.cos(e.lookAngle - 0.7),
            Math.sin(e.lookAngle - 0.7)
          );
          const rightIso = worldToIso(
            Math.cos(e.lookAngle + 0.7),
            Math.sin(e.lookAngle + 0.7)
          );
          const a1 = Math.atan2(leftIso.y, leftIso.x);
          const a2 = Math.atan2(rightIso.y, rightIso.x);

          ctx.fillStyle =
            e.aiState === 'chase'
              ? 'rgba(184, 42, 74, 0.22)'
              : e.aiState === 'flee'
                ? 'rgba(192, 108, 255, 0.16)'
                : e.aiState === 'investigate'
                  ? 'rgba(220, 186, 108, 0.16)'
                  : 'rgba(132, 189, 223, 0.1)';
          ctx.beginPath();
          ctx.moveTo(esx, esy);
          ctx.arc(esx, esy, 44, a1, a2);
          ctx.closePath();
          ctx.fill();
        }

        if (friendly) {
          const palette =
            e.role === 'merchant'
              ? { cloak: '#4d2b45', hood: '#321b2e', trim: '#e6c97a', blade: false }
              : e.role === 'smith'
                ? { cloak: '#3b2d26', hood: '#25232a', trim: '#cf8d48', blade: false }
                : e.role === 'alchemist'
                  ? { cloak: '#27203d', hood: '#3d2454', trim: '#d4b2ff', blade: false }
                  : e.role === 'captain' || e.role === 'guard'
                    ? { cloak: '#2e3847', hood: '#571929', trim: '#c7cfd9', blade: true }
                    : e.role === 'herbalist'
                      ? { cloak: '#2c423b', hood: '#1e2c2b', trim: '#c699f5', blade: false }
                      : e.role === 'baker'
                        ? { cloak: '#5c4632', hood: '#403022', trim: '#e5d3a8', blade: false }
                        : { cloak: '#42423a', hood: '#2e312d', trim: '#948364', blade: false };

          drawMedievalFigure(
            ctx,
            esx,
            esy,
            e.walkPhase,
            false,
            palette.cloak,
            palette.hood,
            palette.trim,
            e.lookAngle,
            {
              hasLantern: lampsLit || e.kind === 'merchant',
              hasBlade: palette.blade,
              hitFlash: e.hitFlash > 0,
              timeSec
            }
          );

          if (e.kind === 'merchant' && isVisible) {
            ctx.fillStyle = '#f2da99';
            ctx.font = 'bold 10px Cinzel, serif';
            ctx.textAlign = 'center';
            ctx.fillText('◆', esx, esy - 41);
          }
        } else if (e.kind === 'bandit') {
          drawMedievalFigure(
            ctx,
            esx,
            esy,
            e.walkPhase,
            false,
            '#3a1822',
            '#541a2b',
            '#7a6c56',
            e.lookAngle,
            { hasBlade: true, hitFlash: e.hitFlash > 0, timeSec }
          );
        } else {
          const hover = Math.sin(timeSec * 5 + e.x) * 2.5;
          ctx.fillStyle = 'rgba(0,0,0,0.44)';
          ctx.beginPath();
          ctx.ellipse(esx, esy, 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = e.hitFlash > 0 ? '#f4e0ff' : '#140e20';
          ctx.beginPath();
          ctx.moveTo(esx, esy - 38 + hover);
          ctx.lineTo(esx + 10, esy - 15 + hover);
          ctx.lineTo(esx + 7, esy - 2);
          ctx.lineTo(esx + 2, esy - 6);
          ctx.lineTo(esx - 2, esy - 2);
          ctx.lineTo(esx - 7, esy - 4);
          ctx.lineTo(esx - 10, esy - 15 + hover);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(192, 108, 255, 0.6)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = '#e2b0ff';
          ctx.beginPath();
          ctx.arc(esx - 2.6, esy - 26 + hover, 1.8, 0, Math.PI * 2);
          ctx.arc(esx + 2.6, esy - 26 + hover, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        if (isVisible && !friendly) {
          if (e.aiState === 'chase' || e.aiState === 'investigate' || e.aiState === 'flee') {
            ctx.font = 'bold 14px Cinzel, serif';
            ctx.textAlign = 'center';
            ctx.fillStyle =
              e.aiState === 'chase'
                ? '#ff6b81'
                : e.aiState === 'flee'
                  ? '#d89eff'
                  : '#f2d998';
            ctx.fillText(
              e.aiState === 'chase' ? '!' : e.aiState === 'flee' ? '«' : '?',
              esx,
              esy - 44
            );
          }

          if (e.hp < e.maxHp) {
            const bw = 26;
            ctx.fillStyle = 'rgba(7, 6, 11, 0.85)';
            ctx.fillRect(esx - bw / 2, esy - 41, bw, 4);
            ctx.fillStyle = '#a82947';
            ctx.fillRect(esx - bw / 2, esy - 41, bw * Math.max(0, e.hp / e.maxHp), 4);
          }
        }

        if (!isVisible) ctx.globalAlpha = 1;
      }
    });
  }

  // 3. Jugador
  const psx = width / 2;
  const psy = height / 2 - (isBridge(playerTile) ? 4 : 0);
  drawables.push({
    depth: player.x + player.y,
    draw: () => {
      const dirLeft = worldToIso(
        Math.cos(player.lookAngle - CONE_HALF_ANGLE),
        Math.sin(player.lookAngle - CONE_HALF_ANGLE)
      );
      const dirRight = worldToIso(
        Math.cos(player.lookAngle + CONE_HALF_ANGLE),
        Math.sin(player.lookAngle + CONE_HALF_ANGLE)
      );
      const a1 = Math.atan2(dirLeft.y, dirLeft.x);
      const a2 = Math.atan2(dirRight.y, dirRight.x);

      ctx.strokeStyle = player.sneaking
        ? 'rgba(132, 189, 223, 0.42)'
        : 'rgba(230, 212, 163, 0.26)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(psx, psy, 21, a1, a2);
      ctx.stroke();

      drawMedievalFigure(
        ctx,
        psx,
        psy,
        playerWalkPhase,
        player.sneaking,
        player.sneaking ? '#253344' : '#4a433d',
        player.sneaking ? '#1a2634' : '#312c2a',
        '#c2ae7d',
        player.lookAngle,
        { hasLantern: player.lanternOn, timeSec }
      );
    }
  });

  drawables.sort((a, b) => a.depth - b.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 4. Tajos y ondas acústicas
  for (const arc of attackArcs) {
    const iso = worldToIso(arc.x, arc.y);
    const sx = iso.x + camX;
    const sy = iso.y + camY - 14;
    const lookIso = worldToIso(Math.cos(arc.angle), Math.sin(arc.angle));
    const screenAng = Math.atan2(lookIso.y, lookIso.x);
    ctx.globalAlpha = Math.max(0, arc.life / arc.maxLife);
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, screenAng - 0.85, screenAng + 0.85);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const r of ripples) {
    const iso = worldToIso(r.x, r.y);
    const sx = iso.x + camX;
    const sy = iso.y + camY;
    const rgb = r.color ?? '220, 206, 170';
    ctx.strokeStyle = `rgba(${rgb}, ${r.alpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r.radius * 28, r.radius * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Oscuridad dinámica e iluminación
  const nightVisionActive = player.nightVisionUntilMin > totalMinutes;
  const nightAlpha = getNightOverlayAlpha(minutesOfDay) * (nightVisionActive ? 0.3 : 1);
  const lc = ensureLightCanvas(width, height);
  const lctx = lc.getContext('2d')!;
  const scaleX = lc.width / width;
  const scaleY = lc.height / height;

  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, lc.width, lc.height);
  lctx.fillStyle = `rgba(6, 7, 15, ${nightAlpha})`;
  lctx.fillRect(0, 0, lc.width, lc.height);

  lctx.globalCompositeOperation = 'destination-out';
  for (const lt of lights) {
    const lx = lt.sx * scaleX;
    const ly = lt.sy * scaleY;
    const lr = lt.radius * scaleX;
    const g = lctx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.52)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(lx, ly, lr, 0, Math.PI * 2);
    lctx.fill();
  }
  lctx.globalCompositeOperation = 'source-over';

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(lc, 0, 0, width, height);

  for (const lt of lights) {
    if (!lt.warmColor) continue;
    const glow = ctx.createRadialGradient(lt.sx, lt.sy, 4, lt.sx, lt.sy, lt.radius * 0.78);
    glow.addColorStop(0, lt.warmColor);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lt.sx, lt.sy, lt.radius * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Luciérnagas
  const ffVis = getFireflyVisibility(minutesOfDay);
  for (const node of fireflies) {
    for (let i = 0; i < node.count; i++) {
      const p = (node.seed % 97) * 0.13 + i * 2.7;
      const spd = 0.65 + ((node.seed + i * 19) % 7) * 0.11;
      const fx = node.sx + Math.sin(timeSec * spd + p) * 14 + Math.cos(timeSec * 0.45 + p) * 5;
      const fy = node.sy + Math.cos(timeSec * spd * 1.25 + p) * 8 - 4;
      const pulse =
        0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * (2.1 + i * 0.6) + p * 2), 2);
      const alpha = pulse * ffVis;

      if (alpha < 0.08) continue;

      if (node.tint === 'arcane') {
        ctx.fillStyle = `rgba(196, 148, 255, ${alpha * 0.28})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(238, 224, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(232, 214, 118, ${alpha * 0.28})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 248, 196, ${alpha})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 7. Murmullos diegéticos sobre residentes de la plaza
  if (murmurs.length > 0) {
    ctx.save();
    ctx.font = 'italic 12px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    for (const m of murmurs.slice(0, 3)) {
      const tw = ctx.measureText(m.text).width;
      const padX = 8;
      ctx.globalAlpha = Math.max(0, Math.min(1, m.alpha));
      ctx.fillStyle = 'rgba(10, 8, 16, 0.82)';
      ctx.strokeStyle = 'rgba(203, 184, 136, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(m.sx - tw / 2 - padX, m.sy - 13, tw + padX * 2, 18, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#efe2c4';
      ctx.fillText(m.text, m.sx, m.sy);
    }
    ctx.restore();
  }

  // Brújula diegética
  if (showTargetRing && trackedTarget && player.health > 0) {
    drawDiegeticCompassPip(ctx, psx, psy, player, trackedTarget, timeSec);
  }

  // Siluetas reveladas por el Edicto de Vigía
  for (const rev of revealedThroughFog) {
    const pulse = 0.65 + Math.sin(timeSec * 6) * 0.3;
    ctx.save();
    ctx.strokeStyle = `rgba(246, 212, 134, ${pulse})`;
    ctx.fillStyle = `rgba(176, 36, 72, ${0.42 * pulse})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(rev.esx, rev.esy, 15, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(rev.esx - 7, rev.esy - 28, 14, 24, 5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rev.esx, rev.esy - 32, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (nightVisionActive) {
    ctx.fillStyle = 'rgba(110, 148, 224, 0.08)';
    ctx.fillRect(0, 0, width, height);
  }

  if (player.magic > 20) {
    const intensity = Math.min((player.magic - 20) / 80, 1);
    const pulse = 0.75 + Math.sin(timeSec * 3.5) * 0.25;
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.25,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.75
    );
    vig.addColorStop(0, 'rgba(130, 50, 220, 0)');
    vig.addColorStop(1, `rgba(142, 46, 226, ${intensity * 0.34 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  if (player.health < 45) {
    const intensity = Math.min((45 - player.health) / 45, 1);
    const pulse = 0.7 + Math.sin(timeSec * 5) * 0.3;
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.75
    );
    vig.addColorStop(0, 'rgba(90, 10, 28, 0)');
    vig.addColorStop(1, `rgba(115, 16, 40, ${intensity * 0.4 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}
