// Map definitions: 8 maps
import type { MapDef } from '../types';

export const MAPS: MapDef[] = [
  {
    id: 'longcheng', name: 'map.longcheng', theme: 'town', w: 80, h: 80, seed: 101,
    pvp: false,
    safeZones: [{ x: 40, y: 40, r: 100 }],
    spawns: [],
    npcs: ['npc_potion', 'npc_weapon', 'npc_armor', 'npc_grocery', 'npc_warehouse', 'npc_auction', 'npc_guild', 'npc_teleport', 'npc_quest'],
    portals: [
      { id: 'p_lc_cangye', fromMap: 'longcheng', fromX: 40, fromY: 75, toMap: 'cangye', toX: 110, toY: 214 },
      { id: 'p_lc_mine', fromMap: 'longcheng', fromX: 75, fromY: 40, toMap: 'mine', toX: 6, toY: 6 },
      { id: 'p_lc_kingdom', fromMap: 'longcheng', fromX: 5, fromY: 40, toMap: 'kingdom', toX: 60, toY: 52, minLevel: 35 },
    ],
    minLevel: 1, maxLevel: 99,
  },
  {
    id: 'cangye', name: 'map.cangye', theme: 'grass', w: 220, h: 220, seed: 202,
    pvp: true,
    safeZones: [{ x: 110, y: 212, r: 4 }],
    spawns: [
      { monster: 'chicken', count: 40, x: 110, y: 190, radius: 40 },
      { monster: 'deer', count: 30, x: 60, y: 160, radius: 50 },
      { monster: 'scarecrow', count: 25, x: 160, y: 160, radius: 40 },
      { monster: 'grey_cat', count: 20, x: 110, y: 120, radius: 45 },
      { monster: 'wolf', count: 20, x: 60, y: 80, radius: 50 },
      { monster: 'orc_grunt', count: 15, x: 170, y: 70, radius: 45 },
      { monster: 'cyclops_boar', count: 1, x: 120, y: 40, radius: 2 },
    ],
    npcs: ['npc_grass_guard'],
    portals: [
      { id: 'p_cangye_lc', fromMap: 'cangye', fromX: 110, fromY: 214, toMap: 'longcheng', toX: 40, toY: 74 },
      { id: 'p_cangye_cave', fromMap: 'cangye', fromX: 213, fromY: 110, toMap: 'orc_cave', toX: 5, toY: 68, minLevel: 7 },
      { id: 'p_cangye_temple', fromMap: 'cangye', fromX: 6, fromY: 110, toMap: 'temple', toX: 4, toY: 36, minLevel: 14 },
    ],
    minLevel: 1, maxLevel: 14,
  },
  {
    id: 'orc_cave', name: 'map.orc_cave', theme: 'cave', w: 136, h: 136, seed: 303,
    pvp: true,
    safeZones: [{ x: 5, y: 68, r: 2 }],
    spawns: [
      { monster: 'cave_bat', count: 30, x: 40, y: 40, radius: 30 },
      { monster: 'spider', count: 25, x: 100, y: 40, radius: 30 },
      { monster: 'orc_archer', count: 18, x: 40, y: 100, radius: 28 },
      { monster: 'orc_shaman', count: 12, x: 100, y: 100, radius: 26 },
      { monster: 'skeleton_soldier', count: 15, x: 70, y: 70, radius: 35 },
      { monster: 'cave_worm', count: 12, x: 70, y: 120, radius: 20 },
    ],
    npcs: [],
    portals: [
      { id: 'p_cave_cangye', fromMap: 'orc_cave', fromX: 5, fromY: 68, toMap: 'cangye', toX: 212, toY: 110 },
    ],
    minLevel: 7, maxLevel: 16,
  },
  {
    id: 'temple', name: 'map.temple', theme: 'temple', w: 140, h: 140, seed: 404,
    pvp: true,
    safeZones: [{ x: 4, y: 36, r: 2 }],
    spawns: [
      { monster: 'temple_guard', count: 20, x: 45, y: 45, radius: 30 },
      { monster: 'zombie', count: 18, x: 95, y: 45, radius: 30 },
      { monster: 'wraith', count: 15, x: 45, y: 95, radius: 28 },
      { monster: 'gargoyle', count: 12, x: 95, y: 95, radius: 28 },
      { monster: 'temple_pontiff', count: 1, x: 70, y: 70, radius: 2 },
    ],
    npcs: [],
    portals: [
      { id: 'p_temple_cangye', fromMap: 'temple', fromX: 4, fromY: 36, toMap: 'cangye', toX: 7, toY: 110 },
      { id: 'p_temple_tomb', fromMap: 'temple', fromX: 135, fromY: 70, toMap: 'tomb', toX: 4, toY: 40, minLevel: 22 },
    ],
    minLevel: 14, maxLevel: 24,
  },
  {
    id: 'tomb', name: 'map.tomb', theme: 'dungeon', w: 150, h: 150, seed: 505,
    pvp: true,
    safeZones: [{ x: 4, y: 40, r: 2 }],
    spawns: [
      { monster: 'ghoul', count: 20, x: 50, y: 50, radius: 30 },
      { monster: 'grave_moth', count: 18, x: 100, y: 50, radius: 30 },
      { monster: 'zombie_warrior', count: 15, x: 50, y: 100, radius: 28 },
      { monster: 'dark_warrior', count: 12, x: 100, y: 100, radius: 26 },
      { monster: 'tomb_overlord', count: 1, x: 75, y: 75, radius: 2 },
    ],
    npcs: [],
    portals: [
      { id: 'p_tomb_temple', fromMap: 'tomb', fromX: 4, fromY: 40, toMap: 'temple', toX: 134, toY: 70 },
      { id: 'p_tomb_dragon', fromMap: 'tomb', fromX: 145, fromY: 75, toMap: 'dragon_realm', toX: 5, toY: 45, minLevel: 33 },
    ],
    minLevel: 22, maxLevel: 34,
  },
  {
    id: 'dragon_realm', name: 'map.dragon_realm', theme: 'cave', w: 160, h: 160, seed: 606,
    pvp: true,
    safeZones: [{ x: 5, y: 45, r: 2 }],
    spawns: [
      { monster: 'corrupted_orc', count: 18, x: 50, y: 50, radius: 32 },
      { monster: 'fire_demon', count: 15, x: 110, y: 50, radius: 30 },
      { monster: 'ice_witch', count: 12, x: 50, y: 110, radius: 28 },
      { monster: 'dragon_guard', count: 12, x: 110, y: 110, radius: 28 },
      { monster: 'blood_moon_demon', count: 1, x: 80, y: 80, radius: 2 },
    ],
    npcs: [],
    portals: [
      { id: 'p_dragon_tomb', fromMap: 'dragon_realm', fromX: 5, fromY: 45, toMap: 'tomb', toX: 144, toY: 75 },
    ],
    minLevel: 33, maxLevel: 50,
  },
  {
    id: 'kingdom', name: 'map.kingdom', theme: 'castle', w: 120, h: 120, seed: 707,
    pvp: true,
    safeZones: [{ x: 60, y: 110, r: 5 }],
    spawns: [
      { monster: 'castle_guard', count: 15, x: 30, y: 70, radius: 20 },
      { monster: 'siege_beast', count: 10, x: 90, y: 70, radius: 18 },
    ],
    npcs: ['npc_castle_shop', 'npc_castle_keeper'],
    portals: [
      { id: 'p_kingdom_lc', fromMap: 'kingdom', fromX: 60, fromY: 112, toMap: 'longcheng', toX: 6, toY: 40 },
    ],
    minLevel: 35, maxLevel: 99,
  },
  {
    id: 'mine', name: 'map.mine', theme: 'mine', w: 130, h: 130, seed: 808,
    pvp: true,
    safeZones: [{ x: 6, y: 6, r: 3 }],
    spawns: [
      { monster: 'mine_ant', count: 25, x: 60, y: 60, radius: 40 },
      { monster: 'rock_golem', count: 12, x: 100, y: 90, radius: 25 },
    ],
    npcs: ['npc_mine_foreman'],
    portals: [
      { id: 'p_mine_lc', fromMap: 'mine', fromX: 6, fromY: 6, toMap: 'longcheng', toX: 74, toY: 40 },
    ],
    minLevel: 15, maxLevel: 30,
  },
];

export function getMapDef(id: string): MapDef | undefined {
  return MAPS.find(m => m.id === id);
}
