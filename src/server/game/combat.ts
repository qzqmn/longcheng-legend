// Combat resolution
import { dist, chance, randInt } from '../util';
import { Player, Monster } from './entity';
import type { World } from './world';

export interface HitResult {
  hit: boolean;
  crit: boolean;
  dodge: boolean;
  damage: number;
}

export function physicalDamage(attacker: Player | Monster, defender: Player | Monster, power = 1): HitResult {
  const atkMin = attacker instanceof Player ? attacker.stats.atkMin : attacker.def.atkMin;
  const atkMax = attacker instanceof Player ? attacker.stats.atkMax : attacker.def.atkMax;
  const acc = attacker instanceof Player ? attacker.stats.acc : attacker.def.acc;
  const def = defender instanceof Player ? defender.stats.def : defender.def.def;
  return rollDamage(atkMin, atkMax, acc, def, power, attacker instanceof Player ? attacker.stats.luck : 0, defender instanceof Player ? defender.stats.agi : defender.def.agi);
}

export function magicDamage(attacker: Player | Monster, defender: Player | Monster, stat: 'magic' | 'tao', power = 1): HitResult {
  const val = attacker instanceof Player ? attacker.stats[stat] : stat === 'magic' ? attacker.def.atkMax : attacker.def.atkMax;
  const acc = attacker instanceof Player ? attacker.stats.acc : attacker.def.acc;
  const mdef = defender instanceof Player ? defender.stats.mdef : defender.def.mdef;
  return rollDamage(Math.max(0, val * 0.8), val * 1.2, acc, mdef, power, attacker instanceof Player ? attacker.stats.luck : 0, defender instanceof Player ? defender.stats.agi : defender.def.agi);
}

function rollDamage(atkMin: number, atkMax: number, acc: number, def: number, power: number, luck: number, agi: number): HitResult {
  // 命中率
  const hitChance = clampP(0.8 + (acc - agi) * 0.025);
  if (!chance(hitChance)) return { hit: false, crit: false, dodge: true, damage: 0 };
  // 幸運影響上限機率
  let dmg: number;
  if (luck > 0 && chance(Math.min(0.4, luck * 0.04))) {
    dmg = atkMax;
  } else {
    dmg = atkMin + Math.random() * (atkMax - atkMin);
  }
  // 浮動 ±15%
  dmg *= 0.85 + Math.random() * 0.3;
  dmg *= power;
  const crit = chance(0.06);
  if (crit) dmg *= 1.6;
  const final = Math.max(1, Math.round(dmg - def * (0.8 + Math.random() * 0.4)));
  return { hit: true, crit, dodge: false, damage: final };
}

function clampP(p: number): number {
  return Math.max(0.05, Math.min(0.95, p));
}

// player basic attack
export function playerBasicAttack(world: World, p: Player, target: Player | Monster): void {
  const isRanged = p.classId !== 1;
  const base = isRanged ? (p.classId === 2 ? magicDamage(p, target, 'magic', 1) : magicDamage(p, target, 'tao', 1)) : physicalDamage(p, target, 1);
  world.applyPlayerHit(p, target, base, isRanged ? 'magic' : 'slash');
}

// skill damage application
export function skillDamage(world: World, caster: Player, target: Player | Monster, skillId: string, skillLevel: number, power: number): HitResult {
  const isPhysical = skillId.startsWith('warrior');
  const stat = skillId.startsWith('taoist') ? 'tao' : 'magic';
  const res = isPhysical ? physicalDamage(caster, target, power) : magicDamage(caster, target, stat, power);
  world.applyPlayerHit(caster, target, res, 'skill');
  return res;
}

export function monsterHit(world: World, m: Monster, target: Player): HitResult {
  const res = physicalDamage(m, target, 1);
  if (res.hit) {
    world.applyMonsterHit(m, target, res);
  } else {
    world.effect(target, 'miss');
  }
  return res;
}

export function randomBetween(min: number, max: number): number {
  return randInt(min, max);
}

export function canAttackPlayer(attacker: Player, target: Player): boolean {
  if (attacker.attackMode === 0) return false; // 和平
  if (attacker.attackMode === 3) return target.redName > 0 || target.pk > 0; // 善惡:只打紅名
  if (attacker.attackMode === 2) return attacker.guildId === target.guildId; // 行會:只打非本行會
  return true; // 全體
}

export function isSafeZone(world: World, x: number, y: number, mapId: string): boolean {
  return world.isInSafeZone(mapId, x, y);
}
