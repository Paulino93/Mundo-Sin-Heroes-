import { TILE_H, TILE_W } from './vision';

export interface Sprite {
  canvas: HTMLCanvasElement;
  ax: number;
  ay: number;
}

export interface SpriteAtlas {
  grass: Sprite[];
  dirt: Sprite[];
  woodFloor: Sprite;
  stoneFloor: Sprite;
  water: Sprite[];
  wallTall: Sprite;
  wallCut: Sprite;
  woodWallTall: Sprite;
  woodWallCut: Sprite;
  doorClosed: Sprite;
  doorCut: Sprite;
  doorOpen: Sprite;
  treePine: Sprite;
  treeOak: Sprite;
  treeDead: Sprite;
  treeCursed: Sprite;
  stumpEmpty: Sprite;
  stumpMushrooms: Sprite;
  bushEmpty: Sprite;
  bushBerries: Sprite;
  rock: Sprite;
  chest: Sprite;
  campfireBase: Sprite;
  campfireOut: Sprite;
  brazierBase: Sprite;
  stakes: Sprite;
  groundPile: Sprite;
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clipIsoDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const hw = TILE_W / 2 + 0.8;
  const hh = TILE_H / 2 + 0.45;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}

function createGrassTile(variant: number): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);
  const rand = seededRand(100 + variant * 97);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = variant % 2 === 0 ? '#243525' : '#223223';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 16; i++) {
    const x = 6 + rand() * 54;
    const y = 4 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(60, 88, 52, 0.28)' : 'rgba(16, 26, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2.2 + rand() * 3.5, 1.1 + rand() * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = 10 + rand() * 46;
    const y = 7 + rand() * 20;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(92, 126, 78, 0.55)' : 'rgba(128, 146, 94, 0.36)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - 2.5 - rand() * 2.5);
    ctx.stroke();
  }

  if (variant === 2) {
    ctx.fillStyle = 'rgba(214, 198, 146, 0.45)';
    ctx.fillRect(28, 15, 2, 2);
    ctx.fillRect(39, 19, 1.8, 1.8);
  }

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createDirtTile(variant: number): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);
  const rand = seededRand(400 + variant * 61);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = variant === 0 ? '#433529' : '#3f3227';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 22; i++) {
    const x = 8 + rand() * 50;
    const y = 5 + rand() * 24;
    const r = 0.9 + rand() * 1.6;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(114, 94, 72, 0.4)' : 'rgba(30, 21, 15, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.3, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createWoodFloorTile(): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = '#533c29';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(26, 17, 10, 0.65)';
  ctx.lineWidth = 1.2;
  for (let i = -3; i <= 4; i++) {
    const off = i * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + off - 17);
    ctx.lineTo(cx + 34, cy + off + 17);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(136, 102, 70, 0.24)';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + off - 15.5);
    ctx.lineTo(cx + 34, cy + off + 18.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(26, 17, 10, 0.65)';
  }

  ctx.fillStyle = '#201812';
  ctx.fillRect(24, 14, 1.8, 1.8);
  ctx.fillRect(40, 20, 1.8, 1.8);

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createStoneFloorTile(): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = '#363844';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(14, 14, 20, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(16, 9);
  ctx.lineTo(48, 25);
  ctx.moveTo(49, 9);
  ctx.lineTo(17, 25);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(154, 160, 184, 0.22)';
  ctx.beginPath();
  ctx.moveTo(17, 8);
  ctx.lineTo(49, 24);
  ctx.stroke();

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createWaterTile(variant: number): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = '#12293c';
  ctx.fillRect(0, 0, w, h);

  if (variant === 0) {
    ctx.strokeStyle = 'rgba(132, 189, 223, 0.2)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(20, 15);
    ctx.quadraticCurveTo(28, 13.5, 36, 15);
    ctx.stroke();
  } else if (variant === 1) {
    ctx.strokeStyle = 'rgba(132, 189, 223, 0.16)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(29, 20);
    ctx.quadraticCurveTo(37, 18.8, 44, 20);
    ctx.stroke();
  } else if (variant === 2) {
    ctx.strokeStyle = 'rgba(202, 232, 248, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 17);
    ctx.lineTo(35, 17);
    ctx.stroke();
  }

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createWallSprite(height: number): Sprite {
  const { canvas, ctx } = makeCanvas(72, 82);
  const sx = 36;
  const sy = 62;
  const hw = (TILE_W / 2) * 0.96;
  const hh = (TILE_H / 2) * 0.96;
  const stoneH = Math.min(12, height);

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#4e4842';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - stoneH);
  ctx.lineTo(sx - hw, sy - stoneH);
  ctx.closePath();
  ctx.fillStyle = '#3a3a45';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#3b3632';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - stoneH);
  ctx.lineTo(sx + hw, sy - stoneH);
  ctx.closePath();
  ctx.fillStyle = '#2d2d36';
  ctx.fill();

  if (height > 20) {
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - height);
    ctx.moveTo(sx - hw + 2, sy - 1);
    ctx.lineTo(sx - hw + 2, sy - height);
    ctx.moveTo(sx + hw - 2, sy - 1);
    ctx.lineTo(sx + hw - 2, sy - height);
    ctx.moveTo(sx - hw + 2, sy - stoneH);
    ctx.lineTo(sx, sy + hh - height + 3);
    ctx.moveTo(sx + hw - 2, sy - stoneH);
    ctx.lineTo(sx, sy + hh - height + 3);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#685e52';
  ctx.fill();

  ctx.strokeStyle = 'rgba(218, 206, 180, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy - height);
  ctx.lineTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

function createWoodWallSprite(height: number): Sprite {
  const { canvas, ctx } = makeCanvas(72, 82);
  const sx = 36;
  const sy = 62;
  const hw = (TILE_W / 2) * 0.92;
  const hh = (TILE_H / 2) * 0.92;

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#634328';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#4c321d';
  ctx.fill();

  ctx.strokeStyle = 'rgba(24, 14, 8, 0.72)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const lx = sx - hw * (1 - t);
    const ly = sy + hh * t;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, ly - height);
    ctx.stroke();

    const rx = sx + hw * t;
    const ry = sy + hh * (1 - t);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx, ry - height);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#7a5534';
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 198, 152, 0.36)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy - height);
  ctx.lineTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

function createDoorSprite(height: number, open: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(72, 82);
  const sx = 36;
  const sy = 62;

  if (open) {
    const hw = 8;
    const hh = 4;
    const ox = sx - 16;
    const oy = sy - 6;
    ctx.beginPath();
    ctx.moveTo(ox - hw, oy);
    ctx.lineTo(ox, oy + hh);
    ctx.lineTo(ox, oy + hh - 38);
    ctx.lineTo(ox - hw, oy - 38);
    ctx.closePath();
    ctx.fillStyle = '#694626';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(ox + hw, oy);
    ctx.lineTo(ox, oy + hh);
    ctx.lineTo(ox, oy + hh - 38);
    ctx.lineTo(ox + hw, oy - 38);
    ctx.closePath();
    ctx.fillStyle = '#4f331a';
    ctx.fill();
    return { canvas, ax: sx, ay: sy };
  }

  const hw = (TILE_W / 2) * 0.86;
  const hh = (TILE_H / 2) * 0.86;

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#734b28';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#59391d';
  ctx.fill();

  if (height > 18) {
    ctx.strokeStyle = '#1e1f26';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - hw + 2, sy - height * 0.3);
    ctx.lineTo(sx - 2, sy + hh - height * 0.3);
    ctx.moveTo(sx - hw + 2, sy - height * 0.72);
    ctx.lineTo(sx - 2, sy + hh - height * 0.72);
    ctx.stroke();

    ctx.strokeStyle = '#e3cc92';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx + 8, sy - height * 0.45 + 6, 2.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#8b5e35';
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 210, 168, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy - height);
  ctx.lineTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

/* ==================== ÁRBOLES GÓTICOS Y TÉTRICOS ==================== */

function drawLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  palette: string[],
  rand: () => number
) {
  for (let i = 0; i < count; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand());
    const lx = cx + Math.cos(ang) * rx * dist;
    const ly = cy + Math.sin(ang) * ry * dist;
    const w = 2.4 + rand() * 3.4;
    const h = 1.6 + rand() * 2.4;
    const rot = (rand() - 0.5) * 1.4;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(lx, ly, w, h, rot, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 1. Abeto oscuro medieval de ramas dentadas y caídas
function createPineTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(86, 112);
  const sx = 43;
  const sy = 92;
  const rand = seededRand(811);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 24, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raíces y tronco retorcido con textura de corteza
  ctx.fillStyle = '#2d1e15';
  ctx.beginPath();
  ctx.moveTo(sx - 9, sy + 3);
  ctx.lineTo(sx - 5, sy - 6);
  ctx.lineTo(sx - 4, sy - 34);
  ctx.lineTo(sx + 4, sy - 34);
  ctx.lineTo(sx + 5, sy - 5);
  ctx.lineTo(sx + 10, sy + 2);
  ctx.lineTo(sx + 2, sy + 1);
  ctx.lineTo(sx, sy + 4);
  ctx.lineTo(sx - 3, sy + 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#473223';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sx - 2.5, sy - 28);
  ctx.lineTo(sx - 3, sy - 2);
  ctx.stroke();

  // Cuatro pisos de ramas irregulares colgantes
  const tiers = [
    { y: sy - 19, span: 27, h: 24 },
    { y: sy - 36, span: 23, h: 24 },
    { y: sy - 53, span: 18, h: 23 },
    { y: sy - 69, span: 12, h: 20 }
  ];

  for (const t of tiers) {
    // Silueta oscura dentada
    ctx.fillStyle = '#0e1f16';
    ctx.beginPath();
    ctx.moveTo(sx, t.y - t.h);
    ctx.lineTo(sx + t.span * 0.55, t.y - t.h * 0.35);
    ctx.lineTo(sx + t.span, t.y + 2);
    ctx.lineTo(sx + t.span * 0.62, t.y + 5);
    ctx.lineTo(sx + t.span * 0.25, t.y + 3);
    ctx.lineTo(sx, t.y + 7);
    ctx.lineTo(sx - t.span * 0.3, t.y + 3);
    ctx.lineTo(sx - t.span * 0.68, t.y + 6);
    ctx.lineTo(sx - t.span, t.y + 1);
    ctx.lineTo(sx - t.span * 0.52, t.y - t.h * 0.38);
    ctx.closePath();
    ctx.fill();

    // Agujas y brotes con luz fría desde arriba-izquierda
    drawLeafCluster(
      ctx,
      sx - t.span * 0.2,
      t.y - t.h * 0.28,
      t.span * 0.55,
      t.h * 0.36,
      18,
      ['#183524', '#224730', '#2c593c'],
      rand
    );
    drawLeafCluster(
      ctx,
      sx + t.span * 0.22,
      t.y - t.h * 0.18,
      t.span * 0.45,
      t.h * 0.32,
      14,
      ['#102418', '#173021', '#1e3c2a'],
      rand
    );
  }

  // Punta superior quebrada y musgo sutil colgante
  ctx.strokeStyle = '#1b3b27';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 86);
  ctx.lineTo(sx + 1.5, sy - 96);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

// 2. Roble antiguo nudoso con ramas visibles y copa en capas orgánicas
function createOakTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;
  const rand = seededRand(923);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 27, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tronco grueso y raíces agarrando el terreno
  ctx.fillStyle = '#312217';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 3);
  ctx.quadraticCurveTo(sx - 6, sy - 4, sx - 6, sy - 28);
  ctx.lineTo(sx - 15, sy - 42);
  ctx.lineTo(sx - 11, sy - 44);
  ctx.lineTo(sx - 2, sy - 33);
  ctx.lineTo(sx + 2, sy - 44);
  ctx.lineTo(sx + 6, sy - 43);
  ctx.lineTo(sx + 5, sy - 30);
  ctx.lineTo(sx + 16, sy - 40);
  ctx.lineTo(sx + 18, sy - 36);
  ctx.lineTo(sx + 7, sy - 24);
  ctx.quadraticCurveTo(sx + 6, sy - 4, sx + 12, sy + 2);
  ctx.lineTo(sx + 4, sy + 1);
  ctx.lineTo(sx, sy + 4);
  ctx.lineTo(sx - 5, sy + 1);
  ctx.closePath();
  ctx.fill();

  // Corteza iluminada y toque de musgo en la base
  ctx.strokeStyle = '#4c3625';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx - 4, sy - 26);
  ctx.quadraticCurveTo(sx - 3, sy - 12, sx - 6, sy - 1);
  ctx.stroke();

  ctx.fillStyle = 'rgba(54, 88, 52, 0.55)';
  ctx.beginPath();
  ctx.ellipse(sx - 6, sy - 2, 4, 2, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sombra profunda de la copa
  drawLeafCluster(ctx, sx + 2, sy - 46, 26, 19, 44, ['#0f2116', '#142b1c'], rand);
  // Cuerpo medio irregular dividido en lóbulos
  drawLeafCluster(ctx, sx - 13, sy - 46, 14, 12, 28, ['#193622', '#20442b', '#142c1c'], rand);
  drawLeafCluster(ctx, sx + 14, sy - 44, 13, 11, 24, ['#13291a', '#1b3823'], rand);
  drawLeafCluster(ctx, sx - 2, sy - 58, 17, 13, 34, ['#1f4229', '#295434', '#33643d'], rand);
  // Hojas altas con reflejo grisáceo/musgo
  drawLeafCluster(ctx, sx - 9, sy - 61, 11, 8, 18, ['#2f5c39', '#3d6e45', '#4c7b4d'], rand);

  // Ramitas secas asomando por los bordes de la copa
  ctx.strokeStyle = '#261b13';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(sx + 20, sy - 46);
  ctx.lineTo(sx + 29, sy - 52);
  ctx.moveTo(sx - 21, sy - 48);
  ctx.lineTo(sx - 30, sy - 55);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

// 3. Árbol tétrico: Fresno muerto de ramas esqueléticas y musgo colgante
function createDeadTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tronco retorcido ceniciento y raíces como garras
  ctx.fillStyle = '#2a2426';
  ctx.beginPath();
  ctx.moveTo(sx - 13, sy + 3);
  ctx.lineTo(sx - 7, sy - 4);
  ctx.quadraticCurveTo(sx - 9, sy - 20, sx - 4, sy - 38);
  ctx.lineTo(sx + 4, sy - 38);
  ctx.quadraticCurveTo(sx + 2, sy - 18, sx + 7, sy - 4);
  ctx.lineTo(sx + 13, sy + 2);
  ctx.lineTo(sx + 5, sy + 1);
  ctx.lineTo(sx + 1, sy + 5);
  ctx.lineTo(sx - 3, sy + 1);
  ctx.closePath();
  ctx.fill();

  // Ramas retorcidas principales y secundarias
  const drawBranch = (pts: [number, number][], width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + pts[0][0], sy + pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(sx + pts[i][0], sy + pts[i][1]);
    }
    ctx.stroke();
  };

  // Rama izquierda encorvada
  drawBranch([[ -2, -34 ], [ -14, -48 ], [ -25, -52 ], [ -31, -63 ]], 4.2, '#282224');
  drawBranch([[ -14, -48 ], [ -18, -66 ], [ -13, -76 ]], 2.5, '#30292c');
  drawBranch([[ -25, -52 ], [ -32, -46 ]], 1.8, '#30292c');

  // Rama central rota hacia el cielo
  drawBranch([[ 0, -37 ], [ -3, -55 ], [ 4, -72 ], [ 0, -86 ]], 4.0, '#2a2427');
  drawBranch([[ 4, -72 ], [ 14, -82 ], [ 18, -78 ]], 2.0, '#362f33');
  drawBranch([[ -3, -55 ], [ -10, -70 ]], 2.0, '#332c30');

  // Rama derecha como garra caída
  drawBranch([[ 2, -33 ], [ 15, -45 ], [ 26, -42 ], [ 32, -52 ]], 3.8, '#252022');
  drawBranch([[ 15, -45 ], [ 21, -61 ], [ 28, -68 ]], 2.2, '#2f292c');
  drawBranch([[ 26, -42 ], [ 29, -32 ]], 1.6, '#2f292c');

  // Reflejo pálido de corteza seca en el lado izquierdo
  drawBranch([[ -3, -8 ], [ -5, -24 ], [ -2, -36 ], [ -13, -48 ]], 1.2, 'rgba(136, 128, 124, 0.45)');
  drawBranch([[ -1, -38 ], [ -3, -55 ], [ 3, -71 ]], 1.0, 'rgba(136, 128, 124, 0.38)');

  // Hilachos de liquen y musgo gris colgando de las ramas
  ctx.strokeStyle = 'rgba(116, 128, 112, 0.48)';
  ctx.lineWidth = 1.2;
  const moss = [
    [-22, -51, 9],
    [-16, -49, 12],
    [18, -44, 11],
    [25, -41, 8],
    [10, -77, 7]
  ];
  for (const [mx, my, len] of moss) {
    ctx.beginPath();
    ctx.moveTo(sx + mx, sy + my);
    ctx.quadraticCurveTo(sx + mx + 1.5, sy + my + len * 0.5, sx + mx - 1, sy + my + len);
    ctx.stroke();
  }

  return { canvas, ax: sx, ay: sy };
}

// 4. Árbol tétrico del Eclipse: tronco hendido ennegrecido con savia arcana sutil
function createCursedTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 23, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tronco ennegrecido inclinado con cavidad central
  ctx.fillStyle = '#1b1620';
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 3);
  ctx.lineTo(sx - 8, sy - 6);
  ctx.quadraticCurveTo(sx - 11, sy - 26, sx - 6, sy - 44);
  ctx.lineTo(sx + 6, sy - 42);
  ctx.quadraticCurveTo(sx + 8, sy - 22, sx + 8, sy - 5);
  ctx.lineTo(sx + 13, sy + 2);
  ctx.lineTo(sx + 4, sy + 2);
  ctx.lineTo(sx, sy + 5);
  ctx.lineTo(sx - 4, sy + 1);
  ctx.closePath();
  ctx.fill();

  // Cavidad / hueco oscuro con leve resplandor del Eclipse dentro de la madera
  ctx.fillStyle = '#09060d';
  ctx.beginPath();
  ctx.ellipse(sx - 1, sy - 21, 3.2, 8.5, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(182, 122, 238, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx - 1, sy - 27);
  ctx.lineTo(sx, sy - 20);
  ctx.lineTo(sx - 1.5, sy - 14);
  ctx.stroke();

  // Copa retorcida en forma de cuernos o corona rota
  const drawLimb = (pts: [number, number][], w: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + pts[0][0], sy + pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(sx + pts[i][0], sy + pts[i][1]);
    }
    ctx.stroke();
  };

  drawLimb([[-4, -40], [-16, -54], [-22, -70], [-15, -82]], 4.2, '#1d1724');
  drawLimb([[-16, -54], [-29, -58], [-33, -49]], 2.2, '#241d2d');
  drawLimb([[4, -40], [16, -53], [22, -68], [16, -81]], 4.0, '#191420');
  drawLimb([[16, -53], [29, -54], [32, -43]], 2.2, '#221c2a');
  drawLimb([[0, -42], [2, -61], [-4, -77]], 2.8, '#201a28');

  // Arista pálida sobre la corteza oscura
  drawLimb([[-7, -10], [-9, -28], [-5, -42], [-16, -55]], 1.1, 'rgba(128, 114, 146, 0.42)');

  // Pequeños brotes marchitos oscuros colgando de las puntas
  ctx.fillStyle = '#2c192b';
  const withered = [
    [-28, -50],
    [-16, -80],
    [16, -79],
    [30, -45],
    [-4, -75]
  ];
  for (const [wx, wy] of withered) {
    ctx.beginPath();
    ctx.ellipse(sx + wx, sy + wy, 3.2, 1.6, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

function createStumpSprite(withMushrooms: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(44, 34);
  const sx = 22;
  const sy = 22;

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#472f1d';
  ctx.fillRect(sx - 7, sy - 7, 14, 8);
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8b6844';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 7, 7, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5e4328';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(sx, sy - 7, 3.8, 1.8, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (withMushrooms) {
    const shrooms = [
      { x: sx - 5, y: sy - 2, r: 3.4 },
      { x: sx + 4, y: sy - 5, r: 3.8 },
      { x: sx + 1, y: sy + 1, r: 2.8 }
    ];
    for (const m of shrooms) {
      ctx.fillStyle = '#b9d4dd';
      ctx.fillRect(m.x - 1, m.y - 3, 2, 4);
      ctx.fillStyle = '#9e7bff';
      ctx.beginPath();
      ctx.arc(m.x, m.y - 4, m.r, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dff5ff';
      ctx.fillRect(m.x - 1, m.y - 6, 1.6, 1.4);
    }
  }

  return { canvas, ax: sx, ay: sy };
}

/* ==================== ZARZAL DE BAYAS SILVESTRES ==================== */

function createBushSprite(withBerries: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(56, 46);
  const sx = 28;
  const sy = 33;
  const rand = seededRand(withBerries ? 613 : 617);

  // Sombra irregular
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 16, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ramas leñosas y espinas saliendo de la base del zarzal
  ctx.strokeStyle = '#36261d';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const twigs = [
    [-2, 0, -15, -9],
    [1, 0, 15, -8],
    [0, -1, -9, -18],
    [2, -1, 10, -17],
    [-4, 1, -17, -2],
    [5, 1, 17, -3]
  ];
  for (const [x1, y1, x2, y2] of twigs) {
    ctx.beginPath();
    ctx.moveTo(sx + x1, sy + y1);
    ctx.quadraticCurveTo(sx + (x1 + x2) * 0.5, sy + (y1 + y2) * 0.5 - 3, sx + x2, sy + y2);
    ctx.stroke();
  }

  // Follaje orgánico multicapa (sin círculos lisos)
  drawLeafCluster(ctx, sx, sy - 8, 15, 8.5, 24, ['#0f2516', '#15311e'], rand);
  drawLeafCluster(ctx, sx - 2, sy - 10, 13, 8, 22, ['#1c3e26', '#244d30', '#183520'], rand);
  drawLeafCluster(ctx, sx - 3, sy - 13, 9.5, 5.5, 14, ['#2d5b37', '#3a6b42', '#4c7349'], rand);

  // Algunas hojitas secas/otoñales para dar textura silvestre
  ctx.fillStyle = 'rgba(134, 108, 66, 0.55)';
  ctx.fillRect(sx + 8, sy - 10, 2.2, 1.5);
  ctx.fillRect(sx - 10, sy - 7, 2, 1.5);

  // Racimos colgantes de bayas color vino / carmesí con brillo
  if (withBerries) {
    const clusters: [number, number][] = [
      [-8, -9],
      [1, -14],
      [8, -8],
      [-2, -5]
    ];

    for (const [cx, cy] of clusters) {
      // Pequeño tallo oscuro
      ctx.strokeStyle = '#2d1c19';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + cx, sy + cy - 3);
      ctx.lineTo(sx + cx, sy + cy);
      ctx.stroke();

      // Racimo de 3 frutos apretados
      const berries: [number, number, number][] = [
        [-1.8, 0.4, 2.0],
        [1.8, 0.2, 1.9],
        [0, 2.3, 2.1]
      ];

      for (const [bx, by, br] of berries) {
        const px = sx + cx + bx;
        const py = sy + cy + by;
        ctx.fillStyle = '#5c0e22';
        ctx.beginPath();
        ctx.arc(px, py + 0.5, br, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#b52443';
        ctx.beginPath();
        ctx.arc(px, py, br * 0.85, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f7c1cc';
        ctx.fillRect(px - 0.9, py - 1.1, 1.1, 1.1);
      }
    }
  }

  return { canvas, ax: sx, ay: sy };
}

function createRockSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(48, 40);
  const sx = 24;
  const sy = 28;

  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 1, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#494c57';
  ctx.beginPath();
  ctx.moveTo(sx - 13, sy);
  ctx.lineTo(sx - 8, sy - 13);
  ctx.lineTo(sx + 3, sy - 16);
  ctx.lineTo(sx + 13, sy - 5);
  ctx.lineTo(sx + 10, sy + 4);
  ctx.lineTo(sx - 4, sy + 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#6f7484';
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy - 13);
  ctx.lineTo(sx + 3, sy - 16);
  ctx.lineTo(sx + 7, sy - 8);
  ctx.lineTo(sx - 4, sy - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(60, 104, 62, 0.65)';
  ctx.beginPath();
  ctx.ellipse(sx - 5, sy + 1, 4.5, 2.2, 0.2, 0, Math.PI * 2);
  ctx.fill();

  return { canvas, ax: sx, ay: sy };
}

function createChestSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(56, 48);
  const sx = 28;
  const sy = 34;
  const hw = 17;
  const hh = 8.5;
  const h = 15;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx - hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#6e4a22';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx + hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#523516';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - h);
  ctx.lineTo(sx + hw, sy - h);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx - hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#8b602f';
  ctx.fill();

  ctx.strokeStyle = '#1f212b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - hw * 0.5, sy - h + hh * 0.5);
  ctx.lineTo(sx - hw * 0.5, sy + hh * 0.5);
  ctx.moveTo(sx + hw * 0.5, sy - h + hh * 0.5);
  ctx.lineTo(sx + hw * 0.5, sy + hh * 0.5);
  ctx.stroke();

  ctx.fillStyle = '#ead7a3';
  ctx.fillRect(sx - 2.5, sy - 6, 5, 4);

  return { canvas, ax: sx, ay: sy };
}

function createCampfireSprite(out: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(48, 36);
  const sx = 24;
  const sy = 22;

  const stones = [
    [-11, 0],
    [-8, -5],
    [0, -7],
    [8, -5],
    [11, 0],
    [7, 5],
    [0, 6],
    [-7, 5]
  ];
  for (const [ox, oy] of stones) {
    ctx.fillStyle = '#585c69';
    ctx.beginPath();
    ctx.ellipse(sx + ox, sy + oy, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = out ? '#5a5a64' : '#291c15';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 8, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = out ? '#222126' : '#5e3c20';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy - 2);
  ctx.lineTo(sx + 8, sy + 2);
  ctx.moveTo(sx + 7, sy - 3);
  ctx.lineTo(sx - 7, sy + 3);
  ctx.stroke();

  if (out) {
    ctx.fillStyle = '#8b8d98';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 1, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

function createBrazierSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(48, 44);
  const sx = 24;
  const sy = 28;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d2d3a';
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy + 1);
  ctx.lineTo(sx - 5, sy - 11);
  ctx.lineTo(sx + 5, sy - 11);
  ctx.lineTo(sx + 8, sy + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1b1826';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 12, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d6c292';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

function createStakesSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(52, 40);
  const sx = 26;
  const sy = 26;

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const spikes = [
    [-10, 1, -15, -13],
    [-3, 3, -5, -14],
    [4, 2, 8, -14],
    [10, 0, 15, -12],
    [0, -2, 0, -16]
  ];
  for (const [x1, y1, x2, y2] of spikes) {
    ctx.strokeStyle = '#6b4929';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + x1, sy + y1);
    ctx.lineTo(sx + x2, sy + y2);
    ctx.stroke();

    ctx.fillStyle = '#cfb388';
    ctx.beginPath();
    ctx.arc(sx + x2, sy + y2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

function createGroundPileSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(36, 26);
  const sx = 18;
  const sy = 15;

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6f4b2a';
  ctx.fillRect(sx - 8, sy - 3, 14, 4.5);
  ctx.fillStyle = '#865c35';
  ctx.fillRect(sx - 6, sy - 6, 13, 4);
  ctx.fillStyle = '#737786';
  ctx.beginPath();
  ctx.arc(sx + 6, sy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2dfab';
  ctx.fillRect(sx - 1, sy - 5, 2, 2);

  return { canvas, ax: sx, ay: sy };
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;
  cachedAtlas = {
    grass: [createGrassTile(0), createGrassTile(1), createGrassTile(2), createGrassTile(3)],
    dirt: [createDirtTile(0), createDirtTile(1)],
    woodFloor: createWoodFloorTile(),
    stoneFloor: createStoneFloorTile(),
    water: [
      createWaterTile(0),
      createWaterTile(1),
      createWaterTile(2),
      createWaterTile(3)
    ],
    wallTall: createWallSprite(44),
    wallCut: createWallSprite(12),
    woodWallTall: createWoodWallSprite(40),
    woodWallCut: createWoodWallSprite(12),
    doorClosed: createDoorSprite(40, false),
    doorCut: createDoorSprite(12, false),
    doorOpen: createDoorSprite(38, true),
    treePine: createPineTreeSprite(),
    treeOak: createOakTreeSprite(),
    treeDead: createDeadTreeSprite(),
    treeCursed: createCursedTreeSprite(),
    stumpEmpty: createStumpSprite(false),
    stumpMushrooms: createStumpSprite(true),
    bushEmpty: createBushSprite(false),
    bushBerries: createBushSprite(true),
    rock: createRockSprite(),
    chest: createChestSprite(),
    campfireBase: createCampfireSprite(false),
    campfireOut: createCampfireSprite(true),
    brazierBase: createBrazierSprite(),
    stakes: createStakesSprite(),
    groundPile: createGroundPileSprite()
  };
  return cachedAtlas;
}
