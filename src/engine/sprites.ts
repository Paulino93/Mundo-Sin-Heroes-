import { TILE_H, TILE_W } from './vision';

export interface Sprite {
  canvas: HTMLCanvasElement;
  ax: number;
  ay: number;
}

export type RockVariant = 'boulder' | 'flint' | 'iron' | 'obsidian';

export interface SpriteAtlas {
  grass: Sprite[];
  dirt: Sprite[];
  woodFloor: Sprite;
  bridgeDeck: Sprite;
  stoneFloor: Sprite;
  waterShallow: Sprite[];
  waterDeep: Sprite[];
  reeds: Sprite[];
  lilyPad: Sprite[];
  wallTall: Sprite;
  wallCut: Sprite;
  woodWallTall: Sprite;
  woodWallCut: Sprite;
  doorClosed: Sprite;
  doorCut: Sprite;
  doorOpen: Sprite;
  treePine: Sprite;
  treeOak: Sprite;
  treeWillow: Sprite;
  treeBirch: Sprite;
  treeDead: Sprite;
  treeCursed: Sprite;
  stumpEmpty: Sprite;
  stumpMushrooms: Sprite;
  bushEmpty: Sprite;
  bushBerries: Sprite;
  rockBoulder: Sprite;
  rockFlint: Sprite;
  rockIron: Sprite;
  rockObsidian: Sprite;
  chest: Sprite;
  campfireBase: Sprite;
  campfireOut: Sprite;
  brazierBase: Sprite;
  stakes: Sprite;
  groundPile: Sprite;
  marketStallFull: Sprite;
  marketStallEmpty: Sprite;
  well: Sprite;
  oven: Sprite;
  lampPost: Sprite;
  cart: Sprite;
  wheatLush: Sprite;
  wheatDry: Sprite;
  fence: Sprite;
  barrel: Sprite;
}

export function tileHash(tx: number, ty: number): number {
  return Math.abs((Math.imul(tx, 73856093) ^ Math.imul(ty, 19349663)) >>> 0);
}

export function getRockVariant(tx: number, ty: number): RockVariant {
  const m = tileHash(tx, ty) % 100;
  if (m < 38) return 'boulder';
  if (m < 65) return 'flint';
  if (m < 87) return 'iron';
  return 'obsidian';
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
  const hw = TILE_W / 2 + 0.85;
  const hh = TILE_H / 2 + 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}

function drawRedWildflower(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.strokeStyle = 'rgba(42, 74, 44, 0.85)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x, y + 2.5 * scale);
  ctx.lineTo(x + 0.4, y - 0.5 * scale);
  ctx.stroke();

  ctx.fillStyle = '#8c1b2e';
  ctx.beginPath();
  ctx.arc(x, y, 1.8 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c4334b';
  ctx.beginPath();
  ctx.arc(x - 0.6 * scale, y - 0.4 * scale, 1.2 * scale, 0, Math.PI * 2);
  ctx.arc(x + 0.7 * scale, y - 0.2 * scale, 1.15 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8cb82';
  ctx.fillRect(x - 0.4, y - 0.5, 0.9, 0.9);
}

function createGrassTile(variant: number): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);
  const rand = seededRand(100 + variant * 131);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  const bases = [
    '#223324',
    '#263927',
    '#1f2f23',
    '#2a3624',
    '#253726',
    '#233524',
    '#283525',
    '#213224'
  ];
  ctx.fillStyle = bases[variant % bases.length];
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 18; i++) {
    const x = 6 + rand() * 54;
    const y = 4 + rand() * 26;
    const rx = 2.5 + rand() * 4.8;
    const ry = 1.2 + rand() * 2.2;
    const r = rand();
    if (variant === 6 && r < 0.35) {
      ctx.fillStyle = 'rgba(66, 54, 40, 0.34)';
    } else if (variant === 3 && r < 0.45) {
      ctx.fillStyle = 'rgba(84, 78, 46, 0.28)';
    } else {
      ctx.fillStyle = r > 0.5 ? 'rgba(64, 96, 56, 0.27)' : 'rgba(14, 24, 17, 0.32)';
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const bladeCount = variant === 2 ? 20 : 14;
  ctx.lineWidth = 1;
  for (let i = 0; i < bladeCount; i++) {
    const x = 10 + rand() * 46;
    const y = 7 + rand() * 20;
    const len = 2.2 + rand() * 3.2;
    ctx.strokeStyle =
      variant === 3 && rand() > 0.5
        ? 'rgba(138, 128, 78, 0.48)'
        : rand() > 0.35
          ? 'rgba(92, 130, 78, 0.55)'
          : 'rgba(54, 86, 52, 0.52)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3.2, y - len);
    ctx.stroke();
  }

  if (variant === 3 || variant === 6) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(136, 90, 44, 0.52)' : 'rgba(98, 72, 46, 0.5)';
      ctx.beginPath();
      ctx.ellipse(15 + rand() * 36, 9 + rand() * 16, 1.9, 0.9, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (variant === 4) {
    drawRedWildflower(ctx, 24, 15, 0.95);
    drawRedWildflower(ctx, 38, 19, 0.85);
    drawRedWildflower(ctx, 31, 11, 0.78);
  } else if (variant === 5) {
    drawRedWildflower(ctx, 28, 17, 1.0);
    drawRedWildflower(ctx, 33, 15, 0.88);
    drawRedWildflower(ctx, 24, 20, 0.82);
    drawRedWildflower(ctx, 41, 14, 0.85);
  } else if (variant === 7) {
    ctx.fillStyle = 'rgba(222, 212, 176, 0.55)';
    ctx.fillRect(22, 16, 1.8, 1.8);
    ctx.fillRect(36, 12, 1.6, 1.6);
    ctx.fillRect(42, 19, 1.7, 1.7);
    drawRedWildflower(ctx, 30, 21, 0.82);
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
  const rand = seededRand(400 + variant * 89);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  const bases = ['#443629', '#3e3125', '#483a2c', '#403427', '#33281f', '#3a2f24'];
  ctx.fillStyle = bases[variant % bases.length];
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 14; i++) {
    const x = 8 + rand() * 50;
    const y = 5 + rand() * 24;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(98, 80, 60, 0.28)' : 'rgba(24, 17, 12, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + rand() * 5, 1.4 + rand() * 2.3, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const pebbleCount = variant === 2 ? 26 : 16;
  for (let i = 0; i < pebbleCount; i++) {
    const x = 9 + rand() * 48;
    const y = 6 + rand() * 22;
    const r = 0.8 + rand() * 1.5;
    ctx.fillStyle =
      variant === 2 && rand() > 0.55
        ? 'rgba(138, 132, 122, 0.45)'
        : rand() > 0.5
          ? 'rgba(116, 96, 74, 0.4)'
          : 'rgba(28, 20, 14, 0.46)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.35, r * 0.78, rand(), 0, Math.PI * 2);
    ctx.fill();
  }

  if (variant === 3) {
    ctx.strokeStyle = 'rgba(76, 108, 64, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const gx = 16 + rand() * 34;
      const gy = 10 + rand() * 15;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (rand() - 0.5) * 2.5, gy - 2.6);
      ctx.stroke();
    }
  } else if (variant === 4) {
    ctx.fillStyle = 'rgba(84, 110, 124, 0.16)';
    ctx.beginPath();
    ctx.ellipse(30, 17, 9, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 5) {
    ctx.fillStyle = 'rgba(128, 84, 42, 0.48)';
    ctx.fillRect(23, 14, 2.2, 1.3);
    ctx.fillRect(39, 19, 2.0, 1.2);
    ctx.fillStyle = 'rgba(54, 82, 48, 0.38)';
    ctx.beginPath();
    ctx.ellipse(34, 12, 4, 2, 0, 0, Math.PI * 2);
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

function createBridgeDeckSprite(): Sprite {
  const w = 68;
  const h = 42;
  const cx = 34;
  const cy = 18;
  const { canvas, ctx } = makeCanvas(w, h);
  const rand = seededRand(777);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = '#281b12';
  ctx.fillRect(0, 0, w, h);

  const plankColors = ['#664930', '#5a3f28', '#6f5035', '#523923', '#61452d'];
  for (let i = -4; i <= 4; i++) {
    const off = i * 7.4;
    ctx.fillStyle = plankColors[(i + 8) % plankColors.length];
    ctx.beginPath();
    ctx.moveTo(cx - 36, cy + off - 18);
    ctx.lineTo(cx + 36, cy + off + 18);
    ctx.lineTo(cx + 36, cy + off + 24);
    ctx.lineTo(cx - 36, cy + off - 12);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(178, 142, 104, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 35, cy + off - 17);
    ctx.lineTo(cx + 35, cy + off + 18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(18, 11, 7, 0.78)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - 35, cy + off - 12);
    ctx.lineTo(cx + 35, cy + off + 23);
    ctx.stroke();
  }

  ctx.fillStyle = '#1b1715';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(14 + rand() * 40, 8 + rand() * 20, 1.7, 1.7);
  }
  ctx.fillStyle = 'rgba(54, 84, 52, 0.3)';
  ctx.beginPath();
  ctx.ellipse(22, 13, 5, 2, 0.4, 0, Math.PI * 2);
  ctx.ellipse(46, 22, 4, 1.8, -0.3, 0, Math.PI * 2);
  ctx.fill();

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

function createWaterTile(variant: number, deep: boolean): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  ctx.fillStyle = deep ? '#0e2234' : '#163448';
  ctx.fillRect(0, 0, w, h);

  if (variant === 0) {
    ctx.strokeStyle = deep ? 'rgba(116, 174, 212, 0.16)' : 'rgba(152, 206, 232, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(19, 15);
    ctx.quadraticCurveTo(28, 13.5, 37, 15);
    ctx.stroke();
  } else if (variant === 1) {
    ctx.strokeStyle = deep ? 'rgba(116, 174, 212, 0.14)' : 'rgba(152, 206, 232, 0.18)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(28, 20);
    ctx.quadraticCurveTo(37, 18.8, 45, 20);
    ctx.stroke();
  } else if (variant === 2) {
    ctx.strokeStyle = 'rgba(202, 232, 248, 0.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 17);
    ctx.lineTo(35, 17);
    ctx.stroke();
  }

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createReedsSprite(variant: number): Sprite {
  const { canvas, ctx } = makeCanvas(34, 38);
  const sx = 17;
  const sy = 30;
  const rand = seededRand(variant === 0 ? 501 : 509);

  ctx.strokeStyle = 'rgba(156, 206, 232, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 9, 3.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  const stalks = variant === 0 ? [-6, -2, 1, 5, 8] : [-7, -3, 0, 4];
  for (let i = 0; i < stalks.length; i++) {
    const ox = stalks[i];
    const h = 15 + rand() * 11;
    const lean = (rand() - 0.5) * 6;
    ctx.strokeStyle = i % 2 === 0 ? '#24472c' : '#355e39';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + ox, sy);
    ctx.quadraticCurveTo(sx + ox + lean * 0.4, sy - h * 0.55, sx + ox + lean, sy - h);
    ctx.stroke();

    if (i === 1 || i === 3) {
      ctx.strokeStyle = '#5c3c24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx + ox + lean * 0.8, sy - h * 0.72);
      ctx.lineTo(sx + ox + lean * 0.96, sy - h * 0.94);
      ctx.stroke();
    }
  }

  return { canvas, ax: sx, ay: sy };
}

function createLilyPadSprite(withBloom: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(30, 20);
  const sx = 15;
  const sy = 10;

  ctx.fillStyle = 'rgba(6, 15, 24, 0.4)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 1.5, 8.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#255033';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.ellipse(sx, sy, 8, 4, 0, 0.35, Math.PI * 2 - 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#386e46';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx - 5, sy - 1);
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx - 2, sy + 2.5);
  ctx.stroke();

  if (withBloom) {
    ctx.fillStyle = '#c4526b';
    ctx.beginPath();
    ctx.arc(sx - 1.5, sy - 1.2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7dce2';
    ctx.beginPath();
    ctx.arc(sx - 1.5, sy - 1.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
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

/* ==================== ÁRBOLES ==================== */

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

function createPineTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(86, 112);
  const sx = 43;
  const sy = 92;
  const rand = seededRand(811);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 24, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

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

  const tiers = [
    { y: sy - 19, span: 27, h: 24 },
    { y: sy - 36, span: 23, h: 24 },
    { y: sy - 53, span: 18, h: 23 },
    { y: sy - 69, span: 12, h: 20 }
  ];

  for (const t of tiers) {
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

  ctx.strokeStyle = '#1b3b27';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 86);
  ctx.lineTo(sx + 1.5, sy - 96);
  ctx.stroke();

  return { canvas, ax: sx, ay: sy };
}

function createOakTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;
  const rand = seededRand(923);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 27, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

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

  drawLeafCluster(ctx, sx + 2, sy - 46, 26, 19, 44, ['#0f2116', '#142b1c'], rand);
  drawLeafCluster(ctx, sx - 13, sy - 46, 14, 12, 28, ['#193622', '#20442b', '#142c1c'], rand);
  drawLeafCluster(ctx, sx + 14, sy - 44, 13, 11, 24, ['#13291a', '#1b3823'], rand);
  drawLeafCluster(ctx, sx - 2, sy - 58, 17, 13, 34, ['#1f4229', '#295434', '#33643d'], rand);
  drawLeafCluster(ctx, sx - 9, sy - 61, 11, 8, 18, ['#2f5c39', '#3d6e45', '#4c7b4d'], rand);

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

function createWillowTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(98, 112);
  const sx = 49;
  const sy = 92;
  const rand = seededRand(1207);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 31, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2b241f';
  ctx.beginPath();
  ctx.moveTo(sx - 13, sy + 3);
  ctx.quadraticCurveTo(sx - 7, sy - 6, sx - 8, sy - 27);
  ctx.quadraticCurveTo(sx - 6, sy - 42, sx - 2, sy - 50);
  ctx.lineTo(sx + 7, sy - 48);
  ctx.quadraticCurveTo(sx + 4, sy - 30, sx + 7, sy - 6);
  ctx.lineTo(sx + 13, sy + 2);
  ctx.lineTo(sx + 4, sy + 1);
  ctx.lineTo(sx - 1, sy + 4);
  ctx.lineTo(sx - 5, sy + 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#453b32';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sx - 5, sy - 38);
  ctx.quadraticCurveTo(sx - 6, sy - 18, sx - 8, sy - 1);
  ctx.stroke();

  const backVines = [-28, -22, -16, -9, 10, 17, 23, 28];
  for (const vx of backVines) {
    const topY = sy - 56 + Math.abs(vx) * 0.42;
    const len = 34 + rand() * 20;
    ctx.strokeStyle = '#11241d';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + vx * 0.72, topY - 4);
    ctx.quadraticCurveTo(sx + vx, topY + len * 0.45, sx + vx + (vx < 0 ? -2 : 2), topY + len);
    ctx.stroke();
  }

  drawLeafCluster(ctx, sx, sy - 58, 28, 15, 42, ['#142c24', '#1b3b30', '#10231d'], rand);
  drawLeafCluster(ctx, sx - 6, sy - 63, 20, 11, 28, ['#234a3c', '#2e5d4c', '#3c6e5b'], rand);

  const frontVines = [-31, -25, -19, -13, -6, 1, 8, 15, 21, 27, 31];
  const vinePalette = ['#1d3d31', '#274f40', '#336351', '#457563'];
  for (const vx of frontVines) {
    const topY = sy - 58 + Math.abs(vx) * 0.38;
    const len = 30 + (1 - Math.abs(vx) / 36) * 24 + rand() * 8;
    const sway = vx < 0 ? -2.5 : 2.5;
    ctx.strokeStyle = vinePalette[Math.floor(rand() * vinePalette.length)];
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(sx + vx * 0.78, topY);
    ctx.quadraticCurveTo(sx + vx + sway * 0.4, topY + len * 0.5, sx + vx + sway, topY + len);
    ctx.stroke();

    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6;
      const ly = topY + len * t;
      const lx = sx + vx * (0.78 + 0.22 * t) + sway * t;
      ctx.fillStyle = vinePalette[Math.floor(rand() * vinePalette.length)];
      ctx.beginPath();
      ctx.ellipse(lx + (k % 2 === 0 ? -1.4 : 1.4), ly, 1.5, 3.1, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLeafCluster(ctx, sx - 9, sy - 68, 12, 5.5, 14, ['#4d7f6c', '#639481'], rand);

  return { canvas, ax: sx, ay: sy };
}

function createBirchTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 114);
  const sx = 46;
  const sy = 94;
  const rand = seededRand(1453);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 23, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const fallen = [
    [-14, 2], [-8, 5], [11, 3], [16, 0], [-3, 6], [5, -2]
  ];
  for (const [fx, fy] of fallen) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(166, 102, 42, 0.7)' : 'rgba(126, 62, 28, 0.65)';
    ctx.beginPath();
    ctx.ellipse(sx + fx, sy + fy, 2.2, 1.1, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawBirchTrunk = (
    x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, wBase: number
  ) => {
    ctx.strokeStyle = '#7e818a';
    ctx.lineWidth = wBase;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#c8cbd2';
    ctx.lineWidth = wBase * 0.55;
    ctx.beginPath();
    ctx.moveTo(x0 - wBase * 0.2, y0);
    ctx.quadraticCurveTo(x1 - wBase * 0.2, y1, x2 - wBase * 0.15, y2);
    ctx.stroke();

    ctx.strokeStyle = '#1f1d24';
    ctx.lineWidth = 1.2;
    for (let t = 0.14; t <= 0.86; t += 0.14) {
      const mx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
      const my = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
      ctx.beginPath();
      ctx.moveTo(mx - wBase * 0.42, my);
      ctx.lineTo(mx + wBase * 0.35, my + 0.6);
      ctx.stroke();
    }
  };

  drawBirchTrunk(sx - 2, sy + 2, sx - 6, sy - 24, sx - 9, sy - 54, 6.2);
  drawBirchTrunk(sx + 3, sy + 2, sx + 7, sy - 22, sx + 12, sy - 48, 4.4);

  ctx.strokeStyle = '#9b9ea8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx - 7, sy - 38);
  ctx.lineTo(sx - 20, sy - 52);
  ctx.moveTo(sx - 8, sy - 48);
  ctx.lineTo(sx + 2, sy - 66);
  ctx.moveTo(sx + 10, sy - 38);
  ctx.lineTo(sx + 22, sy - 52);
  ctx.stroke();

  drawLeafCluster(ctx, sx, sy - 56, 24, 15, 34, ['#3d2113', '#542d16', '#6b3b1b'], rand);
  drawLeafCluster(ctx, sx - 13, sy - 54, 13, 11, 22, ['#6e3c19', '#8c5122', '#522c14'], rand);
  drawLeafCluster(ctx, sx + 13, sy - 51, 12, 10, 20, ['#5c3216', '#7d461d'], rand);
  drawLeafCluster(ctx, sx - 3, sy - 69, 17, 12, 30, ['#8f5523', '#b0702e', '#c99344'], rand);
  drawLeafCluster(ctx, sx - 8, sy - 73, 11, 7, 16, ['#c28b3d', '#dec074'], rand);

  return { canvas, ax: sx, ay: sy };
}

function createDeadTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(sx + 2, sy + 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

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

  drawBranch([[-2, -34], [-14, -48], [-25, -52], [-31, -63]], 4.2, '#282224');
  drawBranch([[-14, -48], [-18, -66], [-13, -76]], 2.5, '#30292c');
  drawBranch([[-25, -52], [-32, -46]], 1.8, '#30292c');
  drawBranch([[0, -37], [-3, -55], [4, -72], [0, -86]], 4.0, '#2a2427');
  drawBranch([[4, -72], [14, -82], [18, -78]], 2.0, '#362f33');
  drawBranch([[-3, -55], [-10, -70]], 2.0, '#332c30');
  drawBranch([[2, -33], [15, -45], [26, -42], [32, -52]], 3.8, '#252022');
  drawBranch([[15, -45], [21, -61], [28, -68]], 2.2, '#2f292c');
  drawBranch([[26, -42], [29, -32]], 1.6, '#2f292c');
  drawBranch([[-3, -8], [-5, -24], [-2, -36], [-13, -48]], 1.2, 'rgba(136, 128, 124, 0.45)');
  drawBranch([[-1, -38], [-3, -55], [3, -71]], 1.0, 'rgba(136, 128, 124, 0.38)');

  ctx.strokeStyle = 'rgba(116, 128, 112, 0.48)';
  ctx.lineWidth = 1.2;
  const moss = [
    [-22, -51, 9], [-16, -49, 12], [18, -44, 11], [25, -41, 8], [10, -77, 7]
  ];
  for (const [mx, my, len] of moss) {
    ctx.beginPath();
    ctx.moveTo(sx + mx, sy + my);
    ctx.quadraticCurveTo(sx + mx + 1.5, sy + my + len * 0.5, sx + mx - 1, sy + my + len);
    ctx.stroke();
  }

  return { canvas, ax: sx, ay: sy };
}

function createCursedTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(92, 112);
  const sx = 46;
  const sy = 92;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 23, 10, 0, 0, Math.PI * 2);
  ctx.fill();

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
  drawLimb([[-7, -10], [-9, -28], [-5, -42], [-16, -55]], 1.1, 'rgba(128, 114, 146, 0.42)');

  ctx.fillStyle = '#2c192b';
  const withered = [[-28, -50], [-16, -80], [16, -79], [30, -45], [-4, -75]];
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

function createBushSprite(withBerries: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(56, 46);
  const sx = 28;
  const sy = 33;
  const rand = seededRand(withBerries ? 613 : 617);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 16, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#36261d';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const twigs = [
    [-2, 0, -15, -9], [1, 0, 15, -8], [0, -1, -9, -18],
    [2, -1, 10, -17], [-4, 1, -17, -2], [5, 1, 17, -3]
  ];
  for (const [x1, y1, x2, y2] of twigs) {
    ctx.beginPath();
    ctx.moveTo(sx + x1, sy + y1);
    ctx.quadraticCurveTo(sx + (x1 + x2) * 0.5, sy + (y1 + y2) * 0.5 - 3, sx + x2, sy + y2);
    ctx.stroke();
  }

  drawLeafCluster(ctx, sx, sy - 8, 15, 8.5, 24, ['#0f2516', '#15311e'], rand);
  drawLeafCluster(ctx, sx - 2, sy - 10, 13, 8, 22, ['#1c3e26', '#244d30', '#183520'], rand);
  drawLeafCluster(ctx, sx - 3, sy - 13, 9.5, 5.5, 14, ['#2d5b37', '#3a6b42', '#4c7349'], rand);

  ctx.fillStyle = 'rgba(134, 108, 66, 0.55)';
  ctx.fillRect(sx + 8, sy - 10, 2.2, 1.5);
  ctx.fillRect(sx - 10, sy - 7, 2, 1.5);

  if (withBerries) {
    const clusters: [number, number][] = [[-8, -9], [1, -14], [8, -8], [-2, -5]];
    for (const [cx, cy] of clusters) {
      ctx.strokeStyle = '#2d1c19';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + cx, sy + cy - 3);
      ctx.lineTo(sx + cx, sy + cy);
      ctx.stroke();

      const berries: [number, number, number][] = [[-1.8, 0.4, 2.0], [1.8, 0.2, 1.9], [0, 2.3, 2.1]];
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

/* ==================== ROCAS Y MINERALES ==================== */

function fillPoly(ctx: CanvasRenderingContext2D, sx: number, sy: number, pts: [number, number][], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(sx + pts[0][0], sy + pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(sx + pts[i][0], sy + pts[i][1]);
  }
  ctx.closePath();
  ctx.fill();
}

function createBoulderSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(64, 52);
  const sx = 32;
  const sy = 36;
  const rand = seededRand(2101);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  fillPoly(ctx, sx, sy, [[-20, 1], [-17, -11], [-9, -15], [-2, -6], [-6, 4]], '#31343e');
  fillPoly(ctx, sx, sy, [[-17, -11], [-9, -15], [-5, -8], [-12, -5]], '#4d5261');
  fillPoly(ctx, sx, sy, [[-13, 3], [-10, -14], [-1, -22], [11, -17], [17, -4], [13, 6], [-2, 8]], '#383b46');
  fillPoly(ctx, sx, sy, [[-13, 3], [-10, -14], [-1, -22], [2, -9], [-2, 8]], '#4d5160');
  fillPoly(ctx, sx, sy, [[-10, -14], [-1, -22], [11, -17], [5, -10], [-4, -9]], '#6e7487');
  fillPoly(ctx, sx, sy, [[2, -9], [11, -17], [17, -4], [13, 6], [-2, 8]], '#2a2d36');

  for (let i = 0; i < 20; i++) {
    const px = sx - 10 + rand() * 22;
    const py = sy - 16 + rand() * 20;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(170, 178, 198, 0.16)' : 'rgba(16, 18, 24, 0.28)';
    ctx.fillRect(px, py, 1.8, 1.4);
  }

  ctx.strokeStyle = '#181a22';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx - 1, sy - 20);
  ctx.lineTo(sx + 2, sy - 10);
  ctx.lineTo(sx - 2, sy - 1);
  ctx.moveTo(sx + 2, sy - 10);
  ctx.lineTo(sx + 10, sy - 6);
  ctx.stroke();

  drawLeafCluster(ctx, sx - 5, sy - 13, 7, 4, 14, ['#214526', '#2e5c33', '#3f7342'], rand);
  fillPoly(ctx, sx, sy, [[14, 4], [18, 1], [21, 5], [16, 7]], '#4c505e');
  fillPoly(ctx, sx, sy, [[-17, 5], [-13, 3], [-11, 7], [-16, 8]], '#3e424e');

  return { canvas, ax: sx, ay: sy };
}

function createFlintRockSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(64, 52);
  const sx = 32;
  const sy = 36;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 21, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  fillPoly(ctx, sx, sy, [[-17, 2], [-12, -16], [-2, -23], [6, -15], [2, 5], [-10, 6]], '#2c2f3a');
  fillPoly(ctx, sx, sy, [[-12, -16], [-2, -23], [1, -13], [-8, -6]], '#4a4f61');
  fillPoly(ctx, sx, sy, [[-2, 5], [2, -14], [12, -20], [19, -5], [13, 6]], '#242731');
  fillPoly(ctx, sx, sy, [[2, -14], [12, -20], [14, -10], [4, -5]], '#414657');
  fillPoly(ctx, sx, sy, [[-9, -6], [-3, -15], [3, -11], [-1, -2]], '#171922');
  fillPoly(ctx, sx, sy, [[5, -8], [12, -13], [15, -5], [8, -1]], '#14161e');

  ctx.strokeStyle = '#cfd6e3';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy - 16);
  ctx.lineTo(sx - 2, sy - 23);
  ctx.lineTo(sx + 1, sy - 16);
  ctx.moveTo(sx + 5, sy - 15);
  ctx.lineTo(sx + 12, sy - 20);
  ctx.lineTo(sx + 15, sy - 12);
  ctx.stroke();

  fillPoly(ctx, sx, sy, [[-16, 6], [-11, 3], [-8, 7]], '#7b8294');
  fillPoly(ctx, sx, sy, [[13, 7], [18, 4], [20, 8]], '#5b6172');

  return { canvas, ax: sx, ay: sy };
}

function createIronVeinSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(64, 52);
  const sx = 32;
  const sy = 36;
  const rand = seededRand(2309);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
  ctx.beginPath();
  ctx.ellipse(sx + 1, sy + 2, 22, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  fillPoly(ctx, sx, sy, [[-16, 3], [-13, -12], [-4, -22], [9, -20], [18, -6], [14, 6], [-3, 8]], '#2e2b33');
  fillPoly(ctx, sx, sy, [[-13, -12], [-4, -22], [3, -11], [-6, -2]], '#46414c');
  fillPoly(ctx, sx, sy, [[-4, -22], [9, -20], [11, -11], [2, -10]], '#59525e');

  fillPoly(ctx, sx, sy, [[-11, -5], [-4, -17], [1, -14], [-3, -4], [-8, 1]], '#7c3c22');
  fillPoly(ctx, sx, sy, [[-9, -6], [-4, -16], [-1, -13], [-5, -5]], '#b05b32');
  fillPoly(ctx, sx, sy, [[3, -12], [11, -16], [14, -7], [7, -2], [2, -6]], '#6b321b');
  fillPoly(ctx, sx, sy, [[5, -11], [11, -14], [12, -8], [7, -6]], '#9e502a');
  fillPoly(ctx, sx, sy, [[-3, 3], [4, -4], [9, 1], [3, 6]], '#874224');

  const glints: [number, number][] = [[-4, -14], [-6, -8], [9, -12], [11, -8], [4, 0]];
  for (const [gx, gy] of glints) {
    ctx.fillStyle = '#c2ccd9';
    ctx.beginPath();
    ctx.ellipse(sx + gx, sy + gy, 2.2, 1.1, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2caa0';
    ctx.fillRect(sx + gx - 0.5, sy + gy - 0.5, 1.2, 1.2);
  }

  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(168, 86, 46, 0.55)' : 'rgba(92, 46, 26, 0.55)';
    ctx.fillRect(sx - 14 + rand() * 28, sy + 1 + rand() * 6, 2, 1.4);
  }

  return { canvas, ax: sx, ay: sy };
}

function createObsidianSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(64, 58);
  const sx = 32;
  const sy = 42;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 21, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  fillPoly(ctx, sx, sy, [[-17, 2], [-10, -8], [10, -7], [17, 2], [9, 7], [-10, 7]], '#1c1926');
  fillPoly(ctx, sx, sy, [[-13, 1], [-18, -19], [-8, -13], [-5, 3]], '#0b0912');
  fillPoly(ctx, sx, sy, [[-18, -19], [-11, -11], [-13, 1]], '#241d38');
  fillPoly(ctx, sx, sy, [[5, 3], [8, -14], [18, -22], [14, 1]], '#0b0912');
  fillPoly(ctx, sx, sy, [[8, -14], [18, -22], [11, -5], [5, 3]], '#1f1833');
  fillPoly(ctx, sx, sy, [[-7, 4], [-5, -18], [0, -33], [7, -16], [6, 5]], '#08060e');
  fillPoly(ctx, sx, sy, [[-7, 4], [-5, -18], [0, -33], [1, -11], [-1, 5]], '#1d1630');
  fillPoly(ctx, sx, sy, [[-5, -18], [0, -33], [2, -19], [-2, -13]], '#3a2d5c');

  ctx.strokeStyle = 'rgba(214, 196, 255, 0.85)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(sx - 5, sy - 18);
  ctx.lineTo(sx, sy - 33);
  ctx.lineTo(sx + 1, sy - 11);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(146, 198, 232, 0.65)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy - 19);
  ctx.lineTo(sx - 11, sy - 11);
  ctx.moveTo(sx + 18, sy - 22);
  ctx.lineTo(sx + 11, sy - 10);
  ctx.stroke();

  fillPoly(ctx, sx, sy, [[-12, 6], [-9, -1], [-6, 6]], '#261e3d');
  fillPoly(ctx, sx, sy, [[8, 6], [12, -2], [15, 5]], '#1c152e');

  return { canvas, ax: sx, ay: sy };
}

/* ==================== MOBILIARIO URBANO Y COMERCIO FÍSICO (v0.6a) ==================== */

// 1. Puesto de mercado con toldo de lona medieval (lleno vs vacío en hambruna)
function createMarketStallSprite(stocked: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(76, 76);
  const sx = 38;
  const sy = 56;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mostrador de madera
  fillPoly(ctx, sx, sy, [[-21, 0], [0, 10], [0, -2], [-21, -12]], '#5c3c22');
  fillPoly(ctx, sx, sy, [[21, 0], [0, 10], [0, -2], [21, -12]], '#452c18');
  fillPoly(ctx, sx, sy, [[0, -22], [21, -12], [0, -2], [-21, -12]], '#7a5230');

  // Mercancía visible sobre el mostrador si no hay escasez extrema
  if (stocked) {
    // Sacos de harina / grano
    ctx.fillStyle = '#b59d74';
    ctx.beginPath();
    ctx.ellipse(sx - 7, sy - 11, 5, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - 2, sy - 8, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Panes / frutos y frascos
    ctx.fillStyle = '#c97e38';
    ctx.beginPath();
    ctx.ellipse(sx + 6, sy - 12, 4.2, 2.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9e2642';
    ctx.fillRect(sx + 9, sy - 13, 4, 4);
    ctx.fillStyle = '#e6cf95';
    ctx.fillRect(sx + 3, sy - 16, 3, 4);
  } else {
    // Mostrador casi desierto con una caja vacía
    ctx.strokeStyle = '#362213';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sx - 8, sy - 14, 7, 5);
  }

  // 4 postes de madera sosteniendo el toldo
  const posts: [number, number][] = [[-19, -11], [19, -11], [0, -20], [0, -2]];
  ctx.strokeStyle = '#332013';
  ctx.lineWidth = 2.6;
  for (const [px, py] of posts) {
    ctx.beginPath();
    ctx.moveTo(sx + px, sy + py);
    ctx.lineTo(sx + px, sy + py - 24);
    ctx.stroke();
  }

  // Toldo inclinado con franjas borgoña y pergamino envejecido
  const awningTop = -44;
  fillPoly(
    ctx,
    sx,
    sy,
    [[0, awningTop], [24, awningTop + 12], [0, awningTop + 24], [-24, awningTop + 12]],
    stocked ? '#6e1d30' : '#4a3d3b'
  );

  // Franjas claras sobre el toldo
  ctx.strokeStyle = stocked ? 'rgba(232, 212, 168, 0.65)' : 'rgba(164, 152, 138, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + awningTop + 6);
  ctx.lineTo(sx + 12, sy + awningTop + 18);
  ctx.moveTo(sx - 4, sy + awningTop + 2);
  ctx.lineTo(sx + 20, sy + awningTop + 14);
  ctx.stroke();

  // Faldón frontal con borde dorado sutil
  fillPoly(
    ctx,
    sx,
    sy,
    [[-24, awningTop + 12], [0, awningTop + 24], [0, awningTop + 29], [-24, awningTop + 17]],
    stocked ? '#4f1221' : '#332a29'
  );
  fillPoly(
    ctx,
    sx,
    sy,
    [[24, awningTop + 12], [0, awningTop + 24], [0, awningTop + 29], [24, awningTop + 17]],
    stocked ? '#3b0d19' : '#261f1e'
  );

  return { canvas, ax: sx, ay: sy };
}

// 2. Pozo de piedra medieval con tejadillo
function createWellSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(64, 72);
  const sx = 32;
  const sy = 52;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 19, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base cilíndrica de piedra
  ctx.fillStyle = '#474a57';
  ctx.beginPath();
  ctx.ellipse(sx, sy, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(sx - 15, sy - 11, 30, 11);

  // Brocal superior y agua oscura dentro
  ctx.fillStyle = '#686d7d';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 11, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c1e2e';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 11, 10, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Postes y rodillo de cuerda
  ctx.strokeStyle = '#47301c';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(sx - 11, sy - 10);
  ctx.lineTo(sx - 11, sy - 33);
  ctx.moveTo(sx + 11, sy - 10);
  ctx.lineTo(sx + 11, sy - 33);
  ctx.stroke();

  ctx.strokeStyle = '#9c8662';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sx - 11, sy - 24);
  ctx.lineTo(sx + 11, sy - 24);
  ctx.moveTo(sx, sy - 24);
  ctx.lineTo(sx, sy - 12);
  ctx.stroke();

  // Tejadillo a dos aguas
  fillPoly(ctx, sx, sy, [[-17, -29], [0, -44], [17, -29], [0, -26]], '#5c3c24');
  fillPoly(ctx, sx, sy, [[-17, -29], [0, -44], [0, -26]], '#734b2d');

  return { canvas, ax: sx, ay: sy };
}

// 3. Horno de pan / forja de piedra con boca encendida
function createOvenSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(62, 66);
  const sx = 31;
  const sy = 48;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 19, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal cuadrado de piedra
  fillPoly(ctx, sx, sy, [[-16, 0], [0, 8], [0, -6], [-16, -14]], '#48454d');
  fillPoly(ctx, sx, sy, [[16, 0], [0, 8], [0, -6], [16, -14]], '#34323a');

  // Cúpula del horno en arcilla/piedra
  ctx.fillStyle = '#5c524a';
  ctx.beginPath();
  ctx.arc(sx, sy - 12, 15, Math.PI, Math.PI * 2);
  ctx.lineTo(sx + 15, sy - 6);
  ctx.lineTo(sx, sy + 1);
  ctx.lineTo(sx - 15, sy - 6);
  ctx.closePath();
  ctx.fill();

  // Chimenea trasera
  ctx.fillStyle = '#3d3940';
  ctx.fillRect(sx - 4, sy - 38, 8, 16);
  ctx.fillStyle = '#59535c';
  ctx.fillRect(sx - 5, sy - 39, 10, 3);

  // Boca arqueada con brasas encendidas
  ctx.fillStyle = '#1b0f0a';
  ctx.beginPath();
  ctx.arc(sx - 4, sy - 8, 5, Math.PI, Math.PI * 2);
  ctx.lineTo(sx + 1, sy - 2);
  ctx.lineTo(sx - 9, sy - 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f28b30';
  ctx.beginPath();
  ctx.ellipse(sx - 4, sy - 5, 3.6, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe28a';
  ctx.beginPath();
  ctx.ellipse(sx - 4, sy - 5, 2, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  return { canvas, ax: sx, ay: sy };
}

// 4. Farol de poste medieval (la luz se dibuja dinámicamente en renderer)
function createLampPostSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(34, 62);
  const sx = 17;
  const sy = 50;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base de piedra y poste de hierro
  ctx.fillStyle = '#474a57';
  ctx.fillRect(sx - 3.5, sy - 5, 7, 6);

  ctx.strokeStyle = '#24252e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 4);
  ctx.lineTo(sx, sy - 40);
  ctx.lineTo(sx + 7, sy - 40);
  ctx.stroke();

  // Jaula del farol colgante
  ctx.fillStyle = '#2a2630';
  ctx.fillRect(sx + 4, sy - 39, 6, 8);
  ctx.fillStyle = '#f2ce7c';
  ctx.fillRect(sx + 5.2, sy - 37.5, 3.6, 5);

  return { canvas, ax: sx, ay: sy };
}

// 5. Carreta mercante estacionada
function createCartSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(76, 62);
  const sx = 38;
  const sy = 44;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 3, 25, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Caja de madera de la carreta
  fillPoly(ctx, sx, sy, [[-20, -2], [4, 10], [4, 0], [-20, -12]], '#5e3d22');
  fillPoly(ctx, sx, sy, [[20, -4], [4, 10], [4, 0], [20, -14]], '#472d18');

  // Toldo arqueado de lona envejecida
  fillPoly(ctx, sx, sy, [[-19, -12], [-14, -29], [14, -27], [19, -14], [4, -1]], '#877861');
  fillPoly(ctx, sx, sy, [[-14, -29], [14, -27], [10, -15], [-16, -17]], '#a6967c');

  // Costillas del toldo
  ctx.strokeStyle = 'rgba(42, 30, 20, 0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy - 28);
  ctx.lineTo(sx - 2, sy - 5);
  ctx.moveTo(sx + 6, sy - 27);
  ctx.lineTo(sx + 10, sy - 10);
  ctx.stroke();

  // Ruedas de radios de madera
  const wheels: [number, number][] = [[-8, 3], [11, 2]];
  for (const [wx, wy] of wheels) {
    ctx.fillStyle = '#24170e';
    ctx.beginPath();
    ctx.ellipse(sx + wx, sy + wy, 6.5, 7.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a5534';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#c4ae82';
    ctx.beginPath();
    ctx.arc(sx + wx, sy + wy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

// 6. Cultivos de trigo (dorados vs secos en hambruna)
function createWheatSprite(dry: boolean): Sprite {
  const { canvas, ctx } = makeCanvas(56, 36);
  const sx = 28;
  const sy = 22;
  const rand = seededRand(dry ? 311 : 313);

  for (let i = 0; i < 22; i++) {
    const ox = -18 + rand() * 36;
    const oy = -7 + rand() * 14;
    const h = dry ? 6 + rand() * 5 : 10 + rand() * 7;
    const sway = (rand() - 0.5) * 4;
    ctx.strokeStyle = dry ? '#574e3d' : i % 2 === 0 ? '#786c34' : '#9c863e';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(sx + ox, sy + oy);
    ctx.lineTo(sx + ox + sway, sy + oy - h);
    ctx.stroke();

    // Espiga superior
    ctx.fillStyle = dry ? '#736854' : i % 3 === 0 ? '#e3c76b' : '#c7a44a';
    ctx.beginPath();
    ctx.ellipse(sx + ox + sway, sy + oy - h, 1.4, 2.8, sway * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, ax: sx, ay: sy };
}

// 7. Cerca de madera rústica
function createFenceSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(56, 36);
  const sx = 28;
  const sy = 22;

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5c3e24';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sx - 16, sy - 6);
  ctx.lineTo(sx + 16, sy - 6);
  ctx.moveTo(sx - 16, sy - 12);
  ctx.lineTo(sx + 16, sy - 12);
  ctx.stroke();

  const posts = [-14, 0, 14];
  for (const px of posts) {
    ctx.fillStyle = '#472e19';
    ctx.fillRect(sx + px - 2, sy - 16, 4, 17);
    ctx.fillStyle = '#7a5534';
    ctx.fillRect(sx + px - 2, sy - 16, 2, 17);
  }

  return { canvas, ax: sx, ay: sy };
}

// 8. Barriles y sacos comerciales
function createBarrelSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(48, 40);
  const sx = 24;
  const sy = 28;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawBarrel = (bx: number, by: number) => {
    ctx.fillStyle = '#5c3b20';
    ctx.beginPath();
    ctx.ellipse(bx, by, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bx - 6, by - 11, 12, 11);
    ctx.fillStyle = '#78502e';
    ctx.beginPath();
    ctx.ellipse(bx, by - 11, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#23242b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by - 7);
    ctx.lineTo(bx + 6, by - 7);
    ctx.moveTo(bx - 6, by - 3);
    ctx.lineTo(bx + 6, by - 3);
    ctx.stroke();
  };

  drawBarrel(sx - 5, sy - 2);
  drawBarrel(sx + 6, sy);

  // Saco de lino recargado
  ctx.fillStyle = '#9e8b6a';
  ctx.beginPath();
  ctx.ellipse(sx - 1, sy + 2, 5.2, 4.2, 0.2, 0, Math.PI * 2);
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
    [-11, 0], [-8, -5], [0, -7], [8, -5], [11, 0], [7, 5], [0, 6], [-7, 5]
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
    [-10, 1, -15, -13], [-3, 3, -5, -14], [4, 2, 8, -14], [10, 0, 15, -12], [0, -2, 0, -16]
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
    grass: [
      createGrassTile(0), createGrassTile(1), createGrassTile(2), createGrassTile(3),
      createGrassTile(4), createGrassTile(5), createGrassTile(6), createGrassTile(7)
    ],
    dirt: [
      createDirtTile(0), createDirtTile(1), createDirtTile(2),
      createDirtTile(3), createDirtTile(4), createDirtTile(5)
    ],
    woodFloor: createWoodFloorTile(),
    bridgeDeck: createBridgeDeckSprite(),
    stoneFloor: createStoneFloorTile(),
    waterShallow: [
      createWaterTile(0, false), createWaterTile(1, false),
      createWaterTile(2, false), createWaterTile(3, false)
    ],
    waterDeep: [
      createWaterTile(0, true), createWaterTile(1, true),
      createWaterTile(2, true), createWaterTile(3, true)
    ],
    reeds: [createReedsSprite(0), createReedsSprite(1)],
    lilyPad: [createLilyPadSprite(false), createLilyPadSprite(true)],
    wallTall: createWallSprite(44),
    wallCut: createWallSprite(12),
    woodWallTall: createWoodWallSprite(40),
    woodWallCut: createWoodWallSprite(12),
    doorClosed: createDoorSprite(40, false),
    doorCut: createDoorSprite(12, false),
    doorOpen: createDoorSprite(38, true),
    treePine: createPineTreeSprite(),
    treeOak: createOakTreeSprite(),
    treeWillow: createWillowTreeSprite(),
    treeBirch: createBirchTreeSprite(),
    treeDead: createDeadTreeSprite(),
    treeCursed: createCursedTreeSprite(),
    stumpEmpty: createStumpSprite(false),
    stumpMushrooms: createStumpSprite(true),
    bushEmpty: createBushSprite(false),
    bushBerries: createBushSprite(true),
    rockBoulder: createBoulderSprite(),
    rockFlint: createFlintRockSprite(),
    rockIron: createIronVeinSprite(),
    rockObsidian: createObsidianSprite(),
    chest: createChestSprite(),
    campfireBase: createCampfireSprite(false),
    campfireOut: createCampfireSprite(true),
    brazierBase: createBrazierSprite(),
    stakes: createStakesSprite(),
    groundPile: createGroundPileSprite(),
    marketStallFull: createMarketStallSprite(true),
    marketStallEmpty: createMarketStallSprite(false),
    well: createWellSprite(),
    oven: createOvenSprite(),
    lampPost: createLampPostSprite(),
    cart: createCartSprite(),
    wheatLush: createWheatSprite(false),
    wheatDry: createWheatSprite(true),
    fence: createFenceSprite(),
    barrel: createBarrelSprite()
  };
  return cachedAtlas;
}
