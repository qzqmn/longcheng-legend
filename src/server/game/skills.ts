// Skill casting logic
import { now, dist, nextId, clamp } from '../util';
import { Player, Monster, Entity } from './entity';
import { getSkill, skillExpForLevel } from '../data/skills';
import { skillDamage, canAttackPlayer, physicalDamage } from './combat';
import { getMonster } from '../data/monsters';
import type { World } from './world';

export function castSkill(world: World, p: Player, skillId: string, targetId?: string, tx?: number, ty?: number): void {
  const skill = getSkill(skillId);
  if (!skill) return;
  const known = p.skills[skillId];
  if (!known) {
    world.notify(p, 'msg.skill_unknown');
    return;
  }
  if (p.level < skill.levelReq) {
    world.notify(p, 'msg.level_too_low');
    return;
  }
  const lv = known.level;
  const t = now();
  const cd = p.cooldowns[skillId] || 0;
  if (t < cd) {
    world.notify(p, 'msg.cooldown', { sec: Math.ceil((cd - t) / 1000) });
    return;
  }
  const mpCost = skill.mpCost[lv] ?? skill.mpCost[0];
  if (p.mp < mpCost) {
    world.notify(p, 'msg.no_mp');
    return;
  }
  if (skill.type === 'passive') {
    world.notify(p, 'msg.passive_skill');
    return;
  }

  // find target
  let target: Player | Monster | null = null;
  if (targetId) {
    const e = world.findEntity(p.mapId, targetId);
    if (e instanceof Player || e instanceof Monster) target = e;
  }

  if ((skill.type === 'target' || skill.type === 'aoe') && !target && skill.type !== 'aoe') {
    world.notify(p, 'msg.need_target');
    return;
  }
  if (target && dist(p.x, p.y, target.x, target.y) > skill.range + 0.5) {
    world.notify(p, 'msg.out_of_range');
    return;
  }
  if (target instanceof Player && target !== p && !canAttackPlayer(p, target) && skillId !== 'taoist_heal') {
    world.notify(p, 'msg.no_pk_target');
    return;
  }

  // consume
  p.mp -= mpCost;
  p.cooldowns[skillId] = t + (skill.cooldown[lv] ?? skill.cooldown[0]) * 1000;
  // skill practice exp
  known.exp += 1;
  if (known.level < skill.maxLevel && known.exp >= skillExpForLevel(known.level)) {
    known.exp = 0;
    known.level++;
    world.notify(p, 'msg.skill_up', { skill: skill.name, level: known.level });
    world.sfx(p, 'levelup');
  }
  p.markDirty();

  const power = skill.power[lv] ?? 1;

  switch (skill.type) {
    case 'target': {
      if (!target) break;
      if (skillId === 'warrior_charge') {
        // 衝鋒:瞬移向目標
        const dx = target.x - p.x, dy = target.y - p.y;
        const d = Math.max(0.001, Math.sqrt(dx * dx + dy * dy));
        p.x = clamp(target.x - (dx / d) * 1.2, 0.5, p.map.w - 0.5);
        p.y = clamp(target.y - (dy / d) * 1.2, 0.5, p.map.h - 0.5);
        world.effect(p, 'charge');
      }
      if (skillId === 'wizard_charm') {
        world.effect(target, 'charm');
        if (target instanceof Monster && !target.def.boss) {
          world.charmed.set(target.id, { until: t + (skill.duration?.[lv] ?? 20) * 1000, by: p.id });
          target.target = null;
          world.notify(p, 'msg.charmed');
        }
        break;
      }
      const res = skillDamage(world, p, target, skillId, lv, power);
      if (skillId === 'taoist_poison') {
        if (target instanceof Monster) {
          world.stuns.set(target.id, 0);
          (target as unknown as { poisonedUntil?: number }).poisonedUntil = t + (skill.duration?.[lv] ?? 8) * 1000;
          // simplified: poison as burst + dot via monster field
          const dps = Math.max(1, Math.round((p.stats.tao * 0.3 + 3) * power));
          world.stuns.set(target.id, 0);
          target.hp -= dps;
          world.damageNumber(target, dps, false);
          if (target.hp <= 0) world.onEntityDeath(target, p);
        }
      }
      if (res.hit && skillId === 'wizard_ice') {
        // 冰咆哮緩速→定身1秒
        if (target instanceof Monster) world.stuns.set(target.id, t + 1000);
      }
      break;
    }
    case 'aoe': {
      if (skillId === 'taoist_groupheal') {
        const heal = skill.healPower?.[lv] ?? 50;
        for (const pl of world.playersInMap(p.mapId)) {
          if (dist(pl.x, pl.y, p.x, p.y) <= (skill.aoeRadius || 4)) {
            pl.hp = Math.min(pl.stats.maxHp, pl.hp + heal);
            world.damageNumber(pl, heal, false, true);
            pl.markDirty();
          }
        }
        world.effect(p, 'heal');
        break;
      }
      const cx = tx ?? p.x, cy = ty ?? p.y;
      world.effect(p, 'aoe');
      const radius = skill.aoeRadius || 2;
      for (const m of world.monsters.values()) {
        if (m.dead || m.mapId !== p.mapId) continue;
        if (m.summonerId && m.owner && m.owner.id === p.id) continue;
        if (dist(m.x, m.y, cx, cy) > radius) continue;
        skillDamage(world, p, m, skillId, lv, power);
        if (skillId === 'warrior_roar') {
          world.stuns.set(m.id, t + (skill.duration?.[lv] ?? 3) * 1000);
        }
      }
      // 對玩家(全體模式)
      for (const pl of world.playersInMap(p.mapId)) {
        if (pl === p || pl.dead) continue;
        if (dist(pl.x, pl.y, cx, cy) > radius) continue;
        if (!canAttackPlayer(p, pl)) continue;
        skillDamage(world, p, pl, skillId, lv, power);
      }
      break;
    }
    case 'ground': {
      // 火牆
      const fx = tx ?? p.x, fy = ty ?? p.y;
      const id = nextId();
      world.fires.set(id, {
        id, map: p.map, x: fx, y: fy, radius: skill.aoeRadius || 1.5,
        until: t + (skill.duration?.[lv] ?? 10) * 1000,
        dps: Math.max(3, Math.round(p.stats.magic * power * (skill.dot?.perTick ?? 0.2) * 2)),
        owner: p,
      });
      world.effect(p, 'firewall');
      break;
    }
    case 'self': {
      if (skillId === 'taoist_heal') {
        const heal = skill.healPower?.[lv] ?? 40;
        p.hp = Math.min(p.stats.maxHp, p.hp + heal);
        world.damageNumber(p, heal, false, true);
        world.effect(p, 'heal');
      } else if (skillId === 'taoist_armor') {
        p.buffs[skillId] = { until: t + (skill.duration?.[lv] ?? 30) * 1000, level: lv };
        p.recomputeStats();
        world.effect(p, 'buff');
        world.notify(p, 'msg.buff_applied');
      } else if (skillId === 'taoist_invis') {
        p.buffs[skillId] = { until: t + (skill.duration?.[lv] ?? 5) * 1000, level: lv };
        world.effect(p, 'invis');
        world.notify(p, 'msg.invis');
      }
      break;
    }
    case 'summon': {
      const summonId = skill.summonId;
      if (!summonId) break;
      // 移除舊召喚
      if (p.summonId) {
        const old = world.monsters.get(p.summonId);
        if (old) {
          old.dead = true;
          world.monsters.delete(old.id);
        }
      }
      const def = getMonster(summonId);
      if (!def) break;
      let sx = p.x + 1, sy = p.y;
      if (p.map.blockedAt(sx, sy, 0.3)) { sx = p.x - 1; }
      const m = new Monster(p.map, sx, sy, summonId);
      m.owner = p;
      m.summonerId = p.id;
      m.hp = def.hp + p.stats.tao * 10;
      world.monsters.set(m.id, m);
      p.summonId = m.id;
      world.effect(p, 'summon');
      world.notify(p, 'msg.summoned');
      break;
    }
  }
}

export function basicAttack(world: World, p: Player, targetId: string) {
  const t = now();
  if (t < p.nextAttackAt) return;
  const target = world.findEntity(p.mapId, targetId);
  if (!(target instanceof Player || target instanceof Monster)) {
    world.notify(p, 'msg.need_target');
    return;
  }
  if (target.dead) return;
  if (target instanceof Player) {
    if (target === p) return;
    if (!canAttackPlayer(p, target)) {
      world.notify(p, 'msg.no_pk_target');
      return;
    }
    if (world.isInSafeZone(p.mapId, target.x, target.y)) {
      world.notify(p, 'msg.safe_zone');
      return;
    }
  }
  const range = p.classId === 1 ? 1.8 : 5.5;
  if (dist(p.x, p.y, target.x, target.y) > range) {
    world.notify(p, 'msg.out_of_range');
    return;
  }
  p.nextAttackAt = t + p.stats.atkSpeed * 1000;
  const isRanged = p.classId !== 1;
  let res;
  if (isRanged) {
    const val = p.classId === 2 ? p.stats.magic : p.stats.tao;
    const hitChance = Math.max(0.2, 0.88 + (p.stats.acc - (target instanceof Player ? target.stats.agi : target.def.agi)) * 0.025);
    if (Math.random() > hitChance) {
      res = { hit: false, crit: false, dodge: true, damage: 0 };
    } else {
      let dmg = val * (0.85 + Math.random() * 0.3);
      const crit = Math.random() < 0.06;
      if (crit) dmg *= 1.6;
      const mdef = target instanceof Player ? target.stats.mdef : target.def.mdef;
      res = { hit: true, crit, dodge: false, damage: Math.max(1, Math.round(dmg - mdef * 0.8)) };
    }
  } else {
    res = physicalDamage(p, target, 1);
  }
  world.effect(p, isRanged ? 'shoot' : 'slash');
  if (res.hit) world.sfx(p, 'hit');
  world.applyPlayerHit(p, target, res, isRanged ? 'magic' : 'slash');
}

export function monsterBasicAttackTick(world: World, m: Monster, target: Player) {
  world.monsterAttack(m, target);
}
