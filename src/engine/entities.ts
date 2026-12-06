import type { Entity, EntityRole, PlayerState } from './types';
import type { WorldManager } from './world';
import { normalizeAngle } from './vision';
import { worldToChunk } from './world';
import {
  getRegionAtChunk,
  getRegionCoveringChunk,
  getRegionMurmur,
  type MacroRegion,
  type MacroState
} from './macro';

function isFriendly(kind: Entity['kind']): boolean {
  return kind === 'villager' || kind === 'merchant' || kind === 'guard';
}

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

interface ResidentBlueprint {
  suffix: string;
  name: string;
  kind: 'merchant' | 'guard' | 'villager';
  role: EntityRole;
  workX: number;
  workY: number;
  restX: number;
  restY: number;
  hp: number;
  speed: number;
}

function getBlueprintsForRegion(region: MacroRegion): ResidentBlueprint[] {
  if (region.kind === 'village') {
    return [
      {
        suffix: 'elara',
        name: 'Elara, la panadera',
        kind: 'merchant',
        role: 'baker',
        workX: 14.5,
        workY: 14.5,
        restX: 15.5,
        restY: 18.2,
        hp: 80,
        speed: 1.25
      },
      {
        suffix: 'tomo',
        name: 'Tomo, el labrador',
        kind: 'villager',
        role: 'townsfolk',
        workX: 10.5,
        workY: 15.5,
        restX: 14.8,
        restY: 17.5,
        hp: 55,
        speed: 1.3
      },
      {
        suffix: 'brena',
        name: 'Brena, vecina',
        kind: 'villager',
        role: 'townsfolk',
        workX: 18.5,
        workY: 14.5,
        restX: 17.2,
        restY: 17.2,
        hp: 55,
        speed: 1.25
      },
      {
        suffix: 'guard_n',
        name: 'Cabo Darío',
        kind: 'guard',
        role: 'guard',
        workX: 15.5,
        workY: 11.4,
        restX: 15.5,
        restY: 19.6,
        hp: 95,
        speed: 2.35
      },
      {
        suffix: 'guard_s',
        name: 'Vigía Lino',
        kind: 'guard',
        role: 'guard',
        workX: 11.4,
        workY: 15.5,
        restX: 19.6,
        restY: 15.5,
        hp: 95,
        speed: 2.3
      }
    ];
  }

  if (region.kind === 'town') {
    return [
      {
        suffix: 'silvano',
        name: 'Mercader Silvano',
        kind: 'merchant',
        role: 'merchant',
        workX: 12.5,
        workY: 12.6,
        restX: 15.2,
        restY: 17.4,
        hp: 85,
        speed: 1.2
      },
      {
        suffix: 'bardo',
        name: 'Bardo, el herrero',
        kind: 'merchant',
        role: 'smith',
        workX: 18.5,
        workY: 12.6,
        restX: 17.4,
        restY: 16.6,
        hp: 95,
        speed: 1.2
      },
      {
        suffix: 'nera',
        name: 'Nera, la alquimista',
        kind: 'merchant',
        role: 'alchemist',
        workX: 12.5,
        workY: 17.6,
        restX: 14.5,
        restY: 17.4,
        hp: 80,
        speed: 1.2
      },
      {
        suffix: 'roldan',
        name: 'Roldán, cargador',
        kind: 'villager',
        role: 'townsfolk',
        workX: 18.5,
        workY: 17.6,
        restX: 16.5,
        restY: 14.5,
        hp: 60,
        speed: 1.35
      },
      {
        suffix: 'mira',
        name: 'Mira, vecina',
        kind: 'villager',
        role: 'townsfolk',
        workX: 14.5,
        workY: 13.6,
        restX: 17.2,
        restY: 17.5,
        hp: 55,
        speed: 1.3
      },
      {
        suffix: 'guard_n',
        name: 'Guardia Torvald',
        kind: 'guard',
        role: 'guard',
        workX: 15.5,
        workY: 9.6,
        restX: 15.5,
        restY: 21.5,
        hp: 105,
        speed: 2.4
      },
      {
        suffix: 'guard_e',
        name: 'Guardia Selene',
        kind: 'guard',
        role: 'guard',
        workX: 21.4,
        workY: 15.5,
        restX: 9.6,
        restY: 15.5,
        hp: 105,
        speed: 2.4
      }
    ];
  }

  if (region.kind === 'outpost') {
    return [
      {
        suffix: 'varo',
        name: 'Capitán Varo',
        kind: 'merchant',
        role: 'captain',
        workX: 17.5,
        workY: 11.6,
        restX: 15.4,
        restY: 16.4,
        hp: 110,
        speed: 1.4
      },
      {
        suffix: 'kael',
        name: 'Miliciano Kael',
        kind: 'guard',
        role: 'guard',
        workX: 15.5,
        workY: 8.5,
        restX: 15.5,
        restY: 23.2,
        hp: 105,
        speed: 2.45
      },
      {
        suffix: 'vera',
        name: 'Miliciana Vera',
        kind: 'guard',
        role: 'guard',
        workX: 8.6,
        workY: 15.5,
        restX: 23.2,
        restY: 15.5,
        hp: 105,
        speed: 2.45
      },
      {
        suffix: 'jon',
        name: 'Escudero Jon',
        kind: 'villager',
        role: 'townsfolk',
        workX: 13.6,
        workY: 17.5,
        restX: 16.6,
        restY: 16.5,
        hp: 65,
        speed: 1.35
      }
    ];
  }

  if (region.kind === 'shrine') {
    return [
      {
        suffix: 'sora',
        name: 'Sora, la herbolaria',
        kind: 'merchant',
        role: 'herbalist',
        workX: 9.5,
        workY: 7.5,
        restX: 9.5,
        restY: 7.5,
        hp: 80,
        speed: 1.15
      },
      {
        suffix: 'gael',
        name: 'Novicio Gael',
        kind: 'villager',
        role: 'townsfolk',
        workX: 7.5,
        workY: 8.5,
        restX: 8.6,
        restY: 7.6,
        hp: 60,
        speed: 1.2
      }
    ];
  }

  return [];
}

export class EntityManager {
  entities: Entity[] = [];
  private spawnedChunks = new Set<string>();
  private spawnedRegions = new Set<string>();

  constructor() {
    this.reset();
  }

  reset() {
    this.spawnedChunks.clear();
    this.spawnedRegions.clear();
    this.spawnedChunks.add('0,0');
    this.entities = [
      {
        id: 'villager_maren',
        name: 'Maren, el carbonero',
        kind: 'villager',
        role: 'carbonero',
        x: 7.5,
        y: 13.6,
        homeX: 7.5,
        homeY: 13.6,
        workX: 7.5,
        workY: 13.6,
        restX: 7.5,
        restY: 11.8,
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
        murmurTimer: 6,
        dialogue:
          'Abre el Códice arriba a la izquierda: Valceniza al sur y el Burgo de Oromuerto al sureste tienen puestos de mercado, guardias y stock real. Los puestos abren del alba hasta las 21:00.'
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

  ensureRegionalSpawns(world: WorldManager, px: number, py: number, macroState: MacroState) {
    const center = worldToChunk(px, py);

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = center.cx + dx;
        const cy = center.cy + dy;
        const key = `${cx},${cy}`;

        const cover = getRegionCoveringChunk(cx, cy, macroState);
        if (cover) {
          const region = cover.region;
          const baseX = region.cx * 16;
          const baseY = region.cy * 16;

          // 1. Residentes, artesanos y guardias del asentamiento
          const blueprints = getBlueprintsForRegion(region);
          for (const bp of blueprints) {
            const id = `npc_${region.id}_${bp.suffix}`;
            if (this.entities.some((e) => e.id === id)) continue;

            const wx = baseX + bp.workX;
            const wy = baseY + bp.workY;
            const rx = baseX + bp.restX;
            const ry = baseY + bp.restY;

            // Solo instanciar cuando la casilla ya está dentro de los chunks cargados
            if (!world.getTileIfLoaded(Math.floor(wx), Math.floor(wy))) continue;

            this.entities.push({
              id,
              name: bp.name,
              kind: bp.kind,
              role: bp.role,
              regionId: region.id,
              x: wx,
              y: wy,
              homeX: wx,
              homeY: wy,
              workX: wx,
              workY: wy,
              restX: rx,
              restY: ry,
              lookAngle: Math.PI / 2,
              walkPhase: 0,
              hp: bp.hp,
              maxHp: bp.hp,
              speed: bp.speed,
              aiState: 'patrol',
              targetX: wx,
              targetY: wy,
              alertTimer: 2 + Math.random() * 3,
              attackCooldown: 0,
              hitFlash: 0,
              revealedUntilSec: 0,
              murmurTimer: 4 + Math.random() * 8
            });
          }

          // 2. Amenazas externas según la crisis de la región (en bordes para que los guardias puedan repelerlas)
          if (!this.spawnedRegions.has(region.id)) {
            this.spawnedRegions.add(region.id);

            const spawnThreat = (
              kind: 'bandit' | 'stalker',
              gx: number,
              gy: number,
              suffix: string
            ) => {
              const wx = baseX + gx + 0.5;
              const wy = baseY + gy + 0.5;
              if (!world.getTileIfLoaded(Math.floor(wx), Math.floor(wy))) return;
              if (world.isSolid(wx, wy)) return;
              this.entities.push({
                id: `${kind}_${region.id}_${suffix}`,
                name: kind === 'stalker' ? 'Acechador del Eclipse' : 'Salteador errante',
                kind,
                x: wx,
                y: wy,
                homeX: wx,
                homeY: wy,
                lookAngle: Math.PI,
                walkPhase: 0,
                hp: kind === 'stalker' ? 46 : 58,
                maxHp: kind === 'stalker' ? 46 : 58,
                speed: kind === 'stalker' ? 2.35 : 2.15,
                aiState: 'patrol',
                targetX: wx,
                targetY: wy,
                alertTimer: 2,
                attackCooldown: 0,
                hitFlash: 0,
                revealedUntilSec: 0
              });
            };

            if (region.kind === 'ruin') {
              spawnThreat('stalker', 7, 9, 'a');
              spawnThreat('stalker', 10, 8, 'b');
            } else if (region.condition === 'asedio') {
              spawnThreat('bandit', 15, 2, 's1');
              spawnThreat('bandit', 15, 29, 's2');
            } else if (region.condition === 'brote_arcano') {
              spawnThreat('stalker', 3, 15, 'e1');
              spawnThreat('stalker', 28, 15, 'e2');
            }
          }
          continue;
        }

        // 3. Spawns silvestres en chunks normales
        if (this.spawnedChunks.has(key)) continue;
        this.spawnedChunks.add(key);

        if (this.entities.length >= 26) continue;

        const r = hashChunk(cx, cy);
        if (r < 0.38) continue;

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

    // Preservar residentes de asentamientos grandes hasta 54 casillas
    this.entities = this.entities.filter((e) => {
      if (e.id === 'villager_maren') return true;
      const dist = Math.hypot(e.x - px, e.y - py);
      if (isFriendly(e.kind)) return dist < 54;
      return dist < 36;
    });
  }

  notifyNoise(nx: number, ny: number, noiseRadius: number) {
    for (const e of this.entities) {
      if (isFriendly(e.kind) || e.aiState === 'flee') continue;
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

    if (!isFriendly(e.kind)) {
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
      if (isFriendly(e.kind)) continue;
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
    minutesOfDay: number,
    world: WorldManager,
    player: PlayerState,
    macroState: MacroState,
    callbacks: {
      onPlayerHit: (damage: number, sourceName: string) => void;
      onWatcherTriggered: (tx: number, ty: number, entity: Entity) => void;
      onBarricadeHit: (tx: number, ty: number, remaining: number) => void;
      onEntityKilledByHazard: (entity: Entity) => void;
      onGuardStrike: (guard: Entity, target: Entity, killed: boolean) => void;
    }
  ) {
    this.ensureRegionalSpawns(world, player.x, player.y, macroState);
    const features = world.getActiveFeatures();
    const hour = (minutesOfDay / 60) % 24;
    const isMarketClosed = hour >= 21 || hour < 6;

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
      if (!e) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const dxP = player.x - e.x;
      const dyP = player.y - e.y;
      const distToPlayer = Math.hypot(dxP, dyP);

      if (distToPlayer > 28) continue;

      let hazardSlow = 1;

      /* ==================== MURMULLOS DIEGÉTICOS DE RESIDENTES ==================== */
      if (isFriendly(e.kind)) {
        if (e.murmurTimer === undefined) e.murmurTimer = 5 + Math.random() * 6;
        e.murmurTimer -= dt;
        if (e.murmurTimer <= 0) {
          if (e.murmur) {
            e.murmur = undefined;
            e.murmurTimer = 8 + Math.random() * 9;
          } else if (distToPlayer < 9.5) {
            const c = worldToChunk(e.x, e.y);
            const reg = getRegionAtChunk(c.cx, c.cy, macroState);
            const seed = Math.floor(timeSec * 13 + e.x * 7 + e.y * 11);
            e.murmur = getRegionMurmur(reg, e.role, isMarketClosed, seed);
            e.murmurTimer = 4.2;
          } else {
            e.murmurTimer = 4;
          }
        }
      }

      /* ==================== COMPORTAMIENTO DE GUARDIAS (DEFENSA ACTIVA) ==================== */
      if (e.kind === 'guard') {
        const hostile = this.findClosestHostile(e.x, e.y, 9.5);
        if (hostile) {
          const distH = Math.hypot(hostile.x - e.x, hostile.y - e.y);
          e.aiState = 'chase';
          e.targetX = hostile.x;
          e.targetY = hostile.y;

          if (distH <= 1.25) {
            e.lookAngle = Math.atan2(hostile.y - e.y, hostile.x - e.x);
            if (e.attackCooldown <= 0) {
              e.attackCooldown = 1.05;
              const killed = this.damageEntity(hostile.id, 18, e.x, e.y);
              callbacks.onGuardStrike(e, hostile, killed !== null);
              if (killed) {
                e.murmur = 'Perímetro despejado.';
                e.murmurTimer = 3.2;
              }
            }
            continue;
          }
        } else {
          e.aiState = 'patrol';
          const distT = Math.hypot(e.targetX - e.x, e.targetY - e.y);
          if (distT < 0.6) {
            e.alertTimer -= dt;
            if (e.alertTimer <= 0) {
              e.alertTimer = 3.5 + Math.random() * 3;
              const goingRest =
                Math.hypot(e.targetX - (e.workX ?? e.homeX), e.targetY - (e.workY ?? e.homeY)) < 1;
              e.targetX = goingRest ? (e.restX ?? e.homeX) : (e.workX ?? e.homeX);
              e.targetY = goingRest ? (e.restY ?? e.homeY) : (e.workY ?? e.homeY);
            }
          }
        }
      }

      /* ==================== INTERACCIÓN DE HOSTILES CON ENTORNO ==================== */
      if (!isFriendly(e.kind)) {
        let repelledByBrazier = false;

        for (const f of features) {
          const fx = f.tx + 0.5;
          const fy = f.ty + 0.5;
          const d = Math.hypot(fx - e.x, fy - e.y);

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

          if (f.edict === 'repel' && e.kind === 'stalker' && d <= 1.25) {
            hazardSlow = Math.min(hazardSlow, 0.34);
            e.hp -= 8.5 * dt;
            e.hitFlash = 0.14;
          }

          if (f.obj === 'stakes' && d <= 0.78) {
            hazardSlow = Math.min(hazardSlow, 0.44);
            e.hp -= 6.5 * dt;
            e.hitFlash = 0.12;
          }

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

      /* ==================== RUTINAS DE VELOCIDAD Y OBJETIVO ==================== */
      let moveSpeed = e.speed;

      if (e.kind === 'merchant' || e.kind === 'villager') {
        if (distToPlayer < 2.2) {
          e.lookAngle = Math.atan2(dyP, dxP);
          continue;
        }

        const anchorX = isMarketClosed ? (e.restX ?? e.homeX) : (e.workX ?? e.homeX);
        const anchorY = isMarketClosed ? (e.restY ?? e.homeY) : (e.workY ?? e.homeY);

        e.alertTimer -= dt;
        if (e.alertTimer <= 0) {
          e.alertTimer = e.kind === 'merchant' ? 4.5 + Math.random() * 4 : 3.2 + Math.random() * 4;
          const jitter = e.kind === 'merchant' ? 1.1 : 3.2;
          e.targetX = anchorX + (Math.random() - 0.5) * jitter;
          e.targetY = anchorY + (Math.random() - 0.5) * jitter;
        }
        moveSpeed = e.speed * 0.78;
      } else if (e.kind === 'guard') {
        moveSpeed = e.aiState === 'chase' ? e.speed : e.speed * 0.55;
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

      /* ==================== DESPLAZAMIENTO ==================== */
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
        } else if (!isFriendly(e.kind) && e.aiState === 'chase' && e.attackCooldown <= 0) {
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
          e.alertTimer = 0.25;
        }
      }
    }
  }
}
