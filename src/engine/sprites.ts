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

// Agua continua sin degradado por rombo (elimina el efecto de mosaico en cuadrícula)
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

  // Solo algunas variantes llevan ondas sutiles repartidas de forma orgánica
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

  // Cornisa superior con bisel claro para lectura nocturna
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

  // Postes verticales de empalizada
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

function createPineTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(76, 98);
  const sx = 38;
  const sy = 80;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + 3, sy + 2, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f2919';
  ctx.fillRect(sx - 4.5, sy - 24, 9, 25);
  ctx.fillStyle = '#573923';
  ctx.fillRect(sx - 4.5, sy - 24, 3.5, 25);

  const layers = [
    { y: sy - 18, w: 25, h: 26, c1: '#152d1d', c2: '#1f422b' },
    { y: sy - 34, w: 21, h: 25, c1: '#183622', c2: '#254f33' },
    { y: sy - 50, w: 15, h: 24, c1: '#1d4029', c2: '#2d5c3c' }
  ];

  for (const l of layers) {
    ctx.fillStyle = l.c1;
    ctx.beginPath();
    ctx.moveTo(sx, l.y - l.h);
    ctx.lineTo(sx + l.w, l.y);
    ctx.lineTo(sx, l.y + 5);
    ctx.lineTo(sx - l.w, l.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = l.c2;
    ctx.beginPath();
    ctx.moveTo(sx, l.y - l.h);
    ctx.lineTo(sx - l.w, l.y);
    ctx.lineTo(sx, l.y + 5);
    ctx.closePath();
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

function createOakTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(76, 98);
  const sx = 38;
  const sy = 80;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + 3, sy + 2, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#47301e';
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy + 2);
  ctx.lineTo(sx - 4, sy - 26);
  ctx.lineTo(sx + 4, sy - 26);
  ctx.lineTo(sx + 7, sy + 2);
  ctx.closePath();
  ctx.fill();

  const puffs = [
    { x: -11, y: -34, r: 14, c: '#1c3923' },
    { x: 11, y: -33, r: 13, c: '#152c1b' },
    { x: 0, y: -44, r: 16, c: '#23472c' },
    { x: -6, y: -46, r: 11, c: '#2d5736' },
    { x: 6, y: -40, r: 11, c: '#1b3822' }
  ];
  for (const p of puffs) {
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(sx + p.x, sy + p.y, p.r, 0, Math.PI * 2);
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

  // Base de corteza
  ctx.fillStyle = '#472f1d';
  ctx.fillRect(sx - 7, sy - 7, 14, 8);
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corte superior con anillos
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

function createBushSprite(withBerries: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(48, 42);
  const sx = 24;
  const sy = 30;

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 14, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const blobs = [
    { x: -6, y: -7, r: 8, c: '#1b3f23' },
    { x: 6, y: -6, r: 7.5, c: '#14301b' },
    { x: 0, y: -11, r: 9, c: '#24522e' }
  ];
  for (const b of blobs) {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(sx + b.x, sy + b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (withBerries) {
    const berries = [
      [-5, -10],
      [4, -11],
      [0, -6],
      [6, -5],
      [-2, -14]
    ];
    for (const [bx, by] of berries) {
      ctx.fillStyle = '#c92e4b';
      ctx.beginPath();
      ctx.arc(sx + bx, sy + by, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff98aa';
      ctx.fillRect(sx + bx - 0.8, sy + by - 1, 1, 1);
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

  // Anillo de piedras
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

  // Ceniza central
  ctx.fillStyle = out ? '#5a5a64' : '#291c15';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 8, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leños cruzados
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

  // Pedestal oscuro de piedra tallada
  ctx.fillStyle = '#2d2d3a';
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy + 1);
  ctx.lineTo(sx - 5, sy - 11);
  ctx.lineTo(sx + 5, sy - 11);
  ctx.lineTo(sx + 8, sy + 1);
  ctx.closePath();
  ctx.fill();

  // Cuenco con borde en oro pálido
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

    // Punta afilada clara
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

  // Atado de troncos / materiales con brillo dorado discreto
  ctx.fillStyle = '#6f4b2a';
  ctx.fillRect(sx - 8, sy - 3, 14, 4.5);
  ctx.fillStyle = '#865c35';
  ctx.fillRect(sx - 6, sy - 6, 13, 4);
  ctx.fillStyle = '#737786';
  ctx.beginPath();
  ctx.arc(sx + 6, sy, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Pequeño destello para que el jugador note botín en el suelo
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
