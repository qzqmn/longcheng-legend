// NPC definitions
import type { NpcDef } from '../types';

export const NPCS: Record<string, NpcDef> = {};

function reg(def: NpcDef) { NPCS[def.id] = def; }

// 龍城
reg({ id: 'npc_potion', name: 'npc.potion', role: 'shop', map: 'longcheng', x: 34, y: 36, shop: 'potion', sprite: 'npc_merchant', dialog: 'npc.d_potion' });
reg({ id: 'npc_weapon', name: 'npc.weapon', role: 'shop', map: 'longcheng', x: 37, y: 35, shop: 'weapon', sprite: 'npc_smith', dialog: 'npc.d_weapon' });
reg({ id: 'npc_armor', name: 'npc.armor', role: 'shop', map: 'longcheng', x: 40, y: 34, shop: 'armor', sprite: 'npc_armorer', dialog: 'npc.d_armor' });
reg({ id: 'npc_grocery', name: 'npc.grocery', role: 'shop', map: 'longcheng', x: 43, y: 35, shop: 'grocery', sprite: 'npc_merchant', dialog: 'npc.d_grocery' });
reg({ id: 'npc_warehouse', name: 'npc.warehouse', role: 'warehouse', map: 'longcheng', x: 45, y: 37, sprite: 'npc_keeper', dialog: 'npc.d_warehouse' });
reg({ id: 'npc_auction', name: 'npc.auction', role: 'auction', map: 'longcheng', x: 46, y: 40, sprite: 'npc_auctioneer', dialog: 'npc.d_auction' });
reg({ id: 'npc_guild', name: 'npc.guild', role: 'guild', map: 'longcheng', x: 44, y: 43, sprite: 'npc_elder', dialog: 'npc.d_guild' });
reg({ id: 'npc_teleport', name: 'npc.teleport', role: 'teleport', map: 'longcheng', x: 37, y: 44, sprite: 'npc_mage', dialog: 'npc.d_teleport' });
reg({ id: 'npc_quest', name: 'npc.quest', role: 'quest', map: 'longcheng', x: 34, y: 42, sprite: 'npc_maiden', dialog: 'npc.d_quest' });

// 蒼野草原
reg({ id: 'npc_grass_guard', name: 'npc.guard', role: 'quest', map: 'cangye', x: 4, y: 6, sprite: 'npc_guard', dialog: 'npc.d_guard' });

// 王城
reg({ id: 'npc_castle_shop', name: 'npc.castle_shop', role: 'shop', map: 'kingdom', x: 14, y: 26, shop: 'potion', sprite: 'npc_merchant', dialog: 'npc.d_potion' });
reg({ id: 'npc_castle_keeper', name: 'npc.castle_keeper', role: 'warehouse', map: 'kingdom', x: 20, y: 26, sprite: 'npc_keeper', dialog: 'npc.d_warehouse' });

// 礦洞
reg({ id: 'npc_mine_foreman', name: 'npc.mine_foreman', role: 'mine', map: 'mine', x: 4, y: 5, sprite: 'npc_miner', dialog: 'npc.d_mine' });

export function npcsOnMap(mapId: string): NpcDef[] {
  return Object.values(NPCS).filter(n => n.map === mapId);
}
