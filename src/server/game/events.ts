// Daily events: 每日簽到、世界 BOSS、雙倍經驗
import { now } from '../util';
import { makeItemInst } from './entity';
import { getMonster, WORLD_BOSS_ID } from '../data/monsters';
import { statBump } from '../db';
import { initSiege } from './siege';
import type { Player } from './entity';
import type { World } from './world';

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export const SIGNIN_REWARDS: { gold: number; item?: string; n?: number }[] = [
  { gold: 100 },
  { gold: 200, item: 'p_hp_m', n: 5 },
  { gold: 300, item: 'p_mp_m', n: 5 },
  { gold: 400 },
  { gold: 500, item: 'p_hp_l', n: 3 },
  { gold: 600, item: 'o_copper', n: 5 },
  { gold: 1000, item: 'exp_elixir', n: 1 },
];

export function dailySignin(world: World, p: Player): void {
  const today = todayStr();
  if (p.signin.last === today) {
    world.notify(p, 'msg.signed_today');
    return;
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const ystr = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
  if (p.signin.last === ystr) {
    p.signin.streak++;
  } else {
    p.signin.streak = 1;
  }
  p.signin.last = today;
  const day = Math.min(p.signin.streak, 7);
  const reward = SIGNIN_REWARDS[day - 1];
  p.addGold(reward.gold);
  let itemName = '';
  if (reward.item && reward.n) {
    const item = makeItemInst(reward.item, 0, reward.n);
    if (p.addItem(world, item)) itemName = reward.item;
  }
  p.markDirty();
  world.pushSelf(p);
  world.notify(p, 'msg.signin_done', { day, gold: reward.gold, item: itemName });
  world.sfx(p, 'coins');
  statBump('signins');
}

export function startEventsLoop(world: World) {
  // 世界 BOSS:每日 21:00 全服廣播
  setInterval(() => {
    const d = new Date();
    if (d.getHours() === 21 && d.getMinutes() === 0 && world.worldBossSpawnedAt < now() - 3600 * 1000) {
      spawnWorldBoss(world);
    }
  }, 30 * 1000).unref();

  // 攻城初始化
  initSiege(world);
}

export function spawnWorldBoss(world: World) {
  world.worldBossSpawnedAt = now();
  world.worldBossDamage.clear();
  const map = world.maps.get('dragon_realm');
  if (!map) return;
  const m = world.spawnMonster(map, 80, 80, WORLD_BOSS_ID, 1);
  world.broadcastAll('msg.world_boss_spawn', { map: 'map.dragon_realm' });
  statBump('world_bosses');
  return m;
}

export function onWorldBossDeath(world: World, mId: string) {
  // 傷害排名發獎
  const sorted = [...world.worldBossDamage.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const rewards = [5000, 3000, 2000, 1500, 1200, 1000, 800, 600, 500, 400];
  let rank = 0;
  for (const [pid, dmg] of sorted) {
    const p = world.playersByCharId.get(parseInt(pid, 10));
    const gold = rewards[rank] || 300;
    if (p && p.online) {
      p.addGold(gold);
      p.markDirty();
      world.notify(p, 'msg.boss_rank_reward', { rank: rank + 1, gold });
    }
    rank++;
  }
  world.worldBossDamage.clear();
  world.broadcastAll('msg.world_boss_down');
}
