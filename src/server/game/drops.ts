// Ground items, drops, pickup
import { now, dist, chance, randInt } from '../util';
import { Entity, makeItemInst, Player, Monster } from './entity';
import { getItem } from '../data/items';
import { getMonster } from '../data/monsters';
import type { ItemInst } from '../types';
import type { World } from './world';
import type { GameMap } from './mapgen';

export class GroundItem extends Entity {
  kind = 'item' as const;
  item: ItemInst;
  ownerId: string | null;    // player id with pickup priority
  protectUntil: number;
  despawnAt: number;

  constructor(map: GameMap, x: number, y: number, item: ItemInst, ownerId: string | null, protectMs = 8000) {
    super(map, x, y);
    this.item = item;
    this.ownerId = ownerId;
    this.protectUntil = now() + protectMs;
    this.despawnAt = now() + 120000;
    this.sprite = getItem(item.def)?.icon || 'item';
    this.w = 12;
    this.h = 12;
  }

  update(world: World, dt: number) {
    if (now() > this.despawnAt) {
      world.removeGroundItem(this);
    }
  }

  netSnapshot() {
    return {
      id: this.id,
      kind: this.kind,
      x: Math.round(this.x * 100) / 100,
      y: Math.round(this.y * 100) / 100,
      sprite: this.sprite,
      q: this.item.q,
      name: getItem(this.item.def)?.name || this.item.def,
      n: this.item.n,
    };
  }
}

// roll a monster's drop table
export function rollDrops(monster: Monster): { gold: number; items: ItemInst[] } {
  const def = monster.def;
  const gold = randInt(def.goldMin, def.goldMax);
  const items: ItemInst[] = [];
  for (const entry of def.drops) {
    if (chance(entry.chance)) {
      const count = entry.min && entry.max ? randInt(entry.min, entry.max) : 1;
      // quality roll
      const qr = Math.random();
      let q = 0;
      if (qr < 0.4) q = 0; else if (qr < 0.65) q = 1; else if (qr < 0.85) q = 2; else if (qr < 0.97) q = 3; else q = 4;
      items.push(makeItemInst(entry.item, q, count));
    }
  }
  return { gold, items };
}

// scatter drops around a position
export function scatterDrops(world: World, map: GameMap, x: number, y: number, gold: number, items: ItemInst[], ownerId: string | null) {
  const drops: { gold: number; items: ItemInst[] } = { gold, items };
  if (gold > 0) {
    world.spawnGroundItem(map, x, y, { gold } as unknown as ItemInst, ownerId);
  }
  const n = items.length;
  if (n === 0) return;
  // 大爆:金裝擺圓圈
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const r = n > 4 ? 1.2 + Math.random() * 0.8 : 0.5;
    const ix = x + Math.cos(ang) * r;
    const iy = y + Math.sin(ang) * r;
    world.spawnGroundItem(map, ix, iy, items[i], ownerId);
  }
  return drops;
}

export function tryPickup(world: World, p: Player): void {
  if (p.dead) return;
  const nearby = world.groundItemsNear(p.mapId, p.x, p.y, 2.2);
  if (nearby.length === 0) return;
  let picked = false;
  for (const g of nearby) {
    const t = now();
    if (g.ownerId && g.ownerId !== p.id && t < g.protectUntil) continue;
    if (g.item.def === '__gold__') {
      p.addGold(g.item.n);
      world.notify(p, 'msg.pickup_gold', { n: g.item.n });
      world.sfx(p, 'coins');
      world.removeGroundItem(g);
      picked = true;
      continue;
    }
    if (p.addItem(world, g.item)) {
      world.notify(p, 'msg.pickup_item', { item: getItem(g.item.def)?.name || '' });
      world.sfx(p, 'pickup');
      world.removeGroundItem(g);
      picked = true;
    }
    break;
  }
  if (picked) {
    p.markDirty();
    world.pushSelf(p);
  }
}

export function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return dist(a.x, a.y, b.x, b.y);
}
