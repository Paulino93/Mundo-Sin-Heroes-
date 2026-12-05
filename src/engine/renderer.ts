import type { NoiseRipple, PlayerState, Tile } from './types';
import type { WorldManager } from './world';
import { CONE_HALF_ANGLE, TILE_H, TILE_W, tileKey, worldToIso } from './vision';

interface Drawable {
  depth: number;
  draw: () => void;
}

function getGroundColor(ground: Tile['ground'], checker: boolean): string {
  switch (ground) {
    case 'grass':
      return checker ? '#2d3f2d' : '#283928';
    case 'dirt':
      return checker ? '#4c3e2f' : '#45382a';
    case 'wood_floor':
      return checker ? '#59422e' : '#513c29';
    case 'stone_floor':
      return checker ? '#3c3f46' : '#35383f';
    case 'water':
      return checker ? '#1f3b4d' : '#1b3444';
  }
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  fill: string,
  stroke?: string
) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh);
  ctx.lineTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx - hw, sy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  height: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  scale = 1
) {
  const hw = (TILE_W / 2) * scale;
  const hh = (TILE_H / 2) * scale;

  // Cara izquierda
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  // Cara derecha
  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();

  // Cara superior
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
}

function getNightOverlayAlpha(minutesOfDay: number): number {
  const hour = minutesOfDay / 60;
  if (hour >= 7 && hour <= 17) return 0.04; // Día
  if (hour > 17 && hour < 21) return 0.04 + ((hour - 17) / 4) * 0.44; // Atardecer
  if (hour >= 21 || hour < 5) return 0.48; // Noche
  return 0.48 - ((hour - 5) / 2) * 0.44; // Amanecer
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldManager,
  player: PlayerState,
  visibleTiles: Set<string>,
  ripples: NoiseRipple[],
  minutesOfDay: number,
  timeSec: number
) {
  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(0, 0, width, height);

  const playerIso = worldToIso(player.x, player.y);
  const camX = width / 2 - playerIso.x;
  const camY = height / 2 - playerIso.y;

  const ptx = Math.floor(player.x);
  const pty = Math.floor(player.y);
  const playerTile = world.getTileIfLoaded(ptx, pty);
  const insideRoomId = playerTile?.roomId ?? 0;

  const viewRange = 13;
  const drawables: Drawable[] = [];

  // 1. Capa de suelo (terreno + memoria de exploración)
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
      const checker = ((tx + ty) & 1) === 0;

      ctx.save();
      ctx.globalAlpha = isVisible ? 1 : 0.32;
      drawDiamond(ctx, sx, sy, getGroundColor(tile.ground, checker), 'rgba(0,0,0,0.12)');
      ctx.restore();

      if (tile.obj !== 'none') {
        const objType = tile.obj;
        const hasBerries = tile.hasBerries;
        const tileRoom = tile.roomId ?? 0;

        drawables.push({
          depth: tx + ty + 0.5,
          draw: () => {
            ctx.save();
            // Recorte automático (cutaway) de paredes frontales cuando estás dentro de la cabaña
            const isFrontWall =
              insideRoomId > 0 &&
              tileRoom === insideRoomId &&
              (tx >= ptx || ty >= pty) &&
              (objType === 'wall' || objType === 'door_closed' || objType === 'door_open');

            // Atenuar árboles justo delante del jugador para no perderlo de vista
            const occludingPlayer =
              objType === 'tree' && tx >= ptx && ty >= pty && tx - ptx <= 2 && ty - pty <= 2;

            let alpha = isVisible ? 1 : 0.3;
            if (isFrontWall) alpha *= 0.34;
            if (occludingPlayer) alpha *= 0.45;
            ctx.globalAlpha = alpha;

            if (objType === 'wall') {
              const h = isFrontWall ? 12 : 44;
              drawIsoBox(ctx, sx, sy, h, '#6b655c', '#4a453f', '#3b3732', 0.96);
            } else if (objType === 'door_closed') {
              const h = isFrontWall ? 12 : 40;
              drawIsoBox(ctx, sx, sy, h, '#8c6239', '#6e4927', '#59391d', 0.85);
            } else if (objType === 'door_open') {
              drawIsoBox(ctx, sx - 16, sy - 6, 36, '#8c6239', '#6e4927', '#59391d', 0.25);
            } else if (objType === 'chest') {
              drawIsoBox(ctx, sx, sy, 16, '#9c7138', '#755024', '#5c3d19', 0.55);
              ctx.fillStyle = '#d4b36a';
              ctx.fillRect(sx - 3, sy - 10, 6, 3);
            } else if (objType === 'rock') {
              drawIsoBox(ctx, sx, sy, 14, '#7d8187', '#5f6369', '#4a4d52', 0.55);
            } else if (objType === 'bush') {
              ctx.fillStyle = '#204d27';
              ctx.beginPath();
              ctx.arc(sx, sy - 8, 12, 0, Math.PI * 2);
              ctx.fill();
              if (hasBerries && isVisible) {
                ctx.fillStyle = '#cf3a4a';
                ctx.beginPath();
                ctx.arc(sx - 4, sy - 10, 2.3, 0, Math.PI * 2);
                ctx.arc(sx + 4, sy - 8, 2.3, 0, Math.PI * 2);
                ctx.arc(sx, sy - 4, 2.1, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (objType === 'tree') {
              // Tronco
              ctx.fillStyle = '#4f3622';
              ctx.fillRect(sx - 4, sy - 24, 8, 24);
              // Copa cónica oscura
              ctx.fillStyle = '#1c3b24';
              ctx.beginPath();
              ctx.moveTo(sx, sy - 62);
              ctx.lineTo(sx + 20, sy - 20);
              ctx.lineTo(sx - 20, sy - 20);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#244a2e';
              ctx.beginPath();
              ctx.moveTo(sx, sy - 62);
              ctx.lineTo(sx - 20, sy - 20);
              ctx.lineTo(sx, sy - 16);
              ctx.closePath();
              ctx.fill();
            } else if (objType === 'rift' && isVisible) {
              const pulse = 0.8 + Math.sin(timeSec * 4) * 0.25;
              const grad = ctx.createRadialGradient(sx, sy - 18, 2, sx, sy - 18, 26 * pulse);
              grad.addColorStop(0, 'rgba(232, 198, 255, 0.95)');
              grad.addColorStop(0.4, 'rgba(147, 74, 232, 0.7)');
              grad.addColorStop(1, 'rgba(92, 24, 168, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(sx, sy - 18, 26 * pulse, 0, Math.PI * 2);
              ctx.fill();

              // Fisura vertical
              ctx.strokeStyle = '#f2e0ff';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(sx, sy - 38);
              ctx.lineTo(sx + 4, sy - 20);
              ctx.lineTo(sx - 3, sy - 2);
              ctx.stroke();
            }

            ctx.restore();
          }
        });
      }
    }
  }

  // 2. Añadir jugador a la cola de profundidad isométrica
  const psx = width / 2;
  const psy = height / 2;
  drawables.push({
    depth: player.x + player.y,
    draw: () => {
      // Sombra en el suelo
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(psx, psy, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Indicador sutil del arco de mirada en el suelo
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

      ctx.strokeStyle = 'rgba(220, 200, 150, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(psx, psy, 22, a1, a2);
      ctx.stroke();

      // Cuerpo (túnica medieval)
      const crouchOffset = player.sneaking ? 4 : 0;
      ctx.fillStyle = player.sneaking ? '#4e5d6b' : '#736552';
      ctx.beginPath();
      ctx.roundRect(psx - 7, psy - 26 + crouchOffset, 14, 22 - crouchOffset, 4);
      ctx.fill();

      // Cabeza
      ctx.fillStyle = '#d9b89c';
      ctx.beginPath();
      ctx.arc(psx, psy - 30 + crouchOffset, 6, 0, Math.PI * 2);
      ctx.fill();

      // Punto direccional (hacia donde mira)
      const lookIso = worldToIso(Math.cos(player.lookAngle), Math.sin(player.lookAngle));
      const len = Math.hypot(lookIso.x, lookIso.y) || 1;
      ctx.fillStyle = '#f2d388';
      ctx.beginPath();
      ctx.arc(
        psx + (lookIso.x / len) * 10,
        psy - 20 + crouchOffset + (lookIso.y / len) * 6,
        2.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });

  // Ordenar de atrás hacia adelante y dibujar
  drawables.sort((a, b) => a.depth - b.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 3. Ondas visuales de ruido (sigilo / pasos)
  for (const r of ripples) {
    const iso = worldToIso(r.x, r.y);
    const sx = iso.x + camX;
    const sy = iso.y + camY;
    ctx.strokeStyle = `rgba(235, 222, 185, ${r.alpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r.radius * 28, r.radius * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 4. Ciclo día/noche + viñeta de saturación mágica
  const nightAlpha = getNightOverlayAlpha(minutesOfDay);
  ctx.fillStyle = `rgba(10, 15, 28, ${nightAlpha})`;
  ctx.fillRect(0, 0, width, height);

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
    vig.addColorStop(1, `rgba(128, 38, 210, ${intensity * 0.36 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}
