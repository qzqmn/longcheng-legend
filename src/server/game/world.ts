// World: maps, entities, tick loop, orchestration
import { now, dist, log, nextId, chance } from '../util';
import { GameMap } from './mapgen';
import { Player, Monster, makeItemInst, Entity } from './entity';
import { GroundItem, rollDrops, scatterDrops, tryPickup } from './drops';
import { physicalDamage, magicDamage, canAttackPlayer, isSafeZone } from './combat';
import { getSkill } from '../data/skills';
import { getItem } from '../data/items';
import { getMonster, WORLD_BOSS_ID, NPC_SPRITES } from '../data/monsters';
import { buildSelfState } from './selfstate';
import { MAPS, getMapDef } from '../data/maps';
import { findCharById, saveCharRow, statBump } from '../db';
import { onWorldBossDeath } from './events';
import { openDb } from '../db';
import type { CharRow, ItemInst, MapDef } from '../types';
import type { Server } from 'socket.io';
import { SENSITIVE_FILTER } from './chatfilter';

const TICK_MS = 50;  // 20Hz
const BROADCAST_EVERY = 2; // 10Hz snapshots

export class World {
  maps = new Map<string, GameMap>();
  playersByCharId = new Map<number, Player>();
  playersByAccountId = new Map<number, Player>();
  playersBySocket = new Map<string, Player>();
  monsters = new Map<string, Monster>();
  groundItems = new Map<string, GroundItem>();
  npcEntities = new Map<string, Entity>();
  fires = new Map<string, { id: string; map: GameMap; x: number; y: number; radius: number; until: number; dps: number; owner: Player | null }>();
  stuns = new Map<string, number>();      // entityId -> until
  charmed = new Map<string, { until: number; by: string }>(); // monsterId -> charm
  io: Server | null = null;
  tickCount = 0;
  worldBossSpawnedAt = 0;
  worldBossDamage = new Map<string, number>(); // player id -> damage
  siegeState = { active: false, endAt: 0, defenderGuild: 0, attackers: new Set<number>(), throne: { x: 0, y: 0 }, throneGuild: 0, throneSince: 0, announcement: '' };

  constructor() {
    openDb();
    for (const def of MAPS) {
      this.maps.set(def.id, new GameMap(def));
    }
    this.spawnAll();
  }

  // ---------- setup ----------
  spawnAll() {
    for (const map of this.maps.values()) {
      for (const group of map.spawns) {
        for (let i = 0; i < group.count; i++) {
          this.spawnMonster(map, group.x, group.y, group.monster, group.radius);
        }
      }
    }
    // npcs as entities
    for (const map of this.maps.values()) {
      for (const npc of map.npcs) {
        const e = new Entity(map, npc.x + 0.5, npc.y + 0.5);
        e.id = 'npc_' + npc.id;
        e.kind = 'npc';
        e.sprite = NPC_SPRITES[npc.sprite] || 'hero_sage';
        e.dir = 4; // 面向鏡頭,讓玩家看得見 NPC 的臉
        e.w = 16; e.h = 16;
        this.npcEntities.set(e.id, e);
      }
    }
    log.info(`world ready: ${this.maps.size} maps, ${this.monsters.size} monsters`);
  }

  spawnMonster(map: GameMap, x: number, y: number, defId: string, radius = 2): Monster {
    let tries = 0;
    let mx = x, my = y;
    while (tries++ < 40) {
      mx = x + (Math.random() - 0.5) * radius * 2;
      my = y + (Math.random() - 0.5) * radius * 2;
      if (!map.blockedAt(mx, my, 0.4)) break;
    }
    const m = new Monster(map, mx, my, defId);
    this.monsters.set(m.id, m);
    return m;
  }

  // ---------- tick ----------
  start() {
    setInterval(() => this.tick(), TICK_MS);
  }

  tick() {
    this.tickCount++;
    const dt = TICK_MS / 1000;
    const t = now();
    // monsters
    for (const m of this.monsters.values()) {
      if (m.dead) continue;
      const stun = this.stuns.get(m.id) || 0;
      if (t < stun) continue;
      m.update(this, dt);
    }
    // players
    for (const p of this.playersByCharId.values()) {
      if (!p.online || p.dead) continue;
      p.update(this, dt);
    }
    // ground items
    for (const g of this.groundItems.values()) {
      g.update(this, dt);
    }
    // fires
    for (const [id, f] of this.fires) {
      if (t > f.until) {
        this.fires.delete(id);
        continue;
      }
      for (const m of this.monsters.values()) {
        if (m.dead || m.mapId !== f.map.id) continue;
        if (dist(m.x, m.y, f.x, f.y) <= f.radius) {
          const dmg = f.dps * dt * 100;
          this.damageNumber(m, Math.round(dmg), false);
          m.takeDamage(this, dmg, f.owner);
        }
      }
      for (const p of this.playersByCharId.values()) {
        if (p.dead || !p.online || p.mapId !== f.map.id || p.id === f.owner?.id) continue;
        if (dist(p.x, p.y, f.x, f.y) <= f.radius && this.pvpAllowed(f.owner, p)) {
          p.hp -= f.dps * dt * 100;
          this.damageNumber(p, Math.round(f.dps * dt * 100), false);
          if (p.hp <= 0) this.onEntityDeath(p, f.owner);
        }
      }
    }
    // respawns
    for (const m of this.monsters.values()) {
      if (!m.dead) continue;
      if (t >= m.respawnAt) {
        const def = getMonster(m.defId);
        if (!def) continue;
        const nm = new Monster(m.map, m.homeX, m.homeY, m.defId);
        this.monsters.delete(m.id);
        this.monsters.set(nm.id, nm);
      }
    }
    // broadcast
    if (this.tickCount % BROADCAST_EVERY === 0) this.broadcast();
  }

  broadcast() {
    for (const map of this.maps.values()) {
      const players = this.playersInMap(map.id);
      if (players.length === 0) continue;
      // collect all entities in map
      const all: Entity[] = [];
      for (const m of this.monsters.values()) if (!m.dead && m.mapId === map.id) all.push(m);
      for (const g of this.groundItems.values()) if (g.mapId === map.id) all.push(g);
      for (const e of this.npcEntities.values()) if (e.mapId === map.id) all.push(e);
      for (const f of this.fires.values()) if (f.map.id === map.id) all.push({ id: f.id, kind: 'fire', map, x: f.x, y: f.y, dir: 0, sprite: 'fire', w: 16, h: 16, tint: '', dead: false } as unknown as Entity);
      for (const p of players) {
        if (!p.online || !p.socketId) continue;
        const visible: unknown[] = [];
        for (const e of all) {
          if (e.id === p.id) continue;
          if (dist(e.x, e.y, p.x, p.y) > 16) continue;
          visible.push((e as Player | Monster | GroundItem).netSnapshot
            ? (e as Player | Monster | GroundItem).netSnapshot()
            : { id: e.id, kind: e.kind, x: e.x, y: e.y, dir: e.dir, sprite: e.sprite, tint: e.tint });
        }
        // include self last
        visible.push(p.netSnapshot());
        const socket = this.io?.sockets.sockets.get(p.socketId);
        socket?.emit('snap', { map: map.id, ents: visible, t: now() });
      }
    }
  }

  // ---------- lookups ----------
  playersInMap(mapId: string): Player[] {
    const out: Player[] = [];
    for (const p of this.playersByCharId.values()) {
      if (p.online && !p.dead && p.mapId === mapId) out.push(p);
    }
    return out;
  }

  findPlayer(id: string): Player | undefined {
    for (const p of this.playersByCharId.values()) {
      if (p.id === id) return p;
    }
    return undefined;
  }
  findMonster(id: string): Monster | undefined {
    const m = this.monsters.get(id);
    return m && !m.dead ? m : undefined;
  }
  findEntity(mapId: string, id: string): Entity | undefined {
    const p = this.findPlayer(id);
    if (p && p.mapId === mapId) return p;
    const m = this.findMonster(id);
    if (m && m.mapId === mapId) return m;
    const g = this.groundItems.get(id);
    if (g && g.mapId === mapId) return g;
    return undefined;
  }

  collidesWithEntity(self: Entity, x: number, y: number): boolean {
    const r = 0.3;
    // 玩家只與玩家/NPC 碰撞;怪物只與 NPC 碰撞(不卡移動,經典手感)
    for (const p of this.playersByCharId.values()) {
      if (p === self || !p.online || p.dead || p.mapId !== self.mapId) continue;
      if (self.kind === 'monster') continue;
      if (dist(p.x, p.y, x, y) < r * 2) return true;
    }
    for (const e of this.npcEntities.values()) {
      if (e === self || e.mapId !== self.mapId) continue;
      if (dist(e.x, e.y, x, y) < 0.7) return true;
    }
    return false;
  }

  // ---------- combat ----------
  applyPlayerHit(attacker: Player, target: Player | Monster, res: { hit: boolean; crit: boolean; dodge: boolean; damage: number }, fx: string) {
    this.effect(attacker, 'attack');
    if (!res.hit) {
      if (res.dodge) this.effect(target, 'miss');
      return;
    }
    this.effect(target, fx);
    this.damageNumber(target, res.damage, res.crit);
    if (target instanceof Monster) {
      // aggro
      target.target = attacker;
      target.state = 'chase';
      this.recordBossDamage(attacker, target, res.damage);
    }
    target.hp -= res.damage;
    if (target instanceof Player) {
      target.killedBy = attacker.id;
      target.markDirty();
    }
    if (target.hp <= 0) {
      this.onEntityDeath(target, attacker);
    }
  }

  applyMonsterHit(m: Monster, target: Player, res: { hit: boolean; crit: boolean; dodge: boolean; damage: number }) {
    if (!res.hit) return;
    this.damageNumber(target, res.damage, res.crit);
    target.hp -= res.damage;
    target.killedBy = m.id;
    if (target.hp <= 0) this.onEntityDeath(target, null);
  }

  monsterAttack(m: Monster, target: Player) {
    this.effect(m, 'attack');
    const atkMin = m.def.atkMin, atkMax = m.def.atkMax;
    const hitChance = Math.max(0.15, 0.85 + (m.def.acc - target.stats.agi) * 0.025);
    if (!chance(hitChance)) {
      this.effect(target, 'miss');
      return;
    }
    let dmg = atkMin + Math.random() * (atkMax - atkMin);
    dmg *= 0.85 + Math.random() * 0.3;
    const crit = chance(0.05);
    if (crit) dmg *= 1.5;
    const final = Math.max(1, Math.round(dmg - target.stats.def * 0.7));
    this.applyMonsterHit(m, target, { hit: true, crit, dodge: false, damage: final });
    this.effect(target, 'hit');
  }

  bossSkill(m: Monster) {
    const skills = m.def.bossSkills || [];
    const pick = skills[Math.floor(Math.random() * skills.length)];
    const players = this.playersInMap(m.mapId).filter(p => dist(p.x, p.y, m.x, m.y) < 8);
    if (players.length === 0) return;
    if (pick === 'boss_bolt') {
      const target = players[Math.floor(Math.random() * players.length)];
      const dmg = Math.max(1, Math.round(m.def.atkMax * 1.3));
      this.effect(target, 'magic');
      this.damageNumber(target, dmg, false);
      target.hp -= dmg;
      target.killedBy = m.id;
      if (target.hp <= 0) this.onEntityDeath(target, null);
      this.notify(target, 'msg.boss_bolt', { name: m.def.name });
    } else if (pick === 'boss_aoe') {
      this.effect(m, 'aoe');
      for (const p of players) {
        if (dist(p.x, p.y, m.x, m.y) > 3.5) continue;
        const dmg = Math.max(1, Math.round(m.def.atkMax * 0.9));
        this.damageNumber(p, dmg, false);
        p.hp -= dmg;
        p.killedBy = m.id;
        if (p.hp <= 0) this.onEntityDeath(p, null);
      }
      this.notify(m as unknown as Player, 'msg.boss_aoe', { name: m.def.name }, true);
    } else if (pick === 'boss_summon') {
      for (let i = 0; i < 3; i++) {
        this.spawnMonster(m.map, m.x, m.y, 'temple_guard', 2);
      }
      this.effect(m, 'summon');
    }
  }

  recordBossDamage(attacker: Player, m: Monster, dmg: number) {
    if (m.defId === WORLD_BOSS_ID) {
      this.worldBossDamage.set(String(attacker.charId), (this.worldBossDamage.get(String(attacker.charId)) || 0) + dmg);
    }
  }

  pvpAllowed(attacker: Player | null, target: Player): boolean {
    if (!attacker) return true; // monsters
    return canAttackPlayer(attacker, target);
  }

  isInSafeZone(mapId: string, x: number, y: number): boolean {
    const map = this.maps.get(mapId);
    if (!map) return false;
    for (const z of map.safeZones) {
      if (dist(x, y, z.x, z.y) <= z.r) return true;
    }
    return false;
  }

  // ---------- death ----------
  onEntityDeath(e: Entity, killer: Player | null) {
    if (e.dead) return;
    if (e instanceof Monster) {
      e.dead = true;
      e.respawnAt = now() + e.def.respawnSec * 1000;
      // 掉落
      const { gold, items } = rollDrops(e);
      const map = e.map;
      const drops = scatterDrops(this, map, e.x, e.y, gold, items, killer?.id || null);
      // 經驗
      if (killer && !e.summoner) {
        killer.gainExp(this, e.def.exp);
        this.notify(killer, 'msg.gain_exp', { exp: e.def.exp });
        killer.quest.kills++;
        this.checkQuestProgress(killer);
      } else if (e.summoner) {
        e.summoner.gainExp(this, e.def.exp);
      }
      // 金裝廣播
      for (const it of items) {
        if (it.q === 4) {
          this.broadcastAll('msg.gold_drop', { name: killer?.name || '?', item: getItem(it.def)?.name || '' });
          this.damageNumber(e, 0, false);
        }
      }
      this.effect(e, 'death');
      killer?.markDirty();
      statBump('monster_kills');
      if (e.defId === WORLD_BOSS_ID) {
        onWorldBossDeath(this, e.id);
      }
      return;
    }
    if (e instanceof Player) {
      e.dead = true;
      e.inputDir = -1;
      e.targetId = null;
      e.diedAt = now();
      const penalty = this.playerDeathPenalty(e);
      this.notify(e, 'msg.you_died');
      if (killer && killer !== e) {
        this.notify(killer, 'msg.you_killed', { name: e.name });
        this.handlePkKill(killer, e);
      }
      e.markDirty();
      // 復活
      setTimeout(() => this.respawnPlayer(e), 1500).unref?.();
      statBump('deaths');
      this.broadcastAll('msg.player_died', { name: e.name, penalty }, false);
      return;
    }
  }

  playerDeathPenalty(p: Player): number {
    // 金幣損失
    const pct = p.redName > 0 ? 0.1 : 0.05;
    const lost = Math.floor(p.gold * pct);
    p.gold -= lost;
    // 紅名掉裝備
    if (p.redName > 0) {
      const slots = Object.keys(p.equip).filter(s => p.equip[s]);
      if (slots.length > 0 && chance(0.7)) {
        const slot = slots[Math.floor(Math.random() * slots.length)];
        const item = p.equip[slot]!;
        delete p.equip[slot];
        this.spawnGroundItem(p.map, p.x, p.y, item, null, 0);
        this.notify(p, 'msg.dropped_equip');
      }
    }
    p.recomputeStats();
    return lost;
  }

  respawnPlayer(p: Player) {
    p.dead = false;
    const map = this.maps.get('longcheng')!;
    if (p.mapId !== map.id) {
      this.movePlayerToMap(p, map.id, map.spawnPoint.x, map.spawnPoint.y);
    } else {
      p.x = map.spawnPoint.x;
      p.y = map.spawnPoint.y;
    }
    p.hp = p.stats.maxHp;
    p.mp = p.stats.maxMp;
    p.markDirty();
  }

  handlePkKill(killer: Player, victim: Player) {
    if (this.isInSafeZone(victim.mapId, victim.x, victim.y)) return;
    if (victim.redName <= 0) {
      killer.pk += 100;
      if (killer.pk >= 100) killer.redName = killer.pk;
      this.notify(killer, 'msg.pk_increase', { pk: Math.floor(killer.pk) });
      this.broadcastAll('msg.pk_notice', { name: killer.name, victim: victim.name });
    }
    killer.markDirty();
  }

  // ---------- level up ----------
  onLevelUp(p: Player) {
    this.effect(p, 'levelup');
    this.sfx(p, 'levelup');
    this.notify(p, 'msg.level_up', { level: p.level });
    if (p.level >= 10) {
      this.broadcastAll('msg.level_announce', { name: p.name, level: p.level });
    }
    p.markDirty();
    statBump('level_ups');
  }

  checkQuestProgress(p: Player) {
    if (p.quest.step === 1 && p.quest.kills >= 10) {
      p.quest.step = 2;
      const book = p.classId === 1 ? 'book_warrior_basic' : p.classId === 2 ? 'book_wizard_fireball' : 'book_taoist_heal';
      p.addItem(this, makeItemInst(book, 1));
      p.addGold(100);
      this.notify(p, 'msg.quest_done');
      p.markDirty();
    }
  }

  // ---------- ground items ----------
  spawnGroundItem(map: GameMap, x: number, y: number, item: ItemInst, ownerId: string | null, protectMs?: number) {
    const g = new GroundItem(map, x, y, item, ownerId, protectMs);
    this.groundItems.set(g.id, g);
  }
  removeGroundItem(g: GroundItem) {
    this.groundItems.delete(g.id);
  }
  groundItemsNear(mapId: string, x: number, y: number, r: number): GroundItem[] {
    const out: GroundItem[] = [];
    for (const g of this.groundItems.values()) {
      if (g.mapId !== mapId) continue;
      if (dist(g.x, g.y, x, y) <= r) out.push(g);
    }
    return out.sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y));
  }

  // ---------- movement between maps ----------
  movePlayerToMap(p: Player, mapId: string, x: number, y: number) {
    const map = this.maps.get(mapId);
    if (!map) return;
    p.map = map;
    p.mapId = mapId;
    p.x = x;
    p.y = y;
    p.mapJoinAt = now();
    const socket = this.io?.sockets.sockets.get(p.socketId || '');
    if (socket) {
      socket.emit('mapjoin', { id: mapId, map: mapId, name: map.name, theme: map.theme, w: map.w, h: map.h, pvp: map.pvp, minLevel: map.minLevel, maxLevel: map.maxLevel });
    }
  }

  teleport(p: Player, mapId: string, x: number, y: number) {
    this.movePlayerToMap(p, mapId, x, y);
    this.effect(p, 'teleport');
  }

  // ---------- chat ----------
  chat(p: Player, channel: string, text: string) {
    const t = now();
    if (t < p.mutedUntil) {
      this.notify(p, 'msg.muted');
      return;
    }
    if (t - p.lastChatAt < 1500) {
      this.notify(p, 'msg.chat_slow');
      return;
    }
    p.lastChatAt = t;
    const clean = SENSITIVE_FILTER.filter(text);
    if (clean.starred) {
      this.notify(p, 'msg.sensitive');
      return;
    }
    if (!clean.text) return;
    const msg = { name: p.name, text: clean.text, ch: channel, cls: p.classId, level: p.level };
    if (channel === 'guild') {
      if (!p.guildId) return;
      this.chatToGuild(p.guildId, msg);
    } else if (channel === 'private') {
      // target name embedded in text? handled by net layer with explicit target
    } else {
      // world
      for (const pl of this.playersByCharId.values()) {
        if (!pl.online || !pl.socketId) continue;
        this.io?.sockets.sockets.get(pl.socketId)?.emit('chat', msg);
      }
    }
  }

  chatToGuild(guildId: number, msg: unknown) {
    for (const pl of this.playersByCharId.values()) {
      if (pl.online && pl.guildId === guildId && pl.socketId) {
        this.io?.sockets.sockets.get(pl.socketId)?.emit('chat', msg);
      }
    }
  }

  // ---------- messaging ----------
  pushSelf(p: Player) {
    const socket = this.io?.sockets.sockets.get(p.socketId || '');
    socket?.emit('self', buildSelfState(p));
  }

  notify(p: Player, key: string, params?: Record<string, unknown>, broadcastMap = false) {
    if (broadcastMap) {
      for (const pl of this.playersInMap(p.mapId)) {
        if (!pl.online || !pl.socketId) continue;
        this.io?.sockets.sockets.get(pl.socketId)?.emit('sys', { key, params });
      }
      return;
    }
    const socket = this.io?.sockets.sockets.get(p.socketId || '');
    socket?.emit('sys', { key, params });
  }

  broadcastAll(key: string, params?: Record<string, unknown>, excludeMap = true) {
    for (const pl of this.playersByCharId.values()) {
      if (!pl.online || !pl.socketId) continue;
      this.io?.sockets.sockets.get(pl.socketId)?.emit('sys', { key, params });
    }
  }

  sfx(p: Player, name: string) {
    const socket = this.io?.sockets.sockets.get(p.socketId || '');
    socket?.emit('sfx', name);
  }

  effect(e: Entity, type: string) {
    for (const pl of this.playersInMap(e.mapId)) {
      if (!pl.online || !pl.socketId) continue;
      if (dist(pl.x, pl.y, e.x, e.y) > 16) continue;
      this.io?.sockets.sockets.get(pl.socketId)?.emit('fx', { id: e.id, x: e.x, y: e.y, type });
    }
  }

  damageNumber(e: Entity, amount: number, crit: boolean, heal = false) {
    for (const pl of this.playersInMap(e.mapId)) {
      if (!pl.online || !pl.socketId) continue;
      if (dist(pl.x, pl.y, e.x, e.y) > 16) continue;
      this.io?.sockets.sockets.get(pl.socketId)?.emit('dmg', { id: e.id, n: amount, crit, heal });
    }
  }

  // ---------- events ----------
  isDoubleExpTime(): boolean {
    const d = new Date();
    const h = d.getHours();
    return h >= 19 && h < 21;
  }

  // ---------- persistence ----------
  savePlayer(p: Player) {
    if (!p.dirty) return;
    p.dirty = false;
    p.lastSave = now();
    saveCharRow(p.charId, {
      level: p.level,
      exp: p.exp,
      gold: p.gold,
      map: p.mapId,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      hp: Math.ceil(p.hp),
      mp: Math.ceil(p.mp),
      pk: Math.floor(p.pk),
      attackMode: p.attackMode,
      guild_id: p.guildId,
      guild_rank: p.guildRank,
      updated_at: now(),
      data: JSON.stringify(p.toCharData()),
    });
  }

  loadPlayer(row: CharRow): Player {
    const map = this.maps.get(row.map) || this.maps.get('longcheng')!;
    const p = new Player(map, row.x || map.spawnPoint.x, row.y || map.spawnPoint.y);
    p.id = 'p' + row.id;
    p.charId = row.id;
    p.accountId = row.user_id;
    p.name = row.name;
    p.classId = row.class_id;
    p.gender = row.gender;
    p.level = row.level;
    p.exp = row.exp;
    p.gold = row.gold;
    p.hp = row.hp;
    p.mp = row.mp;
    p.pk = row.pk;
    p.redName = row.pk;
    p.attackMode = row.attackMode;
    p.guildId = row.guild_id;
    p.guildRank = row.guild_rank;
    p.sprite = ['gen_warrior', 'gen_wizard', 'gen_taoist'][row.class_id - 1] || 'gen_warrior';
    try {
      p.fromCharData(JSON.parse(row.data || '{}'));
    } catch {
      p.fromCharData({});
    }
    p.recomputeStats();
    return p;
  }

  registerOnline(p: Player) {
    this.playersByCharId.set(p.charId, p);
    this.playersByAccountId.set(p.accountId, p);
    p.online = true;
  }

  unregisterOnline(p: Player) {
    p.online = false;
    this.savePlayer(p);
    this.playersByCharId.delete(p.charId);
    if (this.playersByAccountId.get(p.accountId) === p) {
      this.playersByAccountId.delete(p.accountId);
    }
    if (p.socketId) this.playersBySocket.delete(p.socketId);
  }

  onlineCount(): number {
    return this.playersByCharId.size;
  }
}
