// Shared type definitions (server-side)

export type ItemType =
  | 'weapon' | 'armor' | 'helmet' | 'necklace' | 'ring' | 'bracelet' | 'medal'
  | 'potion' | 'book' | 'ore' | 'token' | 'scroll' | 'material' | 'pickaxe';

export interface StatBlock {
  atkMin?: number; atkMax?: number;   // 攻擊
  magic?: number;                     // 魔法
  tao?: number;                       // 道術
  def?: number;                       // 防禦
  mdef?: number;                      // 魔御
  acc?: number;                       // 準確
  agi?: number;                       // 敏捷(閃避)
  hp?: number;                        // 生命上限
  mp?: number;                        // 魔法上限
  luck?: number;                      // 幸運
}

export interface ItemDef {
  id: string;
  name: string;              // i18n key, e.g. item.wooden_sword
  type: ItemType;
  classReq: 0 | 1 | 2 | 3;   // 0=all, 1=warrior, 2=wizard, 3=taoist
  levelReq: number;
  baseQuality: 0 | 1 | 2 | 3 | 4; // white green blue purple gold
  stats: StatBlock;
  attackSpeed?: number;      // seconds per attack (weapons only)
  buy: number;               // shop buy price
  sell: number;              // sell value
  dur: number;               // durability
  stack: number;             // max stack (potions etc.)
  icon: string;              // icon key used by client
  desc: string;              // i18n key
  usable?: boolean;          // potion: click to use
  skill?: string;            // book: skill id learned
  hpRestore?: number;
  mpRestore?: number;
}

export interface ItemInst {
  uid: string;
  def: string;               // ItemDef id
  q: number;                 // quality 0-4
  bonus: StatBlock;          // 极品附加属性
  dur: number;               // current durability
  n: number;                 // stack count
}

export type SkillType = 'passive' | 'target' | 'aoe' | 'self' | 'summon' | 'ground';

export interface SkillDef {
  id: string;
  classReq: 0 | 1 | 2 | 3;
  name: string;              // i18n key
  type: SkillType;
  levelReq: number;
  maxLevel: number;          // 0-3
  mpCost: number[];          // per skill level
  cooldown: number[];        // seconds per level
  range: number;             // tiles
  power: number[];           // damage multiplier per level
  bookDrop?: string;         // monster drops this book item id
  desc: string;
  // effect params
  aoeRadius?: number;
  duration?: number[];       // buff/dot duration per level
  dot?: { perTick: number; tickMs: number };
  summonId?: string;
  summonMax?: number;
  healPower?: number[];
  buff?: { atk?: number; def?: number; mdef?: number; acc?: number; agi?: number };
  passive?: StatBlock & { perLevel?: StatBlock };
}

export interface DropEntry {
  item: string;
  chance: number;            // 0-1
  min?: number;
  max?: number;
}

export interface MonsterDef {
  id: string;
  name: string;              // i18n key
  level: number;
  hp: number;
  atkMin: number; atkMax: number;
  def: number; mdef: number;
  acc: number; agi: number;
  exp: number;
  attackSpeed: number;       // seconds
  moveSpeed: number;         // tiles per second
  aggroRange: number;        // tiles
  goldMin: number; goldMax: number;
  boss: boolean;
  sprite: string;            // sprite key
  w: number; h: number;      // sprite size px (16 default)
  respawnSec: number;
  drops: DropEntry[];
  bossSkills?: string[];     // skill ids a boss can cast
  isUndead?: boolean;
  elementTint?: string;      // hue name for tinting
  attackRange: number;
  desc: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'shop' | 'warehouse' | 'teleport' | 'quest' | 'guild' | 'auction' | 'mine';
  map: string;
  x: number; y: number;
  shop?: string;             // shop table id
  sprite: string;
  dialog: string;            // i18n key
}

export interface PortalDef {
  id: string;
  fromMap: string; fromX: number; fromY: number;
  toMap: string; toX: number; toY: number;
  minLevel?: number;
  cost?: number;
}

export interface SpawnGroup {
  monster: string;
  count: number;
  x: number; y: number; radius: number;
}

export interface MapDef {
  id: string;
  name: string;              // i18n key
  theme: 'town' | 'grass' | 'cave' | 'dungeon' | 'temple' | 'mine' | 'castle';
  w: number; h: number;
  seed: number;
  pvp: boolean;
  safeZones: { x: number; y: number; r: number }[];
  spawns: SpawnGroup[];
  npcs: string[];            // npc ids
  portals: PortalDef[];
  minLevel: number;
  maxLevel: number;
  dayTint?: string;
}

export interface ShopEntry { item: string; price?: number; }

export interface AccountRow {
  id: number;
  username: string;
  pass_hash: string;
  created_at: number;
  last_login: number;
  banned: number;
  is_gm: number;
}

export interface CharRow {
  id: number;
  user_id: number;
  name: string;
  class_id: number;
  gender: number;
  level: number;
  exp: number;
  gold: number;
  map: string;
  x: number;
  y: number;
  hp: number;
  mp: number;
  pk: number;
  attackMode: number;
  guild_id: number | null;
  guild_rank: number;
  created_at: number;
  updated_at: number;
  last_seen: number;
  deleted: number;
  data: string;              // JSON blob
}

export interface GuildRow {
  id: number;
  name: string;
  leader_id: number;
  notice: string;
  treasury: number;
  castle: number;
  created_at: number;
}

export interface AuctionRow {
  id: number;
  seller_id: number;
  seller_name: string;
  item: string;              // JSON
  price: number;
  listed_at: number;
  expires_at: number;
}

export interface PlayerStats {
  maxHp: number;
  maxMp: number;
  atkMin: number; atkMax: number;
  magic: number;
  tao: number;
  def: number;
  mdef: number;
  acc: number;
  agi: number;
  luck: number;
  atkSpeed: number;
  moveSpeed: number;
  weight: number;            // current weight
  maxWeight: number;
}

export interface CharData {
  bag: ItemInst[];           // 40 slots
  equip: Partial<Record<string, ItemInst>>; // slot -> item
  warehouse: ItemInst[];     // 100 slots
  skills: Record<string, { level: number; exp: number }>;
  buffs: Record<string, { until: number; level: number }>;
  signin: { last: string; streak: number };
  quest: { step: number; kills: number };
  settings: { autoPickup: boolean; lang: string };
  redName: number;           // pk value
  diedAt: number;
  dailyEvent: { lastClaim: string };
  mineLevel: number;
  lastMineAt: number;
}

// ---- network protocol messages (client <-> server) ----

export interface LoginReq { username: string; password: string; }
export interface CharCreateReq { name: string; classId: number; gender: number; }
export interface MoveReq { dir: number; }          // 0..7, 255=stop
export interface AttackReq { target: string; }     // entity id
export interface CastReq { skill: string; target?: string; x?: number; y?: number; }
export interface PickupReq { uid: string; }
export interface EquipReq { slot: string; uid: string; }   // slot names
export interface UnequipReq { slot: string; }
export interface UseItemReq { uid: string; }
export interface DropItemReq { uid: string; n: number; }
export interface ChatReq { ch: string; text: string; }
export interface BuyReq { shopId: string; item: string; n: number; }
export interface SellReq { uid: string; n: number; }
export interface WarehouseReq { op: 'put' | 'take'; uid: string; n: number; }
export interface AuctionListReq { kind: string; filter?: string; page: number; }
export interface AuctionPutReq { uid: string; price: number; }
export interface AuctionCancelReq { id: number; }
export interface AuctionBuyReq { id: number; }
export interface GuildCreateReq { name: string; }
export interface GuildActionReq { op: string; charName?: string; text?: string; }
export interface GuildJoinReq { id: number; }
export interface SiegeApplyReq { }
export interface MineReq { }
export interface TeleportReq { to: string; }
export interface GmReq { cmd: string; }
export interface SigninReq { }
export interface AttackModeReq { mode: number; }
