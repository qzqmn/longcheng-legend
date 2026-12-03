// Monster database — 原創怪物名,分佈於各張地圖
import type { MonsterDef } from '../types';

export const MONSTERS: Record<string, MonsterDef> = {};

function reg(def: MonsterDef) { MONSTERS[def.id] = def; }

// ================= 蒼野草原 L1-10 =================
reg({ id: 'chicken', name: 'mon.chicken', level: 1, hp: 8, atkMin: 1, atkMax: 2, def: 0, mdef: 0, acc: 4, agi: 1, exp: 8, attackSpeed: 1.5, moveSpeed: 1.6, aggroRange: 5, goldMin: 1, goldMax: 3, boss: false, sprite: 'chicken', w: 16, h: 16, respawnSec: 12, attackRange: 1.4, desc: 'mon.d_chicken',
  drops: [{ item: 'p_hp_s', chance: 0.12 }, { item: 'p_mp_s', chance: 0.08 }] });
reg({ id: 'deer', name: 'mon.deer', level: 3, hp: 20, atkMin: 2, atkMax: 4, def: 1, mdef: 0, acc: 5, agi: 2, exp: 16, attackSpeed: 1.4, moveSpeed: 2.0, aggroRange: 5, goldMin: 2, goldMax: 5, boss: false, sprite: 'deer', w: 16, h: 16, respawnSec: 15, attackRange: 1.4, desc: 'mon.d_deer',
  drops: [{ item: 'p_hp_s', chance: 0.15 }] });
reg({ id: 'scarecrow', name: 'mon.scarecrow', level: 4, hp: 28, atkMin: 3, atkMax: 6, def: 1, mdef: 0, acc: 5, agi: 1, exp: 22, attackSpeed: 1.5, moveSpeed: 1.2, aggroRange: 6, goldMin: 3, goldMax: 7, boss: false, sprite: 'scarecrow', w: 16, h: 16, respawnSec: 18, attackRange: 1.4, desc: 'mon.d_scarecrow',
  drops: [{ item: 'p_hp_s', chance: 0.18 }, { item: 'a_cloth_robe', chance: 0.02 }, { item: 'w_wood_sword', chance: 0.015 }] });
reg({ id: 'grey_cat', name: 'mon.grey_cat', level: 5, hp: 35, atkMin: 4, atkMax: 8, def: 2, mdef: 0, acc: 6, agi: 3, exp: 30, attackSpeed: 1.3, moveSpeed: 2.2, aggroRange: 6, goldMin: 4, goldMax: 9, boss: false, sprite: 'grey_cat', w: 16, h: 16, respawnSec: 20, attackRange: 1.4, desc: 'mon.d_grey_cat',
  drops: [{ item: 'p_hp_s', chance: 0.2 }, { item: 'b_leather_bracer', chance: 0.03 }, { item: 'book_warrior_basic', chance: 0.02 }] });
reg({ id: 'wolf', name: 'mon.wolf', level: 7, hp: 50, atkMin: 6, atkMax: 12, def: 3, mdef: 1, acc: 7, agi: 3, exp: 45, attackSpeed: 1.2, moveSpeed: 2.5, aggroRange: 7, goldMin: 6, goldMax: 14, boss: false, sprite: 'wolf', w: 16, h: 16, respawnSec: 25, attackRange: 1.4, desc: 'mon.d_wolf',
  drops: [{ item: 'p_hp_s', chance: 0.22 }, { item: 'p_mp_s', chance: 0.12 }, { item: 'r_bronze_ring', chance: 0.03 }, { item: 'book_wizard_fireball', chance: 0.02 }, { item: 'book_taoist_heal', chance: 0.02 }] });
reg({ id: 'orc_grunt', name: 'mon.orc_grunt', level: 8, hp: 65, atkMin: 8, atkMax: 15, def: 4, mdef: 1, acc: 7, agi: 2, exp: 55, attackSpeed: 1.3, moveSpeed: 1.8, aggroRange: 7, goldMin: 8, goldMax: 18, boss: false, sprite: 'orc_grunt', w: 16, h: 16, respawnSec: 30, attackRange: 1.4, desc: 'mon.d_orc_grunt',
  drops: [{ item: 'p_hp_s', chance: 0.25 }, { item: 'n_bone_necklace', chance: 0.04 }, { item: 'a_light_leather', chance: 0.03 }, { item: 'w_iron_sword', chance: 0.02 }] });
reg({ id: 'cyclops_boar', name: 'mon.cyclops_boar', level: 10, hp: 420, atkMin: 14, atkMax: 26, def: 7, mdef: 4, acc: 9, agi: 2, exp: 220, attackSpeed: 1.2, moveSpeed: 1.9, aggroRange: 8, goldMin: 120, goldMax: 260, boss: true, sprite: 'cyclops_boar', w: 24, h: 24, respawnSec: 1800, attackRange: 1.6, desc: 'mon.d_cyclops_boar',
  drops: [
    { item: 'p_hp_m', chance: 1, min: 2, max: 4 }, { item: 'p_mp_m', chance: 1, min: 1, max: 3 },
    { item: 'w_iron_sword', chance: 0.25 }, { item: 'w_apprentice_staff', chance: 0.25 }, { item: 'w_whisk', chance: 0.25 },
    { item: 'a_light_leather', chance: 0.3 }, { item: 'h_leather_helm', chance: 0.2 },
    { item: 'book_warrior_slash', chance: 0.2 }, { item: 'book_wizard_bolt', chance: 0.2 }, { item: 'book_taoist_talisman', chance: 0.2 },
    { item: 'guild_token', chance: 0.5 },
  ] });

// ================= 獸人洞窟 L7-15 =================
reg({ id: 'cave_bat', name: 'mon.cave_bat', level: 9, hp: 55, atkMin: 9, atkMax: 16, def: 3, mdef: 2, acc: 9, agi: 6, exp: 60, attackSpeed: 1.1, moveSpeed: 2.6, aggroRange: 7, goldMin: 8, goldMax: 16, boss: false, sprite: 'cave_bat', w: 16, h: 16, respawnSec: 22, attackRange: 1.4, desc: 'mon.d_cave_bat',
  drops: [{ item: 'p_hp_s', chance: 0.2 }, { item: 'p_mp_s', chance: 0.2 }, { item: 'book_warrior_slash', chance: 0.02 }] });
reg({ id: 'spider', name: 'mon.spider', level: 11, hp: 80, atkMin: 11, atkMax: 20, def: 5, mdef: 2, acc: 8, agi: 4, exp: 85, attackSpeed: 1.2, moveSpeed: 2.0, aggroRange: 6, goldMin: 10, goldMax: 22, boss: false, sprite: 'spider', w: 16, h: 16, respawnSec: 25, attackRange: 1.5, desc: 'mon.d_spider',
  drops: [{ item: 'p_hp_m', chance: 0.15 }, { item: 'b_iron_bracer', chance: 0.04 }, { item: 'book_taoist_poison', chance: 0.02 }] });
reg({ id: 'orc_archer', name: 'mon.orc_archer', level: 12, hp: 85, atkMin: 13, atkMax: 22, def: 5, mdef: 3, acc: 10, agi: 4, exp: 100, attackSpeed: 1.3, moveSpeed: 1.8, aggroRange: 8, goldMin: 12, goldMax: 26, boss: false, sprite: 'orc_archer', w: 16, h: 16, respawnSec: 28, attackRange: 5, desc: 'mon.d_orc_archer',
  drops: [{ item: 'p_hp_m', chance: 0.15 }, { item: 'r_silver_ring', chance: 0.04 }, { item: 'book_wizard_repel', chance: 0.02 }] });
reg({ id: 'orc_shaman', name: 'mon.orc_shaman', level: 13, hp: 95, atkMin: 12, atkMax: 20, def: 5, mdef: 6, acc: 9, agi: 3, exp: 120, attackSpeed: 1.4, moveSpeed: 1.7, aggroRange: 7, goldMin: 14, goldMax: 30, boss: false, sprite: 'orc_shaman', w: 16, h: 16, respawnSec: 30, attackRange: 4, desc: 'mon.d_orc_shaman',
  drops: [{ item: 'p_mp_m', chance: 0.2 }, { item: 'w_moonlight', chance: 0.03 }, { item: 'book_wizard_firewall', chance: 0.02 }] });
reg({ id: 'skeleton_soldier', name: 'mon.skeleton_soldier', level: 14, hp: 110, atkMin: 15, atkMax: 26, def: 7, mdef: 3, acc: 9, agi: 3, exp: 140, attackSpeed: 1.2, moveSpeed: 1.9, aggroRange: 7, goldMin: 15, goldMax: 32, boss: false, sprite: 'skeleton_soldier', w: 16, h: 16, respawnSec: 30, attackRange: 1.4, isUndead: true, desc: 'mon.d_skeleton_soldier',
  drops: [{ item: 'p_hp_m', chance: 0.18 }, { item: 'w_steel_sword', chance: 0.03 }, { item: 'book_taoist_skeleton', chance: 0.025 }] });
reg({ id: 'cave_worm', name: 'mon.cave_worm', level: 15, hp: 130, atkMin: 16, atkMax: 28, def: 8, mdef: 3, acc: 8, agi: 2, exp: 160, attackSpeed: 1.3, moveSpeed: 1.5, aggroRange: 6, goldMin: 16, goldMax: 36, boss: false, sprite: 'cave_worm', w: 16, h: 16, respawnSec: 32, attackRange: 1.4, desc: 'mon.d_cave_worm',
  drops: [{ item: 'p_hp_m', chance: 0.2 }, { item: 'a_iron_mail', chance: 0.03 }, { item: 'book_wizard_lightning', chance: 0.02 }] });

// ================= 古神廟 L14-24 =================
reg({ id: 'temple_guard', name: 'mon.temple_guard', level: 16, hp: 150, atkMin: 18, atkMax: 30, def: 9, mdef: 4, acc: 9, agi: 3, exp: 185, attackSpeed: 1.2, moveSpeed: 1.7, aggroRange: 7, goldMin: 18, goldMax: 40, boss: false, sprite: 'temple_guard', w: 16, h: 16, respawnSec: 32, attackRange: 1.4, desc: 'mon.d_temple_guard',
  drops: [{ item: 'p_hp_m', chance: 0.2 }, { item: 'h_iron_helm', chance: 0.035 }, { item: 'book_warrior_pierce', chance: 0.025 }] });
reg({ id: 'zombie', name: 'mon.zombie', level: 17, hp: 170, atkMin: 20, atkMax: 33, def: 10, mdef: 4, acc: 8, agi: 2, exp: 210, attackSpeed: 1.35, moveSpeed: 1.4, aggroRange: 6, goldMin: 20, goldMax: 44, boss: false, sprite: 'zombie', w: 16, h: 16, respawnSec: 34, attackRange: 1.4, isUndead: true, desc: 'mon.d_zombie',
  drops: [{ item: 'p_hp_m', chance: 0.22 }, { item: 'n_gold_necklace', chance: 0.03 }, { item: 'book_taoist_invis', chance: 0.025 }] });
reg({ id: 'wraith', name: 'mon.wraith', level: 19, hp: 185, atkMin: 22, atkMax: 36, def: 9, mdef: 10, acc: 10, agi: 5, exp: 250, attackSpeed: 1.3, moveSpeed: 2.2, aggroRange: 8, goldMin: 24, goldMax: 52, boss: false, sprite: 'wraith', w: 16, h: 16, respawnSec: 36, attackRange: 2, isUndead: true, desc: 'mon.d_wraith',
  drops: [{ item: 'p_mp_m', chance: 0.22 }, { item: 'w_dark_steel', chance: 0.03 }, { item: 'book_wizard_ice', chance: 0.02 }] });
reg({ id: 'gargoyle', name: 'mon.gargoyle', level: 21, hp: 220, atkMin: 25, atkMax: 40, def: 13, mdef: 8, acc: 9, agi: 4, exp: 300, attackSpeed: 1.25, moveSpeed: 2.0, aggroRange: 7, goldMin: 28, goldMax: 60, boss: false, sprite: 'gargoyle', w: 16, h: 16, respawnSec: 38, attackRange: 1.4, desc: 'mon.d_gargoyle',
  drops: [{ item: 'p_hp_m', chance: 0.22 }, { item: 'b_silver_bracer', chance: 0.04 }, { item: 'book_wizard_meteor', chance: 0.02 }] });
reg({ id: 'temple_pontiff', name: 'mon.temple_pontiff', level: 22, hp: 2600, atkMin: 34, atkMax: 56, def: 16, mdef: 14, acc: 13, agi: 4, exp: 1400, attackSpeed: 1.2, moveSpeed: 1.8, aggroRange: 9, goldMin: 400, goldMax: 800, boss: true, sprite: 'temple_pontiff', w: 24, h: 24, respawnSec: 3600, attackRange: 3, bossSkills: ['boss_bolt', 'boss_aoe'], desc: 'mon.d_temple_pontiff',
  drops: [
    { item: 'p_hp_l', chance: 1, min: 2, max: 4 }, { item: 'p_mp_l', chance: 1, min: 1, max: 3 },
    { item: 'w_steel_sword', chance: 0.4 }, { item: 'w_moonlight', chance: 0.4 }, { item: 'w_tao_fan', chance: 0.4 },
    { item: 'a_iron_mail', chance: 0.5 }, { item: 'h_iron_helm', chance: 0.35 }, { item: 'r_gold_ring', chance: 0.3 },
    { item: 'book_warrior_moon', chance: 0.3 }, { item: 'book_wizard_ice', chance: 0.3 }, { item: 'book_taoist_armor', chance: 0.3 },
    { item: 'guild_token', chance: 0.7 }, { item: 'siege_token', chance: 0.15 },
  ] });

// ================= 石墓深淵 L22-35 =================
reg({ id: 'ghoul', name: 'mon.ghoul', level: 23, hp: 260, atkMin: 28, atkMax: 46, def: 12, mdef: 6, acc: 10, agi: 3, exp: 350, attackSpeed: 1.2, moveSpeed: 1.9, aggroRange: 7, goldMin: 32, goldMax: 68, boss: false, sprite: 'ghoul', w: 16, h: 16, respawnSec: 38, attackRange: 1.4, isUndead: true, desc: 'mon.d_ghoul',
  drops: [{ item: 'p_hp_l', chance: 0.18 }, { item: 'b_gold_bracer', chance: 0.035 }, { item: 'book_taoist_beast', chance: 0.02 }] });
reg({ id: 'grave_moth', name: 'mon.grave_moth', level: 25, hp: 270, atkMin: 30, atkMax: 50, def: 11, mdef: 12, acc: 12, agi: 6, exp: 400, attackSpeed: 1.1, moveSpeed: 2.6, aggroRange: 8, goldMin: 36, goldMax: 76, boss: false, sprite: 'grave_moth', w: 16, h: 16, respawnSec: 40, attackRange: 2, desc: 'mon.d_grave_moth',
  drops: [{ item: 'p_mp_l', chance: 0.2 }, { item: 'n_dragon_heart', chance: 0.025 }, { item: 'book_wizard_lightning', chance: 0.025 }] });
reg({ id: 'zombie_warrior', name: 'mon.zombie_warrior', level: 27, hp: 320, atkMin: 34, atkMax: 56, def: 15, mdef: 8, acc: 11, agi: 3, exp: 470, attackSpeed: 1.15, moveSpeed: 1.7, aggroRange: 7, goldMin: 40, goldMax: 88, boss: false, sprite: 'zombie_warrior', w: 16, h: 16, respawnSec: 42, attackRange: 1.4, isUndead: true, desc: 'mon.d_zombie_warrior',
  drops: [{ item: 'p_hp_l', chance: 0.2 }, { item: 'w_dark_steel', chance: 0.04 }, { item: 'book_warrior_charge', chance: 0.025 }] });
reg({ id: 'dark_warrior', name: 'mon.dark_warrior', level: 29, hp: 360, atkMin: 40, atkMax: 64, def: 17, mdef: 10, acc: 12, agi: 4, exp: 550, attackSpeed: 1.1, moveSpeed: 2.0, aggroRange: 7, goldMin: 46, goldMax: 100, boss: false, sprite: 'dark_warrior', w: 16, h: 16, respawnSec: 45, attackRange: 1.5, isUndead: true, desc: 'mon.d_dark_warrior',
  drops: [{ item: 'p_hp_l', chance: 0.22 }, { item: 'a_dark_steel_armor', chance: 0.03 }, { item: 'book_warrior_roar', chance: 0.025 }] });
reg({ id: 'tomb_overlord', name: 'mon.tomb_overlord', level: 32, hp: 6000, atkMin: 60, atkMax: 96, def: 26, mdef: 18, acc: 16, agi: 5, exp: 4200, attackSpeed: 1.1, moveSpeed: 1.8, aggroRange: 10, goldMin: 1200, goldMax: 2400, boss: true, sprite: 'tomb_overlord', w: 32, h: 32, respawnSec: 7200, attackRange: 2, bossSkills: ['boss_summon', 'boss_bolt'], isUndead: true, desc: 'mon.d_tomb_overlord',
  drops: [
    { item: 'p_hp_l', chance: 1, min: 3, max: 6 }, { item: 'p_hpmp', chance: 1, min: 1, max: 3 },
    { item: 'w_dark_steel', chance: 0.5 }, { item: 'w_ghost_staff', chance: 0.5 }, { item: 'w_dragon_fan', chance: 0.5 },
    { item: 'a_dark_steel_armor', chance: 0.6 }, { item: 'h_dark_steel_helm', chance: 0.4 },
    { item: 'r_jade_ring', chance: 0.35 }, { item: 'b_gold_bracer', chance: 0.35 }, { item: 'm_silver_medal', chance: 0.3 },
    { item: 'book_warrior_flame', chance: 0.3 }, { item: 'book_wizard_ice', chance: 0.3 }, { item: 'book_taoist_beast', chance: 0.3 },
    { item: 'guild_token', chance: 0.8 }, { item: 'siege_token', chance: 0.25 },
  ] });

// ================= 魔龍祕境 L33-48 =================
reg({ id: 'corrupted_orc', name: 'mon.corrupted_orc', level: 34, hp: 460, atkMin: 50, atkMax: 80, def: 20, mdef: 12, acc: 13, agi: 4, exp: 750, attackSpeed: 1.1, moveSpeed: 1.9, aggroRange: 8, goldMin: 60, goldMax: 130, boss: false, sprite: 'corrupted_orc', w: 16, h: 16, respawnSec: 48, attackRange: 1.5, desc: 'mon.d_corrupted_orc',
  drops: [{ item: 'p_hp_l', chance: 0.25 }, { item: 'a_dragon_scale', chance: 0.025 }, { item: 'book_warrior_flame', chance: 0.02 }] });
reg({ id: 'fire_demon', name: 'mon.fire_demon', level: 37, hp: 520, atkMin: 58, atkMax: 90, def: 20, mdef: 16, acc: 14, agi: 5, exp: 900, attackSpeed: 1.05, moveSpeed: 2.1, aggroRange: 8, goldMin: 70, goldMax: 150, boss: false, sprite: 'fire_demon', w: 16, h: 16, respawnSec: 50, attackRange: 2, desc: 'mon.d_fire_demon',
  drops: [{ item: 'p_hpmp', chance: 0.18 }, { item: 'w_flame_dragon', chance: 0.025 }, { item: 'book_wizard_meteor', chance: 0.02 }] });
reg({ id: 'ice_witch', name: 'mon.ice_witch', level: 40, hp: 560, atkMin: 62, atkMax: 96, def: 18, mdef: 22, acc: 15, agi: 5, exp: 1050, attackSpeed: 1.2, moveSpeed: 1.8, aggroRange: 8, goldMin: 80, goldMax: 170, boss: false, sprite: 'ice_witch', w: 16, h: 16, respawnSec: 55, attackRange: 3, desc: 'mon.d_ice_witch',
  drops: [{ item: 'p_mp_l', chance: 0.25 }, { item: 'w_frost_staff', chance: 0.03 }, { item: 'book_wizard_meteor', chance: 0.025 }] });
reg({ id: 'dragon_guard', name: 'mon.dragon_guard', level: 43, hp: 680, atkMin: 70, atkMax: 110, def: 26, mdef: 18, acc: 15, agi: 4, exp: 1250, attackSpeed: 1.05, moveSpeed: 1.9, aggroRange: 8, goldMin: 90, goldMax: 190, boss: false, sprite: 'dragon_guard', w: 16, h: 16, respawnSec: 60, attackRange: 1.5, desc: 'mon.d_dragon_guard',
  drops: [{ item: 'p_hp_l', chance: 0.25 }, { item: 'h_dragon_helm', chance: 0.03 }, { item: 'book_warrior_sky', chance: 0.02 }] });
reg({ id: 'blood_moon_demon', name: 'mon.blood_moon_demon', level: 45, hp: 14000, atkMin: 95, atkMax: 150, def: 34, mdef: 26, acc: 19, agi: 6, exp: 9000, attackSpeed: 1.0, moveSpeed: 2.0, aggroRange: 10, goldMin: 3000, goldMax: 6000, boss: true, sprite: 'blood_moon_demon', w: 32, h: 32, respawnSec: 14400, attackRange: 2.5, bossSkills: ['boss_aoe', 'boss_summon', 'boss_bolt'], desc: 'mon.d_blood_moon_demon',
  drops: [
    { item: 'p_hp_l', chance: 1, min: 4, max: 8 }, { item: 'p_hpmp', chance: 1, min: 2, max: 4 },
    { item: 'w_flame_dragon', chance: 0.5 }, { item: 'w_frost_staff', chance: 0.5 }, { item: 'w_holy_fan', chance: 0.5 },
    { item: 'a_dragon_scale', chance: 0.7 }, { item: 'h_dragon_helm', chance: 0.45 },
    { item: 'n_dragon_heart', chance: 0.4 }, { item: 'r_jade_ring', chance: 0.4 }, { item: 'b_mythic_bracer', chance: 0.4 }, { item: 'm_gold_medal', chance: 0.35 },
    { item: 'book_warrior_sky', chance: 0.3 }, { item: 'book_wizard_meteor', chance: 0.3 }, { item: 'book_taoist_groupheal', chance: 0.3 },
    { item: 'guild_token', chance: 1 }, { item: 'siege_token', chance: 0.4 },
  ] });

// ================= 王城(攻城區)L35+ =================
reg({ id: 'castle_guard', name: 'mon.castle_guard', level: 35, hp: 500, atkMin: 52, atkMax: 84, def: 22, mdef: 14, acc: 13, agi: 4, exp: 800, attackSpeed: 1.1, moveSpeed: 1.8, aggroRange: 8, goldMin: 60, goldMax: 130, boss: false, sprite: 'castle_guard', w: 16, h: 16, respawnSec: 50, attackRange: 1.5, desc: 'mon.d_castle_guard',
  drops: [{ item: 'p_hp_l', chance: 0.25 }, { item: 'm_gold_medal', chance: 0.02 }, { item: 'siege_token', chance: 0.015 }] });
reg({ id: 'siege_beast', name: 'mon.siege_beast', level: 38, hp: 600, atkMin: 58, atkMax: 92, def: 24, mdef: 14, acc: 13, agi: 3, exp: 950, attackSpeed: 1.1, moveSpeed: 1.7, aggroRange: 8, goldMin: 70, goldMax: 150, boss: false, sprite: 'siege_beast', w: 16, h: 16, respawnSec: 55, attackRange: 1.5, desc: 'mon.d_siege_beast',
  drops: [{ item: 'p_hp_l', chance: 0.25 }, { item: 'a_dragon_scale', chance: 0.025 }, { item: 'siege_token', chance: 0.02 }] });

// ================= 礦洞 L15+ =================
reg({ id: 'mine_ant', name: 'mon.mine_ant', level: 18, hp: 190, atkMin: 20, atkMax: 34, def: 10, mdef: 5, acc: 9, agi: 4, exp: 230, attackSpeed: 1.2, moveSpeed: 2.1, aggroRange: 6, goldMin: 20, goldMax: 44, boss: false, sprite: 'mine_ant', w: 16, h: 16, respawnSec: 35, attackRange: 1.4, desc: 'mon.d_mine_ant',
  drops: [{ item: 'p_hp_m', chance: 0.2 }, { item: 'o_copper', chance: 0.5, min: 1, max: 2 }] });
reg({ id: 'rock_golem', name: 'mon.rock_golem', level: 24, hp: 340, atkMin: 30, atkMax: 48, def: 20, mdef: 8, acc: 9, agi: 2, exp: 420, attackSpeed: 1.3, moveSpeed: 1.3, aggroRange: 6, goldMin: 30, goldMax: 66, boss: false, sprite: 'rock_golem', w: 16, h: 16, respawnSec: 45, attackRange: 1.4, desc: 'mon.d_rock_golem',
  drops: [{ item: 'p_hp_m', chance: 0.2 }, { item: 'o_silver', chance: 0.4, min: 1, max: 2 }, { item: 'o_gold', chance: 0.15 }] });

// ================= 世界 BOSS =================
reg({ id: 'world_dragon', name: 'mon.world_dragon', level: 55, hp: 120000, atkMin: 130, atkMax: 200, def: 40, mdef: 32, acc: 22, agi: 6, exp: 30000, attackSpeed: 1.0, moveSpeed: 2.0, aggroRange: 12, goldMin: 10000, goldMax: 20000, boss: true, sprite: 'world_dragon', w: 32, h: 32, respawnSec: 86400, attackRange: 3, bossSkills: ['boss_aoe', 'boss_bolt', 'boss_summon'], desc: 'mon.d_world_dragon',
  drops: [
    { item: 'p_hp_l', chance: 1, min: 5, max: 10 }, { item: 'p_hpmp', chance: 1, min: 3, max: 5 },
    { item: 'w_dragoncity', chance: 0.4 }, { item: 'w_chaos_staff', chance: 0.4 }, { item: 'w_universe_fan', chance: 0.4 },
    { item: 'a_king_armor', chance: 0.5 }, { item: 'h_king_helm', chance: 0.35 },
    { item: 'n_star_pendant', chance: 0.3 }, { item: 'r_dragon_ring', chance: 0.3 }, { item: 'm_glory_medal', chance: 0.3 },
    { item: 'siege_token', chance: 0.8 }, { item: 'guild_token', chance: 1 },
    { item: 'book_warrior_sky', chance: 0.4 }, { item: 'book_wizard_meteor', chance: 0.4 }, { item: 'book_taoist_groupheal', chance: 0.4 },
  ] });

// ================= 道士召喚物 =================
reg({ id: 'summon_skeleton', name: 'mon.summon_skeleton', level: 1, hp: 120, atkMin: 12, atkMax: 20, def: 6, mdef: 3, acc: 10, agi: 3, exp: 0, attackSpeed: 1.2, moveSpeed: 2.0, aggroRange: 6, goldMin: 0, goldMax: 0, boss: false, sprite: 'summon_skeleton', w: 16, h: 16, respawnSec: 0, attackRange: 1.4, isUndead: true, desc: 'mon.d_summon_skeleton', drops: [] });
reg({ id: 'summon_beast', name: 'mon.summon_beast', level: 1, hp: 320, atkMin: 26, atkMax: 40, def: 12, mdef: 8, acc: 12, agi: 4, exp: 0, attackSpeed: 1.1, moveSpeed: 2.2, aggroRange: 7, goldMin: 0, goldMax: 0, boss: false, sprite: 'summon_beast', w: 24, h: 24, respawnSec: 0, attackRange: 1.6, desc: 'mon.d_summon_beast', drops: [] });

export function getMonster(id: string): MonsterDef | undefined {
  return MONSTERS[id];
}

// ---------- 精靈映射:怪物 → 程序化傳奇風角色 ----------
export const MONSTER_SPRITES: Record<string, { sprite: string; tint: string; scale: number }> = {
  chicken: { sprite: 'gen_chicken', tint: '', scale: 0.8 },
  deer: { sprite: 'gen_deer', tint: '', scale: 1 },
  scarecrow: { sprite: 'gen_scarecrow', tint: '', scale: 1.1 },
  grey_cat: { sprite: 'gen_cat', tint: '', scale: 0.9 },
  wolf: { sprite: 'gen_wolf', tint: '', scale: 1.1 },
  cyclops_boar: { sprite: 'gen_boar', tint: '', scale: 1.7 },
  cave_bat: { sprite: 'gen_bat', tint: '', scale: 0.9 },
  spider: { sprite: 'gen_spider', tint: '', scale: 1.1 },
  cave_worm: { sprite: 'gen_worm', tint: '', scale: 1 },
  grave_moth: { sprite: 'gen_moth', tint: '', scale: 0.9 },
  mine_ant: { sprite: 'gen_ant', tint: '', scale: 0.9 },
  rock_golem: { sprite: 'gen_golem', tint: '', scale: 1.5 },
  orc_grunt: { sprite: 'gen_orc', tint: '', scale: 1 },
  orc_archer: { sprite: 'gen_orc_archer', tint: '', scale: 1 },
  orc_shaman: { sprite: 'gen_orc_shaman', tint: '', scale: 1 },
  skeleton_soldier: { sprite: 'gen_skeleton', tint: '', scale: 1 },
  zombie: { sprite: 'gen_zombie', tint: '', scale: 1 },
  wraith: { sprite: 'gen_wraith', tint: '', scale: 1.1 },
  temple_guard: { sprite: 'gen_temple_guard', tint: '', scale: 1 },
  temple_pontiff: { sprite: 'gen_pontiff', tint: '', scale: 1.5 },
  ghoul: { sprite: 'gen_zombie', tint: '', scale: 0.95 },
  zombie_warrior: { sprite: 'gen_zombie_warrior', tint: '', scale: 1.1 },
  dark_warrior: { sprite: 'gen_dark_warrior', tint: '', scale: 1.1 },
  tomb_overlord: { sprite: 'gen_tomb_overlord', tint: '', scale: 1.8 },
  corrupted_orc: { sprite: 'gen_corrupted_orc', tint: '', scale: 1.1 },
  fire_demon: { sprite: 'gen_fire_demon', tint: '', scale: 1.2 },
  ice_witch: { sprite: 'gen_ice_witch', tint: '', scale: 1.1 },
  dragon_guard: { sprite: 'gen_dragon_guard', tint: '', scale: 1.1 },
  blood_moon_demon: { sprite: 'gen_blood_moon', tint: '', scale: 1.8 },
  castle_guard: { sprite: 'gen_castle_guard', tint: '', scale: 1 },
  siege_beast: { sprite: 'gen_siege_beast', tint: '', scale: 1.3 },
  world_dragon: { sprite: 'gen_dragon_boss', tint: '', scale: 2.2 },
  summon_skeleton: { sprite: 'gen_summon_skeleton', tint: '', scale: 0.9 },
  summon_beast: { sprite: 'gen_summon_beast', tint: '', scale: 1.3 },
};

export const NPC_SPRITES: Record<string, string> = {
  npc_merchant: 'gen_merchant',
  npc_smith: 'gen_smith',
  npc_armorer: 'gen_smith',
  npc_keeper: 'gen_keeper',
  npc_auctioneer: 'gen_merchant',
  npc_elder: 'gen_elder',
  npc_mage: 'gen_wizard',
  npc_maiden: 'gen_maiden',
  npc_guard: 'gen_guard',
  npc_miner: 'gen_miner',
};

export const WORLD_BOSS_ID = 'world_dragon';
