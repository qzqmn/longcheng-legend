// Siege system (王城攻城): every Saturday 20:00-21:00
import { now } from '../util';
import { getSiege, setSiege, findGuildById, updateGuild, saveCharRow, findCharById } from '../db';
import type { Player } from './entity';
import type { World } from './world';
import { consumeItemByDef } from './inventory';

export const SIEGE_DURATION_MS = 60 * 60 * 1000;
export const HOLD_MS = 10 * 60 * 1000;

export function nextSiegeTime(): number {
  const d = new Date();
  // next Saturday 20:00 local server time
  const day = d.getDay(); // 0 Sun .. 6 Sat
  let delta = (6 - day + 7) % 7;
  if (delta === 0 && d.getHours() >= 20) delta = 7;
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta, 20, 0, 0);
  return target.getTime();
}

export function initSiege(world: World) {
  const s = getSiege();
  if (!s.next_at || s.next_at < now()) {
    setSiege('idle', nextSiegeTime(), s.defender_id, '[]');
  }
  // 定時檢查
  setInterval(() => siegeTick(world), 5000).unref();
}

function siegeTick(world: World) {
  const s = getSiege();
  const t = now();
  if (s.state === 'idle' && t >= s.next_at) {
    startSiege(world);
  } else if (s.state === 'war') {
    checkThrone(world);
    if (t >= world.siegeState.endAt) {
      endSiege(world, false);
    }
  }
}

export function siegeApply(world: World, p: Player) {
  if (!p.guildId || p.guildRank < 2) {
    world.notify(p, 'msg.siege_leader_only');
    return;
  }
  const g = findGuildById(p.guildId);
  if (!g) return;
  if (g.castle === 1) {
    world.notify(p, 'msg.siege_defender');
    return;
  }
  if (!consumeItemByDef(p, 'siege_token', 1)) {
    world.notify(p, 'msg.need_siege_token');
    return;
  }
  const s = getSiege();
  const apps: number[] = JSON.parse(s.applicants || '[]');
  if (apps.includes(g.id)) {
    world.notify(p, 'msg.siege_applied');
    return;
  }
  apps.push(g.id);
  setSiege(s.state, s.next_at, s.defender_id, JSON.stringify(apps));
  world.notify(p, 'msg.siege_applied', { time: formatTime(s.next_at) });
  world.broadcastAll('msg.siege_apply_announce', { guild: g.name });
}

export function startSiege(world: World) {
  const s = getSiege();
  const apps: number[] = JSON.parse(s.applicants || '[]');
  const defenderId = s.defender_id || 0;
  world.siegeState = {
    active: true,
    endAt: now() + SIEGE_DURATION_MS,
    defenderGuild: defenderId,
    attackers: new Set(apps),
    throne: { x: 60, y: 12 },  // 王宮中心 (castle map palace area)
    throneGuild: 0,
    throneSince: 0,
    announcement: '',
  };
  setSiege('war', s.next_at, defenderId, JSON.stringify(apps));
  const dg = defenderId ? findGuildById(defenderId) : null;
  world.broadcastAll('msg.siege_start', { defender: dg?.name || '' });
}

export function checkThrone(world: World) {
  const st = world.siegeState;
  if (!st.active) return;
  const throne = st.throne;
  // 統計皇宮內各行會人數
  const counts = new Map<number, number>();
  for (const p of world.playersInMap('kingdom')) {
    if (p.dead || !p.guildId) continue;
    if (Math.abs(p.x - throne.x) <= 7 && Math.abs(p.y - throne.y) <= 5) {
      counts.set(p.guildId, (counts.get(p.guildId) || 0) + 1);
    }
  }
  let dominant = 0;
  let dominantCount = 0;
  for (const [gid, n] of counts) {
    if (n > dominantCount) { dominant = gid; dominantCount = n; }
  }
  if (dominant > 0 && dominantCount >= 2) {
    if (st.throneGuild !== dominant) {
      st.throneGuild = dominant;
      st.throneSince = now();
      const g = findGuildById(dominant);
      world.broadcastAll('msg.siege_hold', { guild: g?.name || '' });
    } else if (now() - st.throneSince >= HOLD_MS) {
      endSiege(world, true);
    }
  } else if (dominant === 0) {
    st.throneGuild = 0;
    st.throneSince = 0;
  }
}

export function endSiege(world: World, hasWinner: boolean) {
  const st = world.siegeState;
  if (!st.active) return;
  st.active = false;
  const s = getSiege();
  const winnerId = hasWinner ? st.throneGuild : st.defenderGuild;
  if (winnerId > 0) {
    updateGuild(winnerId, { castle: 1 });
    for (const gid of st.attackers) {
      if (gid !== winnerId) updateGuild(gid, { castle: 0 });
    }
    if (st.defenderGuild && st.defenderGuild !== winnerId) updateGuild(st.defenderGuild, { castle: 0 });
    const g = findGuildById(winnerId);
    world.broadcastAll('msg.siege_end_winner', { guild: g?.name || '' });
    // 城主稱號:會長/副會長 title 由客戶端依 guild.castle 顯示
  } else {
    world.broadcastAll('msg.siege_end_none');
  }
  setSiege('idle', nextSiegeTime(), winnerId > 0 ? winnerId : s.defender_id, '[]');
  world.siegeState = { active: false, endAt: 0, defenderGuild: winnerId > 0 ? winnerId : s.defender_id || 0, attackers: new Set(), throne: { x: 60, y: 12 }, throneGuild: 0, throneSince: 0, announcement: '' };
}

export function siegeStatus(world: World) {
  const s = getSiege();
  const st = world.siegeState;
  const defender = s.defender_id ? findGuildById(s.defender_id) : null;
  return {
    state: s.state,
    nextAt: s.next_at,
    endAt: st.active ? st.endAt : 0,
    defender: defender?.name || '',
    throneGuild: st.active ? (st.throneGuild ? findGuildById(st.throneGuild)?.name || '' : '') : '',
    holdSince: st.throneSince,
  };
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
}

export function kingdomShopTax(world: World, buyer: Player): number {
  // 城內消費 5% 進城主稅收
  const s = getSiege();
  if (!s.defender_id) return 0;
  const g = findGuildById(s.defender_id);
  if (!g) return 0;
  return g.id === buyer.guildId ? 0 : 5; // 城主行會免稅
}
