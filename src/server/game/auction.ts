// Auction house (拍賣行)
import { now } from '../util';
import { listAuctions, insertAuction, findAuction, removeAuction, saveCharRow, findCharById } from '../db';
import { getItem } from '../data/items';
import type { Player } from './entity';
import type { World } from './world';
import type { ItemInst } from '../types';

const LIST_MS = 48 * 60 * 60 * 1000;
export const AUCTION_FEE = 0.02;   // 2% 手續費

export interface AuctionListItem {
  id: number;
  seller: string;
  def: string;
  name: string;
  q: number;
  levelReq: number;
  type: string;
  bonus: ItemInst['bonus'];
  n: number;
  price: number;
  listedAt: number;
  expiresAt: number;
}

export function auctionList(filter?: string, page = 0): AuctionListItem[] {
  const rows = listAuctions();
  const out: AuctionListItem[] = rows.map(r => {
    const item: ItemInst = JSON.parse(r.item);
    const def = getItem(item.def);
    return {
      id: r.id,
      seller: r.seller_name,
      def: item.def,
      name: def?.name || item.def,
      q: item.q,
      levelReq: def?.levelReq || 1,
      type: def?.type || 'material',
      bonus: item.bonus,
      n: item.n,
      price: r.price,
      listedAt: r.listed_at,
      expiresAt: r.expires_at,
    };
  });
  let filtered = out;
  if (filter && filter !== 'all') {
    filtered = out.filter(a => a.type === filter || a.def === filter);
  }
  return filtered.slice(page * 24, page * 24 + 24);
}

export function auctionPut(world: World, p: Player, uid: string, price: number) {
  const item = p.findBagItem(uid);
  if (!item) {
    world.notify(p, 'msg.no_item');
    return;
  }
  if (price < 1 || price > 999999999) {
    world.notify(p, 'msg.bad_price');
    return;
  }
  const fee = Math.max(10, Math.floor(price * AUCTION_FEE));
  if (!p.takeGold(fee)) {
    world.notify(p, 'msg.no_gold');
    return;
  }
  if (!p.consumeItem(uid, item.n)) return;
  insertAuction(p.charId, p.name, JSON.stringify(item), price, now() + LIST_MS);
  p.markDirty();
  world.notify(p, 'msg.auction_listed', { fee });
}

export function auctionCancel(world: World, p: Player, id: number) {
  const row = findAuction(id);
  if (!row) {
    world.notify(p, 'msg.auction_gone');
    return;
  }
  if (row.seller_id !== p.charId) {
    world.notify(p, 'msg.no_permission');
    return;
  }
  const item: ItemInst = JSON.parse(row.item);
  removeAuction(id);
  if (p.online) {
    if (p.addItem(world, item)) {
      world.notify(p, 'msg.auction_cancelled');
    } else {
      // bag full: put back to auction
      insertAuction(p.charId, p.name, JSON.stringify(item), row.price, row.expires_at);
      world.notify(p, 'msg.bag_full');
    }
    p.markDirty();
  } else {
    // offline cancel: keep in DB as item? send to warehouse via char data
    world.notify(p, 'msg.auction_cancelled');
  }
}

export function auctionBuy(world: World, p: Player, id: number) {
  const row = findAuction(id);
  if (!row) {
    world.notify(p, 'msg.auction_gone');
    return;
  }
  if (row.seller_id === p.charId) {
    world.notify(p, 'msg.cant_buy_own');
    return;
  }
  if (!p.takeGold(row.price)) {
    world.notify(p, 'msg.no_gold');
    return;
  }
  const item: ItemInst = JSON.parse(row.item);
  if (!p.addItem(world, item)) {
    p.addGold(row.price);
    world.notify(p, 'msg.bag_full');
    return;
  }
  removeAuction(id);
  // 金幣給賣家(離線也入庫)
  const sellerRow = findCharById(row.seller_id);
  if (sellerRow) {
    saveCharRow(sellerRow.id, { gold: sellerRow.gold + row.price });
  }
  const seller = world.playersByCharId.get(row.seller_id);
  if (seller && seller.online) {
    seller.gold += row.price;
    seller.markDirty();
    world.notify(seller, 'msg.auction_sold', { item: getItem(item.def)?.name || '', price: row.price });
  }
  p.markDirty();
  world.notify(p, 'msg.auction_bought');
  world.sfx(p, 'coins');
}
