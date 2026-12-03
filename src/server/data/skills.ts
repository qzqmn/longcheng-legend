// Skill database — 三職業各 8 技,致敬經典技能節奏(7 級學首技、35 級學大招)
import type { SkillDef } from '../types';

export const SKILLS: Record<string, SkillDef> = {};

function reg(def: SkillDef) { SKILLS[def.id] = def; }

// ================= 戰士 =================
reg({ id: 'warrior_basic', classReq: 1, name: 'skill.warrior_basic', type: 'passive', levelReq: 7, maxLevel: 3, mpCost: [0, 0, 0, 0], cooldown: [0, 0, 0, 0], range: 0, power: [0, 0, 0, 0], desc: 'skill.d_warrior_basic',
  passive: { acc: 2, perLevel: { acc: 2, atkMax: 1 } } });
reg({ id: 'warrior_slash', classReq: 1, name: 'skill.warrior_slash', type: 'target', levelReq: 12, maxLevel: 3, mpCost: [4, 6, 8, 10], cooldown: [3, 2.8, 2.6, 2.4], range: 2.5, power: [1.3, 1.45, 1.6, 1.8], desc: 'skill.d_warrior_slash' });
reg({ id: 'warrior_pierce', classReq: 1, name: 'skill.warrior_pierce', type: 'target', levelReq: 19, maxLevel: 3, mpCost: [8, 10, 12, 14], cooldown: [5, 4.5, 4, 3.5], range: 2.5, power: [1.6, 1.8, 2.0, 2.3], desc: 'skill.d_warrior_pierce' });
reg({ id: 'warrior_moon', classReq: 1, name: 'skill.warrior_moon', type: 'aoe', levelReq: 25, maxLevel: 3, mpCost: [12, 15, 18, 21], cooldown: [6, 5.5, 5, 4.5], range: 2.2, power: [1.2, 1.35, 1.5, 1.7], aoeRadius: 2.2, desc: 'skill.d_warrior_moon' });
reg({ id: 'warrior_charge', classReq: 1, name: 'skill.warrior_charge', type: 'target', levelReq: 30, maxLevel: 3, mpCost: [10, 12, 14, 16], cooldown: [8, 7.5, 7, 6.5], range: 6, power: [0.8, 0.9, 1.0, 1.15], desc: 'skill.d_warrior_charge' });
reg({ id: 'warrior_roar', classReq: 1, name: 'skill.warrior_roar', type: 'aoe', levelReq: 32, maxLevel: 3, mpCost: [15, 18, 21, 24], cooldown: [10, 9, 8, 7], range: 0, power: [0, 0, 0, 0], aoeRadius: 3, duration: [3, 4, 5, 6], desc: 'skill.d_warrior_roar' });
reg({ id: 'warrior_flame', classReq: 1, name: 'skill.warrior_flame', type: 'target', levelReq: 35, maxLevel: 3, mpCost: [20, 24, 28, 32], cooldown: [9, 8, 7, 6], range: 2.5, power: [2.2, 2.5, 2.8, 3.2], desc: 'skill.d_warrior_flame' });
reg({ id: 'warrior_sky', classReq: 1, name: 'skill.warrior_sky', type: 'aoe', levelReq: 42, maxLevel: 3, mpCost: [30, 35, 40, 45], cooldown: [12, 11, 10, 9], range: 3, power: [1.8, 2.0, 2.25, 2.6], aoeRadius: 3, desc: 'skill.d_warrior_sky' });

// ================= 法師 =================
reg({ id: 'wizard_fireball', classReq: 2, name: 'skill.wizard_fireball', type: 'target', levelReq: 7, maxLevel: 3, mpCost: [6, 8, 10, 12], cooldown: [1.6, 1.5, 1.4, 1.3], range: 8, power: [1.15, 1.3, 1.45, 1.65], desc: 'skill.d_wizard_fireball' });
reg({ id: 'wizard_bolt', classReq: 2, name: 'skill.wizard_bolt', type: 'target', levelReq: 14, maxLevel: 3, mpCost: [12, 15, 18, 21], cooldown: [2.5, 2.3, 2.1, 1.9], range: 8, power: [1.5, 1.7, 1.9, 2.2], desc: 'skill.d_wizard_bolt' });
reg({ id: 'wizard_repel', classReq: 2, name: 'skill.wizard_repel', type: 'aoe', levelReq: 19, maxLevel: 3, mpCost: [15, 18, 21, 24], cooldown: [8, 7.5, 7, 6.5], range: 0, power: [0.5, 0.6, 0.7, 0.85], aoeRadius: 2, duration: [1, 1.5, 2, 2.5], desc: 'skill.d_wizard_repel' });
reg({ id: 'wizard_firewall', classReq: 2, name: 'skill.wizard_firewall', type: 'ground', levelReq: 24, maxLevel: 3, mpCost: [25, 30, 35, 40], cooldown: [6, 5.5, 5, 4.5], range: 6, power: [0.35, 0.5, 0.65, 0.85], aoeRadius: 1.5, duration: [10, 12, 14, 16], dot: { perTick: 0.25, tickMs: 800 }, desc: 'skill.d_wizard_firewall' });
reg({ id: 'wizard_charm', classReq: 2, name: 'skill.wizard_charm', type: 'target', levelReq: 28, maxLevel: 3, mpCost: [20, 24, 28, 32], cooldown: [15, 13, 11, 9], range: 6, power: [0, 0, 0, 0], duration: [20, 30, 40, 50], desc: 'skill.d_wizard_charm' });
reg({ id: 'wizard_lightning', classReq: 2, name: 'skill.wizard_lightning', type: 'target', levelReq: 32, maxLevel: 3, mpCost: [28, 33, 38, 43], cooldown: [3.5, 3.2, 2.9, 2.6], range: 8, power: [1.9, 2.15, 2.4, 2.75], desc: 'skill.d_wizard_lightning' });
reg({ id: 'wizard_ice', classReq: 2, name: 'skill.wizard_ice', type: 'aoe', levelReq: 35, maxLevel: 3, mpCost: [32, 38, 44, 50], cooldown: [7, 6.5, 6, 5.5], range: 7, power: [1.6, 1.8, 2.0, 2.3], aoeRadius: 2.5, duration: [1.5, 2, 2.5, 3], desc: 'skill.d_wizard_ice' });
reg({ id: 'wizard_meteor', classReq: 2, name: 'skill.wizard_meteor', type: 'aoe', levelReq: 42, maxLevel: 3, mpCost: [45, 52, 60, 68], cooldown: [10, 9.5, 9, 8.5], range: 7, power: [1.4, 1.6, 1.8, 2.1], aoeRadius: 3, desc: 'skill.d_wizard_meteor' });

// ================= 道士 =================
reg({ id: 'taoist_heal', classReq: 3, name: 'skill.taoist_heal', type: 'self', levelReq: 7, maxLevel: 3, mpCost: [10, 12, 15, 18], cooldown: [3, 2.8, 2.6, 2.4], range: 0, power: [0, 0, 0, 0], healPower: [40, 60, 85, 120], desc: 'skill.d_taoist_heal' });
reg({ id: 'taoist_talisman', classReq: 3, name: 'skill.taoist_talisman', type: 'target', levelReq: 12, maxLevel: 3, mpCost: [8, 10, 12, 14], cooldown: [1.8, 1.7, 1.6, 1.5], range: 7, power: [1.3, 1.5, 1.7, 2.0], desc: 'skill.d_taoist_talisman' });
reg({ id: 'taoist_poison', classReq: 3, name: 'skill.taoist_poison', type: 'target', levelReq: 16, maxLevel: 3, mpCost: [10, 13, 16, 19], cooldown: [4, 3.8, 3.6, 3.4], range: 6, power: [0.5, 0.6, 0.7, 0.85], duration: [8, 10, 12, 14], dot: { perTick: 0.3, tickMs: 1000 }, desc: 'skill.d_taoist_poison' });
reg({ id: 'taoist_invis', classReq: 3, name: 'skill.taoist_invis', type: 'self', levelReq: 20, maxLevel: 3, mpCost: [15, 18, 21, 24], cooldown: [15, 14, 13, 12], range: 0, power: [0, 0, 0, 0], duration: [5, 8, 11, 15], desc: 'skill.d_taoist_invis' });
reg({ id: 'taoist_skeleton', classReq: 3, name: 'skill.taoist_skeleton', type: 'summon', levelReq: 23, maxLevel: 3, mpCost: [20, 25, 30, 35], cooldown: [10, 9, 8, 7], range: 2, power: [0, 0, 0, 0], summonId: 'summon_skeleton', summonMax: 1, desc: 'skill.d_taoist_skeleton' });
reg({ id: 'taoist_armor', classReq: 3, name: 'skill.taoist_armor', type: 'self', levelReq: 30, maxLevel: 3, mpCost: [18, 22, 26, 30], cooldown: [20, 18, 16, 14], range: 0, power: [0, 0, 0, 0], duration: [30, 45, 60, 90], buff: { def: 3, mdef: 3 }, desc: 'skill.d_taoist_armor' });
reg({ id: 'taoist_beast', classReq: 3, name: 'skill.taoist_beast', type: 'summon', levelReq: 35, maxLevel: 3, mpCost: [40, 45, 50, 55], cooldown: [10, 9, 8, 7], range: 2, power: [0, 0, 0, 0], summonId: 'summon_beast', summonMax: 1, desc: 'skill.d_taoist_beast' });
reg({ id: 'taoist_groupheal', classReq: 3, name: 'skill.taoist_groupheal', type: 'aoe', levelReq: 42, maxLevel: 3, mpCost: [40, 46, 52, 58], cooldown: [12, 11, 10, 9], range: 0, power: [0, 0, 0, 0], aoeRadius: 4, healPower: [80, 110, 150, 200], desc: 'skill.d_taoist_groupheal' });

export function getSkill(id: string): SkillDef | undefined {
  return SKILLS[id];
}

// 技能熟練度:每次施放 +exp,每級所需
export function skillExpForLevel(level: number): number {
  // 0->1: 100, 1->2: 400, 2->3: 1200
  return [100, 400, 1200][level] || 1200;
}
