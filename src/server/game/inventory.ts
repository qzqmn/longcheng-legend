// Inventory helpers shared by systems
import type { Player } from './entity';

export function consumeItemByDef(p: Player, defId: string, n = 1): boolean {
  const items = p.bag.filter(i => i && i.def === defId);
  const total = items.reduce((s, i) => s + i.n, 0);
  if (total < n) return false;
  let need = n;
  for (const item of items) {
    const take = Math.min(item.n, need);
    item.n -= take;
    need -= take;
    if (item.n <= 0) {
      const idx = p.bag.indexOf(item);
      if (idx !== -1) p.bag[idx] = null as unknown as typeof item;
    }
    if (need <= 0) break;
  }
  p.markDirty();
  return true;
}

export function countItemByDef(p: Player, defId: string): number {
  return p.bag.filter(i => i && i.def === defId).reduce((s, i) => s + i.n, 0);
}
