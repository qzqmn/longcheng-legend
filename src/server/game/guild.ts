// Guild system (行會)
import { findGuildByName, createGuild, deleteGuild, guildMembers, updateGuild, saveCharRow, findCharByName, findGuildById } from '../db';
import type { Player } from './entity';
import type { World } from './world';
import { consumeItemByDef } from './inventory';

export interface GuildInfo {
  id: number;
  name: string;
  leader: string;
  notice: string;
  members: { name: string; level: number; cls: number; online: boolean; rank: number }[];
  power: number;
  castle: boolean;
  treasury: number;
}

export function guildInfo(world: World, guildId: number): GuildInfo | null {
  const g = findGuildById(guildId);
  if (!g) return null;
  const members = guildMembers(guildId);
  let leaderName = '';
  let power = 0;
  const list = members.map(m => {
    const online = world.playersByCharId.get(m.id)?.online ?? false;
    power += m.level;
    if (m.id === g.leader_id) leaderName = m.name;
    return { name: m.name, level: m.level, cls: m.class_id, online, rank: m.guild_rank };
  });
  return { id: g.id, name: g.name, leader: leaderName, notice: g.notice, members: list, power, castle: g.castle === 1, treasury: g.treasury };
}

export function guildCreate(world: World, p: Player, name: string) {
  if (p.level < 15) { world.notify(p, 'msg.guild_level'); return; }
  if (p.guildId) { world.notify(p, 'msg.guild_already'); return; }
  if (name.length < 2 || name.length > 10) { world.notify(p, 'msg.guild_name_len'); return; }
  if (findGuildByName(name)) { world.notify(p, 'msg.guild_name_taken'); return; }
  if (!consumeItemByDef(p, 'guild_token', 1)) { world.notify(p, 'msg.need_guild_token'); return; }
  if (!p.takeGold(1000)) { world.notify(p, 'msg.no_gold'); return; }
  const g = createGuild(name, p.charId);
  p.guildId = g.id;
  p.guildRank = 2;
  p.markDirty();
  saveCharRow(p.charId, { guild_id: g.id, guild_rank: 2 });
  world.notify(p, 'msg.guild_created', { name });
  world.broadcastAll('msg.guild_founded', { name: g.name, player: p.name });
}

export function guildLeave(world: World, p: Player) {
  if (!p.guildId) { world.notify(p, 'msg.no_guild'); return; }
  const g = findGuildById(p.guildId);
  if (g && g.leader_id === p.charId) { world.notify(p, 'msg.leader_cant_leave'); return; }
  const gid = p.guildId;
  p.guildId = null;
  p.guildRank = 0;
  p.markDirty();
  saveCharRow(p.charId, { guild_id: null, guild_rank: 0 });
  world.notify(p, 'msg.guild_left');
  world.chatToGuild(gid, { name: 'system', text: '', ch: 'guild', cls: 0, level: 0 });
}

export function guildDisband(world: World, p: Player) {
  if (!p.guildId) { world.notify(p, 'msg.no_guild'); return; }
  const g = findGuildById(p.guildId);
  if (!g || g.leader_id !== p.charId) { world.notify(p, 'msg.not_leader'); return; }
  deleteGuild(g.id);
  p.guildId = null;
  p.guildRank = 0;
  p.markDirty();
  world.notify(p, 'msg.guild_disbanded');
}

export function guildInvite(world: World, p: Player, targetName: string) {
  if (!p.guildId || p.guildRank < 1) { world.notify(p, 'msg.no_permission'); return; }
  const row = findCharByName(targetName);
  if (!row) { world.notify(p, 'msg.no_such_player'); return; }
  if (row.guild_id) { world.notify(p, 'msg.target_in_guild'); return; }
  const target = world.playersByCharId.get(row.id);
  if (!target || !target.online) { world.notify(p, 'msg.target_offline'); return; }
  target.pendingGuildInvite = { guildId: p.guildId!, name: findGuildById(p.guildId!)?.name || '', inviter: p.name };
  const socket = world.io?.sockets.sockets.get(target.socketId || '');
  socket?.emit('guildinvite', { guildId: p.guildId, name: target.pendingGuildInvite.name, inviter: p.name });
  world.notify(p, 'msg.invited', { name: targetName });
}

export function guildAcceptInvite(world: World, p: Player, accept: boolean) {
  const inv = p.pendingGuildInvite;
  if (!inv) return;
  p.pendingGuildInvite = undefined;
  if (!accept) return;
  if (p.guildId) { world.notify(p, 'msg.guild_already'); return; }
  const g = findGuildById(inv.guildId);
  if (!g) { world.notify(p, 'msg.guild_gone'); return; }
  p.guildId = g.id;
  p.guildRank = 0;
  p.markDirty();
  saveCharRow(p.charId, { guild_id: g.id, guild_rank: 0 });
  world.notify(p, 'msg.guild_joined', { name: g.name });
}

export function guildKick(world: World, p: Player, targetName: string) {
  if (!p.guildId || p.guildRank < 1) { world.notify(p, 'msg.no_permission'); return; }
  const g = findGuildById(p.guildId);
  if (!g) return;
  const row = findCharByName(targetName);
  if (!row || row.guild_id !== g.id) { world.notify(p, 'msg.no_such_member'); return; }
  if (row.id === g.leader_id) { world.notify(p, 'msg.cant_kick_leader'); return; }
  if (row.guild_rank >= p.guildRank && row.id !== p.charId) { world.notify(p, 'msg.no_permission'); return; }
  saveCharRow(row.id, { guild_id: null, guild_rank: 0 });
  const target = world.playersByCharId.get(row.id);
  if (target) {
    target.guildId = null;
    target.guildRank = 0;
    target.markDirty();
    world.notify(target, 'msg.you_kicked', { guild: g.name });
  }
  world.notify(p, 'msg.kicked', { name: targetName });
}

export function guildSetRank(world: World, p: Player, targetName: string, rank: number) {
  if (!p.guildId || p.guildRank < 2) { world.notify(p, 'msg.not_leader'); return; }
  const g = findGuildById(p.guildId);
  if (!g) return;
  const row = findCharByName(targetName);
  if (!row || row.guild_id !== g.id) { world.notify(p, 'msg.no_such_member'); return; }
  if (row.id === g.leader_id) { world.notify(p, 'msg.cant_demote_leader'); return; }
  const newRank = Math.max(0, Math.min(1, rank));
  saveCharRow(row.id, { guild_rank: newRank });
  const target = world.playersByCharId.get(row.id);
  if (target) {
    target.guildRank = newRank;
    target.markDirty();
    world.notify(target, 'msg.rank_changed', { rank: newRank === 1 ? 'vice' : 'member' });
  }
  world.notify(p, 'msg.rank_set');
}

export function guildTransfer(world: World, p: Player, targetName: string) {
  if (!p.guildId || p.guildRank < 2) { world.notify(p, 'msg.not_leader'); return; }
  const g = findGuildById(p.guildId);
  if (!g) return;
  const row = findCharByName(targetName);
  if (!row || row.guild_id !== g.id) { world.notify(p, 'msg.no_such_member'); return; }
  updateGuild(g.id, { leader_id: row.id });
  saveCharRow(p.charId, { guild_rank: 1 });
  saveCharRow(row.id, { guild_rank: 2 });
  p.guildRank = 1;
  const target = world.playersByCharId.get(row.id);
  if (target) { target.guildRank = 2; target.markDirty(); }
  p.markDirty();
  world.notify(p, 'msg.leadership_transferred', { name: targetName });
}

export function guildSetNotice(world: World, p: Player, text: string) {
  if (!p.guildId || p.guildRank < 1) { world.notify(p, 'msg.no_permission'); return; }
  updateGuild(p.guildId, { notice: text.slice(0, 100) });
  world.notify(p, 'msg.notice_set');
}
