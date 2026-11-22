// Mining (挖礦)
import { now } from '../util';
import { makeItemInst } from './entity';
import type { Player } from './entity';
import type { World } from './world';
import { getItem } from '../data/items';

export interface MineState {
  nodeId: number;
  until: number;
}

export function startMining(world: World, p: Player, nodeIdx: number): void {
  const map = p.map;
  const node = map.oreNodes[nodeIdx];
  if (!node) {
    world.notify(p, 'msg.no_ore');
    return;
  }
  const t = now();
  if (node.respawnAt > t) {
    world.notify(p, 'msg.ore_gone');
    return;
  }
  if (p.lastMineAt > t - 500) return;
  // 需要鋤頭
  const pick = p.bag.find(i => i && i.def === 'pickaxe');
  if (!pick) {
    world.notify(p, 'msg.need_pickaxe');
    return;
  }
  p.lastMineAt = t;
  p.inputDir = -1;
  // 挖礦 2 秒
  setTimeout(() => {
    if (p.dead || !p.online) return;
    if (Math.abs(p.x - node.x) > 1.6 || Math.abs(p.y - node.y) > 1.6) {
      world.notify(p, 'msg.mining_far');
      return;
    }
    const pick2 = p.bag.find(i => i && i.def === 'pickaxe');
    if (!pick2) return;
    const oreDef = node.level === 1 ? 'o_copper' : node.level === 2 ? 'o_silver' : 'o_gold';
    const def = getItem(oreDef);
    const n = node.level === 1 ? 1 : 1;
    const item = makeItemInst(oreDef, def?.baseQuality || 0, n);
    if (p.addItem(world, item)) {
      world.notify(p, 'msg.mined', { item: def?.name || '', n });
      world.sfx(p, 'pickup');
      // 鋤頭耐久
      pick2.dur -= 1;
      if (pick2.dur <= 0) {
        const idx = p.bag.indexOf(pick2);
        if (idx !== -1) p.bag[idx] = null as unknown as typeof pick2;
        world.notify(p, 'msg.pickaxe_broken');
      }
      node.respawnAt = now() + 60 * 1000;
      p.markDirty();
    }
  }, 2000).unref?.();
  world.notify(p, 'msg.mining');
}

export function oreNodesSnapshot(mapId: string, world: World) {
  const map = world.maps.get(mapId);
  if (!map) return [];
  return map.oreNodes.map((n, i) => ({
    i,
    x: n.x,
    y: n.y,
    level: n.level,
    ready: now() >= n.respawnAt,
  }));
}
