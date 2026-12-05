import type { AttackArc, Entity, NoiseRipple, PlayerState, Tile } from './types';
import type { WorldManager } from './world';
import { CONE_HALF_ANGLE, TILE_H, TILE_W, tileKey, worldToIso } from './vision';

interface Drawable {
  depth: number;
  draw: () => void;
}

function getGroundColor(ground: Tile['ground'], checker: boolean): string {
  switch (ground) {
    case 'grass':
      return checker ? '#253528' : '#202f23';
    case 'dirt':
      return checker ? '#46382c' : '#3e3227';
    case 'wood_floor':
      return checker ? '#523c2a' : '#4a3625';
    case 'stone_floor':
      return checker ? '#353742' : '#2e303a';
    case 'water':
      return checker ? '#193245' : '#152b3c';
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

  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx - hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh - height);
  ctx.lineTo(sx + hw, sy - height);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();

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
  if (hour >= 7 && hour <= 17) return 0.06;
  if (hour > 17 && hour < 21) return 0.06 + ((hour - 17) / 4) * 0.44;
  if (hour >= 21 || hour < 5) return 0.5;
  return 0.5 - ((hour - 5) / 2) * 0.44;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldManager,
  player: PlayerState,
  entities: Entity[],
  visibleTiles: Set<string>,
  ripples: NoiseRipple[],
  attackArcs: AttackArc[],
  minutesOfDay: number,
  timeSec: number
) {
  ctx.fillStyle = '#08070c';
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

  // 1. Capa de suelo y objetos estáticos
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
      ctx.globalAlpha = isVisible ? 1 : 0.28;
      drawDiamond(ctx, sx, sy, getGroundColor(tile.ground, checker), 'rgba(0,0,0,0.14)');
      ctx.restore();

      if (tile.obj !== 'none') {
        const objType = tile.obj;
        const hasBerries = tile.hasBerries;
        const tileRoom = tile.roomId ?? 0;

        drawables.push({
          depth: tx + ty + 0.5,
          draw: () => {
            ctx.save();
            const isFrontWall =
              insideRoomId > 0 &&
              tileRoom === insideRoomId &&
              (tx >= ptx || ty >= pty) &&
              (objType === 'wall' || objType === 'door_closed' || objType === 'door_open');

            const occludingPlayer =
              objType === 'tree' && tx >= ptx && ty >= pty && tx - ptx <= 2 && ty - pty <= 2;

            let alpha = isVisible ? 1 : 0.28;
            if (isFrontWall) alpha *= 0.32;
            if (occludingPlayer) alpha *= 0.44;
            ctx.globalAlpha = alpha;

            if (objType === 'wall') {
              const h = isFrontWall ? 12 : 44;
              drawIsoBox(ctx, sx, sy, h, '#635e58', '#44403d', '#34302f', 0.96);
            } else if (objType === 'door_closed') {
              const h = isFrontWall ? 12 : 40;
              drawIsoBox(ctx, sx, sy, h, '#875e38', '#684525', '#52341b', 0.85);
            } else if (objType === 'door_open') {
              drawIsoBox(ctx, sx - 16, sy - 6, 36, '#875e38', '#684525', '#52341b', 0.25);
            } else if (objType === 'chest') {
              drawIsoBox(ctx, sx, sy, 16, '#966d37', '#6f4c23', '#543817', 0.55);
              ctx.fillStyle = '#e6d4a3';
              ctx.fillRect(sx - 3, sy - 10, 6, 3);
            } else if (objType === 'rock') {
              drawIsoBox(ctx, sx, sy, 14, '#737682', '#565963', '#41434d', 0.55);
            } else if (objType === 'bush') {
              ctx.fillStyle = '#1b4425';
              ctx.beginPath();
              ctx.arc(sx, sy - 8, 12, 0, Math.PI * 2);
              ctx.fill();
              if (hasBerries && isVisible) {
                ctx.fillStyle = '#b82d46';
                ctx.beginPath();
                ctx.arc(sx - 4, sy - 10, 2.3, 0, Math.PI * 2);
                ctx.arc(sx + 4, sy - 8, 2.3, 0, Math.PI * 2);
                ctx.arc(sx, sy - 4, 2.1, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (objType === 'tree') {
              ctx.fillStyle = '#47311f';
              ctx.fillRect(sx - 4, sy - 24, 8, 24);
              ctx.fillStyle = '#173321';
              ctx.beginPath();
              ctx.moveTo(sx, sy - 62);
              ctx.lineTo(sx + 20, sy - 20);
              ctx.lineTo(sx - 20, sy - 20);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#1f422b';
              ctx.beginPath();
              ctx.moveTo(sx, sy - 62);
              ctx.lineTo(sx - 20, sy - 20);
              ctx.lineTo(sx, sy - 16);
              ctx.closePath();
              ctx.fill();
            } else if (objType === 'rift' && isVisible) {
              const pulse = 0.8 + Math.sin(timeSec * 4) * 0.25;
              const grad = ctx.createRadialGradient(sx, sy - 18, 2, sx, sy - 18, 28 * pulse);
              grad.addColorStop(0, 'rgba(240, 210, 255, 0.96)');
              grad.addColorStop(0.4, 'rgba(176, 92, 245, 0.72)');
              grad.addColorStop(1, 'rgba(92, 24, 168, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(sx, sy - 18, 28 * pulse, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = '#f6e8ff';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(sx, sy - 39);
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

  // 2. Entidades vivas (NPCs y criaturas)
  for (const e of entities) {
    const etx = Math.floor(e.x);
    const ety = Math.floor(e.y);
    const isVisible = visibleTiles.has(tileKey(etx, ety));
    const dist = Math.hypot(e.x - player.x, e.y - player.y);

    // Si no está en línea de vista pero está muy cerca, solo se percibe un eco sutil
    if (!isVisible && dist > 2.4) continue;

    const eIso = worldToIso(e.x, e.y);
    const esx = eIso.x + camX;
    const esy = eIso.y + camY;

    drawables.push({
      depth: e.x + e.y,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = isVisible ? 1 : 0.26;

        // Cono de vigilancia sutil para enemigos visibles
        if (isVisible && e.kind !== 'villager') {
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
              ? 'rgba(184, 42, 74, 0.2)'
              : e.aiState === 'investigate'
                ? 'rgba(220, 186, 108, 0.16)'
                : 'rgba(132, 189, 223, 0.1)';
          ctx.beginPath();
          ctx.moveTo(esx, esy);
          ctx.arc(esx, esy, 44, a1, a2);
          ctx.closePath();
          ctx.fill();
        }

        // Sombra
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(esx, esy, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (e.kind === 'villager') {
          // Farol cálido en la mano
          const glow = ctx.createRadialGradient(esx + 8, esy - 16, 1, esx + 8, esy - 16, 22);
          glow.addColorStop(0, 'rgba(246, 214, 134, 0.55)');
          glow.addColorStop(1, 'rgba(246, 214, 134, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(esx + 8, esy - 16, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#4a554c';
          ctx.beginPath();
          ctx.roundRect(esx - 7, esy - 26, 14, 22, 4);
          ctx.fill();

          ctx.fillStyle = '#d4b494';
          ctx.beginPath();
          ctx.arc(esx, esy - 30, 5.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.kind === 'bandit') {
          ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#3a1a23';
          ctx.beginPath();
          ctx.roundRect(esx - 7.5, esy - 26, 15, 22, 4);
          ctx.fill();

          // Capucha borgoña oscura
          ctx.fillStyle = '#5c1a2c';
          ctx.beginPath();
          ctx.arc(esx, esy - 30, 6.4, 0, Math.PI * 2);
          ctx.fill();

          // Hoja de acero
          ctx.strokeStyle = '#d9dee6';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(esx + 6, esy - 16);
          ctx.lineTo(esx + 13, esy - 24);
          ctx.stroke();
        } else {
          // Acechador del Eclipse (silueta sombría con ojos violetas)
          const hover = Math.sin(timeSec * 5 + e.x) * 2;
          ctx.fillStyle = e.hitFlash > 0 ? '#f0d8ff' : '#151020';
          ctx.beginPath();
          ctx.moveTo(esx, esy - 36 + hover);
          ctx.lineTo(esx + 10, esy - 14 + hover);
          ctx.lineTo(esx + 6, esy - 2);
          ctx.lineTo(esx - 6, esy - 2);
          ctx.lineTo(esx - 10, esy - 14 + hover);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(192, 108, 255, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Ojos brillantes del eclipse
          ctx.fillStyle = '#d89eff';
          ctx.beginPath();
          ctx.arc(esx - 2.6, esy - 25 + hover, 1.7, 0, Math.PI * 2);
          ctx.arc(esx + 2.6, esy - 25 + hover, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Indicador de alerta (? / !) y barra de vida si está herido
        if (isVisible && e.kind !== 'villager') {
          if (e.aiState === 'chase' || e.aiState === 'investigate') {
            ctx.font = 'bold 14px Cinzel, serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = e.aiState === 'chase' ? '#ff6b81' : '#f2d998';
            ctx.fillText(e.aiState === 'chase' ? '!' : '?', esx, esy - 43);
          }

          if (e.hp < e.maxHp) {
            const bw = 26;
            ctx.fillStyle = 'rgba(7, 6, 11, 0.85)';
            ctx.fillRect(esx - bw / 2, esy - 40, bw, 4);
            ctx.fillStyle = '#a82947';
            ctx.fillRect(esx - bw / 2, esy - 40, bw * Math.max(0, e.hp / e.maxHp), 4);
          }
        }

        ctx.restore();
      }
    });
  }

  // 3. Jugador
  const psx = width / 2;
  const psy = height / 2;
  drawables.push({
    depth: player.x + player.y,
    draw: () => {
      ctx.fillStyle = 'rgba(0,0,0,0.46)';
      ctx.beginPath();
      ctx.ellipse(psx, psy, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Arco de mirada en oro pálido o azul lunar en sigilo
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
        : 'rgba(230, 212, 163, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(psx, psy, 22, a1, a2);
      ctx.stroke();

      const crouchOffset = player.sneaking ? 4 : 0;
      ctx.fillStyle = player.sneaking ? '#2e3e52' : '#5e5347';
      ctx.beginPath();
      ctx.roundRect(psx - 7, psy - 26 + crouchOffset, 14, 22 - crouchOffset, 4);
      ctx.fill();

      ctx.fillStyle = '#d9b89c';
      ctx.beginPath();
      ctx.arc(psx, psy - 30 + crouchOffset, 6, 0, Math.PI * 2);
      ctx.fill();

      const lookIso = worldToIso(Math.cos(player.lookAngle), Math.sin(player.lookAngle));
      const len = Math.hypot(lookIso.x, lookIso.y) || 1;
      ctx.fillStyle = player.sneaking ? '#84bddf' : '#f2dfab';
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

  drawables.sort((a, b) => a.depth - b.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 4. Arcos de tajo / combate cuerpo a cuerpo
  for (const arc of attackArcs) {
    const iso = worldToIso(arc.x, arc.y);
    const sx = iso.x + camX;
    const sy = iso.y + camY - 14;
    const lookIso = worldToIso(Math.cos(arc.angle), Math.sin(arc.angle));
    const screenAng = Math.atan2(lookIso.y, lookIso.x);
    const alpha = Math.max(0, arc.life / arc.maxLife);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, screenAng - 0.85, screenAng + 0.85);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Ondas acústicas de pasos y puertas
  for (const r of ripples) {
    const iso = worldToIso(r.x, r.y);
    const sx = iso.x + camX;
    const sy = iso.y + camY;
    ctx.strokeStyle = `rgba(220, 206, 170, ${r.alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r.radius * 28, r.radius * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6. Atmósfera nocturna obsidiana
  const nightAlpha = getNightOverlayAlpha(minutesOfDay);
  ctx.fillStyle = `rgba(7, 8, 16, ${nightAlpha})`;
  ctx.fillRect(0, 0, width, height);

  // 7. Viñeta de saturación arcana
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
    vig.addColorStop(1, `rgba(142, 46, 226, ${intensity * 0.36 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // 8. Viñeta borgoña si la salud está baja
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
    vig.addColorStop(1, `rgba(115, 16, 40, ${intensity * 0.42 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}
