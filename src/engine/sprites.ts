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
  doorClosed: Sprite;
  doorCut: Sprite;
  doorOpen: Sprite;
  treePine: Sprite;
  treeOak: Sprite;
  bushEmpty: Sprite;
  bushBerries: Sprite;
  rock: Sprite;
  chest: Sprite;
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
  // Ligero sobrepaso de 0.7px para eliminar líneas finas entre casillas contiguas
  const hw = TILE_W / 2 + 0.7;
  const hh = TILE_H / 2 + 0.4;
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

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, variant % 2 === 0 ? '#2b3d2b' : '#273828');
  grad.addColorStop(1, variant % 2 === 0 ? '#1e2c20' : '#1b281d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Manchas de musgo y suelo orgánico
  for (let i = 0; i < 16; i++) {
    const x = 6 + rand() * 54;
    const y = 4 + rand() * 26;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(62, 92, 54, 0.28)' : 'rgba(18, 28, 20, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, 2.2 + rand() * 3.5, 1.1 + rand() * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Briznas de hierba fina
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = 10 + rand() * 46;
    const y = 7 + rand() * 20;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(92, 126, 78, 0.55)' : 'rgba(128, 146, 94, 0.38)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - 2.5 - rand() * 2.5);
    ctx.stroke();
  }

  // Pequeños tréboles / flores secas en una variante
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

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, variant === 0 ? '#4d3e30' : '#47392c');
  grad.addColorStop(1, '#362b21');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Grano y guijarros del camino
  for (let i = 0; i < 22; i++) {
    const x = 8 + rand() * 50;
    const y = 5 + rand() * 24;
    const r = 0.9 + rand() * 1.6;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(116, 96, 74, 0.42)' : 'rgba(34, 24, 18, 0.45)';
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

  // Tablones paralelos al eje isométrico
  ctx.strokeStyle = 'rgba(26, 17, 10, 0.65)';
  ctx.lineWidth = 1.2;
  for (let i = -3; i <= 4; i++) {
    const off = i * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + off - 17);
    ctx.lineTo(cx + 34, cy + off + 17);
    ctx.stroke();

    // Brillo de veta
    ctx.strokeStyle = 'rgba(136, 102, 70, 0.24)';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + off - 15.5);
    ctx.lineTo(cx + 34, cy + off + 18.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(26, 17, 10, 0.65)';
  }

  // Clavos de hierro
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

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#414350');
  grad.addColorStop(1, '#2a2c36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Juntas de losas medievales
  ctx.strokeStyle = 'rgba(14, 14, 20, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(16, 9);
  ctx.lineTo(48, 25);
  ctx.moveTo(49, 9);
  ctx.lineTo(17, 25);
  ctx.stroke();

  // Destello de arista en piedra
  ctx.strokeStyle = 'rgba(154, 160, 184, 0.22)';
  ctx.beginPath();
  ctx.moveTo(17, 8);
  ctx.lineTo(49, 24);
  ctx.stroke();

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function createWaterTile(frame: number): Sprite {
  const w = 66;
  const h = 34;
  const cx = 33;
  const cy = 17;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.save();
  clipIsoDiamond(ctx, cx, cy);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#16344a');
  grad.addColorStop(0.55, '#12293c');
  grad.addColorStop(1, '#0d1e2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ondas suaves que se desplazan entre los 2 fotogramas
  const shift = frame === 0 ? 0 : 5;
  ctx.strokeStyle = 'rgba(128, 186, 218, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(16 + shift, 13);
  ctx.quadraticCurveTo(25 + shift, 11, 33 + shift, 13);
  ctx.moveTo(28 - shift, 21);
  ctx.quadraticCurveTo(37 - shift, 19.5, 45 - shift, 21);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(202, 232, 248, 0.16)';
  ctx.beginPath();
  ctx.moveTo(24 + shift * 0.5, 17);
  ctx.lineTo(36 + shift * 0.5, 17);
  ctx.stroke();

  ctx.restore();
  return { canvas, ax: cx, ay: cy };
}

function drawWallBase(ctx: CanvasRenderingContext2D, sx: number, sy: number, height: number) {
  const hw = TILE_W / 2 * 0.96;
  const hh = TILE_H / 2 * 0.96;

  // Cara izquierda (base piedra + pared encalada oscura)
  const stoneH = Math.min(12, height);
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#4c4640';
  ctx.fill();

  // Zócalo de piedra izquierdo
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - stoneH);
  ctx.lineTo(sx - hw, sy - stoneH);
  ctx.closePath();
  ctx.fillStyle = '#383842';
  ctx.fill();

  // Cara derecha (sombra más profunda)
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#3a3531';
  ctx.fill();

  // Zócalo de piedra derecho
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - stoneH);
  ctx.lineTo(sx + hw, sy - stoneH);
  ctx.closePath();
  ctx.fillStyle = '#2b2b33';
  ctx.fill();

  // Entramado de vigas de madera medieval si es muro alto
  if (height > 20) {
    ctx.strokeStyle = '#261b13';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    // Poste central y bordes
    ctx.moveTo(sx, sy + hh);
    ctx.lineTo(sx, sy + hh - height);
    ctx.moveTo(sx - hw + 2, sy - 1);
    ctx.lineTo(sx - hw + 2, sy - height);
    ctx.moveTo(sx + hw - 2, sy - 1);
    ctx.lineTo(sx + hw - 2, sy - height);
    // Travesaños diagonales
    ctx.moveTo(sx - hw + 2, sy - stoneH);
    ctx.lineTo(sx, sy + hh - height + 3);
    ctx.moveTo(sx + hw - 2, sy - stoneH);
    ctx.lineTo(sx, sy + hh - height + 3);
    ctx.stroke();
  }

  // Cara superior (alero/cornisa)
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#62584d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 16, 12, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function createWallSprite(height: number): Sprite {
  const { canvas, ctx } = makeCanvas(72, 82);
  drawWallBase(ctx, 36, 62, height);
  return { canvas, ax: 36, ay: 62 };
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

  const hw = TILE_W / 2 * 0.86;
  const hh = TILE_H / 2 * 0.86;

  // Hoja izquierda y derecha en roble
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

  // Bandas de hierro forjado y argolla dorada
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

  // Borde superior
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = '#8b5e35';
  ctx.fill();

  return { canvas, ax: sx, ay: sy };
}

function createPineTreeSprite(): Sprite {
  const { canvas, ctx } = makeCanvas(76, 98);
  const sx = 38;
  const sy = 80;

  // Sombra proyectada en el suelo
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(sx + 3, sy + 2, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tronco con corteza
  ctx.fillStyle = '#3f2919';
  ctx.fillRect(sx - 4.5, sy - 24, 9, 25);
  ctx.fillStyle = '#573923';
  ctx.fillRect(sx - 4.5, sy - 24, 3.5, 25);

  // Tres niveles de ramas oscuras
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

    // Lado iluminado izquierdo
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

  // Tronco nudoso con raíces
  ctx.fillStyle = '#47301e';
  ctx.beginPath();
  ctx.moveTo(sx - 6, sy + 2);
  ctx.lineTo(sx - 4, sy - 26);
  ctx.lineTo(sx + 4, sy - 26);
  ctx.lineTo(sx + 7, sy + 2);
  ctx.closePath();
  ctx.fill();

  // Copa frondosa por racimos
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

  // Roca facetada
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

  // Cara iluminada superior
  ctx.fillStyle = '#6f7484';
  ctx.beginPath();
  ctx.moveTo(sx - 8, sy - 13);
  ctx.lineTo(sx + 3, sy - 16);
  ctx.lineTo(sx + 7, sy - 8);
  ctx.lineTo(sx - 4, sy - 5);
  ctx.closePath();
  ctx.fill();

  // Musgo en la base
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

  // Lado izquierdo
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx - hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#6e4a22';
  ctx.fill();

  // Lado derecho
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx + hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#523516';
  ctx.fill();

  // Tapa
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - h);
  ctx.lineTo(sx + hw, sy - h);
  ctx.lineTo(sx, sy + hh - h);
  ctx.lineTo(sx - hw, sy - h);
  ctx.closePath();
  ctx.fillStyle = '#8b602f';
  ctx.fill();

  // Herrajes de acero y cierre en oro pálido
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

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;
  cachedAtlas = {
    grass: [createGrassTile(0), createGrassTile(1), createGrassTile(2), createGrassTile(3)],
    dirt: [createDirtTile(0), createDirtTile(1)],
    woodFloor: createWoodFloorTile(),
    stoneFloor: createStoneFloorTile(),
    water: [createWaterTile(0), createWaterTile(1)],
    wallTall: createWallSprite(44),
    wallCut: createWallSprite(12),
    doorClosed: createDoorSprite(40, false),
    doorCut: createDoorSprite(12, false),
    doorOpen: createDoorSprite(38, true),
    treePine: createPineTreeSprite(),
    treeOak: createOakTreeSprite(),
    bushEmpty: createBushSprite(false),
    bushBerries: createBushSprite(true),
    rock: createRockSprite(),
    chest: createChestSprite()
  };
  return cachedAtlas;
}
