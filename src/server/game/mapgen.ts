// Procedural map generation
import { makeRng, randIntRng } from '../util';
import type { MapDef, NpcDef, PortalDef } from '../types';
import { tilesOf } from './tiles';
import { NPCS } from '../data/npcs';

export class GameMap {
  id: string;
  name: string;
  theme: string;
  w: number;
  h: number;
  seed: number;
  pvp: boolean;
  minLevel: number;
  maxLevel: number;
  ground: Uint16Array;
  objects: Uint16Array;   // 0 = none
  blocked: Uint8Array;
  safeZones: { x: number; y: number; r: number }[];
  spawns: MapDef['spawns'];
  npcs: NpcDef[];
  portals: PortalDef[];
  oreNodes: { x: number; y: number; level: number; respawnAt: number }[] = [];
  rng: () => number;
  spawnPoint: { x: number; y: number };

  constructor(def: MapDef) {
    this.id = def.id;
    this.name = def.name;
    this.theme = def.theme;
    this.w = def.w;
    this.h = def.h;
    this.seed = def.seed;
    this.pvp = def.pvp;
    this.minLevel = def.minLevel;
    this.maxLevel = def.maxLevel;
    this.ground = new Uint16Array(this.w * this.h);
    this.objects = new Uint16Array(this.w * this.h);
    this.blocked = new Uint8Array(this.w * this.h);
    this.safeZones = def.safeZones;
    this.spawns = def.spawns;
    this.npcs = def.npcs.map(id => NPCS[id]).filter(Boolean);
    this.portals = def.portals;
    this.rng = makeRng(def.seed);
    this.generate();
    this.spawnPoint = { x: def.safeZones[0]?.x ?? this.w / 2, y: def.safeZones[0]?.y ?? this.h / 2 };
  }

  idx(x: number, y: number): number {
    return y * this.w + x;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  blockedAt(x: number, y: number, r: number): boolean {
    const minX = Math.floor(x - r), maxX = Math.floor(x + r);
    const minY = Math.floor(y - r), maxY = Math.floor(y + r);
    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (!this.inBounds(tx, ty)) return true;
        if (this.blocked[this.idx(tx, ty)]) return true;
      }
    }
    return false;
  }

  setObject(x: number, y: number, tile: number, blocked: boolean) {
    if (!this.inBounds(x, y)) return;
    const i = this.idx(x, y);
    this.objects[i] = tile;
    if (blocked) this.blocked[i] = 1;
  }

  fill(x0: number, y0: number, x1: number, y1: number, tile: number, layer: 'ground' | 'objects', blocked = false) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!this.inBounds(x, y)) continue;
        const i = this.idx(x, y);
        if (layer === 'ground') this.ground[i] = tile;
        else { this.objects[i] = tile; if (blocked) this.blocked[i] = 1; }
      }
    }
  }

  private blob(cx: number, cy: number, size: number, tile: number, blocked: boolean, walkableTiles?: number) {
    const steps = size * 8;
    let x = cx, y = cy;
    for (let i = 0; i < steps; i++) {
      this.setObject(Math.round(x), Math.round(y), tile, blocked);
      x += (this.rng() - 0.5) * 2.2;
      y += (this.rng() - 0.5) * 2.2;
      x = Math.max(1, Math.min(this.w - 2, x));
      y = Math.max(1, Math.min(this.h - 2, y));
    }
  }

  private path(x0: number, y0: number, x1: number, y1: number, tile: number) {
    let x = x0, y = y0;
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x0 + dx * t);
      const py = Math.round(y0 + dy * t);
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!this.inBounds(px + ox, py + oy)) continue;
          if (this.blocked[this.idx(px + ox, py + oy)]) continue;
          this.ground[this.idx(px + ox, py + oy)] = tile;
        }
      }
    }
  }

  private generate() {
    const t = tilesOf(this.theme);
    const rng = this.rng;
    const groundTile = (tileIdx: number) => {
      for (let i = 0; i < this.w * this.h; i++) this.ground[i] = tileIdx;
    };

    switch (this.theme) {
      case 'grass': {
        groundTile(t.defaultGround);
        // 草地變體(僅綠色系,低密度)
        for (let i = 0; i < this.w * this.h; i++) {
          if (rng() < 0.08) this.ground[i] = 1 + Math.floor(rng() * 4);
          else if (rng() < 0.02) this.ground[i] = 5 + Math.floor(rng() * 3);
        }
        // 水塘
        const ponds = Math.floor(this.w * this.h / 6000);
        for (let p = 0; p < ponds; p++) {
          const cx = 10 + rng() * (this.w - 20), cy = 10 + rng() * (this.h - 20);
          const size = 2 + rng() * 3;
          this.blob(cx, cy, size, 8 + Math.floor(rng() * 6), true);
        }
        // 樹叢
        const clusters = Math.floor(this.w * this.h / 350);
        for (let c = 0; c < clusters; c++) {
          const cx = 6 + rng() * (this.w - 12), cy = 6 + rng() * (this.h - 12);
          this.blob(cx, cy, 1.5 + rng() * 2.5, 26 + Math.floor(rng() * 12), true);
          // 灌木
          if (rng() < 0.5) this.blob(cx + 2, cy + 1, 1 + rng(), 38 + Math.floor(rng() * 5), true);
        }
        // 花
        for (let f = 0; f < this.w * this.h / 200; f++) {
          const x = randIntRng(rng, 2, this.w - 3), y = randIntRng(rng, 2, this.h - 3);
          if (!this.blocked[this.idx(x, y)]) this.ground[this.idx(x, y)] = 24 + Math.floor(rng() * 2);
        }
        // 傳送點之間的小路
        this.connectPortals(14 + Math.floor(rng() * 10));
        break;
      }
      case 'town': {
        groundTile(t.defaultGround);
        for (let i = 0; i < this.w * this.h; i++) {
          if (rng() < 0.06) this.ground[i] = 1 + Math.floor(rng() * 4);
        }
        // 中央廣場
        this.fill(this.w / 2 - 10, this.h / 2 - 8, this.w / 2 + 10, this.h / 2 + 8, 63, 'ground');
        // 建築物(實心屋頂塊)
        const buildingCount = 10;
        for (let b = 0; b < buildingCount; b++) {
          const bw = 3 + Math.floor(rng() * 3), bh = 3 + Math.floor(rng() * 3);
          const bx = 4 + Math.floor(rng() * (this.w - bw - 8));
          const by = 4 + Math.floor(rng() * (this.h - bh - 8));
          // 不要蓋在廣場/安全區
          if (bx < this.w / 2 + 12 && bx + bw > this.w / 2 - 12 && by < this.h / 2 + 10 && by + bh > this.h / 2 - 10) continue;
          const roofStyle = Math.floor(rng() * 3);
          const baseTile = roofStyle === 0 ? 48 + Math.floor(rng() * 5) : roofStyle === 1 ? 53 + Math.floor(rng() * 4) : 57 + Math.floor(rng() * 3);
          this.fill(bx, by, bx + bw - 1, by + bh - 1, baseTile, 'objects', true);
        }
        // 樹籬/裝飾
        for (let d = 0; d < 30; d++) {
          const x = randIntRng(rng, 2, this.w - 3), y = randIntRng(rng, 2, this.h - 3);
          if (!this.blocked[this.idx(x, y)]) this.setObject(x, y, 38 + Math.floor(rng() * 5), true);
        }
        this.connectPortals(14);
        break;
      }
      case 'cave':
      case 'mine':
      case 'dungeon':
      case 'temple': {
        // 牆填滿,開房間+走廊
        for (let i = 0; i < this.w * this.h; i++) {
          this.ground[i] = 1;
          this.blocked[i] = 1;
        }
        const rooms: { x: number; y: number; w: number; h: number }[] = [];
        const attempts = 60;
        for (let a = 0; a < attempts; a++) {
          const rw = 6 + Math.floor(rng() * 9), rh = 5 + Math.floor(rng() * 7);
          const rx = 2 + Math.floor(rng() * (this.w - rw - 4)), ry = 2 + Math.floor(rng() * (this.h - rh - 4));
          let overlap = false;
          for (const r of rooms) {
            if (rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y) { overlap = true; break; }
          }
          if (overlap) continue;
          rooms.push({ x: rx, y: ry, w: rw, h: rh });
        }
        if (rooms.length === 0) rooms.push({ x: 8, y: 8, w: 10, h: 8 });
        const floorVariant = (x: number, y: number) => {
          if (this.theme === 'temple') return [0, 4, 5, 6][Math.floor(rng() * 4)];
          return [0, 7, 8][Math.floor(rng() * 3)];
        };
        for (const r of rooms) {
          for (let y = r.y; y < r.y + r.h; y++) {
            for (let x = r.x; x < r.x + r.w; x++) {
              const i = this.idx(x, y);
              const border = x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1;
              this.blocked[i] = 0;
              if (border) {
                this.ground[i] = 2 + Math.floor(rng() * 3);
              } else {
                this.ground[i] = floorVariant(x, y);
              }
            }
          }
        }
        // 走廊
        for (let c = 1; c < rooms.length; c++) {
          const a = rooms[c - 1], b = rooms[c];
          const ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2);
          const bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
          this.carveCorridor(ax, ay, bx, by, floorVariant);
        }
        // 神廟石柱
        if (this.theme === 'temple') {
          for (const r of rooms) {
            for (let p = 0; p < 3; p++) {
              const px = r.x + 1 + Math.floor(rng() * (r.w - 2));
              const py = r.y + 1 + Math.floor(rng() * (r.h - 2));
              this.setObject(px, py, 7 + Math.floor(rng() * 2), true);
            }
          }
        }
        // 礦洞:礦點
        if (this.theme === 'mine') {
          for (const r of rooms) {
            for (let p = 0; p < 4; p++) {
              const px = r.x + 1 + Math.floor(rng() * (r.w - 2));
              const py = r.y + 1 + Math.floor(rng() * (r.h - 2));
              if (!this.blocked[this.idx(px, py)]) {
                this.oreNodes.push({ x: px + 0.5, y: py + 0.5, level: rng() < 0.5 ? 1 : rng() < 0.8 ? 2 : 3, respawnAt: 0 });
              }
            }
          }
        }
        this.connectPortals(0);
        break;
      }
      case 'castle': {
        groundTile(0);
        for (let i = 0; i < this.w * this.h; i++) {
          if (rng() < 0.25) this.ground[i] = 1;
        }
        // 外城牆
        const m = 6;
        this.fill(m, m, this.w - 1 - m, m, 2 + Math.floor(rng() * 4), 'objects', true);
        this.fill(m, this.h - 1 - m, this.w - 1 - m, this.h - 1 - m, 3, 'objects', true);
        this.fill(m, m, m, this.h - 1 - m, 4, 'objects', true);
        this.fill(this.w - 1 - m, m, this.w - 1 - m, this.h - 1 - m, 5, 'objects', true);
        // 城門(下方中央,不阻擋,由城門實體處理)
        const gateX = Math.floor(this.w / 2);
        this.fill(gateX - 1, this.h - 1 - m, gateX + 1, this.h - 1 - m, 1, 'ground');
        for (let gx = gateX - 1; gx <= gateX + 1; gx++) this.blocked[this.idx(gx, this.h - 1 - m)] = 0;
        // 皇宮(上方中央)
        const px = Math.floor(this.w / 2) - 7, py = 10;
        this.fill(px, py, px + 14, py, 2, 'objects', true);
        this.fill(px, py + 8, px + 14, py + 8, 2, 'objects', true);
        this.fill(px, py, px, py + 8, 4, 'objects', true);
        this.fill(px + 14, py, px + 14, py + 8, 5, 'objects', true);
        this.fill(px + 5, py + 8, px + 9, py + 8, 1, 'ground');
        for (let gx = px + 5; gx <= px + 9; gx++) this.blocked[this.idx(gx, py + 8)] = 0;
        // 裝飾塔樓
        this.blob(px, py - 2, 1, 2, true);
        this.blob(px + 14, py - 2, 1, 2, true);
        break;
      }
    }
  }

  private carveCorridor(x0: number, y0: number, x1: number, y1: number, floorVariant: (x: number, y: number) => number) {
    const rng = this.rng;
    let x = x0, y = y0;
    while (x !== x1 || y !== y1) {
      if (rng() < 0.5 && x !== x1) x += x1 > x ? 1 : -1;
      else if (y !== y1) y += y1 > y ? 1 : -1;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          if (!this.inBounds(x + ox, y + oy)) continue;
          const i = this.idx(x + ox, y + oy);
          this.blocked[i] = 0;
          this.ground[i] = (ox === 0 && oy === 0) ? floorVariant(x, y) : 2 + Math.floor(rng() * 3);
        }
      }
    }
  }

  private connectPortals(pathTile: number) {
    const t = tilesOf(this.theme);
    const portals = this.portals;
    for (let i = 0; i < portals.length; i++) {
      const p = portals[i];
      const dest = this.spawnPoint;
      // 傳送點地面清空
      this.fill(p.fromX - 1, p.fromY - 1, p.fromX + 1, p.fromY + 1, pathTile, 'ground');
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const idx = this.idx(p.fromX + ox, p.fromY + oy);
        if (this.inBounds(p.fromX + ox, p.fromY + oy)) this.blocked[idx] = 0;
      }
      if (pathTile > 0 && portals.length > 1) {
        const next = portals[(i + 1) % portals.length];
        this.path(p.fromX, p.fromY, next.fromX, next.fromY, pathTile);
      }
    }
  }
}
