// Build the client-facing self state payload
import { expToNext } from '../data/exp';
import type { Player } from './entity';

export function buildSelfState(p: Player) {
  const equip: Record<string, unknown> = {};
  for (const [slot, item] of Object.entries(p.equip)) {
    equip[slot] = item ? { def: item.def, q: item.q, bonus: item.bonus, dur: item.dur } : null;
  }
  return {
    id: p.id,
    name: p.name,
    classId: p.classId,
    gender: p.gender,
    level: p.level,
    exp: p.exp,
    expNext: expToNext(p.level),
    gold: p.gold,
    hp: Math.ceil(p.hp),
    mp: Math.ceil(p.mp),
    maxHp: p.stats.maxHp,
    maxMp: p.stats.maxMp,
    atkMin: p.stats.atkMin,
    atkMax: p.stats.atkMax,
    magic: p.stats.magic,
    tao: p.stats.tao,
    def: p.stats.def,
    mdef: p.stats.mdef,
    acc: p.stats.acc,
    agi: p.stats.agi,
    luck: p.stats.luck,
    atkSpeed: p.stats.atkSpeed,
    weight: p.stats.weight,
    maxWeight: p.stats.maxWeight,
    pk: Math.floor(p.pk),
    redName: p.redName > 0,
    attackMode: p.attackMode,
    guildId: p.guildId,
    guildRank: p.guildRank,
    bag: p.bag.map(i => i ? { uid: i.uid, def: i.def, q: i.q, bonus: i.bonus, dur: i.dur, n: i.n } : null),
    equip,
    warehouse: p.warehouse.map(i => i ? { uid: i.uid, def: i.def, q: i.q, bonus: i.bonus, dur: i.dur, n: i.n } : null),
    skills: p.skills,
    signin: p.signin,
    quest: p.quest,
    settings: p.settings,
    isGm: p.isGm,
  };
}
