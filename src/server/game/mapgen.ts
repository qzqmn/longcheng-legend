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
        // 邊緣密林(傳奇式:地圖四周是森林)
        for (let y = 0; y < this.h; y++) {
          for (let x = 0; x < this.w; x++) {
            const edgeD = Math.min(x, y, this.w - 1 - x, this.h - 1 - y);
            if (edgeD < 8 && rng() < 0.55) {
              this.setObject(x, y, 26 + Math.floor(rng() * 12), true);
            } else if (edgeD < 4) {
              this.setObject(x, y, 26 + Math.floor(rng() * 12), true);
            }
          }
        }
        // 河流:自西向東蜿蜒
        const riverY = Math.floor(this.h * 0.72);
        for (let x = 0; x < this.w; x++) {
          const wob = Math.floor(Math.sin(x / 14) * 3 + Math.sin(x / 5) * 1.5);
          for (let d = -2; d <= 2; d++) {
            const y = riverY + wob + d;
            if (y < 8 || y > this.h - 9) continue;
            this.ground[this.idx(x, y)] = 8 + Math.floor(rng() * 6);
            this.blocked[this.idx(x, y)] = 1;
          }
        }
        // 橋(道路跨河)
        const bridgeX = Math.floor(this.w * 0.5);
        for (let d = -2; d <= 2; d++) {
          const y = riverY + Math.floor(Math.sin(bridgeX / 14) * 3 + Math.sin(bridgeX / 5) * 1.5) + d;
          if (y > 0 && y < this.h) {
            this.ground[this.idx(bridgeX, y)] = 14 + Math.floor(rng() * 10);
            this.blocked[this.idx(bridgeX, y)] = 0;
          }
        }
        // 樹叢(點綴)
        const clusters = Math.floor(this.w * this.h / 900);
        for (let c = 0; c < clusters; c++) {
          const cx = 14 + rng() * (this.w - 28), cy = 14 + rng() * (this.h - 28);
          this.blob(cx, cy, 1.5 + rng() * 2, 26 + Math.floor(rng() * 12), true);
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
        // 傳奇城鎮:橄欖綠草地為底,夯土/碎石小塊點綴,大道為黃土
        groundTile(1 + Math.floor(rng() * 4));
        for (let k = 0; k < 60; k++) {
          const gx = randIntRng(rng, 6, this.w - 7);
          const gy = randIntRng(rng, 6, this.h - 7);
          const rad = 1.5 + rng() * 3.5;
          const gt = 5 + Math.floor(rng() * 3);
          for (let y = Math.floor(gy - rad); y <= Math.ceil(gy + rad); y++) {
            for (let x = Math.floor(gx - rad); x <= Math.ceil(gx + rad); x++) {
              if (!this.inBounds(x, y)) continue;
              const dx = x - gx, dy = y - gy;
              if (dx * dx + dy * dy > rad * rad * (0.7 + rng() * 0.5)) continue;
              this.ground[this.idx(x, y)] = gt;
            }
          }
        }
        // 城牆(2 格厚石牆)
        const m = 5;
        const wallTile = 66 + Math.floor(rng() * 5);
        this.fill(m, m, this.w - 1 - m, m, wallTile, 'objects', true);
        this.fill(m, m + 1, this.w - 1 - m, m + 1, wallTile, 'objects', true);
        this.fill(m, this.h - 2 - m, this.w - 1 - m, this.h - 2 - m, wallTile, 'objects', true);
        this.fill(m, this.h - 1 - m, this.w - 1 - m, this.h - 1 - m, wallTile, 'objects', true);
        this.fill(m, m, m, this.h - 1 - m, wallTile, 'objects', true);
        this.fill(m + 1, m, m + 1, this.h - 1 - m, wallTile, 'objects', true);
        this.fill(this.w - 2 - m, m, this.w - 2 - m, this.h - 1 - m, wallTile, 'objects', true);
        this.fill(this.w - 1 - m, m, this.w - 1 - m, this.h - 1 - m, wallTile, 'objects', true);

        const cx = Math.floor(this.w / 2);
        const cy = Math.floor(this.h / 2);
        const road = () => 14 + Math.floor(rng() * 10);
        const pave = (x0: number, y0: number, x1: number, y1: number) => {
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              if (!this.inBounds(x, y)) continue;
              const i = this.idx(x, y);
              this.objects[i] = 0;
              this.blocked[i] = 0;
              this.ground[i] = road();
            }
          }
        };

        // 南門、東門、西門各開 4 格
        pave(cx - 2, this.h - 2 - m, cx + 1, this.h - 1 - m);
        pave(this.w - 2 - m, cy - 2, this.w - 1 - m, cy + 1);
        pave(m, cy - 2, m + 1, cy + 1);
        // 城門外官道
        pave(cx - 2, this.h - m, cx + 1, this.h - 1);
        pave(this.w - m, cy - 2, this.w - 1, cy + 1);
        pave(0, cy - 2, m - 1, cy + 1);

        // 城內十字大道(4 格寬)
        for (let y = m + 2; y <= this.h - 1 - m; y++) {
          for (let x = cx - 2; x <= cx + 1; x++) {
            const i = this.idx(x, y);
            if (!this.objects[i]) this.ground[i] = road();
          }
        }
        for (let x = m + 2; x <= this.w - 1 - m; x++) {
          for (let y = cy - 2; y <= cy + 1; y++) {
            const i = this.idx(x, y);
            if (!this.objects[i]) this.ground[i] = road();
          }
        }

        // 中央菱形廣場(石地)
        for (let y = cy - 8; y <= cy + 8; y++) {
          for (let x = cx - 10; x <= cx + 10; x++) {
            if (!this.inBounds(x, y)) continue;
            const d = Math.abs(x - cx) / 10 + Math.abs(y - cy) / 8;
            if (d <= 1.02) this.ground[this.idx(x, y)] = 63 + Math.floor(rng() * 3);
          }
        }
        // 廣場中央守護石像(阻擋)
        this.setObject(cx, cy, 74, true);

        // 城內建築:傳奇式密集小屋。3×3~4×4 的民房沿窄巷排列,
        // 不再使用 7×5 以上的大倉庫,避免屋頂連成一整片。
        const buildDistrict = (x0: number, x1: number, y0: number, y1: number) => {
          let row = 0;
          let y = y0;
          while (y + 3 <= y1) {
            const bh = 3 + Math.floor(rng() * 2); // 3~4
            let col = 0;
            let x = x0;
            while (x + 3 <= x1) {
              const bw = 3 + Math.floor(rng() * 2); // 3~4
              const w = Math.min(bw, x1 - x + 1);
              const h = Math.min(bh, y1 - y + 1);
              if (w >= 3 && h >= 3) {
                const r = rng();
                // 灰瓦最多,其次褐瓦/青瓦,讓屋頂有層次
                const baseTile = r < 0.55 ? 57 + Math.floor(rng() * 3)
                  : r < 0.8 ? 53 + Math.floor(rng() * 4)
                    : 48 + Math.floor(rng() * 5);
                this.fill(x, y, x + w - 1, y + h - 1, baseTile, 'objects', true);
              }
              x += bw + 2 + Math.floor(rng() * 2);
              col++;
            }
            y += bh + 2 + Math.floor(rng() * 2);
            row++;
          }
        };
        buildDistrict(8, 36, 8, 34);
        buildDistrict(44, 72, 8, 34);
        buildDistrict(8, 36, 46, 72);
        buildDistrict(44, 72, 46, 72);

        // 房屋四周被踩踏出的黃土,讓草地與建築之間不再是一刀切的綠色
        for (let y = m + 2; y < this.h - 1 - m; y++) {
          for (let x = m + 2; x < this.w - 1 - m; x++) {
            const i = this.idx(x, y);
            if (this.blocked[i]) continue;
            const g = this.ground[i];
            if (g >= 14) continue; // 保留道路、廣場與水面
            let nearBuilding = false;
            for (let oy = -1; oy <= 1 && !nearBuilding; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                const nx = x + ox, ny = y + oy;
                if (this.inBounds(nx, ny) && this.blocked[this.idx(nx, ny)]) { nearBuilding = true; break; }
              }
            }
            if (nearBuilding && rng() < 0.62) this.ground[i] = 5 + Math.floor(rng() * 3);
          }
        }
        // 草地上的零星野花,打散大片單色
        for (let f = 0; f < 240; f++) {
          const fx = randIntRng(rng, m + 3, this.w - 4 - m);
          const fy = randIntRng(rng, m + 3, this.h - 4 - m);
          const fi = this.idx(fx, fy);
          if (this.blocked[fi]) continue;
          const fg = this.ground[fi];
          if (fg <= 4 && rng() < 0.7) this.ground[fi] = 24 + Math.floor(rng() * 2);
        }

        // 街燈(廣場四角 + 大道兩側,不阻擋)
        const lamps: [number, number][] = [
          [cx - 7, cy - 5], [cx + 7, cy - 5], [cx - 7, cy + 5], [cx + 7, cy + 5],
          [cx - 3, cy - 13], [cx + 2, cy - 13], [cx - 3, cy + 13], [cx + 2, cy + 13],
          [cx - 13, cy - 3], [cx - 13, cy + 2], [cx + 13, cy - 3], [cx + 13, cy + 2],
          [cx - 3, this.h - 3 - m], [cx + 2, this.h - 3 - m],
        ];
        for (let li = 0; li < lamps.length; li++) {
          const [lx, ly] = lamps[li];
          if (!this.inBounds(lx, ly) || this.blocked[this.idx(lx, ly)]) continue;
          this.objects[this.idx(lx, ly)] = 71 + (li % 3);
        }

        // 樹叢/灌木點綴空地和牆邊
        for (let t = 0; t < 70; t++) {
          const x = randIntRng(rng, m + 3, this.w - 4 - m);
          const y = randIntRng(rng, m + 3, this.h - 4 - m);
          if (this.blocked[this.idx(x, y)]) continue;
          if (Math.abs(x - cx) < 12 && Math.abs(y - cy) < 10) continue;
          if (x >= cx - 4 && x <= cx + 3) continue;
          if (y >= cy - 4 && y <= cy + 3) continue;
          const r = rng();
          if (r < 0.34) this.setObject(x, y, 26 + Math.floor(rng() * 12), true);
          else if (r < 0.6) this.setObject(x, y, 38 + Math.floor(rng() * 5), true);
          else if (r < 0.7) this.setObject(x, y, 43 + Math.floor(rng() * 5), true);
        }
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
