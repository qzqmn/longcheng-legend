// Socket.IO game protocol
import type { Server, Socket } from 'socket.io';
import { verifyToken } from './auth';
import { findUserById, findCharById, getMute, saveCharRow } from './db';
import type { World } from './game/world';
import type { Player } from './game/entity';
import { castSkill, basicAttack } from './game/skills';
import { tryPickup } from './game/drops';
import { getItem } from './data/items';
import { expToNext } from './data/exp';
import { SHOPS } from './data/shops';
import { guildInfo, guildCreate, guildLeave, guildDisband, guildInvite, guildAcceptInvite, guildKick, guildSetRank, guildTransfer, guildSetNotice } from './game/guild';
import { auctionList, auctionPut, auctionCancel, auctionBuy } from './game/auction';
import { startMining, oreNodesSnapshot } from './game/mining';
import { dailySignin } from './game/events';
import { siegeApply, siegeStatus } from './game/siege';
import { gmCommand } from './game/gm';
import { makeItemInst } from './game/entity';
import { log } from './util';

export function attachGameSocket(io: Server, world: World) {
  io.use((socket, next) => {
    const token = (socket.handshake.auth?.token as string) || '';
    const payload = verifyToken(token);
    if (!payload) return next(new Error('unauthorized'));
    (socket.data as { uid?: number }).uid = payload.uid;
    next();
  });

  io.on('connection', (socket: Socket) => {
    const uid = (socket.data as { uid?: number }).uid!;
    const user = findUserById(uid);
    if (!user || user.banned) {
      socket.disconnect(true);
      return;
    }
    log.info(`socket connect uid=${uid}`);

    socket.on('enter', (charId: number, ack?: (r: unknown) => void) => {
      const row = findCharById(parseInt(String(charId), 10));
      if (!row || row.user_id !== uid) {
        ack?.({ error: 'not_found' });
        return;
      }
      // 已在線:踢舊連接
      const existing = world.playersByCharId.get(row.id);
      if (existing?.socketId && existing.socketId !== socket.id) {
        io.sockets.sockets.get(existing.socketId)?.disconnect(true);
      }
      let p: Player;
      if (existing) {
        p = existing;
      } else {
        p = world.loadPlayer(row);
        p.isGm = user.is_gm === 1;
        p.mutedUntil = getMute(row.id);
      }
      p.socketId = socket.id;
      p.online = true;
      world.playersByCharId.set(row.id, p);
      world.playersByAccountId.set(p.accountId, p);
      world.playersBySocket.set(socket.id, p);
      (socket.data as { pid?: number }).pid = p.charId;
      socket.data.p = p;

      // 進圖
      world.movePlayerToMap(p, p.mapId, p.x, p.y);
      ack?.({
        ok: true,
        self: selfState(p),
        map: { id: p.mapId, name: p.map.name, theme: p.map.theme, w: p.map.w, h: p.map.h, pvp: p.map.pvp, minLevel: p.map.minLevel, maxLevel: p.map.maxLevel },
        siege: siegeStatus(world),
      });
      p.markDirty();
      world.notify(p, 'msg.welcome', { name: p.name });
    });

    socket.on('move', (dir: number) => {
      const p = socket.data.p as Player | undefined;
      if (!p || p.dead) return;
      p.inputDir = typeof dir === 'number' && dir >= 0 && dir <= 7 ? dir : -1;
    });

    socket.on('attack', (targetId: string) => {
      const p = socket.data.p as Player | undefined;
      if (!p || p.dead) return;
      basicAttack(world, p, String(targetId));
    });

    socket.on('cast', (data: { skill: string; target?: string; x?: number; y?: number }) => {
      const p = socket.data.p as Player | undefined;
      if (!p || p.dead) return;
      castSkill(world, p, String(data?.skill || ''), data?.target ? String(data.target) : undefined, data?.x, data?.y);
    });

    socket.on('pickup', () => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      tryPickup(world, p);
    });

    socket.on('equip', (data: { slot: string; uid: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      equipItem(world, p, String(data?.slot || ''), String(data?.uid || ''));
    });

    socket.on('unequip', (data: { slot: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const slot = String(data?.slot || '');
      const item = p.equip[slot];
      if (!item) return;
      if (!p.addItem(world, item)) return;
      delete p.equip[slot];
      p.recomputeStats();
      p.markDirty();
      pushItems(world, p);
    });

    socket.on('use', (uid: string) => {
      const p = socket.data.p as Player | undefined;
      if (!p || p.dead) return;
      useItem(world, p, String(uid));
    });

    socket.on('drop', (data: { uid: string; n: number }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      dropItem(world, p, String(data?.uid || ''), parseInt(String(data?.n ?? '1'), 10));
    });

    socket.on('chat', (data: { ch: string; text: string; target?: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const ch = String(data?.ch || 'world');
      const text = String(data?.text || '');
      if (ch === 'private' && data?.target) {
        const row = require('./db').findCharByName(String(data.target));
        const target = row ? world.playersByCharId.get(row.id) : undefined;
        if (!target || !target.online) {
          world.notify(p, 'msg.target_offline');
          return;
        }
        const socket2 = io.sockets.sockets.get(target.socketId || '');
        socket2?.emit('chat', { name: p.name, text: text, ch: 'private', cls: p.classId, level: p.level, to: target.name });
        socket.emit('chat', { name: p.name, text: text, ch: 'private', cls: p.classId, level: p.level, to: target.name });
        return;
      }
      world.chat(p, ch, text);
    });

    socket.on('shop', (data: { op: string; shopId?: string; item?: string; n?: number; uid?: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      if (op === 'list') {
        const shop = SHOPS[String(data?.shopId || '')];
        if (!shop) return;
        socket.emit('shoplist', { shopId: data?.shopId, items: shop.map(e => ({ item: e.item, name: getItem(e.item)?.name, icon: getItem(e.item)?.icon, price: e.price ?? getItem(e.item)?.buy ?? 0 })) });
      } else if (op === 'buy') {
        buyItem(world, p, String(data?.shopId || ''), String(data?.item || ''), parseInt(String(data?.n ?? '1'), 10));
      } else if (op === 'sell') {
        sellItem(world, p, String(data?.uid || ''), parseInt(String(data?.n ?? '1'), 10));
      }
    });

    socket.on('warehouse', (data: { op: string; uid?: string; n?: number }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      if (op === 'put') {
        const item = p.findBagItem(String(data?.uid || ''));
        if (!item) return;
        if (p.warehouse.length >= 100) { world.notify(p, 'msg.warehouse_full'); return; }
        p.consumeItem(item.uid, item.n);
        p.warehouse.push(item);
        p.markDirty();
        pushItems(world, p);
      } else if (op === 'take') {
        const item = p.warehouse.find(i => i.uid === String(data?.uid));
        if (!item) return;
        if (p.addItem(world, item)) {
          p.warehouse = p.warehouse.filter(i => i !== item);
          p.markDirty();
          pushItems(world, p);
        }
      }
    });

    socket.on('auction', (data: { op: string; uid?: string; price?: number; id?: number; filter?: string; page?: number }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      if (op === 'list') {
        socket.emit('auctionlist', { items: auctionList(data?.filter, data?.page || 0) });
      } else if (op === 'put') {
        auctionPut(world, p, String(data?.uid || ''), parseInt(String(data?.price ?? '0'), 10));
      } else if (op === 'cancel') {
        auctionCancel(world, p, parseInt(String(data?.id ?? '0'), 10));
      } else if (op === 'buy') {
        auctionBuy(world, p, parseInt(String(data?.id ?? '0'), 10));
      }
    });

    socket.on('guild', (data: { op: string; name?: string; rank?: number; text?: string; accept?: boolean; id?: number }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      switch (op) {
        case 'info': {
          if (p.guildId) socket.emit('guildinfo', { guild: guildInfo(world, p.guildId) });
          break;
        }
        case 'create': guildCreate(world, p, String(data?.name || '')); break;
        case 'leave': guildLeave(world, p); break;
        case 'disband': guildDisband(world, p); break;
        case 'invite': guildInvite(world, p, String(data?.name || '')); break;
        case 'accept': guildAcceptInvite(world, p, !!data?.accept); break;
        case 'kick': guildKick(world, p, String(data?.name || '')); break;
        case 'rank': guildSetRank(world, p, String(data?.name || ''), parseInt(String(data?.rank ?? '0'), 10)); break;
        case 'transfer': guildTransfer(world, p, String(data?.name || '')); break;
        case 'notice': guildSetNotice(world, p, String(data?.text || '')); break;
        case 'list': {
          if (p.guildId) socket.emit('guildinfo', { guild: guildInfo(world, p.guildId) });
          break;
        }
      }
      // 刷新行會資訊
      if (p.guildId) socket.emit('guildinfo', { guild: guildInfo(world, p.guildId) });
    });

    socket.on('siege', (data: { op: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      if (op === 'apply') siegeApply(world, p);
      socket.emit('siegestatus', siegeStatus(world));
    });

    socket.on('mine', (data: { node?: number; list?: boolean }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      if (data?.list) {
        socket.emit('ores', { nodes: oreNodesSnapshot(p.mapId, world) });
        return;
      }
      if (typeof data?.node === 'number') {
        startMining(world, p, data.node);
      }
    });

    socket.on('teleport', (data: { to: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const to = String(data?.to || '');
      const portal = p.map.portals.find(pt => pt.id === to);
      if (!portal) return;
      if (p.level < (portal.minLevel || 0)) {
        world.notify(p, 'msg.portal_level', { level: portal.minLevel });
        return;
      }
      const cost = portal.cost || 0;
      if (cost > 0 && !p.takeGold(cost)) {
        world.notify(p, 'msg.no_gold');
        return;
      }
      world.movePlayerToMap(p, portal.toMap, portal.toX, portal.toY);
      p.markDirty();
    });

    socket.on('attackmode', (mode: number) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      p.attackMode = Math.max(0, Math.min(3, parseInt(String(mode), 10) || 0));
      p.markDirty();
      world.notify(p, 'msg.mode_changed', { mode: ['peace', 'all', 'guild', 'justice'][p.attackMode] });
    });

    socket.on('signin', () => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      dailySignin(world, p);
    });

    socket.on('gm', (cmd: string) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      gmCommand(world, p, String(cmd || ''));
    });

    socket.on('settings', (data: { autoPickup?: boolean; lang?: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      if (typeof data?.autoPickup === 'boolean') p.settings.autoPickup = data.autoPickup;
      if (data?.lang) p.settings.lang = String(data.lang);
      p.markDirty();
    });

    socket.on('quest', (data: { op: string }) => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      const op = String(data?.op || '');
      if (op === 'state') {
        socket.emit('queststate', { step: p.quest.step, kills: p.quest.kills, target: 10 });
      }
    });

    socket.on('disconnect', () => {
      const p = socket.data.p as Player | undefined;
      if (!p) return;
      // 舊連接斷開(已被新連接取代)不處理
      if (p.socketId !== socket.id) return;
      p.inputDir = -1;
      p.socketId = null;
      p.online = false;
      world.savePlayer(p);
      world.playersBySocket.delete(socket.id);
      // 保留在 playersByCharId 供快速重連;5 分鐘後清除
      setTimeout(() => {
        const cur = world.playersByCharId.get(p.charId);
        if (cur && !cur.online) {
          world.playersByCharId.delete(p.charId);
          if (world.playersByAccountId.get(p.accountId) === p) world.playersByAccountId.delete(p.accountId);
        }
      }, 5 * 60 * 1000).unref?.();
      log.info(`socket disconnect uid=${uid} char=${p.name}`);
    });
  });
}

function selfState(p: Player) {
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

function pushItems(world: World, p: Player) {
  const s = world.io?.sockets.sockets.get(p.socketId || '');
  s?.emit('self', selfState(p));
}

function equipItem(world: World, p: Player, slot: string, uid: string) {
  const valid = ['weapon', 'armor', 'helmet', 'necklace', 'ring1', 'ring2', 'bracelet1', 'bracelet2', 'medal'];
  if (!valid.includes(slot)) return;
  const item = p.findBagItem(uid);
  if (!item) return;
  const def = getItem(item.def);
  if (!def) return;
  const typeSlot: Record<string, string> = {
    weapon: 'weapon', armor: 'armor', helmet: 'helmet', necklace: 'necklace',
    ring: 'ring1', bracelet: 'bracelet1', medal: 'medal',
  };
  const targetSlot = typeSlot[def.type];
  if (!targetSlot) {
    world.notify(p, 'msg.not_equippable');
    return;
  }
  // 戒指/手鐲配對
  if (def.type === 'ring' && p.equip.ring1) {
    if (p.equip.ring2) { world.notify(p, 'msg.slot_full'); return; }
    slot = 'ring2';
  }
  if (def.type === 'bracelet' && p.equip.bracelet1) {
    if (p.equip.bracelet2) { world.notify(p, 'msg.slot_full'); return; }
    slot = 'bracelet2';
  }
  if (def.classReq !== 0 && def.classReq !== p.classId) {
    world.notify(p, 'msg.wrong_class');
    return;
  }
  if (p.level < def.levelReq) {
    world.notify(p, 'msg.item_level', { level: def.levelReq });
    return;
  }
  // 換下舊的
  const old = p.equip[slot];
  if (old && !p.addItem(world, old)) return;
  if (!p.consumeItem(uid, 1)) return;
  p.equip[slot] = item;
  p.recomputeStats();
  p.markDirty();
  world.sfx(p, 'equip');
  pushItems(world, p);
}

function useItem(world: World, p: Player, uid: string) {
  const item = p.findBagItem(uid);
  if (!item) return;
  const def = getItem(item.def);
  if (!def) return;
  if (def.type === 'potion') {
    if (def.hpRestore) {
      if (p.hp >= p.stats.maxHp) { world.notify(p, 'msg.hp_full'); return; }
      p.hp = Math.min(p.stats.maxHp, p.hp + def.hpRestore);
    }
    if (def.mpRestore) {
      p.mp = Math.min(p.stats.maxMp, p.mp + def.mpRestore);
    }
    p.consumeItem(uid, 1);
    p.markDirty();
    world.sfx(p, 'potion');
    world.effect(p, 'heal');
    pushItems(world, p);
  } else if (def.type === 'scroll' && def.id === 'town_scroll') {
    p.consumeItem(uid, 1);
    world.respawnPlayer(p);
    world.notify(p, 'msg.returned_town');
    pushItems(world, p);
  } else if (def.type === 'book') {
    if (!def.skill) return;
    if (p.skills[def.skill]) { world.notify(p, 'msg.skill_known'); return; }
    const skillDef = require('./data/skills').getSkill(def.skill);
    if (!skillDef) return;
    if (skillDef.classReq !== 0 && skillDef.classReq !== p.classId) { world.notify(p, 'msg.wrong_class'); return; }
    p.consumeItem(uid, 1);
    p.skills[def.skill] = { level: 0, exp: 0 };
    p.markDirty();
    world.notify(p, 'msg.skill_learned', { skill: skillDef.name });
    world.sfx(p, 'levelup');
    pushItems(world, p);
  } else if (def.type === 'material' && def.id === 'exp_elixir') {
    p.consumeItem(uid, 1);
    p.gainExp(world, 2000);
    p.markDirty();
    world.notify(p, 'msg.exp_elixir_used');
  }
}

function dropItem(world: World, p: Player, uid: string, n: number) {
  const item = p.findBagItem(uid);
  if (!item) return;
  n = Math.max(1, Math.min(item.n, n));
  const dropped: typeof item = { ...item, n };
  if (item.n <= n) {
    const idx = p.bag.indexOf(item);
    if (idx !== -1) p.bag[idx] = null as unknown as typeof item;
  } else {
    item.n -= n;
  }
  world.spawnGroundItem(p.map, p.x, p.y, dropped, p.id, 0);
  p.markDirty();
  pushItems(world, p);
}

function buyItem(world: World, p: Player, shopId: string, itemId: string, n: number) {
  const shop = SHOPS[shopId];
  if (!shop) return;
  const entry = shop.find(e => e.item === itemId);
  if (!entry) return;
  const def = getItem(itemId);
  if (!def) return;
  n = Math.max(1, Math.min(99, n));
  const price = (entry.price ?? def.buy) * n;
  if (p.level < def.levelReq) {
    world.notify(p, 'msg.item_level', { level: def.levelReq });
    return;
  }
  if (!p.takeGold(price)) {
    world.notify(p, 'msg.no_gold');
    return;
  }
  const item = makeItemInst(itemId, def.baseQuality, n);
  if (!p.addItem(world, item)) {
    p.addGold(price);
    return;
  }
  p.markDirty();
  world.sfx(p, 'coins');
  world.notify(p, 'msg.bought', { item: def.name, n, price });
  pushItems(world, p);
}

function sellItem(world: World, p: Player, uid: string, n: number) {
  const item = p.findBagItem(uid);
  if (!item) return;
  const def = getItem(item.def);
  if (!def || def.sell <= 0) {
    world.notify(p, 'msg.not_sellable');
    return;
  }
  n = Math.max(1, Math.min(item.n, n));
  const value = def.sell * n;
  p.consumeItem(uid, n);
  p.addGold(value);
  p.markDirty();
  world.sfx(p, 'coins');
  world.notify(p, 'msg.sold', { item: def.name, n, gold: value });
  pushItems(world, p);
}
