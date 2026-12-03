// Item database — 原創名稱,致敬經典三職業裝備體系
import type { ItemDef } from '../types';

const I = (id: string, def: Omit<ItemDef, 'id'>): ItemDef => ({ id, ...def });

export const ITEMS: Record<string, ItemDef> = {};

function reg(def: ItemDef) { ITEMS[def.id] = def; }

// ---------- 武器:戰士(劍) ----------
reg(I('w_wood_sword', { name: 'item.w_wood_sword', type: 'weapon', classReq: 1, levelReq: 1, baseQuality: 0, stats: { atkMin: 2, atkMax: 5 }, attackSpeed: 1.3, buy: 100, sell: 20, dur: 30, stack: 1, icon: 'sword', desc: 'item.d_w_wood_sword' }));
reg(I('w_iron_sword', { name: 'item.w_iron_sword', type: 'weapon', classReq: 1, levelReq: 10, baseQuality: 1, stats: { atkMin: 5, atkMax: 12, acc: 1 }, attackSpeed: 1.2, buy: 900, sell: 180, dur: 35, stack: 1, icon: 'sword', desc: 'item.d_w_iron_sword' }));
reg(I('w_steel_sword', { name: 'item.w_steel_sword', type: 'weapon', classReq: 1, levelReq: 18, baseQuality: 2, stats: { atkMin: 9, atkMax: 20, acc: 2 }, attackSpeed: 1.15, buy: 3500, sell: 700, dur: 40, stack: 1, icon: 'sword', desc: 'item.d_w_steel_sword' }));
reg(I('w_dark_steel', { name: 'item.w_dark_steel', type: 'weapon', classReq: 1, levelReq: 26, baseQuality: 2, stats: { atkMin: 14, atkMax: 30, acc: 3 }, attackSpeed: 1.1, buy: 9000, sell: 1800, dur: 45, stack: 1, icon: 'sword', desc: 'item.d_w_dark_steel' }));
reg(I('w_flame_dragon', { name: 'item.w_flame_dragon', type: 'weapon', classReq: 1, levelReq: 35, baseQuality: 4, stats: { atkMin: 24, atkMax: 48, acc: 4, hp: 40 }, attackSpeed: 1.05, buy: 30000, sell: 6000, dur: 50, stack: 1, icon: 'sword', desc: 'item.d_w_flame_dragon' }));
reg(I('w_dragoncity', { name: 'item.w_dragoncity', type: 'weapon', classReq: 1, levelReq: 45, baseQuality: 4, stats: { atkMin: 38, atkMax: 72, acc: 5, hp: 80 }, attackSpeed: 1.0, buy: 80000, sell: 16000, dur: 55, stack: 1, icon: 'sword', desc: 'item.d_w_dragoncity' }));
reg(I('w_overlord', { name: 'item.w_overlord', type: 'weapon', classReq: 1, levelReq: 52, baseQuality: 4, stats: { atkMin: 52, atkMax: 96, acc: 7, hp: 120, luck: 1 }, attackSpeed: 0.95, buy: 200000, sell: 40000, dur: 60, stack: 1, icon: 'sword', desc: 'item.d_w_overlord' }));

// ---------- 武器:法師(法杖) ----------
reg(I('w_novice_staff', { name: 'item.w_novice_staff', type: 'weapon', classReq: 2, levelReq: 1, baseQuality: 0, stats: { magic: 3 }, attackSpeed: 1.5, buy: 100, sell: 20, dur: 25, stack: 1, icon: 'staff', desc: 'item.d_w_novice_staff' }));
reg(I('w_apprentice_staff', { name: 'item.w_apprentice_staff', type: 'weapon', classReq: 2, levelReq: 10, baseQuality: 1, stats: { magic: 7, mp: 20 }, attackSpeed: 1.4, buy: 900, sell: 180, dur: 30, stack: 1, icon: 'staff', desc: 'item.d_w_apprentice_staff' }));
reg(I('w_moonlight', { name: 'item.w_moonlight', type: 'weapon', classReq: 2, levelReq: 18, baseQuality: 2, stats: { magic: 12, mp: 40 }, attackSpeed: 1.35, buy: 3500, sell: 700, dur: 35, stack: 1, icon: 'staff', desc: 'item.d_w_moonlight' }));
reg(I('w_ghost_staff', { name: 'item.w_ghost_staff', type: 'weapon', classReq: 2, levelReq: 26, baseQuality: 2, stats: { magic: 18, mp: 70 }, attackSpeed: 1.3, buy: 9000, sell: 1800, dur: 40, stack: 1, icon: 'staff', desc: 'item.d_w_ghost_staff' }));
reg(I('w_frost_staff', { name: 'item.w_frost_staff', type: 'weapon', classReq: 2, levelReq: 35, baseQuality: 4, stats: { magic: 29, mp: 120, hp: 30 }, attackSpeed: 1.25, buy: 30000, sell: 6000, dur: 45, stack: 1, icon: 'staff', desc: 'item.d_w_frost_staff' }));
reg(I('w_chaos_staff', { name: 'item.w_chaos_staff', type: 'weapon', classReq: 2, levelReq: 45, baseQuality: 4, stats: { magic: 44, mp: 200, hp: 60 }, attackSpeed: 1.2, buy: 80000, sell: 16000, dur: 50, stack: 1, icon: 'staff', desc: 'item.d_w_chaos_staff' }));
reg(I('w_starfall', { name: 'item.w_starfall', type: 'weapon', classReq: 2, levelReq: 52, baseQuality: 4, stats: { magic: 60, mp: 300, hp: 100, luck: 1 }, attackSpeed: 1.15, buy: 200000, sell: 40000, dur: 55, stack: 1, icon: 'staff', desc: 'item.d_w_starfall' }));

// ---------- 武器:道士(扇) ----------
reg(I('w_peach_fan', { name: 'item.w_peach_fan', type: 'weapon', classReq: 3, levelReq: 1, baseQuality: 0, stats: { tao: 2, atkMin: 1, atkMax: 3 }, attackSpeed: 1.4, buy: 100, sell: 20, dur: 25, stack: 1, icon: 'fan', desc: 'item.d_w_peach_fan' }));
reg(I('w_whisk', { name: 'item.w_whisk', type: 'weapon', classReq: 3, levelReq: 10, baseQuality: 1, stats: { tao: 5, atkMin: 2, atkMax: 6 }, attackSpeed: 1.35, buy: 900, sell: 180, dur: 30, stack: 1, icon: 'fan', desc: 'item.d_w_whisk' }));
reg(I('w_tao_fan', { name: 'item.w_tao_fan', type: 'weapon', classReq: 3, levelReq: 18, baseQuality: 2, stats: { tao: 9, atkMin: 4, atkMax: 10 }, attackSpeed: 1.3, buy: 3500, sell: 700, dur: 35, stack: 1, icon: 'fan', desc: 'item.d_w_tao_fan' }));
reg(I('w_dragon_fan', { name: 'item.w_dragon_fan', type: 'weapon', classReq: 3, levelReq: 26, baseQuality: 2, stats: { tao: 14, atkMin: 6, atkMax: 15 }, attackSpeed: 1.25, buy: 9000, sell: 1800, dur: 40, stack: 1, icon: 'fan', desc: 'item.d_w_dragon_fan' }));
reg(I('w_holy_fan', { name: 'item.w_holy_fan', type: 'weapon', classReq: 3, levelReq: 35, baseQuality: 4, stats: { tao: 22, atkMin: 10, atkMax: 24, mp: 60 }, attackSpeed: 1.2, buy: 30000, sell: 6000, dur: 45, stack: 1, icon: 'fan', desc: 'item.d_w_holy_fan' }));
reg(I('w_universe_fan', { name: 'item.w_universe_fan', type: 'weapon', classReq: 3, levelReq: 45, baseQuality: 4, stats: { tao: 34, atkMin: 16, atkMax: 36, mp: 100 }, attackSpeed: 1.15, buy: 80000, sell: 16000, dur: 50, stack: 1, icon: 'fan', desc: 'item.d_w_universe_fan' }));
reg(I('w_rebirth_fan', { name: 'item.w_rebirth_fan', type: 'weapon', classReq: 3, levelReq: 52, baseQuality: 4, stats: { tao: 47, atkMin: 22, atkMax: 48, mp: 160, luck: 1 }, attackSpeed: 1.1, buy: 200000, sell: 40000, dur: 55, stack: 1, icon: 'fan', desc: 'item.d_w_rebirth_fan' }));

// ---------- 衣服 ----------
reg(I('a_cloth_robe', { name: 'item.a_cloth_robe', type: 'armor', classReq: 0, levelReq: 1, baseQuality: 0, stats: { def: 2, mdef: 1 }, buy: 80, sell: 16, dur: 30, stack: 1, icon: 'armor', desc: 'item.d_a_cloth_robe' }));
reg(I('a_light_leather', { name: 'item.a_light_leather', type: 'armor', classReq: 0, levelReq: 8, baseQuality: 1, stats: { def: 4, mdef: 2, hp: 20 }, buy: 600, sell: 120, dur: 35, stack: 1, icon: 'armor', desc: 'item.d_a_light_leather' }));
reg(I('a_iron_mail', { name: 'item.a_iron_mail', type: 'armor', classReq: 0, levelReq: 16, baseQuality: 1, stats: { def: 7, mdef: 3, hp: 40 }, buy: 2600, sell: 520, dur: 40, stack: 1, icon: 'armor', desc: 'item.d_a_iron_mail' }));
reg(I('a_dark_steel_armor', { name: 'item.a_dark_steel_armor', type: 'armor', classReq: 0, levelReq: 24, baseQuality: 2, stats: { def: 11, mdef: 5, hp: 70 }, buy: 7200, sell: 1440, dur: 45, stack: 1, icon: 'armor', desc: 'item.d_a_dark_steel_armor' }));
reg(I('a_dragon_scale', { name: 'item.a_dragon_scale', type: 'armor', classReq: 0, levelReq: 33, baseQuality: 3, stats: { def: 16, mdef: 8, hp: 110 }, buy: 24000, sell: 4800, dur: 50, stack: 1, icon: 'armor', desc: 'item.d_a_dragon_scale' }));
reg(I('a_king_armor', { name: 'item.a_king_armor', type: 'armor', classReq: 0, levelReq: 42, baseQuality: 4, stats: { def: 22, mdef: 11, hp: 160 }, buy: 65000, sell: 13000, dur: 55, stack: 1, icon: 'armor', desc: 'item.d_a_king_armor' }));
reg(I('a_heaven_armor', { name: 'item.a_heaven_armor', type: 'armor', classReq: 0, levelReq: 50, baseQuality: 4, stats: { def: 29, mdef: 15, hp: 220 }, buy: 160000, sell: 32000, dur: 60, stack: 1, icon: 'armor', desc: 'item.d_a_heaven_armor' }));

// ---------- 頭盔 ----------
reg(I('h_cloth_cap', { name: 'item.h_cloth_cap', type: 'helmet', classReq: 0, levelReq: 5, baseQuality: 0, stats: { def: 1, mdef: 1 }, buy: 120, sell: 24, dur: 25, stack: 1, icon: 'helmet', desc: 'item.d_h_cloth_cap' }));
reg(I('h_leather_helm', { name: 'item.h_leather_helm', type: 'helmet', classReq: 0, levelReq: 12, baseQuality: 1, stats: { def: 2, mdef: 1, hp: 15 }, buy: 700, sell: 140, dur: 30, stack: 1, icon: 'helmet', desc: 'item.d_h_leather_helm' }));
reg(I('h_iron_helm', { name: 'item.h_iron_helm', type: 'helmet', classReq: 0, levelReq: 20, baseQuality: 1, stats: { def: 4, mdef: 2, hp: 30 }, buy: 2800, sell: 560, dur: 35, stack: 1, icon: 'helmet', desc: 'item.d_h_iron_helm' }));
reg(I('h_dark_steel_helm', { name: 'item.h_dark_steel_helm', type: 'helmet', classReq: 0, levelReq: 28, baseQuality: 2, stats: { def: 6, mdef: 3, hp: 50 }, buy: 8000, sell: 1600, dur: 40, stack: 1, icon: 'helmet', desc: 'item.d_h_dark_steel_helm' }));
reg(I('h_dragon_helm', { name: 'item.h_dragon_helm', type: 'helmet', classReq: 0, levelReq: 38, baseQuality: 3, stats: { def: 9, mdef: 5, hp: 80 }, buy: 26000, sell: 5200, dur: 45, stack: 1, icon: 'helmet', desc: 'item.d_h_dragon_helm' }));
reg(I('h_king_helm', { name: 'item.h_king_helm', type: 'helmet', classReq: 0, levelReq: 48, baseQuality: 4, stats: { def: 13, mdef: 7, hp: 120 }, buy: 70000, sell: 14000, dur: 50, stack: 1, icon: 'helmet', desc: 'item.d_h_king_helm' }));

// ---------- 項鏈 ----------
reg(I('n_bone_necklace', { name: 'item.n_bone_necklace', type: 'necklace', classReq: 0, levelReq: 7, baseQuality: 0, stats: { atkMin: 1, atkMax: 2 }, buy: 300, sell: 60, dur: 20, stack: 1, icon: 'necklace', desc: 'item.d_n_bone_necklace' }));
reg(I('n_jade_necklace', { name: 'item.n_jade_necklace', type: 'necklace', classReq: 0, levelReq: 15, baseQuality: 1, stats: { atkMin: 2, atkMax: 4, acc: 1 }, buy: 1600, sell: 320, dur: 25, stack: 1, icon: 'necklace', desc: 'item.d_n_jade_necklace' }));
reg(I('n_gold_necklace', { name: 'item.n_gold_necklace', type: 'necklace', classReq: 0, levelReq: 24, baseQuality: 2, stats: { atkMin: 3, atkMax: 7, acc: 2, hp: 20 }, buy: 7000, sell: 1400, dur: 30, stack: 1, icon: 'necklace', desc: 'item.d_n_gold_necklace' }));
reg(I('n_dragon_heart', { name: 'item.n_dragon_heart', type: 'necklace', classReq: 0, levelReq: 34, baseQuality: 3, stats: { atkMin: 5, atkMax: 10, acc: 3, hp: 50, luck: 1 }, buy: 22000, sell: 4400, dur: 35, stack: 1, icon: 'necklace', desc: 'item.d_n_dragon_heart' }));
reg(I('n_star_pendant', { name: 'item.n_star_pendant', type: 'necklace', classReq: 0, levelReq: 44, baseQuality: 4, stats: { atkMin: 8, atkMax: 15, acc: 4, hp: 80, luck: 2 }, buy: 60000, sell: 12000, dur: 40, stack: 1, icon: 'necklace', desc: 'item.d_n_star_pendant' }));

// ---------- 戒指 ----------
reg(I('r_bronze_ring', { name: 'item.r_bronze_ring', type: 'ring', classReq: 0, levelReq: 6, baseQuality: 0, stats: { atkMin: 1, atkMax: 1, def: 1 }, buy: 250, sell: 50, dur: 20, stack: 1, icon: 'ring', desc: 'item.d_r_bronze_ring' }));
reg(I('r_silver_ring', { name: 'item.r_silver_ring', type: 'ring', classReq: 0, levelReq: 14, baseQuality: 1, stats: { atkMin: 1, atkMax: 3, def: 2 }, buy: 1400, sell: 280, dur: 25, stack: 1, icon: 'ring', desc: 'item.d_r_silver_ring' }));
reg(I('r_gold_ring', { name: 'item.r_gold_ring', type: 'ring', classReq: 0, levelReq: 22, baseQuality: 2, stats: { atkMin: 2, atkMax: 5, def: 3 }, buy: 6000, sell: 1200, dur: 30, stack: 1, icon: 'ring', desc: 'item.d_r_gold_ring' }));
reg(I('r_jade_ring', { name: 'item.r_jade_ring', type: 'ring', classReq: 0, levelReq: 31, baseQuality: 3, stats: { atkMin: 3, atkMax: 7, def: 4, hp: 30 }, buy: 18000, sell: 3600, dur: 35, stack: 1, icon: 'ring', desc: 'item.d_r_jade_ring' }));
reg(I('r_dragon_ring', { name: 'item.r_dragon_ring', type: 'ring', classReq: 0, levelReq: 41, baseQuality: 4, stats: { atkMin: 5, atkMax: 10, def: 6, hp: 60, luck: 1 }, buy: 50000, sell: 10000, dur: 40, stack: 1, icon: 'ring', desc: 'item.d_r_dragon_ring' }));

// ---------- 手鐲 ----------
reg(I('b_leather_bracer', { name: 'item.b_leather_bracer', type: 'bracelet', classReq: 0, levelReq: 4, baseQuality: 0, stats: { def: 1, agi: 1 }, buy: 200, sell: 40, dur: 20, stack: 1, icon: 'bracelet', desc: 'item.d_b_leather_bracer' }));
reg(I('b_iron_bracer', { name: 'item.b_iron_bracer', type: 'bracelet', classReq: 0, levelReq: 11, baseQuality: 1, stats: { def: 2, agi: 1 }, buy: 1000, sell: 200, dur: 25, stack: 1, icon: 'bracelet', desc: 'item.d_b_iron_bracer' }));
reg(I('b_silver_bracer', { name: 'item.b_silver_bracer', type: 'bracelet', classReq: 0, levelReq: 19, baseQuality: 2, stats: { def: 3, agi: 2, acc: 1 }, buy: 3200, sell: 640, dur: 30, stack: 1, icon: 'bracelet', desc: 'item.d_b_silver_bracer' }));
reg(I('b_gold_bracer', { name: 'item.b_gold_bracer', type: 'bracelet', classReq: 0, levelReq: 27, baseQuality: 2, stats: { def: 4, agi: 2, acc: 2 }, buy: 8500, sell: 1700, dur: 35, stack: 1, icon: 'bracelet', desc: 'item.d_b_gold_bracer' }));
reg(I('b_mythic_bracer', { name: 'item.b_mythic_bracer', type: 'bracelet', classReq: 0, levelReq: 36, baseQuality: 3, stats: { def: 6, agi: 3, acc: 3, hp: 40 }, buy: 28000, sell: 5600, dur: 40, stack: 1, icon: 'bracelet', desc: 'item.d_b_mythic_bracer' }));

// ---------- 勳章 ----------
reg(I('m_bronze_medal', { name: 'item.m_bronze_medal', type: 'medal', classReq: 0, levelReq: 10, baseQuality: 1, stats: { atkMin: 1, atkMax: 2, def: 1, hp: 10 }, buy: 1500, sell: 300, dur: 30, stack: 1, icon: 'medal', desc: 'item.d_m_bronze_medal' }));
reg(I('m_silver_medal', { name: 'item.m_silver_medal', type: 'medal', classReq: 0, levelReq: 20, baseQuality: 2, stats: { atkMin: 2, atkMax: 4, def: 2, hp: 25 }, buy: 5000, sell: 1000, dur: 35, stack: 1, icon: 'medal', desc: 'item.d_m_silver_medal' }));
reg(I('m_gold_medal', { name: 'item.m_gold_medal', type: 'medal', classReq: 0, levelReq: 30, baseQuality: 3, stats: { atkMin: 3, atkMax: 7, def: 3, hp: 50 }, buy: 15000, sell: 3000, dur: 40, stack: 1, icon: 'medal', desc: 'item.d_m_gold_medal' }));
reg(I('m_glory_medal', { name: 'item.m_glory_medal', type: 'medal', classReq: 0, levelReq: 40, baseQuality: 4, stats: { atkMin: 5, atkMax: 10, def: 5, hp: 80, luck: 1 }, buy: 45000, sell: 9000, dur: 45, stack: 1, icon: 'medal', desc: 'item.d_m_glory_medal' }));
reg(I('m_dragoncity_medal', { name: 'item.m_dragoncity_medal', type: 'medal', classReq: 0, levelReq: 50, baseQuality: 4, stats: { atkMin: 8, atkMax: 14, def: 7, hp: 120, luck: 2 }, buy: 120000, sell: 24000, dur: 50, stack: 1, icon: 'medal', desc: 'item.d_m_dragoncity_medal' }));

// ---------- 藥水 ----------
reg(I('p_hp_s', { name: 'item.p_hp_s', type: 'potion', classReq: 0, levelReq: 1, baseQuality: 0, stats: {}, buy: 50, sell: 10, dur: 0, stack: 99, icon: 'potion_red', desc: 'item.d_p_hp_s', usable: true, hpRestore: 60 }));
reg(I('p_hp_m', { name: 'item.p_hp_m', type: 'potion', classReq: 0, levelReq: 8, baseQuality: 0, stats: {}, buy: 150, sell: 30, dur: 0, stack: 99, icon: 'potion_red', desc: 'item.d_p_hp_m', usable: true, hpRestore: 140 }));
reg(I('p_hp_l', { name: 'item.p_hp_l', type: 'potion', classReq: 0, levelReq: 20, baseQuality: 1, stats: {}, buy: 400, sell: 80, dur: 0, stack: 99, icon: 'potion_red', desc: 'item.d_p_hp_l', usable: true, hpRestore: 320 }));
reg(I('p_mp_s', { name: 'item.p_mp_s', type: 'potion', classReq: 0, levelReq: 1, baseQuality: 0, stats: {}, buy: 50, sell: 10, dur: 0, stack: 99, icon: 'potion_blue', desc: 'item.d_p_mp_s', usable: true, mpRestore: 50 }));
reg(I('p_mp_m', { name: 'item.p_mp_m', type: 'potion', classReq: 0, levelReq: 8, baseQuality: 0, stats: {}, buy: 150, sell: 30, dur: 0, stack: 99, icon: 'potion_blue', desc: 'item.d_p_mp_m', usable: true, mpRestore: 120 }));
reg(I('p_mp_l', { name: 'item.p_mp_l', type: 'potion', classReq: 0, levelReq: 20, baseQuality: 1, stats: {}, buy: 400, sell: 80, dur: 0, stack: 99, icon: 'potion_blue', desc: 'item.d_p_mp_l', usable: true, mpRestore: 280 }));
reg(I('p_hpmp', { name: 'item.p_hpmp', type: 'potion', classReq: 0, levelReq: 30, baseQuality: 2, stats: {}, buy: 900, sell: 180, dur: 0, stack: 99, icon: 'potion_both', desc: 'item.d_p_hpmp', usable: true, hpRestore: 260, mpRestore: 200 }));

// ---------- 技能書(由打怪掉落,書店不賣高級書) ----------
const BOOKS: [string, string][] = [
  ['book_warrior_basic', 'item.book_warrior_basic'], ['book_warrior_slash', 'item.book_warrior_slash'],
  ['book_warrior_pierce', 'item.book_warrior_pierce'], ['book_warrior_moon', 'item.book_warrior_moon'],
  ['book_warrior_charge', 'item.book_warrior_charge'], ['book_warrior_roar', 'item.book_warrior_roar'],
  ['book_warrior_flame', 'item.book_warrior_flame'], ['book_warrior_sky', 'item.book_warrior_sky'],
  ['book_wizard_fireball', 'item.book_wizard_fireball'], ['book_wizard_bolt', 'item.book_wizard_bolt'],
  ['book_wizard_repel', 'item.book_wizard_repel'], ['book_wizard_firewall', 'item.book_wizard_firewall'],
  ['book_wizard_charm', 'item.book_wizard_charm'], ['book_wizard_lightning', 'item.book_wizard_lightning'],
  ['book_wizard_ice', 'item.book_wizard_ice'], ['book_wizard_meteor', 'item.book_wizard_meteor'],
  ['book_taoist_heal', 'item.book_taoist_heal'], ['book_taoist_talisman', 'item.book_taoist_talisman'],
  ['book_taoist_poison', 'item.book_taoist_poison'], ['book_taoist_invis', 'item.book_taoist_invis'],
  ['book_taoist_skeleton', 'item.book_taoist_skeleton'], ['book_taoist_armor', 'item.book_taoist_armor'],
  ['book_taoist_beast', 'item.book_taoist_beast'], ['book_taoist_groupheal', 'item.book_taoist_groupheal'],
];
for (const [id, nameKey] of BOOKS) {
  reg(I(id, { name: nameKey, type: 'book', classReq: 0, levelReq: 7, baseQuality: 1, stats: {}, buy: 500, sell: 100, dur: 0, stack: 1, icon: 'book', desc: 'item.d_book', skill: id.replace('book_', '') }));
}

// ---------- 礦石 ----------
reg(I('o_copper', { name: 'item.o_copper', type: 'ore', classReq: 0, levelReq: 1, baseQuality: 0, stats: {}, buy: 0, sell: 40, dur: 0, stack: 99, icon: 'ore_copper', desc: 'item.d_o_copper' }));
reg(I('o_silver', { name: 'item.o_silver', type: 'ore', classReq: 0, levelReq: 15, baseQuality: 1, stats: {}, buy: 0, sell: 120, dur: 0, stack: 99, icon: 'ore_silver', desc: 'item.d_o_silver' }));
reg(I('o_gold', { name: 'item.o_gold', type: 'ore', classReq: 0, levelReq: 25, baseQuality: 2, stats: {}, buy: 0, sell: 350, dur: 0, stack: 99, icon: 'ore_gold', desc: 'item.d_o_gold' }));

// ---------- 雜項 ----------
reg(I('guild_token', { name: 'item.guild_token', type: 'token', classReq: 0, levelReq: 1, baseQuality: 2, stats: {}, buy: 0, sell: 500, dur: 0, stack: 10, icon: 'token', desc: 'item.d_guild_token' }));
reg(I('siege_token', { name: 'item.siege_token', type: 'token', classReq: 0, levelReq: 1, baseQuality: 3, stats: {}, buy: 0, sell: 2000, dur: 0, stack: 10, icon: 'token', desc: 'item.d_siege_token' }));
reg(I('pickaxe', { name: 'item.pickaxe', type: 'pickaxe', classReq: 0, levelReq: 1, baseQuality: 0, stats: {}, buy: 800, sell: 160, dur: 50, stack: 1, icon: 'pickaxe', desc: 'item.d_pickaxe' }));
reg(I('town_scroll', { name: 'item.town_scroll', type: 'scroll', classReq: 0, levelReq: 1, baseQuality: 0, stats: {}, buy: 200, sell: 40, dur: 0, stack: 20, icon: 'scroll', desc: 'item.d_town_scroll', usable: true }));
reg(I('exp_elixir', { name: 'item.exp_elixir', type: 'material', classReq: 0, levelReq: 1, baseQuality: 2, stats: {}, buy: 0, sell: 500, dur: 0, stack: 99, icon: 'elixir', desc: 'item.d_exp_elixir', usable: true }));

export function getItem(id: string): ItemDef | undefined {
  return ITEMS[id];
}

export const QUALITY_NAMES = ['quality.white', 'quality.green', 'quality.blue', 'quality.purple', 'quality.gold'];
export const QUALITY_COLORS = ['#ffffff', '#4cff4c', '#4cb8ff', '#c44cff', '#ffcc33'];
