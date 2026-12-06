import type { Entity, PlayerState } from './types';
import type { WorldManager } from './world';
import { normalizeAngle } from './vision';
import { worldToChunk } from './world';

function hasEntityLOS(
  world: WorldManager,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist * 3.5);
  if (steps <= 1) return true;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const tx = Math.floor(x0 + dx * t);
    const ty = Math.floor(y0 + dy * t);
    const tile = world.getTileIfLoaded(tx, ty);
    if (!tile) return false;
    if (
      tile.obj === 'wall' ||
      tile.obj === 'wood_wall' ||
      tile.obj === 'door_closed' ||
      tile.obj === 'tree'
    ) {
      return false;
    }
  }
  return true;
}

function hashChunk(cx: number, cy: number): number {
  let n = Math.imul(cx, 1597334677) ^ Math.imul(cy, 3812015801);
  n = (n ^ (n >>> 15)) * 2246822519;
  return ((n ^ (n >>> 13)) >>> 0) / 4294967295;
}

export class EntityManager {
  entities: Entity[] = [];
  private spawnedChunks = new Set<string>();

  constructor() {
    this.reset();
  }

  reset() {
    this.spawnedChunks.clear();
    this.spawnedChunks.add('0,0');
    this.entities = [
      {
        id: 'villager_maren',
        name: 'Maren, el carbonero',
        kind: 'villager',
        x: 7.5,
        y: 13.6,
        homeX: 7.5,
        homeY: 13.6,
        lookAngle: -Math.PI / 2,
        walkPhase: 0,
        hp: 55,
        maxHp: 55,
        speed: 1.25,
        aiState: 'patrol',
        targetX: 7.5,
        targetY: 13.6,
        alertTimer: 3,
        attackCooldown: 0,
        hitFlash: 0,
        revealedUntilSec: 0,
        dialogue:
          'Si talas árboles o picas piedra sin un Edicto de Silencio, el ruido atraerá a todo lo que ronda el bosque. En el arcón dejé ceniza y una esquirla: un Brasero del Eclipse espanta a los salteadores, aunque a las criaturas de la grieta les fascina.'
      },
      {
        id: 'stalker_rift_0',
        name: 'Acechador del Eclipse',
        kind: 'stalker',
        x: 13.2,
        y: 13.4,
        homeX: 13.2,
        homeY: 12.2,
        lookAngle: Math.PI,
        walkPhase: 0,
        hp: 46,
        maxHp: 46,
        speed: 2.35,
        aiState: 'patrol',
        targetX: 12.5,
        targetY: 13.2,
        alertTimer: 2,
        attackCooldown: 0,
        hitFlash: 0,
        revealedUntilSec: 0
      },
      {
        id: 'bandit_west_0',
        name: 'Salteador errante',
        kind: 'bandit',
        x: 1.8,
        y: 12.5,
        homeX: 2.2,
        homeY: 12.5,
        lookAngle: 0,
        walkPhase: 0,
        hp: 58,
        maxHp: 58,
        speed: 2.15,
        aiState: 'patrol',
        targetX: 2.6,
        targetY: 11.4,
        alertTimer: 2.5,
        attackCooldown: 0,
        hitFlash: 0,
        revealedUntilSec: 0
      }
    ];
  }

  ensureRegionalSpawns(world: WorldManager, px: number, py: number) {
    const center = worldToChunk(px, py);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = center.cx + dx;
        const cy = center.cy + dy;
        const key = `${cx},${cy}`;
        if (this.spawnedChunks.has(key)) continue;
        this.spawnedChunks.add(key);

        if (this.entities.length >= 12) continue;

        const r = hashChunk(cx, cy);
        if (r < 0.35) continue;

        const sx = cx * 16 + 4 + Math.floor(r * 9);
        const sy = cy * 16 + 4 + Math.floor(((r * 17) % 1) * 9);
        if (world.isSolid(sx + 0.5, sy + 0.5)) continue;

        const isStalker = r > 0.66;
        this.entities.push({
          id: `${isStalker ? 'stalker' : 'bandit'}_${cx}_${cy}`,
          name: isStalker ? 'Acechador del Eclipse' : 'Salteador errante',
          kind: isStalker ? 'stalker' : 'bandit',
          x: sx + 0.5,
          y: sy + 0.5,
          homeX: sx + 0.5,
          homeY: sy + 0.5,
          lookAngle: r * Math.PI * 2 - Math.PI,
          walkPhase: 0,
          hp: isStalker ? 46 : 58,
          maxHp: isStalker ? 46 : 58,
          speed: isStalker ? 2.35 : 2.15,
          aiState: 'patrol',
          targetX: sx + 0.5,
          targetY: sy + 0.5,
          alertTimer: 2,
          attackCooldown: 0,
          hitFlash: 0,
          revealedUntilSec: 0
        });
      }
    }

    this.entities = this.entities.filter((e) => {
      if (e.id === 'villager_maren') return true;
      return Math.hypot(e.x - px, e.y - py) < 34;
    });
  }

  notifyNoise(nx: number, ny: number, noiseRadius: number) {
    for (const e of this.entities) {
      if (e.kind === 'villager' || e.aiState === 'flee') continue;
      const d = Math.hypot(e.x - nx, e.y - ny);
      const hearingBonus = e.kind === 'stalker' ? 3.8 : 2.5;
      if (d <= noiseRadius + hearingBonus && e.aiState !== 'chase') {
        e.aiState = 'investigate';
        e.targetX = nx;
        e.targetY = ny;
        e.alertTimer = 6.5;
      }
    }
  }

  damageEntity(entityId: string, amount: number, attackerX: number, attackerY: number): Entity | null {
    const idx = this.entities.findIndex((e) => e.id === entityId);
    if (idx < 0) return null;
    const e = this.entities[idx];
    e.hp -= amount;
    e.hitFlash = 0.25;

    if (e.kind !== 'villager') {
      e.aiState = 'chase';
      e.targetX = attackerX;
      e.targetY = attackerY;
      e.alertTimer = 8;
    }

    if (e.hp <= 0) {
      this.entities.splice(idx, 1);
      return e;
    }
    return null;
  }

  findClosestHostile(px: number, py: number, maxRange: number): Entity | null {
    let best: Entity | null = null;
    let bestDist = maxRange;
    for (const e of this.entities) {
      if (e.kind === 'villager') continue;
      const d = Math.hypot(e.x - px, e.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  update(
    dt: number,
    timeSec: number,
    world: WorldManager,
    player: PlayerState,
    callbacks: {
      onPlayerHit: (damage: number, sourceName: string) => void;
      onWatcherTriggered: (tx: number, ty: number, entity: Entity) => void;
      onBarricadeHit: (tx: number, ty: number, remaining: number) => void;
      onEntityKilledByHazard: (entity: Entity) => void;
    }
  ) {
    this.ensureRegionalSpawns(world, player.x, player.y);
    const features = world.getActiveFeatures();

    const canWalk = (nx: number, ny: number) => {
      const r = 0.22;
      return (
        !world.isSolid(nx - r, ny - r) &&
        !world.isSolid(nx + r, ny - r) &&
        !world.isSolid(nx - r, ny + r) &&
        !world.isSolid(nx + r, ny + r)
      );
    };

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const dxP = player.x - e.x;
      const dyP = player.y - e.y;
      const distToPlayer = Math.hypot(dxP, dyP);

      if (distToPlayer > 24) continue;

      let hazardSlow = 1;

      // 1. Interacción de hostiles con Fuego Dual, Estacas y Edictos en el suelo
      if (e.kind !== 'villager') {
        let repelledByBrazier = false;

        for (const f of features) {
          const fx = f.tx + 0.5;
          const fy = f.ty + 0.5;
          const d = Math.hypot(fx - e.x, fy - e.y);

          // Edicto de Vigía: revela al enemigo a través de paredes
          if (f.edict === 'watcher' && d <= 0.95) {
            const tile = world.getTileIfLoaded(f.tx, f.ty);
            if (tile) {
              tile.edict = 'none';
              tile.edictUntilMin = undefined;
              world.markDirty(f.tx, f.ty);
            }
            e.revealedUntilSec = timeSec + 18;
            callbacks.onWatcherTriggered(f.tx, f.ty, e);
          }

          // Edicto de Rechazo: quema y frena a los Acechadores del Eclipse
          if (f.edict === 'repel' && e.kind === 'stalker' && d <= 1.25) {
            hazardSlow = Math.min(hazardSlow, 0.34);
            e.hp -= 8.5 * dt;
            e.hitFlash = 0.14;
          }

          // Estacas defensivas: frenan y dañan a cualquier hostil
          if (f.obj === 'stakes' && d <= 0.78) {
            hazardSlow = Math.min(hazardSlow, 0.44);
            e.hp -= 6.5 * dt;
            e.hitFlash = 0.12;
          }

          // Brasero del Eclipse: espanta a bandidos humanos; atrae a acechadores
          if (f.obj === 'brazier') {
            if (e.kind === 'bandit' && d <= 5.2) {
              repelledByBrazier = true;
              e.aiState = 'flee';
              const ang = Math.atan2(e.y - fy, e.x - fx);
              e.targetX = e.x + Math.cos(ang) * 5;
              e.targetY = e.y + Math.sin(ang) * 5;
              e.alertTimer = 3.5;
            } else if (e.kind === 'stalker' && d <= 12 && e.aiState === 'patrol') {
              e.aiState = 'investigate';
              e.targetX = fx;
              e.targetY = fy;
              e.alertTimer = 6;
            }
          }

          // Hoguera de leña: atrae a salteadores humanos desde lejos
          if (f.obj === 'campfire' && e.kind === 'bandit' && d <= 11 && e.aiState === 'patrol') {
            e.aiState = 'investigate';
            e.targetX = fx;
            e.targetY = fy;
            e.alertTimer = 6;
          }
        }

        if (e.hp <= 0) {
          this.entities.splice(i, 1);
          callbacks.onEntityKilledByHazard(e);
          continue;
        }

        // 2. Percepción visual del jugador (si no está huyendo del brasero)
        if (!repelledByBrazier && player.health > 0) {
          let visionRange = player.sneaking ? 2.8 : 5.4;
          if (player.lanternOn) visionRange += 2.3;
          const coneHalf = player.sneaking && !player.lanternOn ? 0.68 : 1.02;
          const angleToPlayer = Math.atan2(dyP, dxP);
          const angleDiff = Math.abs(normalizeAngle(angleToPlayer - e.lookAngle));

          const spotted =
            distToPlayer <= 1.35 ||
            (distToPlayer <= visionRange &&
              angleDiff <= coneHalf &&
              hasEntityLOS(world, e.x, e.y, player.x, player.y));

          if (spotted) {
            e.aiState = 'chase';
            e.targetX = player.x;
            e.targetY = player.y;
            e.alertTimer = 5.5;
          } else if (e.aiState === 'chase') {
            e.alertTimer -= dt;
            if (e.alertTimer <= 0) {
              e.aiState = 'investigate';
              e.alertTimer = 3.5;
            }
          }
        }
      }

      // 3. Máquina de estados
      let moveSpeed = e.speed;

      if (e.kind === 'villager') {
        if (distToPlayer < 2.1) {
          e.lookAngle = Math.atan2(dyP, dxP);
          continue;
        }
        e.alertTimer -= dt;
        if (e.alertTimer <= 0) {
          e.alertTimer = 3.5 + Math.random() * 4;
          e.targetX = e.homeX + (Math.random() - 0.5) * 3.4;
          e.targetY = e.homeY + (Math.random() - 0.5) * 3.4;
        }
        moveSpeed = e.speed * 0.75;
      } else if (e.aiState === 'flee') {
        e.alertTimer -= dt;
        if (e.alertTimer <= 0) e.aiState = 'patrol';
        moveSpeed = e.speed * 1.1;
      } else if (e.aiState === 'patrol') {
        e.alertTimer -= dt;
        if (e.alertTimer <= 0) {
          e.alertTimer = 3 + Math.random() * 3.5;
          e.targetX = e.homeX + (Math.random() - 0.5) * 5.2;
          e.targetY = e.homeY + (Math.random() - 0.5) * 5.2;
        }
        moveSpeed = e.speed * 0.52;
      } else if (e.aiState === 'investigate') {
        e.alertTimer -= dt;
        if (e.alertTimer <= 0) {
          e.aiState = 'patrol';
          e.targetX = e.homeX;
          e.targetY = e.homeY;
        }
        moveSpeed = e.speed * 0.72;
      } else if (e.aiState === 'chase') {
        if (distToPlayer <= 1.05 && player.health > 0) {
          e.lookAngle = Math.atan2(dyP, dxP);
          if (e.attackCooldown <= 0) {
            e.attackCooldown = e.kind === 'stalker' ? 1.15 : 1.35;
            const dmg = e.kind === 'stalker' ? 14 : 11;
            callbacks.onPlayerHit(dmg, e.name);
          }
          continue;
        }
      }

      // 4. Desplazamiento y golpes a puertas atrancadas
      const tx = e.targetX - e.x;
      const ty = e.targetY - e.y;
      const distT = Math.hypot(tx, ty);

      if (distT > 0.2) {
        const vx = tx / distT;
        const vy = ty / distT;
        e.lookAngle = Math.atan2(vy, vx);

        const step = moveSpeed * hazardSlow * dt;
        const nx = e.x + vx * step;
        const ny = e.y + vy * step;

        let moved = false;
        if (canWalk(nx, e.y)) {
          e.x = nx;
          moved = true;
        }
        if (canWalk(e.x, ny)) {
          e.y = ny;
          moved = true;
        }

        if (moved) {
          e.walkPhase += step * 5.5;
        } else if (e.aiState === 'chase' && e.attackCooldown <= 0) {
          // Si una puerta atrancada bloquea al perseguidor, la golpea
          const frontTx = Math.floor(e.x + vx * 0.7);
          const frontTy = Math.floor(e.y + vy * 0.7);
          const frontTile = world.getTileIfLoaded(frontTx, frontTy);
          if (frontTile?.obj === 'door_closed' && (frontTile.barricade ?? 0) > 0) {
            e.attackCooldown = 1.6;
            frontTile.barricade = Math.max(0, (frontTile.barricade ?? 0) - 1);
            world.markDirty(frontTx, frontTy);
            callbacks.onBarricadeHit(frontTx, frontTy, frontTile.barricade);
          }
        } else if (!moved && e.aiState !== 'chase') {
          e.alertTimer = 0.2;
        }
      }
    }
  }
}
