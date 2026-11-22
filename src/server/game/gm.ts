// GM commands (遊戲內 /gm ... 指令)
import { now } from '../util';
import { makeItemInst, Player } from './entity';
import { getItem } from '../data/items';
import { setMute, findCharByName, findUserById, saveCharRow } from '../db';
import type { World } from './world';

export function gmCommand(world: World, p: Player, raw: string): void {
  if (!p.isGm) {
    world.notify(p, 'msg.gm_only');
    return;
  }
  const parts = raw.trim().split(/\s+/);
  const cmd = parts[0]?.toLowerCase();
  const args = parts.slice(1);
  switch (cmd) {
    case 'help': {
      world.notify(p, 'msg.gm_help');
      break;
    }
    case 'announce': {
      const text = args.join(' ');
      if (text) world.broadcastAll('msg.gm_announce', { text });
      break;
    }
    case 'gold': {
      const n = parseInt(args[0] || '0', 10);
      if (n) { p.addGold(n); p.markDirty(); world.pushSelf(p); world.notify(p, 'msg.gm_gold', { n }); }
      break;
    }
    case 'give': {
      const defId = args[0];
      const n = parseInt(args[1] || '1', 10);
      if (defId && getItem(defId)) {
        const item = makeItemInst(defId, 4, n);
        p.addItem(world, item);
        p.markDirty();
        world.pushSelf(p);
        world.notify(p, 'msg.gm_give', { item: defId, n });
      } else {
        world.notify(p, 'msg.gm_bad_item');
      }
      break;
    }
    case 'spawn': {
      const monId = args[0];
      const n = parseInt(args[1] || '1', 10);
      for (let i = 0; i < Math.min(n, 20); i++) {
        world.spawnMonster(p.map, p.x, p.y, monId, 2);
      }
      world.notify(p, 'msg.gm_spawn', { n });
      break;
    }
    case 'level': {
      const lv = parseInt(args[0] || '1', 10);
      p.level = Math.max(1, Math.min(60, lv));
      p.recomputeStats();
      p.hp = p.stats.maxHp;
      p.mp = p.stats.maxMp;
      p.markDirty();
      world.pushSelf(p);
      world.notify(p, 'msg.gm_level', { lv: p.level });
      break;
    }
    case 'goto': {
      const name = args[0];
      const row = findCharByName(name);
      const target = row ? world.playersByCharId.get(row.id) : undefined;
      if (target && target.online) {
        world.teleport(p, target.mapId, target.x, target.y);
      } else {
        world.notify(p, 'msg.no_such_player');
      }
      break;
    }
    case 'tele': {
      // tele [mapId] x y
      let x: number, y: number, mapId = p.mapId;
      if (args.length >= 3) {
        mapId = args[0];
        x = parseFloat(args[1]);
        y = parseFloat(args[2]);
      } else {
        x = parseFloat(args[0]);
        y = parseFloat(args[1]);
      }
      if (!isNaN(x) && !isNaN(y)) {
        if (world.maps.has(mapId)) {
          world.teleport(p, mapId, x, y);
        } else {
          world.notify(p, 'msg.gm_bad_map');
        }
      }
      break;
    }
    case 'mute': {
      const name = args[0];
      const mins = parseInt(args[1] || '10', 10);
      const row = findCharByName(name);
      if (row) {
        setMute(row.id, now() + mins * 60000);
        const target = world.playersByCharId.get(row.id);
        if (target) { target.mutedUntil = now() + mins * 60000; world.notify(target, 'msg.you_muted', { mins }); }
        world.notify(p, 'msg.gm_muted', { name, mins });
      }
      break;
    }
    case 'unmute': {
      const name = args[0];
      const row = findCharByName(name);
      if (row) {
        setMute(row.id, 0);
        const target = world.playersByCharId.get(row.id);
        if (target) target.mutedUntil = 0;
        world.notify(p, 'msg.gm_unmuted', { name });
      }
      break;
    }
    case 'kick': {
      const name = args[0];
      const row = findCharByName(name);
      const target = row ? world.playersByCharId.get(row.id) : undefined;
      if (target && target.online && target.socketId) {
        world.io?.sockets.sockets.get(target.socketId)?.disconnect(true);
        world.notify(p, 'msg.gm_kicked', { name });
      }
      break;
    }
    case 'online': {
      const list = [...world.playersByCharId.values()].filter(x => x.online).map(x => `${x.name}(${x.level})`).join(' ');
      world.notify(p, 'msg.gm_online', { count: world.onlineCount(), list });
      break;
    }
    case 'siege': {
      // 立即開始攻城(測試/活動)
      const siege = require('./siege');
      siege.startSiege(world);
      break;
    }
    case 'boss': {
      const events = require('./events');
      events.spawnWorldBoss(world);
      break;
    }
    case 'monsters': {
      world.notify(p, 'msg.gm_monsters', { count: world.monsters.size });
      break;
    }
    default: {
      world.notify(p, 'msg.gm_unknown');
    }
  }
}
