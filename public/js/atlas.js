// Sprite atlas manifest — 由視覺模型辨認的素材座標
// Sheets: dungeon(16px無間距) roguelike(16px+1px間距) cave(16px+1px間距) rpgpack(16px無間距) town(16px無間距)
const SHEETS = {
  dungeon: { src: '/assets/sheets/dungeon.png', tile: 16, gap: 0 },
  roguelike: { src: '/assets/sheets/roguelike.png', tile: 16, gap: 1 },
  cave: { src: '/assets/sheets/cave.png', tile: 16, gap: 1 },
  rpgpack: { src: '/assets/sheets/rpgpack.png', tile: 16, gap: 0 },
  town: { src: '/assets/sheets/town.png', tile: 16, gap: 0 },
  rlc: { src: '/assets/sheets/rlc.png', tile: 16, gap: 1 },
};

// 角色/怪物/道具 sprite(單幀)
const SPRITES = {
  // 角色(dungeon)
  hero_wizard_purple: { sheet: 'dungeon', c: 0, r: 7 },
  hero_girl: { sheet: 'dungeon', c: 1, r: 7 },
  hero_bald_man: { sheet: 'dungeon', c: 2, r: 7 },
  hero_dwarf: { sheet: 'dungeon', c: 3, r: 7 },
  hero_hooded_archer: { sheet: 'dungeon', c: 4, r: 7 },
  hero_knight_closed: { sheet: 'dungeon', c: 0, r: 8 },
  hero_knight_open: { sheet: 'dungeon', c: 1, r: 8 },
  hero_squire: { sheet: 'dungeon', c: 2, r: 8 },
  maiden: { sheet: 'dungeon', c: 3, r: 8 },
  hero_sage: { sheet: 'dungeon', c: 4, r: 8 },
  mon_slime_green: { sheet: 'dungeon', c: 0, r: 9 },
  mon_cyclops: { sheet: 'dungeon', c: 1, r: 9 },
  mon_crab_red: { sheet: 'dungeon', c: 2, r: 9 },
  mon_wraith: { sheet: 'dungeon', c: 3, r: 9 },
  hero_ranger: { sheet: 'dungeon', c: 4, r: 9 },
  mon_bat: { sheet: 'dungeon', c: 0, r: 10 },
  mon_ghost: { sheet: 'dungeon', c: 1, r: 10 },
  mon_spider: { sheet: 'dungeon', c: 2, r: 10 },
  // 道具(dungeon)
  item_dagger: { sheet: 'dungeon', c: 7, r: 8 },
  item_shortsword: { sheet: 'dungeon', c: 8, r: 8 },
  item_scimitar: { sheet: 'dungeon', c: 9, r: 8 },
  item_longsword: { sheet: 'dungeon', c: 10, r: 8 },
  item_club_wood: { sheet: 'dungeon', c: 11, r: 8 },
  item_warhammer: { sheet: 'dungeon', c: 9, r: 9 },
  item_battleaxe: { sheet: 'dungeon', c: 10, r: 9 },
  item_axe: { sheet: 'dungeon', c: 11, r: 9 },
  item_potion_grey: { sheet: 'dungeon', c: 5, r: 9 },
  item_potion_green: { sheet: 'dungeon', c: 6, r: 9 },
  item_potion_red: { sheet: 'dungeon', c: 7, r: 9 },
  item_potion_blue: { sheet: 'dungeon', c: 8, r: 9 },
  item_vial_grey: { sheet: 'dungeon', c: 5, r: 10 },
  item_vial_green: { sheet: 'dungeon', c: 6, r: 10 },
  item_vial_red: { sheet: 'dungeon', c: 7, r: 10 },
  item_vial_blue: { sheet: 'dungeon', c: 8, r: 10 },
  item_wand_purple: { sheet: 'dungeon', c: 9, r: 10 },
  item_staff_cyan: { sheet: 'dungeon', c: 10, r: 10 },
  item_staff_dark: { sheet: 'dungeon', c: 11, r: 10 },
  item_helmet_leather: { sheet: 'dungeon', c: 3, r: 10 },
  item_helmet_steel: { sheet: 'dungeon', c: 4, r: 10 },
  item_armor_stand: { sheet: 'dungeon', c: 2, r: 6 },
  item_chest_metal: { sheet: 'dungeon', c: 6, r: 4 },
  item_chest_metal_b: { sheet: 'dungeon', c: 7, r: 4 },
  item_chest_metal_c: { sheet: 'dungeon', c: 5, r: 5 },
  prop_barrel: { sheet: 'dungeon', c: 7, r: 5 },
  prop_barrel_b: { sheet: 'dungeon', c: 8, r: 5 },
  prop_clay_jar: { sheet: 'dungeon', c: 6, r: 5 },
  prop_bookshelf: { sheet: 'dungeon', c: 3, r: 5 },
  prop_bookshelf_b: { sheet: 'dungeon', c: 3, r: 6 },
  prop_stone_cross: { sheet: 'dungeon', c: 4, r: 5 },
  prop_stone_ring: { sheet: 'dungeon', c: 8, r: 4 },
  prop_torch_wall: { sheet: 'dungeon', c: 5, r: 2 },
  prop_brazier_niche: { sheet: 'dungeon', c: 9, r: 0 },
  prop_bed: { sheet: 'dungeon', c: 0, r: 6 },
  prop_stool: { sheet: 'dungeon', c: 1, r: 6 },
  prop_cabinet_a: { sheet: 'dungeon', c: 5, r: 7 },
  prop_cabinet_b: { sheet: 'dungeon', c: 6, r: 7 },
  prop_cabinet_c: { sheet: 'dungeon', c: 7, r: 7 },
  prop_cabinet_d: { sheet: 'dungeon', c: 8, r: 7 },
  // 道具(roguelike)
  item_gem_cluster: { sheet: 'roguelike', c: 32, r: 9 },
  item_gem_teal: { sheet: 'roguelike', c: 33, r: 9 },
  item_gem_purple: { sheet: 'roguelike', c: 34, r: 9 },
  item_gem_gold: { sheet: 'roguelike', c: 35, r: 9 },
  item_ore_copper: { sheet: 'roguelike', c: 36, r: 9 },
  item_pouch_brown: { sheet: 'roguelike', c: 41, r: 10 },
  item_pouch_silver: { sheet: 'roguelike', c: 42, r: 10 },
  item_pouch_gold: { sheet: 'roguelike', c: 43, r: 10 },
  item_coins_silver: { sheet: 'roguelike', c: 44, r: 10 },
  item_coins_gold: { sheet: 'roguelike', c: 45, r: 10 },
  item_coinpile_s: { sheet: 'roguelike', c: 41, r: 11 },
  item_coinpile_m: { sheet: 'roguelike', c: 42, r: 11 },
  item_coinpile_l: { sheet: 'roguelike', c: 43, r: 11 },
  item_ore_silver: { sheet: 'roguelike', c: 44, r: 11 },
  item_ingots_gold: { sheet: 'roguelike', c: 45, r: 11 },
  item_book_red: { sheet: 'roguelike', c: 46, r: 15 },
  item_book_holy: { sheet: 'roguelike', c: 47, r: 15 },
  item_book_green: { sheet: 'roguelike', c: 48, r: 15 },
  item_book_teal: { sheet: 'roguelike', c: 49, r: 15 },
  item_book_open: { sheet: 'roguelike', c: 50, r: 15 },
  item_scroll_rolled: { sheet: 'roguelike', c: 43, r: 15 },
  item_scroll_open: { sheet: 'roguelike', c: 44, r: 15 },
  item_parchment: { sheet: 'roguelike', c: 41, r: 15 },
  item_quill_inkwell: { sheet: 'roguelike', c: 45, r: 15 },
  item_hammer: { sheet: 'roguelike', c: 41, r: 16 },
  item_mallet: { sheet: 'roguelike', c: 42, r: 16 },
  item_saw: { sheet: 'roguelike', c: 43, r: 16 },
  item_pot_black: { sheet: 'roguelike', c: 51, r: 16 },
  item_teapot: { sheet: 'roguelike', c: 55, r: 15 },
  item_bowl_soup: { sheet: 'roguelike', c: 56, r: 15 },
  item_crystal_purple: { sheet: 'roguelike', c: 41, r: 23 },
  item_crystal_gold: { sheet: 'roguelike', c: 42, r: 23 },
  item_crystal_orange: { sheet: 'roguelike', c: 43, r: 23 },
  item_crystal_green: { sheet: 'roguelike', c: 44, r: 23 },
  prop_statue_black: { sheet: 'roguelike', c: 51, r: 17 },
  prop_signpost: { sheet: 'roguelike', c: 53, r: 17 },
  item_bell: { sheet: 'roguelike', c: 54, r: 17 },
  // 洞穴道具
  item_bone: { sheet: 'cave', c: 1, r: 2 },
  item_skull: { sheet: 'cave', c: 2, r: 2 },
  item_skull_crossbones: { sheet: 'cave', c: 3, r: 2 },
  item_mushroom_pale: { sheet: 'cave', c: 0, r: 3 },
  item_mushroom_red: { sheet: 'cave', c: 1, r: 3 },
  item_mushroom_brown: { sheet: 'cave', c: 2, r: 3 },
  item_plant_vine: { sheet: 'cave', c: 4, r: 3 },
  item_crate_a: { sheet: 'cave', c: 5, r: 5 },
  item_crate_b: { sheet: 'cave', c: 5, r: 6 },
  item_hanging_net: { sheet: 'cave', c: 5, r: 8 },
  item_gems_purple_vein: { sheet: 'cave', c: 14, r: 12 },
  item_gems_copper_vein: { sheet: 'cave', c: 14, r: 13 },
  item_bones_pile: { sheet: 'cave', c: 14, r: 14 },
  item_pickaxe: { sheet: 'cave', c: 13, r: 14 },
  prop_brazier_lit: { sheet: 'cave', c: 13, r: 17 },
  prop_brazier_lit_b: { sheet: 'cave', c: 14, r: 17 },
  prop_brazier_empty: { sheet: 'cave', c: 15, r: 17 },
  prop_stone_plinth: { sheet: 'cave', c: 0, r: 5 },
};

// 道具圖標映射(item def icon -> sprite id)
const ITEM_ICONS = {
  sword: 'item_longsword',
  staff: 'item_staff_cyan',
  fan: 'item_wand_purple',
  armor: 'item_armor_stand',
  helmet: 'item_helmet_steel',
  necklace: 'item_gem_purple',
  ring: 'item_gem_gold',
  bracelet: 'item_gem_teal',
  medal: 'item_coins_gold',
  potion_red: 'item_potion_red',
  potion_blue: 'item_potion_blue',
  potion_both: 'item_vial_green',
  book: 'item_book_red',
  ore_copper: 'item_ore_copper',
  ore_silver: 'item_ore_silver',
  ore_gold: 'item_gem_gold',
  token: 'item_pouch_brown',
  pickaxe: 'item_axe',
  scroll: 'item_scroll_rolled',
  elixir: 'item_vial_blue',
  __gold__: 'item_coins_gold',
};

// 磁磚表(與伺服器 tiles.ts 對應)
// roguelike 座標(17px 節距)
const R = (c, r, blocked = false) => ({ sheet: 'roguelike', c, r, blocked });
const D = (c, r, blocked = false) => ({ sheet: 'dungeon', c, r, blocked });
const C = (c, r, blocked = false) => ({ sheet: 'cave', c, r, blocked });
const RP = (c, r, blocked = false) => ({ sheet: 'rpgpack', c, r, blocked });

const THEMES = {
  grass: {
    defaultGround: 0,
    tiles: [
      R(3, 0), R(2, 0), R(4, 0), R(5, 0), R(5, 1),
      R(6, 1), R(7, 1), R(6, 2),
      R(0, 0, true), R(1, 0, true), R(0, 3, true), R(1, 3, true), R(0, 1, true), R(1, 1, true),
      R(5, 9), R(6, 9), R(7, 9), R(8, 9), R(9, 9), R(5, 10), R(6, 10), R(7, 10), R(8, 10), R(9, 10),
      R(0, 9), R(1, 9),
      R(16, 24, true), R(18, 10, true), R(27, 11, true), R(16, 7, true), R(17, 8, true), R(23, 14, true),
      R(33, 15, true), R(16, 25, true), R(23, 10, true), R(32, 10, true), R(24, 11, true), R(22, 9, true),
      R(19, 9, true), R(20, 9, true), R(21, 9, true), R(14, 9, true), R(15, 9, true),
      R(33, 15, true), R(32, 15, true), R(34, 15, true), R(31, 15, true), R(15, 8, true),
    ],
  },
  town: {
    defaultGround: 0,
    tiles: [
      R(3, 0), R(2, 0), R(4, 0), R(5, 0), R(5, 1),
      R(6, 1), R(7, 1), R(6, 2),
      R(0, 0, true), R(1, 0, true), R(0, 3, true), R(1, 3, true), R(0, 1, true), R(1, 1, true),
      R(5, 9), R(6, 9), R(7, 9), R(8, 9), R(9, 9), R(5, 10), R(6, 10), R(7, 10), R(8, 10), R(9, 10),
      R(0, 9), R(1, 9),
      R(16, 24, true), R(18, 10, true), R(27, 11, true), R(16, 7, true), R(17, 8, true), R(23, 14, true),
      R(33, 15, true), R(16, 25, true), R(23, 10, true), R(32, 10, true), R(24, 11, true), R(22, 9, true),
      R(19, 9, true), R(20, 9, true), R(21, 9, true), R(14, 9, true), R(15, 9, true),
      R(33, 15, true), R(32, 15, true), R(34, 15, true), R(31, 15, true), R(15, 8, true),
      R(41, 21, true), R(42, 21, true), R(43, 22, true), R(43, 23, true), R(44, 23, true),
      RP(0, 34, true), RP(1, 34, true), RP(4, 36, true), RP(5, 36, true),
      RP(40, 34, true), RP(41, 34, true), RP(42, 34, true),
      RP(34, 34, true), RP(37, 34, true), RP(48, 34, true),
      R(7, 2), R(8, 2), R(7, 2),
      R(2, 46, true), R(3, 47, true), R(2, 44, true), R(3, 22, true), R(3, 48, true),
    ],
  },
  cave: {
    defaultGround: 0,
    tiles: [
      C(1, 0), C(0, 0, true), C(2, 0, true), C(3, 0, true), C(4, 0, true), C(5, 0, true), C(6, 0, true),
      C(7, 0), C(8, 0),
      D(2, 1), D(0, 0, true), D(1, 0, true), D(2, 0, true), D(1, 1),
    ],
  },
  dungeon: {
    defaultGround: 0,
    tiles: [
      C(1, 0), C(0, 0, true), C(2, 0, true), C(3, 0, true), C(4, 0, true), C(5, 0, true), C(6, 0, true),
      C(7, 0), C(8, 0),
      D(2, 1), D(0, 0, true), D(1, 0, true), D(2, 0, true), D(1, 1),
    ],
  },
  temple: {
    defaultGround: 0,
    tiles: [
      D(2, 1), D(0, 0, true), D(1, 0, true), D(2, 0, true), D(1, 1), D(3, 1), D(4, 1), D(3, 0, true), D(4, 0, true),
    ],
  },
  castle: {
    defaultGround: 0,
    tiles: [
      R(7, 2), R(8, 2),
      R(2, 46, true), R(3, 47, true), R(2, 44, true), R(2, 47, true),
      R(3, 22, true), R(3, 23, true), R(3, 48, true),
      R(29, 0, true), R(28, 0, true), R(31, 0, true),
    ],
  },
  mine: {
    defaultGround: 0,
    tiles: [
      C(1, 0), C(0, 0, true), C(2, 0, true), C(3, 0, true), C(4, 0, true), C(5, 0, true), C(6, 0, true),
      C(7, 0), C(8, 0),
      D(2, 1), D(0, 0, true), D(1, 0, true), D(2, 0, true), D(1, 1),
    ],
  },
};

// LPC 紙娃娃系統:64px 幀,13列×21行標準網格
// 動畫塊(每塊4行=上/左/下/右):
//   spellcast 行0-3(cols0-6) thrust 行4-7(cols0-7) walk 行8-11(cols0-8)
//   slash 行12-15(cols0-5) shoot 行16-19(cols0-12) hurt 行20(cols0-5)
const LPC = { tile: 64, cols: 13, rows: 21, base: '/assets/lpc/' };
const LPC_ANIM = {
  walk: { rows: [8, 9, 10, 11], frames: 9 },     // 上左下右
  slash: { rows: [12, 13, 14, 15], frames: 6 },
  thrust: { rows: [4, 5, 6, 7], frames: 8 },
  cast: { rows: [0, 1, 2, 3], frames: 7 },
};

// 角色定義:layers 依序疊加(底→上)
const CHARACTERS = {
  // 玩家三職業
  char_warrior: { layers: ['body_light', 'torso_chain', 'legs_metal', 'feet_metal', 'hair_shortknot', 'wp_spear'] },
  char_wizard: { layers: ['body_light', 'torso_robe_blue', 'feet_black', 'hair_xlong', 'beard', 'wp_wand'] },
  char_taoist: { layers: ['body_tanned', 'torso_robe_green', 'feet_brown', 'hair_longknot', 'wp_wand'] },
  // 怪物(人形)
  char_orc: { layers: ['body_orc', 'torso_leather', 'legs_teal', 'feet_black', 'hair_mohawk'] },
  char_orc_archer: { layers: ['body_orc', 'torso_leather', 'legs_magenta', 'feet_black', 'hair_bedhead', 'wp_spear1h'] },
  char_orc_shaman: { layers: ['body_redorc', 'torso_robe_red', 'feet_black', 'hair_plain', 'wp_wand'] },
  char_skeleton: { layers: ['body_skeleton', 'wp_spear1h'] },
  char_skeleton_fighter: { layers: ['body_skeleton', 'torso_leather', 'wp_spear'] },
  char_zombie: { layers: ['body_tanned2', 'hair_messy1'] },
  char_zombie_warrior: { layers: ['body_dark', 'torso_leather', 'legs_red', 'feet_black', 'hair_messy2'] },
  char_dark_warrior: { layers: ['body_dark', 'torso_plate', 'legs_metal', 'feet_metal', 'hair_mohawk', 'wp_spear'] },
  char_ghoul: { layers: ['body_skeleton', 'hair_unkempt'] },
  char_wraith: { layers: ['body_dark', 'torso_robe_purple', 'hood_cloth', 'wp_wand'] },
  char_temple_guard: { layers: ['body_light', 'torso_plate', 'legs_metal', 'feet_metal', 'helm_metal', 'wp_spear'] },
  char_temple_pontiff: { layers: ['body_dark', 'torso_robe_purple', 'feet_black', 'hair_plain', 'wp_wand'] },
  char_corrupted_orc: { layers: ['body_redorc', 'torso_chain', 'legs_metal', 'feet_black', 'hair_longhawk'] },
  char_fire_demon: { layers: ['body_redorc', 'hair_mohawk'] },
  char_ice_witch: { layers: ['body_f_light', 'torso_robe_white', 'feet_black', 'hair_f_long', 'wp_wand'] },
  char_dragon_guard: { layers: ['body_dark', 'torso_plategold', 'legs_golden', 'feet_golden', 'helm_golden', 'wp_spear'] },
  char_castle_guard: { layers: ['body_light', 'torso_chain', 'legs_metal', 'feet_metal', 'helm_chain', 'wp_spear'] },
  char_siege_beast: { layers: ['body_dark2', 'torso_leather', 'legs_red', 'feet_black', 'hair_longhawk'] },
  char_tomb_overlord: { layers: ['body_dark', 'torso_plategold', 'legs_golden', 'feet_golden', 'helm_golden', 'wp_spear'] },
  char_blood_moon_demon: { layers: ['body_redorc', 'torso_plate', 'legs_metal', 'feet_metal', 'hair_longhawk', 'wp_spear'] },
  char_world_dragon: { layers: ['body_orc', 'torso_plategold', 'legs_golden', 'feet_golden', 'helm_golden', 'wp_spear'] },
  char_summon_skeleton: { layers: ['body_skeleton', 'wp_spear1h'] },
  char_summon_beast: { layers: ['body_orc', 'torso_leather', 'legs_teal', 'feet_black', 'hair_mohawk'] },
  // NPC
  char_merchant: { layers: ['body_light', 'torso_leather', 'legs_white', 'feet_brown', 'hair_page'] },
  char_elder: { layers: ['body_light', 'torso_robe_white', 'feet_black', 'hair_long', 'beard'] },
  char_smith: { layers: ['body_tanned', 'torso_leather', 'legs_magenta', 'feet_black', 'hair_plain', 'beard'] },
  char_miner: { layers: ['body_tanned', 'torso_leather', 'legs_teal', 'feet_black', 'hair_bedhead'] },
  char_keeper: { layers: ['body_tanned', 'torso_leather', 'legs_white', 'feet_black', 'hair_bangsshort'] },
  char_guard: { layers: ['body_light', 'torso_chain', 'legs_metal', 'feet_metal', 'helm_chain', 'wp_spear1h'] },
};

const TINTS = {
  red: [255, 90, 90], green: [120, 255, 120], blue: [100, 160, 255], yellow: [255, 240, 110],
  purple: [200, 130, 255], cyan: [110, 240, 240], white: [235, 235, 235], gray: [160, 160, 160],
  brown: [190, 150, 110], dark: [110, 110, 120], pink: [255, 160, 200],
};

export default { SHEETS, SPRITES, ITEM_ICONS, THEMES, TINTS, LPC, LPC_ANIM, CHARACTERS };
