// Game entities: Player + Monster
import { now, dist, clamp, nextId } from '../util';
import { baseStatsFor, CLASS_SPRITES, levelFromExp, expForLevel, MAX_LEVEL } from '../data/exp';
import { getItem, ITEMS } from '../data/items';
import { getMonster, MONSTERS, MONSTER_SPRITES } from '../data/monsters';
import { getSkill } from '../data/skills';
import type { ItemInst, PlayerStats, StatBlock, CharData, MonsterDef } from '../types';
import type { GameMap } from './mapgen';
import type { World } from './world';

export const DIR_VECTORS: [number, number][] = [
  [0, -1], [0.7071, -0.7071], [1, 0], [0.7071, 0.7071],
  [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071],
];

export class Entity {
  id!: string;
  kind!: 'player' | 'monster' | 'item' | 'npc' | 'fire' | 'ore';
  mapId: string;
  x: number;
  y: number;
  dir: number;             // 0-7
  sprite: string;
  w: number;               // px
  h: number;
  tint: string;            // '' or hue name
  dead = false;
  map: GameMap;

  constructor(map: GameMap, x: number, y: number) {
    this.map = map;
    this.mapId = map.id;
    this.id = nextId();
    this.x = x;
    this.y = y;
    this.dir = 4; // 預設面向南(鏡頭),和經典傳奇的站立姿勢一致
    this.sprite = 'ghost';
    this.w = 16;
    this.h = 16;
    this.tint = '';
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  update(_world: World, _dt: number): void {
    // default: static entity (NPC)
  }

  // ---- movement with collision ----
  move(world: World, dx: number, dy: number): boolean {
    const map = this.map;
    let nx = this.x + dx;
    let ny = this.y + dy;
    const r = 0.28;
    if (nx < r || ny < r || nx > map.w - r || ny > map.h - r) return false;
    if (map.blockedAt(nx, ny, r)) return false;
    // soft entity separation
    if (world.collidesWithEntity(this, nx, ny)) return false;
    this.x = nx;
    this.y = ny;
    if (dx !== 0 || dy !== 0) {
      const ang = Math.atan2(dy, dx);
      this.dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    }
    return true;
  }

  pos() {
    return { x: Math.round(this.x * 10) / 10, y: Math.round(this.y * 10) / 10 };
  }
}

// ================= Player =================

export class Player extends Entity {
  kind = 'player' as const;
  charId: number;
  accountId: number;
  name: string;
  classId: number;
  gender: number;
  level: number;
  exp: number;
  gold: number;
  hp: number;
  mp: number;
  stats: PlayerStats;
  bag: ItemInst[] = new Array(40).fill(null);
  equip: Partial<Record<string, ItemInst>> = {};
  warehouse: ItemInst[] = [];
  skills: Record<string, { level: number; exp: number }> = {};
  cooldowns: Record<string, number> = {};
  buffs: Record<string, { until: number; level: number }> = {};
  dots: { poison?: { until: number; dps: number } } = {};
  pk: number;
  attackMode: number;      // 0 和平 1 全體 2 行會 3 善惡
  guildId: number | null = null;
  guildRank = 0;
  inputDir = -1;
  nextAttackAt = 0;
  targetId: string | null = null;
  summonId: string | null = null;
  isGm = false;
  mutedUntil = 0;
  lastChatAt = 0;
  online = false;
  dirty = false;
  lastSave = now();
  signin: CharData['signin'] = { last: '', streak: 0 };
  quest = { step: 0, kills: 0 };
  settings = { autoPickup: true, lang: 'zh-CN' };
  redName: number;
  diedAt = 0;
  lastMineAt = 0;
  socketId: string | null = null;
  mapJoinAt = 0;
  sessionStart = now();
  killedBy: string | null = null;
  pendingGuildInvite: { guildId: number; name: string; inviter: string } | undefined = undefined;

  constructor(map: GameMap, x: number, y: number) {
    super(map, x, y);
    this.charId = 0;
    this.accountId = 0;
    this.name = '';
    this.classId = 1;
    this.gender = 0;
    this.level = 1;
    this.exp = 0;
    this.gold = 0;
    this.hp = 100;
    this.mp = 100;
    this.pk = 0;
    this.attackMode = 0;
    this.redName = 0;
    this.stats = baseStatsFor(1, 1);
  }

  recomputeStats() {
    const b = baseStatsFor(this.classId, this.level);
    const s: PlayerStats = { ...b, weight: 0 };
    for (const [slot, item] of Object.entries(this.equip)) {
      if (!item) continue;
      const def = getItem(item.def);
      if (!def) continue;
      const add = (k: keyof StatBlock, v: number | undefined) => {
        if (v === undefined) return;
        const sk = k as keyof PlayerStats;
        if (typeof s[sk] === 'number') (s as unknown as Record<string, number>)[sk] += v;
      };
      for (const [k, v] of Object.entries(def.stats)) add(k as keyof StatBlock, v);
      for (const [k, v] of Object.entries(item.bonus || {})) add(k as keyof StatBlock, v);
      if (def.attackSpeed && (slot === 'weapon')) s.atkSpeed = def.attackSpeed;
      if (def.dur > 0) s.weight += 2;
    }
    // passive skills
    for (const [sid, sk] of Object.entries(this.skills)) {
      const def = getSkill(sid);
      if (!def || def.type !== 'passive' || !def.passive) continue;
      const lv = sk.level;
      for (const [k, v] of Object.entries(def.passive)) {
        if (k === 'perLevel') continue;
        if (typeof v === 'number' && k in s) {
          (s as unknown as Record<string, number>)[k] += v;
        }
      }
      const pl = def.passive.perLevel;
      if (pl) {
        for (const [k, v] of Object.entries(pl)) {
          if (typeof v === 'number' && k in s) {
            (s as unknown as Record<string, number>)[k] += v * lv;
          }
        }
      }
    }
    // buffs
    for (const [bid, buf] of Object.entries(this.buffs)) {
      if (buf.until < now()) continue;
      const def = getSkill(bid);
      if (!def?.buff) continue;
      for (const [k, v] of Object.entries(def.buff)) {
        if (typeof v === 'number' && k in s) {
          (s as unknown as Record<string, number>)[k] += v;
        }
      }
    }
    // item weight
    for (const item of this.bag) {
      if (!item) continue;
      const def = getItem(item.def);
      if (def && def.dur > 0) s.weight += 2 * item.n;
    }
    s.atkMin = Math.max(0, s.atkMin);
    s.atkMax = Math.max(s.atkMin, s.atkMax);
    s.maxWeight = b.maxWeight;
    this.stats = s;
  }

  gainExp(world: World, amount: number) {
    if (this.level >= MAX_LEVEL) return;
    const mult = world.isDoubleExpTime() ? 2 : 1;
    const gained = Math.round(amount * mult);
    this.exp += gained;
    const newLevel = levelFromExp(this.exp);
    if (newLevel > this.level) {
      this.level = newLevel;
      this.hp = this.stats.maxHp;
      this.mp = this.stats.maxMp;
      this.recomputeStats();
      world.onLevelUp(this);
    }
    this.markDirty();
    world.pushSelf(this);
  }

  addGold(n: number) {
    this.gold = Math.max(0, this.gold + n);
  }

  takeGold(n: number): boolean {
    if (this.gold < n) return false;
    this.gold -= n;
    return true;
  }

  findBagItem(uid: string): ItemInst | undefined {
    return this.bag.find(i => i && i.uid === uid);
  }

  addItem(world: World, item: ItemInst): boolean {
    // stack
    const def = getItem(item.def);
    if (def && def.stack > 1) {
      const existing = this.bag.find(i => i.def === item.def && i.n < def.stack && JSON.stringify(i.bonus) === JSON.stringify(item.bonus) && i.q === item.q);
      if (existing) {
        existing.n = Math.min(def.stack, existing.n + item.n);
        return true;
      }
    }
    const empty = this.bag.findIndex(i => !i);
    if (empty === -1) {
      world.notify(this, 'msg.bag_full');
      return false;
    }
    this.bag[empty] = item;
    return true;
  }

  consumeItem(uid: string, n: number): boolean {
    const item = this.findBagItem(uid);
    if (!item) return false;
    if (item.n < n) return false;
    item.n -= n;
    if (item.n <= 0) {
      const idx = this.bag.indexOf(item);
      if (idx !== -1) this.bag[idx] = null as unknown as ItemInst;
    }
    return true;
  }

  markDirty() {
    this.dirty = true;
  }

  toCharData(): CharData {
    return {
      bag: this.bag,
      equip: this.equip,
      warehouse: this.warehouse,
      skills: this.skills,
      buffs: this.buffs,
      signin: this.signin,
      quest: this.quest,
      settings: this.settings,
      redName: this.redName,
      diedAt: this.diedAt,
      dailyEvent: { lastClaim: '' },
      mineLevel: 1,
      lastMineAt: this.lastMineAt,
    };
  }

  fromCharData(data: Partial<CharData>) {
    this.bag = data.bag || [];
    while (this.bag.length < 40) this.bag.push(null as unknown as ItemInst);
    this.bag = this.bag.slice(0, 40);
    this.equip = data.equip || {};
    this.warehouse = data.warehouse || [];
    this.skills = data.skills || {};
    this.buffs = {};
    this.signin = data.signin || { last: '', streak: 0 };
    this.quest = data.quest || { step: 0, kills: 0 };
    this.settings = { autoPickup: true, lang: 'zh-CN', ...(data.settings || {}) };
    this.redName = data.redName || 0;
    this.diedAt = data.diedAt || 0;
    this.lastMineAt = data.lastMineAt || 0;
    this.recomputeStats();
  }

  update(world: World, dt: number) {
    const t = now();
    // movement
    if (this.inputDir >= 0 && this.inputDir < 8) {
      const [dx, dy] = DIR_VECTORS[this.inputDir];
      this.move(world, dx * this.stats.moveSpeed * dt, dy * this.stats.moveSpeed * dt);
    }
    // regen
    this.hp = Math.min(this.stats.maxHp, this.hp + dt * (this.stats.maxHp / 60) * 0.8);
    this.mp = Math.min(this.stats.maxMp, this.mp + dt * (this.stats.maxMp / 60) * 0.8);
    // poison dot
    if (this.dots.poison) {
      const p = this.dots.poison;
      if (t < p.until) {
        this.hp -= p.dps * dt;
        if (this.hp <= 0) {
          const killer = this.killedBy ? world.findPlayer(this.killedBy) || null : null;
          world.onEntityDeath(this, killer);
        }
      } else {
        delete this.dots.poison;
      }
    }
    // pk decay
    if (this.pk > 0) {
      this.pk = Math.max(0, this.pk - dt / 60);
      if (this.pk === 0) this.redName = 0;
    }
    // save
    if (this.dirty && t - this.lastSave > 10000) {
      world.savePlayer(this);
    }
  }

  netSnapshot() {
    return {
      id: this.id,
      kind: this.kind,
      x: Math.round(this.x * 100) / 100,
      y: Math.round(this.y * 100) / 100,
      dir: this.dir,
      sprite: this.sprite,
      tint: this.tint,
      name: this.name,
      level: this.level,
      cls: this.classId,
      hp: Math.ceil(this.hp),
      maxHp: this.stats.maxHp,
      pk: this.pk,
      guild: this.guildId,
      dead: this.dead,
    };
  }
}

// ================= Monster =================

export class Monster extends Entity {
  kind = 'monster' as const;
  defId: string;
  def: MonsterDef;
  hp: number;
  target: Player | Monster | null = null;
  state: 'idle' | 'wander' | 'chase' | 'attack' | 'return' = 'idle';
  homeX: number;
  homeY: number;
  nextWanderAt = 0;
  nextAttackAt = 0;
  respawnAt = 0;
  summonerId: string | null = null;
  owner: Player | null = null;   // for summons
  bossSkillAt = 0;
  level: number;

  constructor(map: GameMap, x: number, y: number, defId: string) {
    super(map, x, y);
    this.defId = defId;
    this.def = getMonster(defId) || MONSTERS['slime_green'];
    this.hp = this.def.hp;
    this.homeX = x;
    this.homeY = y;
    const sm = MONSTER_SPRITES[defId] || { sprite: 'gen_slime', tint: '', scale: 1 };
    this.sprite = sm.sprite;
    const baseW = sm.sprite.startsWith('gen_') ? 48 : this.def.w;
    this.w = baseW * sm.scale;
    this.h = this.def.h * sm.scale;
    this.tint = sm.tint;
    this.level = this.def.level;
  }

  get summoner(): Player | null {
    return this.owner;
  }

  update(world: World, dt: number) {
    const t = now();
    if (this.dead) return;
    const map = this.map;
    const p = this.target;
    const targetAlive = p && !p.dead && p.mapId === this.mapId && (!(p instanceof Player) || p.online);

    // aggro scan
    if (!targetAlive || this.state === 'return') {
      this.target = null;
      const aggro = this.def.aggroRange;
      let best: Player | null = null;
      let bestD = Infinity;
      for (const pl of world.playersInMap(this.mapId)) {
        if (pl.dead || !pl.online) continue;
        if (this.summoner && pl.id !== this.summoner.id && this.owner === null) continue;
        const d = dist(this.x, this.y, pl.x, pl.y);
        if (d < aggro && d < bestD) {
          // 等級差影響仇恨
          const lvDiff = pl.level - this.level;
          const range = aggro * clamp(1 + lvDiff * 0.15, 0.4, 2.5);
          if (d < range) { best = pl; bestD = d; }
        }
      }
      if (best && this.state !== 'return') {
        this.target = best;
        this.state = 'chase';
      }
    } else {
      this.target = p;
    }

    // return to home if too far
    const homeDist = dist(this.x, this.y, this.homeX, this.homeY);
    if (this.state === 'return') {
      if (homeDist < 1) {
        this.state = 'idle';
        this.hp = Math.min(this.def.hp, this.hp + this.def.hp * 0.3);
      } else {
        this.moveToward(world, this.homeX, this.homeY, this.def.moveSpeed * dt);
      }
      return;
    }
    if (homeDist > 20 && !this.summoner) {
      this.target = null;
      this.state = 'return';
      return;
    }

    if (!this.target || this.target.dead) {
      // idle wander
      if (t > this.nextWanderAt) {
        this.nextWanderAt = t + 2000 + Math.random() * 3000;
        const dx = (Math.random() - 0.5) * 2.4;
        const dy = (Math.random() - 0.5) * 2.4;
        this.move(world, dx, dy);
      }
      return;
    }

    const td = dist(this.x, this.y, this.target.x, this.target.y);
    if (td <= this.def.attackRange) {
      this.state = 'attack';
      if (t >= this.nextAttackAt) {
        this.nextAttackAt = t + this.def.attackSpeed * 1000;
        if (this.target instanceof Player) {
          world.monsterAttack(this, this.target);
        }
      }
    } else {
      this.state = 'chase';
      this.moveToward(world, this.target.x, this.target.y, this.def.moveSpeed * dt);
    }

    // boss skills
    if (this.def.boss && this.def.bossSkills && this.def.bossSkills.length && t >= this.bossSkillAt) {
      this.bossSkillAt = t + 5000 + Math.random() * 4000;
      world.bossSkill(this);
    }
  }

  moveToward(world: World, tx: number, ty: number, step: number) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.max(0.0001, Math.sqrt(dx * dx + dy * dy));
    this.move(world, (dx / d) * step, (dy / d) * step);
  }

  takeDamage(world: World, amount: number, attacker: Player | null) {
    this.hp -= amount;
    if (this.summonerId && attacker && attacker.id !== this.summonerId) {
      // summon aggroes the attacker of its master? simple: not needed
    }
    if (this.hp <= 0) {
      world.onEntityDeath(this, attacker);
    }
  }

  netSnapshot() {
    return {
      id: this.id,
      kind: this.kind,
      x: Math.round(this.x * 100) / 100,
      y: Math.round(this.y * 100) / 100,
      dir: this.dir,
      sprite: this.sprite,
      tint: this.tint,
      w: this.w,
      h: this.h,
      hp: Math.ceil(this.hp),
      maxHp: this.def.hp,
      boss: this.def.boss,
      name: this.def.name,
    };
  }
}

// helper: create a fresh item instance with quality roll
export function makeItemInst(defId: string, quality?: number, count = 1): ItemInst {
  const def = getItem(defId);
  if (!def) throw new Error('unknown item ' + defId);
  let q = quality ?? def.baseQuality;
  let bonus: StatBlock = {};
  // 極品:紫/金裝機率帶隨機附加屬性
  if (def.type !== 'potion' && def.type !== 'ore' && def.type !== 'book' && def.type !== 'token' && def.type !== 'scroll' && def.type !== 'material') {
    if (q >= 3) {
      const roll = Math.random();
      if (roll < (q === 4 ? 0.6 : 0.3)) {
        const pool: (keyof StatBlock)[] = ['atkMin', 'atkMax', 'magic', 'tao', 'def', 'mdef', 'hp', 'mp', 'acc', 'agi', 'luck'];
        const n = Math.random() < 0.6 ? 1 : 2;
        const picked = new Set<keyof StatBlock>();
        while (picked.size < n) picked.add(pool[Math.floor(Math.random() * pool.length)]);
        for (const k of picked) {
          const v = Math.max(1, Math.round(def.levelReq * 0.8) + Math.floor(Math.random() * 3));
          bonus[k] = (bonus[k] || 0) + v;
        }
      }
    }
  }
  return {
    uid: 'i' + now().toString(36) + Math.floor(Math.random() * 0xfffff).toString(36),
    def: defId,
    q,
    bonus,
    dur: def.dur,
    n: Math.min(count, def.stack || 1),
  };
}
