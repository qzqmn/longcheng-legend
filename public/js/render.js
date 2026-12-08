// Canvas renderer — 傳奇式 2:1 斜角鏡頭(原創程序化美術)
// 世界座標(格)→ 屏幕:isoX=(x-y)*TW/2, isoY=(x+y)*TH/2
import ATLAS from './atlas.js?v=6';
import G from './game.js?v=6';
import I18N from './i18n.js?v=6';
import GEN from './genchars.js?v=6';

const RENDER = (() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const sheetImgs = {};
  let zoom = window.innerWidth < 700 ? 1.8 : window.innerWidth < 1200 ? 2.2 : 2.5; // 1.5..3;2.5 = 80x40 菱形格
  let camSX = 0, camSY = 0;           // iso 像素相機
  let frames = 0;

  const TW = () => 32 * zoom;         // 菱形寬
  const TH = () => 16 * zoom;         // 菱形高

  // ---------- 座標 ----------
  function isoX(x, y) { return (x - y) * TW() / 2; }
  function isoY(x, y) { return (x + y) * TH() / 2; }
  // 鏡頭中心略低於畫面中央,腳下留出更多地面,接近老傳奇的取景
  function viewCX() { return window.innerWidth / 2; }
  function viewCY() { return window.innerHeight * 0.555; }
  function worldToScreen(x, y) {
    return {
      x: isoX(x, y) - camSX + viewCX(),
      y: isoY(x, y) - camSY + viewCY(),
    };
  }
  function screenToWorld(px, py) {
    const dx = px - viewCX() + camSX;
    const dy = py - viewCY() + camSY;
    return { x: dy / TH() + dx / TW(), y: dy / TH() - dx / TW() };
  }
  function follow() {
    const s = G.state.self;
    if (!s) return;
    camSX = isoX(s.x, s.y);
    camSY = isoY(s.x, s.y);
  }

  // ---------- 載入素材(道具圖標用) ----------
  async function loadSheets() {
    const jobs = Object.entries(ATLAS.SHEETS).map(async ([name, cfg]) => {
      const img = new Image();
      img.src = cfg.src;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      sheetImgs[name] = img;
    });
    await Promise.all(jobs);
  }

  // ---------- 地面 ----------
  const groundCache = new Map();
  let cacheZoom = -1;

  const PAL = {
    grass: {
      grass: ['#5d6a33', '#64713a', '#58652f', '#6b7841', '#525f2b'],
      dirt: ['#756449', '#7d6b4e', '#6d5c42'],
      road: ['#8a7955', '#93815c', '#82714e'],
      water: ['#2b4e56', '#31565e', '#25464e'],
      stone: ['#777266', '#7e796d', '#706b5f'],
    },
    town: {
      // 真正的傳奇城鎮:偏黃的橄欖綠草地 + 黃土大道 + 灰石廣場
      grass: ['#606b35', '#636e38', '#5d6832', '#66713a'],
      dirt: ['#756346', '#796749', '#715f43'],
      road: ['#8a7854', '#8d7b57', '#877552', '#8f7d59'],
      water: ['#2b4e56', '#31565e'],
      stone: ['#7b7569', '#7f796d', '#777165'],
      plaza: ['#87816f', '#8a8472', '#847e6c', '#8c8674'],
    },
    cave: { floor: ['#2c251b', '#342c21', '#3b3326', '#272118'], wall: ['#1c1711', '#241e17'] },
    dungeon: { floor: ['#30303a', '#383842', '#3f3f4a', '#292932'], wall: ['#181820', '#202028'] },
    temple: { floor: ['#463a29', '#4f4330', '#584a35', '#3e3324'], wall: ['#2e2519', '#382e20'] },
    mine: { floor: ['#2e2719', '#362e1e', '#3e3523', '#282214'], wall: ['#181209', '#201a10'] },
    castle: { floor: ['#48443c', '#504c44', '#403c35'], wall: ['#3a3732', '#444039'] },
  };

  function hash2(x, y, s = 0) {
    let h = Math.imul(x * 374761393 + y * 668265263 + s * 1442695041, 1) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h >>> 0) / 4294967296;
  }

  function groundKind(theme, idx) {
    if (theme === 'grass' || theme === 'town') {
      if (idx >= 8 && idx <= 13) return 'water';
      if (idx >= 14 && idx <= 23) return 'road';
      if (idx >= 63) return 'plaza';
      if (idx >= 24 && idx <= 25) return 'flower';
      if (idx >= 5 && idx <= 7) return 'dirt';
      return 'grass';
    }
    if (theme === 'castle') return 'stone';
    return 'floor';
  }

  function paletteFor(theme, kind) {
    const p = PAL[theme] || PAL.grass;
    if (kind === 'flower') return { key: 'flower', base: p.grass ? p.grass[0] : '#4c5030', family: p.grass || p.floor, flower: true };
    if (kind === 'grass') return { key: 'grass', family: p.grass || p.floor };
    if (kind === 'dirt') return { key: 'dirt', family: p.dirt || p.floor };
    if (kind === 'road') return { key: 'road', family: p.road || p.floor };
    if (kind === 'water') return { key: 'water', family: p.water || ['#2c4a52'] };
    if (kind === 'plaza') return { key: 'plaza', family: p.plaza || p.stone || p.floor };
    if (kind === 'stone') return { key: 'stone', family: p.stone || p.floor };
    return { key: 'floor', family: p.floor || ['#3c3228'] };
  }

  function buildGroundTile(theme, idx, tx, ty) {
    const kind = groundKind(theme, idx);
    const pal = paletteFor(theme, kind);
    const family = pal.family || ['#4c5030'];
    // 低頻色塊(4x4 才會換色),避免整片地面變成西洋棋盤
    const region = hash2(Math.floor(tx / 6), Math.floor(ty / 6), 7);
    let v = (pal.key === 'stone' || pal.key === 'plaza') ? 0
      : Math.min(family.length - 1, Math.floor(region * family.length));
    // 邊界處偶爾換色,把 6x6 色塊的直角打散
    if (pal.key !== 'stone' && pal.key !== 'plaza' && hash2(tx, ty, 11) < 0.22) {
      v = Math.max(0, Math.min(family.length - 1, v + (hash2(tx, ty, 12) < 0.5 ? -1 : 1)));
    }
    const base = family[v];
    // 以 64 種雜訊變體快取,避免整片地面出現同一塊貼圖
    const bucket = Math.floor(hash2(tx, ty, 17) * 64);
    const key = `${pal.key}:${base}:${zoom}:${bucket}`;
    if (groundCache.has(key)) return groundCache.get(key);

    const tw = Math.round(TW()), th = Math.round(TH());
    const { c, x } = makeCanvas(tw + 2, th + 2);
    x.translate(1, 1);
    const cx = tw / 2, cy = th / 2;
    // 菱形(略放大 1px,消除相鄰格的抗鋸齒縫)
    x.beginPath();
    x.moveTo(cx, -1); x.lineTo(tw + 1, cy); x.lineTo(cx, th + 1); x.lineTo(-1, cy); x.closePath();
    x.fillStyle = base;
    x.fill();
    // 每格極輕微明暗差,增加有機感(石地不加大反差,避免棋盤格)
    const perTile = hash2(tx, ty, 13);
    const stoneFloor = kind === 'stone' || kind === 'plaza';
    if (perTile < 0.5) {
      x.fillStyle = `rgba(0,0,0,${stoneFloor ? 0.010 : 0.008 + perTile * 0.028})`;
      x.fill();
    } else {
      x.fillStyle = `rgba(255,244,214,${stoneFloor ? 0.006 : (perTile - 0.5) * 0.022})`;
      x.fill();
    }

    // 菱形地磚:石地/黃土有清楚接縫,草地只有極淡的格線
    const softEdge = kind === 'grass' || kind === 'flower';
    x.beginPath();
    x.moveTo(cx, 1); x.lineTo(tw - 1, cy); x.lineTo(cx, th - 1); x.lineTo(1, cy); x.closePath();
    x.strokeStyle = softEdge ? 'rgba(30,38,16,0.11)'
      : stoneFloor ? 'rgba(40,32,22,0.26)' : 'rgba(28,34,14,0.20)';
    x.lineWidth = 1;
    x.stroke();
    // 左上受光、右下背光,讓菱形有微微凸起的厚度
    x.beginPath();
    x.moveTo(1, cy); x.lineTo(cx, 1); x.lineTo(tw - 1, cy);
    x.strokeStyle = stoneFloor ? 'rgba(255,246,206,0.10)' : 'rgba(255,246,206,0.055)';
    x.stroke();
    x.beginPath();
    x.moveTo(tw - 1, cy); x.lineTo(cx, th - 1); x.lineTo(1, cy);
    x.strokeStyle = stoneFloor ? 'rgba(0,0,0,0.13)' : 'rgba(0,0,0,0.08)';
    x.stroke();

    // 只在部分邊緣加暗,打散過於整齊的網格
    if (hash2(tx, ty, 23) < 0.42) {
      x.beginPath();
      x.moveTo(1, cy); x.lineTo(cx, th - 1);
      x.strokeStyle = softEdge ? 'rgba(0,0,0,0.055)' : 'rgba(0,0,0,0.10)';
      x.lineWidth = 1;
      x.stroke();
    }
    if (hash2(tx, ty, 29) < 0.18) {
      x.beginPath();
      x.moveTo(cx, 2); x.lineTo(2, cy);
      x.strokeStyle = 'rgba(255,238,198,0.045)';
      x.stroke();
    }

    const rng = mulberry((bucket + 3) * 2654435761 + family.length * 7919);
    // 基礎質感斑點
    const n = kind === 'water' ? 6 : kind === 'stone' || kind === 'plaza' ? 20 : 24;
    for (let i = 0; i < n; i++) {
      const yy = 2 + rng() * (th - 4);
      const hw = (tw / 2) * (1 - Math.abs(yy - cy) / (th / 2)) * 0.9;
      if (hw <= 0) continue;
      const xx = cx + (rng() * 2 - 1) * hw;
      const light = rng() < 0.38;
      x.fillStyle = light
        ? (kind === 'water' ? 'rgba(150,220,235,0.22)' : 'rgba(255,240,210,0.055)')
        : (kind === 'water' ? 'rgba(0,18,28,0.3)' : 'rgba(0,0,0,0.15)');
      x.fillRect(Math.round(xx), Math.round(yy), rng() < 0.25 ? 2 : 1, 1);
    }

    if (kind === 'grass' || kind === 'flower') {
      // 凌亂草葉與泥斑
      for (let i = 0; i < 5; i++) {
        const yy = 4 + rng() * (th - 8);
        const hw = (tw / 2) * (1 - Math.abs(yy - cy) / (th / 2)) * 0.82;
        const xx = cx + (rng() * 2 - 1) * hw;
        if (rng() < 0.28) {
          x.fillStyle = 'rgba(84,70,40,0.30)';
          x.fillRect(Math.round(xx - 1), Math.round(yy), 3, 1);
        }
        x.fillStyle = rng() < 0.5 ? 'rgba(139,156,72,0.62)' : 'rgba(78,92,40,0.62)';
        x.fillRect(Math.round(xx), Math.round(yy), 1, rng() < 0.5 ? 2 : 1);
        if (rng() < 0.3) x.fillRect(Math.round(xx + 1), Math.round(yy - 1), 1, 1);
      }
    }
    if (kind === 'flower') {
      for (let i = 0; i < 2; i++) {
        const yy = 5 + rng() * (th - 10);
        const hw = (tw / 2) * (1 - Math.abs(yy - cy) / (th / 2)) * 0.66;
        const xx = cx + (rng() * 2 - 1) * hw;
        x.fillStyle = ['#b89840', '#a84444', '#c8c0a0'][Math.floor(rng() * 3)];
        x.fillRect(Math.round(xx), Math.round(yy), 1, 1);
      }
    }
    if (kind === 'dirt' || kind === 'road') {
      // 車轍/碎石
      if (rng() < 0.5) {
        const yy = 4 + rng() * (th - 8);
        x.strokeStyle = 'rgba(38,30,20,0.28)';
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(cx - tw * 0.2, yy);
        x.lineTo(cx + tw * 0.18, yy + (rng() - 0.5) * 2);
        x.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const yy = 3 + rng() * (th - 6);
        const hw = (tw / 2) * (1 - Math.abs(yy - cy) / (th / 2)) * 0.75;
        x.fillStyle = rng() < 0.5 ? 'rgba(160,145,118,0.16)' : 'rgba(28,22,14,0.2)';
        x.fillRect(Math.round(cx + (rng() * 2 - 1) * hw), Math.round(yy), 2, 1);
      }
    }
    if (kind === 'water') {
      x.strokeStyle = 'rgba(160,220,232,0.18)';
      x.lineWidth = 1;
      for (let i = 0; i < 2; i++) {
        const yy = 5 + i * (th / 3);
        x.beginPath();
        x.moveTo(cx - tw * 0.2, yy);
        x.lineTo(cx + tw * 0.16, yy);
        x.stroke();
      }
      if (rng() < 0.4) {
        x.fillStyle = 'rgba(190,240,250,0.22)';
        x.fillRect(Math.round(cx - tw * 0.14), Math.round(4 + rng() * (th - 8)), 2, 1);
      }
    }
    if (kind === 'stone' || kind === 'plaza') {
      // 內縮一圈的石板,讓廣場有一塊塊鋪石的層次
      x.beginPath();
      x.moveTo(cx, cy - th * 0.30);
      x.lineTo(cx + tw * 0.30, cy);
      x.lineTo(cx, cy + th * 0.30);
      x.lineTo(cx - tw * 0.30, cy);
      x.closePath();
      x.fillStyle = (bucket % 3 === 0) ? 'rgba(255,246,220,0.055)' : 'rgba(30,26,20,0.055)';
      x.fill();
      x.strokeStyle = 'rgba(30,24,18,0.16)';
      x.stroke();
      // 石地:只用零散裂痕,不畫整齊接縫(避免整片地板出現重複圖案)
      if (rng() < 0.28) {
        const yy = 5 + rng() * (th - 10);
        const hw = (tw / 2) * (1 - Math.abs(yy - cy) / (th / 2)) * 0.6;
        const xx = cx + (rng() * 2 - 1) * hw;
        x.strokeStyle = 'rgba(0,0,0,0.18)';
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(xx - 3, yy);
        x.lineTo(xx, yy + 1);
        x.lineTo(xx + 2, yy - 1);
        x.stroke();
      }
      if (rng() < 0.15) {
        x.fillStyle = 'rgba(255,240,210,0.05)';
        x.fillRect(Math.round(cx - tw * 0.2 + rng() * tw * 0.3), Math.round(cy + (rng() - 0.5) * th * 0.3), 2, 1);
      }
    }
    groundCache.set(key, c);
    return c;
  }

  function mulberry(seed) {
    let a = Math.floor(seed) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c, x };
  }

  // ---------- 視野 ----------
  function visibleBounds() {
    const m = G.state.map;
    if (!m) return { x0: 0, y0: 0, x1: 0, y1: 0 };
    const pts = [
      screenToWorld(0, 0), screenToWorld(window.innerWidth, 0),
      screenToWorld(0, window.innerHeight), screenToWorld(window.innerWidth, window.innerHeight),
    ];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    return {
      x0: Math.max(0, Math.floor(x0) - 2), y0: Math.max(0, Math.floor(y0) - 2),
      x1: Math.min(m.w - 1, Math.ceil(x1) + 2), y1: Math.min(m.h - 1, Math.ceil(y1) + 3),
    };
  }

  function drawGround() {
    const m = G.state.map;
    if (!m || !m.ground) return;
    if (cacheZoom !== zoom) { groundCache.clear(); cacheZoom = zoom; }
    const b = visibleBounds();
    for (let ty = b.y0; ty <= b.y1; ty++) {
      for (let tx = b.x0; tx <= b.x1; tx++) {
        const i = ty * m.w + tx;
        // 洞窟類:阻擋格是岩壁,不畫地板
        if (isCaveTheme(m.theme) && m.blocked && m.blocked[i]) continue;
        const idx = m.ground[i];
        const tex = buildGroundTile(m.theme, idx, tx, ty);
        const pos = worldToScreen(tx, ty);
        ctx.drawImage(tex, Math.round(pos.x - TW() / 2), Math.round(pos.y - TH() / 2));
      }
    }
  }

  function isCaveTheme(theme) {
    return theme === 'cave' || theme === 'mine' || theme === 'dungeon' || theme === 'temple';
  }

  // ---------- 立體方塊(牆/屋/柱) ----------
  function isStructure(theme, x, y, m) {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true;
    const i = y * m.w + x;
    if (m.objects && m.objects[i] > 0) return true;
    if (isCaveTheme(theme) && m.blocked && m.blocked[i]) return true;
    if (theme === 'castle' && m.blocked && m.blocked[i]) return true;
    return false;
  }

  function diamondPath(cx, cy, tw, th) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - th / 2);
    ctx.lineTo(cx + tw / 2, cy);
    ctx.lineTo(cx, cy + th / 2);
    ctx.lineTo(cx - tw / 2, cy);
    ctx.closePath();
  }

  function facePoint(a, b, hPx, u, v) {
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u + hPx * v,
    };
  }

  function facePath(a, b, hPx) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + hPx);
    ctx.lineTo(a.x, a.y + hPx);
    ctx.closePath();
  }

  // 磚/石牆面:橫向石縫 + 交錯豎縫 + 底部濕氣
  function paintWallFace(a, b, hPx, opt) {
    facePath(a, b, hPx);
    ctx.fill();
    ctx.save();
    facePath(a, b, hPx);
    ctx.clip();
    const rows = opt.courses || 5;
    ctx.lineWidth = 1;
    for (let r = 1; r < rows; r++) {
      const v = r / rows;
      const p1 = facePoint(a, b, hPx, 0, v);
      const p2 = facePoint(a, b, hPx, 1, v);
      ctx.strokeStyle = opt.courseColor || 'rgba(0,0,0,0.30)';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,210,0.045)';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y + 1); ctx.lineTo(p2.x, p2.y + 1); ctx.stroke();
    }
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 0.5;
      for (let u = 0.25 + offset; u < 1; u += 0.5) {
        const p1 = facePoint(a, b, hPx, u, r / rows);
        const p2 = facePoint(a, b, hPx, u, (r + 1) / rows);
        ctx.strokeStyle = opt.jointColor || 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }
    const bottom = Math.max(a.y, b.y) + hPx;
    const g = ctx.createLinearGradient(0, bottom, 0, bottom - hPx * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,0.38)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    const left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
    ctx.fillRect(left - 2, bottom - hPx * 0.6, right - left + 4, hPx * 0.6);
    ctx.restore();
  }

  // 民居白牆:石灰牆 + 深色木構架 + 石砌牆腳(傳奇小鎮最典型的房子)
  function paintPlasterFace(a, b, hPx, opt) {
    facePath(a, b, hPx);
    ctx.fill();
    ctx.save();
    facePath(a, b, hPx);
    ctx.clip();
    const left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
    const bottom = Math.max(a.y, b.y) + hPx;
    // 牆面縱向明暗:屋簷下偏暗,牆腳更暗
    const g = ctx.createLinearGradient(0, bottom - hPx, 0, bottom);
    g.addColorStop(0, 'rgba(0,0,0,0.18)');
    g.addColorStop(0.35, 'rgba(255,246,220,0.035)');
    g.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = g;
    ctx.fillRect(left - 2, bottom - hPx, right - left + 4, hPx);

    // 石砌牆腳
    const baseH = Math.max(3, hPx * 0.18);
    ctx.fillStyle = opt.base || '#7a6c56';
    ctx.fillRect(left - 2, bottom - baseH, right - left + 4, baseH);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1;
    for (const u of [0.3, 0.62]) {
      const p1 = facePoint(a, b, hPx, u, 1 - baseH / hPx);
      const p2 = facePoint(a, b, hPx, u, 1);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    // 木構架:立柱 + 上下橫樑
    ctx.strokeStyle = opt.timber || 'rgba(48,32,18,0.82)';
    ctx.lineWidth = Math.max(1.5, TW() * 0.035);
    for (const u of [0.035, 0.965]) {
      const p1 = facePoint(a, b, hPx, u, 0.06);
      const p2 = facePoint(a, b, hPx, u, 0.84);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    for (const v of [0.10, 0.80]) {
      const p1 = facePoint(a, b, hPx, 0.02, v);
      const p2 = facePoint(a, b, hPx, 0.98, v);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    // 牆面斑駁
    const seed = Math.floor((a.x + b.y) * 0.37);
    const rg = mulberry(seed * 2654435761);
    for (let i = 0; i < 4; i++) {
      const v = 0.2 + rg() * 0.5;
      const p = facePoint(a, b, hPx, 0.1 + rg() * 0.8, v);
      ctx.fillStyle = rg() < 0.5 ? 'rgba(80,64,40,0.06)' : 'rgba(255,248,224,0.06)';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
    }
    ctx.restore();
  }

  function paintWindow(a, b, hPx, u0, v0, warm) {
    const q = [
      facePoint(a, b, hPx, u0, v0),
      facePoint(a, b, hPx, u0 + 0.17, v0),
      facePoint(a, b, hPx, u0 + 0.17, v0 + 0.27),
      facePoint(a, b, hPx, u0, v0 + 0.27),
    ];
    const poly = (pts, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();
    };
    // 窗框
    poly(q, 'rgba(24,16,10,0.92)');
    const inset = q.map((p, i) => {
      const c = { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
      return { x: p.x + (c.x - p.x) * 0.16, y: p.y + (c.y - p.y) * 0.16 };
    });
    poly(inset, warm ? 'rgba(255,188,92,0.9)' : 'rgba(34,28,22,0.95)');
    if (warm) {
      const glow = q.map(p => ({ x: p.x * 1.0, y: p.y * 1.0 }));
      ctx.fillStyle = 'rgba(255,196,110,0.10)';
      ctx.beginPath();
      ctx.ellipse(inset[0].x + 3, inset[0].y + 4, 8 * (zoom / 2), 7 * (zoom / 2), 0, 0, Math.PI * 2);
      ctx.fill();
      // 窗格
      const mid1 = facePoint(a, b, hPx, u0 + 0.085, v0);
      const mid2 = facePoint(a, b, hPx, u0 + 0.085, v0 + 0.27);
      ctx.strokeStyle = 'rgba(40,22,10,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mid1.x, mid1.y); ctx.lineTo(mid2.x, mid2.y); ctx.stroke();
    }
  }

  function drawBlock(pos, tx, ty, m, opt) {
    const tw = TW(), th = TH();
    const hPx = opt.height * th;
    const cx = pos.x, cy = pos.y - hPx;
    const solidS = isStructure(m.theme, tx, ty + 1, m);
    const solidE = isStructure(m.theme, tx + 1, ty, m);

    // 左南面
    if (!solidS) {
      const a = { x: cx - tw / 2, y: cy };
      const b = { x: cx, y: cy + th / 2 };
      ctx.fillStyle = opt.sideSW;
      if (opt.plaster) paintPlasterFace(a, b, hPx, opt);
      else paintWallFace(a, b, hPx, opt);
      if (opt.window && (hash2(tx, ty, 31) < 0.55)) paintWindow(a, b, hPx, hash2(tx, ty, 37) < 0.5 ? 0.28 : 0.6, 0.3, hash2(tx, ty, 53) < 0.45);
    }
    // 右南面
    if (!solidE) {
      const a = { x: cx, y: cy + th / 2 };
      const b = { x: cx + tw / 2, y: cy };
      ctx.fillStyle = opt.sideSE;
      if (opt.plaster) paintPlasterFace(a, b, hPx, opt);
      else paintWallFace(a, b, hPx, opt);
      if (opt.window && hash2(tx, ty, 67) < 0.5) paintWindow(a, b, hPx, 0.36, 0.34, hash2(tx, ty, 71) < 0.4);
    }
    // 木構橫樑
    if (opt.beam) {
      ctx.strokeStyle = opt.beam;
      ctx.lineWidth = Math.max(1.5, tw * 0.035);
      if (!solidS) {
        const p1 = { x: cx - tw / 2, y: cy + hPx * 0.2 };
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(cx, cy + th / 2 + hPx * 0.2); ctx.stroke();
      }
      if (!solidE) {
        ctx.beginPath(); ctx.moveTo(cx, cy + th / 2 + hPx * 0.2); ctx.lineTo(cx + tw / 2, cy + hPx * 0.2); ctx.stroke();
      }
    }
    // 屋簷下的暗影
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = Math.max(2, 2 * (zoom / 2));
    ctx.beginPath();
    if (!solidS) {
      ctx.moveTo(cx - tw / 2, cy + 1.5);
      ctx.lineTo(cx, cy + th / 2 + 1.5);
    }
    if (!solidE) {
      ctx.moveTo(cx, cy + th / 2 + 1.5);
      ctx.lineTo(cx + tw / 2, cy + 1.5);
    }
    ctx.stroke();

    // 頂面
    diamondPath(cx, cy, tw, th);
    ctx.fillStyle = opt.top;
    ctx.fill();
    ctx.strokeStyle = opt.edge || 'rgba(255,240,200,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - tw / 2, cy);
    ctx.lineTo(cx, cy - th / 2);
    ctx.lineTo(cx + tw / 2, cy);
    ctx.stroke();

    const topPattern = opt.topPattern || 'stone';
    if (topPattern !== 'none') {
      ctx.save();
      diamondPath(cx, cy, tw, th);
      ctx.clip();
      if (topPattern === 'tile') {
        // 單向瓦溝(僅用於小屋頂,建築屋頂由整棟繪製)
        ctx.strokeStyle = opt.pattern || 'rgba(0,0,0,0.16)';
        const gap = Math.max(5, tw * 0.12);
        for (let d = -tw; d < tw; d += gap) {
          ctx.beginPath();
          ctx.moveTo(cx - tw / 2 + d, cy - th / 2);
          ctx.lineTo(cx + d, cy + th / 2);
          ctx.stroke();
        }
      } else {
        // 石板/走道:幾道不規則接縫
        const hi = hash2(tx, ty, 41);
        ctx.strokeStyle = 'rgba(0,0,0,0.20)';
        for (let i = 1; i <= 3; i++) {
          const yy = cy - th / 2 + (i / 4) * th;
          const x0 = cx - tw / 2 + Math.abs(yy - cy) / (th / 2) * (tw / 2);
          const x1 = cx + tw / 2 - Math.abs(yy - cy) / (th / 2) * (tw / 2);
          ctx.beginPath(); ctx.moveTo(x0 + 2, yy); ctx.lineTo(x1 - 2, yy + (hi - 0.5) * 2); ctx.stroke();
        }
        if (hi < 0.55) {
          ctx.strokeStyle = 'rgba(0,0,0,0.26)';
          ctx.beginPath();
          ctx.moveTo(cx - tw * 0.15, cy + (hi - 0.5) * th * 0.5);
          ctx.lineTo(cx + tw * 0.05, cy + (hi - 0.5) * th * 0.5 + 2);
          ctx.stroke();
        }
            }
      ctx.restore();
    }

    // 頂面角落高光
    ctx.fillStyle = opt.edge || 'rgba(255,240,200,0.24)';
    ctx.fillRect(Math.round(cx - 1), Math.round(cy - th / 2), 2, 1);
  }

  // ---------- 整棟建築:連續斜屋頂 ----------
  const ROOF_PAL = [
    // 褐瓦
    { a: '#8a6a50', b: '#6b513c', c: '#4a3628', ridge: '#b8a080', eave: '#241710' },
    // 青灰瓦
    { a: '#79817c', b: '#5c6360', c: '#414743', ridge: '#aab3ad', eave: '#1c201e' },
    // 灰藍瓦(主色)
    { a: '#6f7984', b: '#545d67', c: '#3a4149', ridge: '#acb6c2', eave: '#181d23' },
  ];

  function buildingStyle(idx) {
    if (idx >= 48 && idx <= 52) return 0;
    if (idx >= 53 && idx <= 56) return 1;
    if (idx >= 57 && idx <= 62) return 2;
    return -1;
  }

  function buildingHeight(style) {
    // 一層半到兩層的民房;低屋脊 + 小平面,不再像倉庫
    return style === 0 ? 1.95 : style === 1 ? 1.82 : 2.08;
  }

  let bldCache = null;
  function buildingClusters() {
    const m = G.state.map;
    if (!m || !m.objects) return [];
    if (bldCache && bldCache.objs === m.objects && bldCache.w === m.w) return bldCache.list;
    const seen = new Uint8Array(m.w * m.h);
    const list = [];
    for (let sy = 0; sy < m.h; sy++) {
      for (let sx = 0; sx < m.w; sx++) {
        const si = sy * m.w + sx;
        const style = buildingStyle(m.objects[si]);
        if (style < 0 || seen[si]) continue;
        let x0 = sx, x1 = sx, y0 = sy, y1 = sy;
        const stack = [sx, sy];
        seen[si] = 1;
        while (stack.length) {
          const cy = stack.pop(), cx = stack.pop();
          if (cx < x0) x0 = cx; if (cx > x1) x1 = cx;
          if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
          const nb = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
          for (const [nx, ny] of nb) {
            if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
            const ni = ny * m.w + nx;
            if (seen[ni]) continue;
            if (buildingStyle(m.objects[ni]) !== style) continue;
            seen[ni] = 1;
            stack.push(nx, ny);
          }
        }
        if ((x1 - x0 + 1) * (y1 - y0 + 1) >= 2) list.push({ x0, y0, x1, y1, style });
      }
    }
    // 每棟樓選一扇門:南面(SW)或東面(SE),優先選沒有相鄰建築的格子
    const doors = new Map();
    for (const b of list) {
      const mid = Math.floor((b.x0 + b.x1) / 2);
      const midY = Math.floor((b.y0 + b.y1) / 2);
      b.doorFace = 'sw';
      b.doorX = -1; b.doorY = -1;
      const wantEast = hash2(b.x0, b.y0, 83) < 0.45;
      if (wantEast) {
        for (let k = 0; k <= b.y1 - b.y0; k++) {
          const cand = midY + (k % 2 === 0 ? k / 2 : -(k + 1) / 2);
          if (cand < b.y0 || cand > b.y1) continue;
          if (buildingStyle(m.objects[cand * m.w + b.x1 + 1]) < 0) {
            b.doorX = b.x1; b.doorY = cand; b.doorFace = 'se';
            break;
          }
        }
      }
      if (b.doorFace === 'sw') {
        for (let k = 0; k <= b.x1 - b.x0; k++) {
          const cand = mid + (k % 2 === 0 ? k / 2 : -(k + 1) / 2);
          if (cand < b.x0 || cand > b.x1) continue;
          if (buildingStyle(m.objects[(b.y1 + 1) * m.w + cand]) < 0) {
            b.doorX = cand; b.doorY = b.y1;
            break;
          }
        }
      }
      if (b.doorX < 0) {
        b.doorX = mid; b.doorY = b.y1; b.doorFace = 'sw';
      }
      doors.set(b.doorX + ',' + b.doorY, b);
    }
    bldCache = { objs: m.objects, w: m.w, list, doors };
    return list;
  }

  function lerpPt(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function paintRoofSlope(pts, e0, e1, r0, r1, fill, rows, seed) {
    const z = zoom / 2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.save();
    ctx.clip();

    // 坡度明暗:屋簷沉、屋脊亮,讓大片屋頂有立體感
    const em = lerpPt(e0, e1, 0.5), rm = lerpPt(r0, r1, 0.5);
    const shadeGrad = ctx.createLinearGradient(em.x, em.y, rm.x, rm.y);
    shadeGrad.addColorStop(0, 'rgba(0,0,0,0.20)');
    shadeGrad.addColorStop(0.5, 'rgba(0,0,0,0.03)');
    shadeGrad.addColorStop(1, 'rgba(255,238,205,0.07)');
    ctx.fillStyle = shadeGrad;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const minX = Math.min(...xs) - 2, minY = Math.min(...ys) - 2;
    ctx.fillRect(minX, minY, Math.max(...xs) - minX + 4, Math.max(...ys) - minY + 4);

    // 風化/苔痕,打散大片單色
    const rng = mulberry((seed || 1) * 2654435761);
    for (let i = 0; i < 12; i++) {
      const t = rng(), u = rng();
      const a0 = lerpPt(e0, r0, t), b0 = lerpPt(e1, r1, t);
      const p = lerpPt(a0, b0, u);
      const rw = (4 + rng() * 13) * z;
      const rh = (1.5 + rng() * 4) * z;
      ctx.fillStyle = rng() < 0.55
        ? `rgba(28,36,22,${0.05 + rng() * 0.06})`
        : `rgba(235,218,180,${0.03 + rng() * 0.045})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 橫向瓦溝
    for (let i = 1; i < rows; i++) {
      const t = i / rows;
      const p1 = lerpPt(e0, r0, t);
      const p2 = lerpPt(e1, r1, t);
      ctx.strokeStyle = 'rgba(0,0,0,0.30)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,205,0.13)';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y - 1); ctx.lineTo(p2.x, p2.y - 1); ctx.stroke();
    }
    // 交錯瓦縫
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 1) / rows;
      const off = (i % 2) * 0.5;
      for (let u = 0.2 + off; u < 0.95; u += 0.4) {
        const a0 = lerpPt(e0, r0, t0), b0 = lerpPt(e1, r1, t0);
        const a1 = lerpPt(e0, r0, t1), b1 = lerpPt(e1, r1, t1);
        const p1 = lerpPt(a0, b0, u), p2 = lerpPt(a1, b1, u);
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
    }
    // 縱向瓦壟:明暗相間,遠看才有瓦片感
    for (let u = 0.06; u < 1; u += 0.09) {
      const a0 = lerpPt(e0, r0, 0), b0 = lerpPt(e1, r1, 0);
      const a1 = lerpPt(e0, r0, 1), b1 = lerpPt(e1, r1, 1);
      const p1 = lerpPt(a0, b0, u), p2 = lerpPt(a1, b1, u);
      ctx.strokeStyle = (Math.round(u * 100) % 2 === 0) ? 'rgba(255,238,205,0.11)' : 'rgba(0,0,0,0.075)';
      ctx.lineWidth = Math.max(1.5, 2 * z);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    ctx.restore();
    // 邊緣收邊
    ctx.strokeStyle = 'rgba(255,236,200,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.stroke();
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function roofHitSelf(sp, rN, rE, rS, rW) {
    return pointInPoly(sp.x, sp.y - 30 * (zoom / 2), [rN, rE, rS, rW])
      || pointInPoly(sp.x, sp.y - 80 * (zoom / 2), [rN, rE, rS, rW]);
  }

  const ROOF_WALL = [
    // 白牆 + 深色木構,是傳奇城鎮最典型的民居外觀
    { sw: '#b9a98b', se: '#cdbd9f', timber: 'rgba(48,32,18,0.82)', base: '#7e705a' },
    { sw: '#ad9a78', se: '#c2af8c', timber: 'rgba(52,36,20,0.82)', base: '#766751' },
    { sw: '#b3aa98', se: '#c7beac', timber: 'rgba(38,32,26,0.82)', base: '#7d786b' },
  ];

  // 山牆:屋脊兩端露出的三角形牆面,讓屋頂不再是四坡帳篷
  function paintGable(a, b, apex, fill) {
    const z = zoom / 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(apex.x, apex.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const baseMid = lerpPt(a, b, 0.5);
    // 木構架:中柱 + 兩道橫樑
    ctx.strokeStyle = 'rgba(28,18,10,0.55)';
    ctx.lineWidth = Math.max(1, 1.4 * z);
    ctx.beginPath(); ctx.moveTo(apex.x, apex.y); ctx.lineTo(baseMid.x, baseMid.y); ctx.stroke();
    for (const t of [0.36, 0.66]) {
      const p1 = lerpPt(a, apex, t), p2 = lerpPt(b, apex, t);
      ctx.strokeStyle = 'rgba(28,18,10,0.42)';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    // 通風小窗
    const c = lerpPt(baseMid, apex, 0.55);
    const w = Math.max(2, 3 * z), h = Math.max(2, 3.4 * z);
    ctx.fillStyle = 'rgba(18,12,8,0.85)';
    ctx.fillRect(Math.round(c.x - w / 2), Math.round(c.y - h / 2), Math.round(w), Math.round(h));
    ctx.fillStyle = 'rgba(255,196,110,0.18)';
    ctx.fillRect(Math.round(c.x - w / 2) + 1, Math.round(c.y - h / 2) + 1, Math.max(1, w - 2), Math.max(1, h - 2));
    ctx.restore();
    // 封簷板
    ctx.strokeStyle = 'rgba(20,12,8,0.9)';
    ctx.lineWidth = Math.max(2, 2.8 * z);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(apex.x, apex.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,180,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 1); ctx.lineTo(apex.x, apex.y - 1); ctx.lineTo(b.x, b.y - 1); ctx.stroke();
  }

  function drawBuildingRoof(b) {
    const tw = TW(), th = TH(), z = zoom / 2;
    const hPx = buildingHeight(b.style) * th;
    const A = worldToScreen(b.x0, b.y0);
    const B = worldToScreen(b.x1, b.y0);
    const C = worldToScreen(b.x1, b.y1);
    const D = worldToScreen(b.x0, b.y1);
    const N = { x: A.x, y: A.y - th / 2 };
    const E = { x: B.x + tw / 2, y: B.y };
    const S = { x: C.x, y: C.y + th / 2 };
    const W = { x: D.x - tw / 2, y: D.y };
    const ov = Math.max(2.5, 3.2 * z);
    const rN = { x: N.x, y: N.y - hPx - ov };
    const rE = { x: E.x + ov, y: E.y - hPx };
    const rS = { x: S.x, y: S.y - hPx + ov };
    const rW = { x: W.x - ov, y: W.y - hPx };
    const basePal = ROOF_PAL[b.style] || ROOF_PAL[0];
    const tone = (hash2(b.x0, b.y0, 91) - 0.5) * 18;
    const pal = {
      ...basePal,
      a: shade(basePal.a, tone),
      b: shade(basePal.b, tone * 0.85),
      c: shade(basePal.c, tone * 0.6),
    };
    const w = (b.x1 - b.x0 + 1), d = (b.y1 - b.y0 + 1);
    const longX = w >= d;
    // 低矮的坡屋頂;小房子不該有高楼般的巨大屋脊
    const rise = th * (0.52 + Math.min(0.16, Math.abs(w - d) * 0.02));

    // 玩家被前景屋頂遮住時,整片屋頂半透明,避免人物消失
    const self = G.state.self;
    let occl = false;
    if (self && !(b.x1 < self.x - 1 || b.x0 > self.x + 1 || b.y1 < self.y - 1 || b.y0 > self.y + 1)) {
      const sp = worldToScreen(self.x, self.y);
      occl = roofHitSelf(sp, rN, rE, rS, rW);
    }
    if (occl) { ctx.save(); ctx.globalAlpha = 0.45; }

    // 屋簷在牆上投下的暗影
    const sh = Math.max(7, hPx * 0.16);
    const sg = ctx.createLinearGradient(0, rE.y, 0, rE.y + sh);
    sg.addColorStop(0, 'rgba(0,0,0,0.40)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(rE.x, rE.y); ctx.lineTo(rS.x, rS.y); ctx.lineTo(rW.x, rW.y);
    ctx.lineTo(rW.x, rW.y + sh); ctx.lineTo(rS.x, rS.y + sh); ctx.lineTo(rE.x, rE.y + sh);
    ctx.closePath();
    ctx.fill();

    // 屋簷底板(深色,露出邊緣形成封簷)
    ctx.beginPath();
    ctx.moveTo(rN.x, rN.y); ctx.lineTo(rE.x, rE.y); ctx.lineTo(rS.x, rS.y); ctx.lineTo(rW.x, rW.y);
    ctx.closePath();
    ctx.fillStyle = pal.c;
    ctx.fill();

    let rg1, rg2, farPts, nearPts;
    const rows = Math.max(8, Math.min(14, Math.round(Math.max(w, d) * 1.25)));
    const seed = b.x0 * 131 + b.y0 * 17 + b.style * 977;
    if (longX) {
      rg1 = { x: (rN.x + rW.x) / 2, y: (rN.y + rW.y) / 2 - rise };
      rg2 = { x: (rE.x + rS.x) / 2, y: (rE.y + rS.y) / 2 - rise };
      farPts = [rN, rE, rg2, rg1];
      nearPts = [rW, rS, rg2, rg1];
      paintRoofSlope(farPts, rN, rE, rg1, rg2, pal.b, rows, seed);
      paintRoofSlope(nearPts, rW, rS, rg1, rg2, pal.a, rows, seed + 7);
    } else {
      rg1 = { x: (rN.x + rE.x) / 2, y: (rN.y + rE.y) / 2 - rise };
      rg2 = { x: (rW.x + rS.x) / 2, y: (rW.y + rS.y) / 2 - rise };
      farPts = [rN, rW, rg2, rg1];
      nearPts = [rE, rS, rg1, rg2];
      paintRoofSlope(farPts, rN, rW, rg1, rg2, pal.b, rows, seed);
      paintRoofSlope(nearPts, rE, rS, rg1, rg2, pal.a, rows, seed + 7);
    }

    // 面向鏡頭的山牆
    const wall = ROOF_WALL[b.style] || ROOF_WALL[0];
    if (longX) paintGable(rE, rS, rg2, wall.se);
    else paintGable(rW, rS, rg2, wall.sw);

    // 屋脊下的暗帶,強調脊線高度
    ctx.strokeStyle = 'rgba(0,0,0,0.24)';
    ctx.lineWidth = Math.max(1, 1.3 * z);
    ctx.beginPath(); ctx.moveTo(rg1.x, rg1.y + 2); ctx.lineTo(rg2.x, rg2.y + 2); ctx.stroke();

    // 屋簷外框與南側受光邊
    ctx.strokeStyle = pal.eave;
    ctx.lineWidth = Math.max(2, 3.2 * z);
    ctx.beginPath();
    ctx.moveTo(rN.x, rN.y); ctx.lineTo(rE.x, rE.y); ctx.lineTo(rS.x, rS.y); ctx.lineTo(rW.x, rW.y);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.20)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(rE.x, rE.y + 1); ctx.lineTo(rS.x, rS.y + 1); ctx.lineTo(rW.x, rW.y + 1); ctx.stroke();

    // 飛簷:左右屋角向外上方翹起,中式屋頂的辨識度
    for (const [p, sx] of [[rE, 1], [rW, -1]]) {
      ctx.strokeStyle = pal.eave;
      ctx.lineWidth = Math.max(2, 2.6 * z);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x + sx * ov * 1.1, p.y + ov * 0.1, p.x + sx * ov * 2.0, p.y - ov * 0.75);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,176,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 1);
      ctx.quadraticCurveTo(p.x + sx * ov * 1.1, p.y - 1 + ov * 0.1, p.x + sx * ov * 2.0, p.y - 1 - ov * 0.75);
      ctx.stroke();
    }

    // 南側瓦口:一排小瓦當,讓屋簷不再是一條直線
    const tileGap = Math.max(5, 7 * z);
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = 1;
    for (const [a, c] of [[rE, rS], [rS, rW]]) {
      const len = Math.hypot(c.x - a.x, c.y - a.y);
      const n = Math.max(2, Math.floor(len / tileGap));
      for (let i = 0; i < n; i++) {
        const p = lerpPt(a, c, (i + 0.5) / n);
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 1); ctx.lineTo(p.x, p.y + Math.max(2, 2.6 * z)); ctx.stroke();
        ctx.fillStyle = 'rgba(255,232,190,0.16)';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }

    // 屋脊
    ctx.strokeStyle = pal.eave;
    ctx.lineWidth = Math.max(2.5, 3.4 * z);
    ctx.beginPath(); ctx.moveTo(rg1.x, rg1.y); ctx.lineTo(rg2.x, rg2.y); ctx.stroke();
    ctx.strokeStyle = pal.ridge;
    ctx.lineWidth = Math.max(1, 1.4 * z);
    ctx.beginPath(); ctx.moveTo(rg1.x, rg1.y - 1); ctx.lineTo(rg2.x, rg2.y - 1); ctx.stroke();
    // 脊端
    ctx.fillStyle = pal.ridge;
    for (const p of [rg1, rg2]) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 1, Math.max(2, 2 * z), Math.max(1, 1.4 * z), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 部分較大的屋頂加煙囪與炊煙,增加城鎮生活感
    if (w * d >= 12 && hash2(b.x0, b.y0, 109) < 0.22) {
      const cp = lerpPt(rg1, rg2, hash2(b.x0, b.y0, 113) < 0.5 ? 0.28 : 0.72);
      const cw = Math.max(5, 6.5 * z), ch = Math.max(8, 10 * z);
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(Math.round(cp.x - cw / 2 + 2), Math.round(cp.y - ch + 2), Math.round(cw), Math.round(ch));
      ctx.fillStyle = '#4a463d';
      ctx.fillRect(Math.round(cp.x - cw / 2), Math.round(cp.y - ch), Math.round(cw), Math.round(ch));
      ctx.fillStyle = '#5c574c';
      ctx.fillRect(Math.round(cp.x - cw / 2), Math.round(cp.y - ch), Math.round(cw), Math.max(1, 1.5 * z));
      ctx.fillStyle = '#33302a';
      ctx.fillRect(Math.round(cp.x - cw / 2 - 1), Math.round(cp.y - ch - 2), Math.round(cw + 2), Math.max(2, 2 * z));
      const tt = performance.now() / 1000;
      for (let i = 0; i < 3; i++) {
        const ph = (tt * 0.22 + i / 3 + hash2(b.x0, b.y0, 127)) % 1;
        const sx = cp.x + Math.sin((tt * 0.7 + i) * 1.6) * 3 * z;
        const sy = cp.y - ch - 3 * z - ph * 18 * z;
        const sr = (1.5 + ph * 5) * z;
        ctx.fillStyle = `rgba(176,170,158,${0.13 * (1 - ph)})`;
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (occl) ctx.restore();
  }

  // ---------- 店面:門板、招牌、燈籠、臺階 ----------
  function paintBuildingFront(pos, tx, ty, style, b) {
    const tw = TW(), th = TH(), z = zoom / 2;
    const hPx = buildingHeight(style) * th;
    const cx = pos.x, cy = pos.y - hPx;
    const a = b.doorFace === 'se' ? { x: cx, y: cy + th / 2 } : { x: cx - tw / 2, y: cy };
    const e = b.doorFace === 'se' ? { x: cx + tw / 2, y: cy } : { x: cx, y: cy + th / 2 };
    const p = (u, v) => facePoint(a, e, hPx, u, v);
    const poly = (pts, fill, stroke, lw) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    };

    // 燈籠暖光
    for (const lu of [0.20, 0.80]) {
      const lp = p(lu, 0.46);
      const glow = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, 16 * z);
      glow.addColorStop(0, 'rgba(255,184,96,0.30)');
      glow.addColorStop(1, 'rgba(255,184,96,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 16 * z, 0, Math.PI * 2); ctx.fill();
    }

    // 門框
    poly([p(0.26, 0.40), p(0.74, 0.40), p(0.74, 1.0), p(0.26, 1.0)], '#2a1a0f', '#170d07', 1.2);
    // 門板
    poly([p(0.30, 0.45), p(0.70, 0.45), p(0.70, 1.0), p(0.30, 1.0)], '#3b2616', null);
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 1;
    for (const u of [0.385, 0.47, 0.555, 0.635]) {
      const q1 = p(u, 0.47), q2 = p(u, 1.0);
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,214,150,0.10)';
    for (const u of [0.365, 0.45, 0.535, 0.615]) {
      const q1 = p(u, 0.47), q2 = p(u, 0.98);
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
    }
    // 門環
    const ring = p(0.5, 0.70);
    ctx.strokeStyle = '#b28a4a';
    ctx.lineWidth = Math.max(1, 1.6 * z);
    ctx.beginPath(); ctx.arc(ring.x, ring.y, Math.max(1.5, 2.1 * z), 0, Math.PI * 2); ctx.stroke();

    // 門楣
    poly([p(0.24, 0.345), p(0.76, 0.345), p(0.76, 0.405), p(0.24, 0.405)], '#4c301a', '#1a0f08', 1);

    // 招牌
    const signCol = style === 2 ? '#26313a' : '#5a2218';
    const signEdge = style === 2 ? '#7f919d' : '#c3a05e';
    poly([p(0.315, 0.10), p(0.685, 0.10), p(0.685, 0.33), p(0.315, 0.33)], signCol, signEdge, Math.max(1, 1.4 * z));
    // 招牌上的抽象字跡
    ctx.fillStyle = signEdge;
    for (let gy = 0; gy < 2; gy++) {
      for (let gx = 0; gx < 2; gx++) {
        const gp = p(0.43 + gx * 0.14, 0.155 + gy * 0.085);
        ctx.fillRect(Math.round(gp.x - 1.5), Math.round(gp.y - 1), Math.max(2, 3 * z), Math.max(1, 1.4 * z));
      }
    }

    // 燈籠本體(吊在門楣兩側)
    for (const lu of [0.20, 0.80]) {
      const lp = p(lu, 0.46);
      const r = Math.max(2, 2.8 * z);
      ctx.strokeStyle = '#2a160b';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(lp.x, lp.y - 9 * z); ctx.lineTo(lp.x, lp.y - r); ctx.stroke();
      ctx.fillStyle = '#b8482a';
      ctx.beginPath(); ctx.ellipse(lp.x, lp.y, r, r * 1.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8b45e';
      ctx.fillRect(Math.round(lp.x - r * 0.6), Math.round(lp.y - r * 1.4), Math.max(2, r * 1.2), 1);
      ctx.fillRect(Math.round(lp.x - r * 0.6), Math.round(lp.y + r * 1.2), Math.max(2, r * 1.2), 1);
      ctx.fillStyle = 'rgba(255,238,170,0.55)';
      ctx.fillRect(Math.round(lp.x - 1), Math.round(lp.y - 2), 1, Math.max(2, r));
    }

    // 門前石階
    const st = th * 0.16;
    const s0 = p(0.27, 1.0), s1 = p(0.73, 1.0);
    poly([s0, s1, { x: s1.x, y: s1.y + st }, { x: s0.x, y: s0.y + st }], '#4a463d');
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.moveTo(s0.x, s0.y + 1); ctx.lineTo(s1.x, s1.y + 1); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,200,0.14)';
    ctx.beginPath(); ctx.moveTo(s0.x, s0.y + st); ctx.lineTo(s1.x, s1.y + st); ctx.stroke();

    // 店門口雜物:木桶或木箱(依樓層決定,增加市集感)
    const hh = hash2(b.x0, b.y0, 101);
    const side = hh < 0.5 ? 0.09 : 0.91;
    const bp = p(side, 1.0);
    const bw = 7 * z, bh = 9 * z;
    if (hh < 0.5) {
      // 木桶
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(bp.x + 1, bp.y + 2, bw * 0.7, 2.2 * z, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4b3218';
      ctx.beginPath(); ctx.ellipse(bp.x, bp.y - bh * 0.52, bw * 0.62, bh * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b4a26';
      ctx.beginPath(); ctx.ellipse(bp.x, bp.y - bh * 0.55, bw * 0.52, bh * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(24,16,8,0.75)';
      ctx.lineWidth = Math.max(1, 1.2 * z);
      for (const k of [-0.16, 0.24]) {
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y - bh * (0.55 + k), bw * 0.5, bh * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,220,160,0.10)';
      ctx.fillRect(Math.round(bp.x - bw * 0.2), Math.round(bp.y - bh * 0.72), Math.max(1, bw * 0.18), Math.round(bh * 0.3));
    } else {
      // 木箱
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(bp.x + 1, bp.y + 2, bw * 0.8, 2.2 * z, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a3d1e';
      ctx.fillRect(Math.round(bp.x - bw * 0.55), Math.round(bp.y - bh * 0.9), Math.round(bw * 1.1), Math.round(bh * 0.88));
      ctx.fillStyle = '#6f4d28';
      ctx.fillRect(Math.round(bp.x - bw * 0.55), Math.round(bp.y - bh * 0.9), Math.round(bw * 1.1), Math.max(1, bh * 0.16));
      ctx.strokeStyle = 'rgba(26,16,8,0.7)';
      ctx.lineWidth = Math.max(1, z);
      ctx.beginPath();
      ctx.moveTo(bp.x - bw * 0.55, bp.y - bh * 0.9);
      ctx.lineTo(bp.x + bw * 0.55, bp.y - bh * 0.04);
      ctx.moveTo(bp.x + bw * 0.55, bp.y - bh * 0.9);
      ctx.lineTo(bp.x - bw * 0.55, bp.y - bh * 0.04);
      ctx.stroke();
    }
  }

  function drawBuildingShadows() {
    const m = G.state.map;
    if (!m || m.theme !== 'town' || !m.objects) return;
    const b = visibleBounds();
    for (const bb of buildingClusters()) {
      if (bb.x1 < b.x0 - 2 || bb.x0 > b.x1 + 2 || bb.y1 < b.y0 - 2 || bb.y0 > b.y1 + 2) continue;
      const A = worldToScreen(bb.x0, bb.y0);
      const B = worldToScreen(bb.x1, bb.y0);
      const C = worldToScreen(bb.x1, bb.y1);
      const D = worldToScreen(bb.x0, bb.y1);
      const tw = TW(), th = TH();
      const N = { x: A.x, y: A.y - th / 2 };
      const E = { x: B.x + tw / 2, y: B.y };
      const S = { x: C.x, y: C.y + th / 2 };
      const W = { x: D.x - tw / 2, y: D.y };
      const draw = (ox, oy, alpha) => {
        ctx.fillStyle = `rgba(0,0,0,${alpha})`;
        ctx.beginPath();
        ctx.moveTo(N.x + ox, N.y + oy);
        ctx.lineTo(E.x + ox, E.y + oy);
        ctx.lineTo(S.x + ox, S.y + oy);
        ctx.lineTo(W.x + ox, W.y + oy);
        ctx.closePath();
        ctx.fill();
      };
      draw(9 * (zoom / 2), 5 * (zoom / 2), 0.16);
      draw(4 * (zoom / 2), 2.5 * (zoom / 2), 0.16);
    }
  }

  // ---------- 樹/石/柱 精靈 ----------
  const propCache = new Map();
  function propSprite(kind, variant) {
    const key = kind + ':' + variant + ':' + zoom;
    if (propCache.has(key)) return propCache.get(key);
    const sc = zoom / 2;
    let W = 76, H = 116;
    if (kind === 'bush') { W = 56; H = 48; }
    if (kind === 'rock') { W = 52; H = 40; }
    const { c, x } = makeCanvas(W * sc, H * sc);
    x.imageSmoothingEnabled = false;
    x.scale(sc, sc);
    const cx = W / 2, base = H - 4;
    const rng = mulberry(hash2(variant, kind.length, 3) * 1e9);
    if (kind === 'pine') {
      const lean = (rng() - 0.5) * 4;
      // 樹幹
      x.fillStyle = '#2a1c10'; x.fillRect(cx - 3 + lean * 0.3, base - 36, 6, 36);
      x.fillStyle = '#3a2818'; x.fillRect(cx - 2 + lean * 0.3, base - 35, 2, 30);
      // 三層樹冠
      const tiers = [
        { y: 4, w: 20, h: 30 },
        { y: 22, w: 28, h: 30 },
        { y: 40, w: 34, h: 30 },
      ];
      for (const t of tiers) {
        x.fillStyle = '#2e4424';
        x.beginPath();
        x.moveTo(cx + lean, t.y);
        x.lineTo(cx + lean - t.w, t.y + t.h);
        x.lineTo(cx + lean + t.w, t.y + t.h);
        x.closePath();
        x.fill();
        x.fillStyle = '#3c562c';
        x.beginPath();
        x.moveTo(cx + lean, t.y + 4);
        x.lineTo(cx + lean - t.w + 6, t.y + t.h - 2);
        x.lineTo(cx + lean + t.w - 6, t.y + t.h - 2);
        x.closePath();
        x.fill();
        x.fillStyle = '#4e6c36';
        x.beginPath();
        x.moveTo(cx + lean - 2, t.y + 6);
        x.lineTo(cx + lean - 10, t.y + t.h - 4);
        x.lineTo(cx + lean + 2, t.y + t.h - 4);
        x.closePath();
        x.fill();
      }
      // 暗色描邊
      x.fillStyle = 'rgba(0,0,0,0.22)';
      x.fillRect(cx - 1, base - 38, 2, 4);
    } else if (kind === 'leaf') {
      const lean = (rng() - 0.5) * 4;
      x.fillStyle = '#2a1c10'; x.fillRect(cx - 3 + lean, base - 34, 6, 34);
      x.fillStyle = '#3a2818'; x.fillRect(cx - 2 + lean, base - 33, 2, 26);
      const blobs = [
        [cx + lean - 10, base - 50, 18, 14],
        [cx + lean + 10, base - 52, 20, 15],
        [cx + lean, base - 66, 22, 18],
        [cx + lean - 4, base - 44, 22, 15],
      ];
      for (const [bx, by, bw, bh] of blobs) {
        x.fillStyle = '#33481f';
        x.beginPath(); x.ellipse(bx, by, bw, bh, 0, 0, Math.PI * 2); x.fill();
      }
      for (const [bx, by, bw, bh] of blobs) {
        x.fillStyle = '#45622a';
        x.beginPath(); x.ellipse(bx, by - 2, bw - 3, bh - 3, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#587a34';
        x.beginPath(); x.ellipse(bx - 3, by - 5, bw * 0.45, bh * 0.4, 0, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = 'rgba(0,0,0,0.28)';
      x.fillRect(cx - 2 + lean, base - 30, 1, 22);
    } else if (kind === 'dead') {
      x.strokeStyle = '#4a3c2c';
      x.lineWidth = 4;
      x.beginPath(); x.moveTo(cx, base); x.lineTo(cx - 1, base - 52); x.stroke();
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx - 1, base - 30); x.lineTo(cx - 16, base - 44); x.stroke();
      x.beginPath(); x.moveTo(cx - 1, base - 38); x.lineTo(cx + 13, base - 54); x.stroke();
      x.beginPath(); x.moveTo(cx - 1, base - 46); x.lineTo(cx - 10, base - 60); x.stroke();
      x.strokeStyle = '#2a2014';
      x.lineWidth = 1;
      x.beginPath(); x.moveTo(cx + 1, base); x.lineTo(cx, base - 52); x.stroke();
    } else if (kind === 'bush') {
      x.fillStyle = '#243418';
      x.beginPath(); x.ellipse(cx, base - 10, 20, 12, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#2e4220';
      x.beginPath(); x.ellipse(cx - 7, base - 14, 11, 9, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(cx + 7, base - 15, 12, 10, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#3a5028';
      x.beginPath(); x.ellipse(cx - 6, base - 17, 6, 4, 0, 0, Math.PI * 2); x.fill();
    } else if (kind === 'rock') {
      x.fillStyle = '#4a4640';
      x.beginPath();
      x.moveTo(cx - 20, base); x.lineTo(cx - 14, base - 20);
      x.lineTo(cx - 2, base - 28); x.lineTo(cx + 12, base - 22);
      x.lineTo(cx + 20, base); x.closePath(); x.fill();
      x.fillStyle = '#5c5850';
      x.beginPath();
      x.moveTo(cx - 13, base - 3); x.lineTo(cx - 9, base - 18);
      x.lineTo(cx - 1, base - 24); x.lineTo(cx + 3, base - 16);
      x.lineTo(cx + 5, base - 4); x.closePath(); x.fill();
      x.fillStyle = '#3a3630';
      x.fillRect(cx + 4, base - 12, 8, 4);
    }
    propCache.set(key, c);
    return c;
  }

  function drawProp(pos, kind, tx, ty) {
    const variant = Math.floor(hash2(tx, ty, 5) * 1000);
    const spr = propSprite(kind, variant);
    const sc = zoom / 2;
    const baseY = pos.y + TH() * 0.18;
    // 影子
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(pos.x, baseY, 16 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(spr, Math.round(pos.x - spr.width / 2), Math.round(baseY - spr.height + 4 * sc));
  }

  // 街燈:木柱 + 暖黃燈籠
  function drawLamp(pos, tx, ty) {
    const z = zoom / 2;
    const base = pos.y + TH() * 0.14;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(pos.x + 1, base + 1, 9 * z, 3 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    // 柱
    ctx.fillStyle = '#2c2117';
    ctx.fillRect(Math.round(pos.x - 1.5 * z), Math.round(base - 54 * z), Math.max(2, 3 * z), Math.round(54 * z));
    ctx.fillStyle = '#4a3620';
    ctx.fillRect(Math.round(pos.x - 1.5 * z), Math.round(base - 53 * z), Math.max(1, z), Math.round(52 * z));
    // 燈籠架
    ctx.strokeStyle = '#2c2117';
    ctx.lineWidth = Math.max(1.5, 2 * z);
    ctx.beginPath();
    ctx.moveTo(pos.x, base - 52 * z);
    ctx.lineTo(pos.x + 9 * z, base - 58 * z);
    ctx.stroke();
    // 暖光
    const lx = pos.x + 9 * z, ly = base - 50 * z;
    const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 20 * z);
    g.addColorStop(0, 'rgba(255,196,96,0.40)');
    g.addColorStop(1, 'rgba(255,160,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lx, ly, 20 * z, 0, Math.PI * 2); ctx.fill();
    // 燈籠
    ctx.fillStyle = '#1e140c';
    ctx.fillRect(Math.round(lx - 4 * z), Math.round(ly - 7 * z), Math.max(3, 8 * z), Math.max(5, 10 * z));
    ctx.fillStyle = '#e0a84c';
    ctx.fillRect(Math.round(lx - 3 * z), Math.round(ly - 6 * z), Math.max(2, 6 * z), Math.max(4, 8 * z));
    ctx.fillStyle = '#fff0b0';
    ctx.fillRect(Math.round(lx - 1.5 * z), Math.round(ly - 4 * z), Math.max(1, 3 * z), Math.max(2, 4 * z));
    ctx.fillStyle = '#2c2117';
    ctx.fillRect(Math.round(lx - 4 * z), Math.round(ly - 8 * z), Math.max(3, 8 * z), Math.max(1, 1.5 * z));
  }

  // 廣場守護石像
  function drawStatue(pos) {
    const z = (zoom / 2) * 1.28;
    const base = pos.y + TH() * 0.12;
    const cx = pos.x;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, base + 2, 36 * z, 10 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    const dia = (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x, y + h / 2); ctx.lineTo(x - w / 2, y);
      ctx.closePath(); ctx.fill();
    };
    const block = (x, topY, w, h, bodyH, topCol, leftCol, rightCol) => {
      const tw2 = w / 2, th2 = h / 2;
      // 左面
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(x - tw2, topY); ctx.lineTo(x, topY + th2);
      ctx.lineTo(x, topY + th2 + bodyH); ctx.lineTo(x - tw2, topY + bodyH);
      ctx.closePath(); ctx.fill();
      // 右面
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(x, topY + th2); ctx.lineTo(x + tw2, topY);
      ctx.lineTo(x + tw2, topY + bodyH); ctx.lineTo(x, topY + th2 + bodyH);
      ctx.closePath(); ctx.fill();
      // 頂面
      dia(x, topY, w, h, topCol);
    };
    // 三層基座
    block(cx, base - 6 * z, 58 * z, 29 * z, 10 * z, '#4b4941', '#2b2a24', '#37362e');
    block(cx, base - 17 * z, 46 * z, 23 * z, 11 * z, '#575449', '#32302a', '#403e35');
    block(cx, base - 29 * z, 33 * z, 16 * z, 13 * z, '#615c4f', '#3a372f', '#4a463b');
    // 基座銘文
    ctx.fillStyle = 'rgba(196,160,86,0.75)';
    ctx.fillRect(Math.round(cx + 5 * z), Math.round(base - 22 * z), Math.max(3, 9 * z), Math.max(1, 1.4 * z));
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(Math.round(cx + (6 + i * 3) * z), Math.round(base - 20 * z), Math.max(1, 1.2 * z), Math.max(2, 3 * z));
    }
    // 石像本體
    const feet = base - 40 * z;
    // 斗篷
    ctx.fillStyle = '#262a23';
    ctx.beginPath();
    ctx.moveTo(cx - 15 * z, feet - 66 * z);
    ctx.lineTo(cx + 15 * z, feet - 66 * z);
    ctx.lineTo(cx + 20 * z, feet - 27 * z);
    ctx.lineTo(cx + 10 * z, feet - 31 * z);
    ctx.lineTo(cx - 20 * z, feet - 27 * z);
    ctx.closePath(); ctx.fill();
    // 腿/裙甲
    ctx.fillStyle = '#3f443a';
    ctx.fillRect(Math.round(cx - 9 * z), Math.round(feet - 30 * z), Math.max(4, 8 * z), Math.round(30 * z));
    ctx.fillRect(Math.round(cx + 1 * z), Math.round(feet - 30 * z), Math.max(4, 8 * z), Math.round(30 * z));
    ctx.fillStyle = '#505647';
    ctx.fillRect(Math.round(cx - 10 * z), Math.round(feet - 32 * z), Math.max(4, 20 * z), Math.max(2, 3 * z));
    // 胸甲
    ctx.fillStyle = '#535b4c';
    ctx.beginPath();
    ctx.moveTo(cx - 12 * z, feet - 67 * z);
    ctx.lineTo(cx + 12 * z, feet - 67 * z);
    ctx.lineTo(cx + 10 * z, feet - 39 * z);
    ctx.lineTo(cx - 10 * z, feet - 39 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.11)';
    ctx.fillRect(Math.round(cx - 10 * z), Math.round(feet - 65 * z), Math.max(3, 8 * z), Math.round(19 * z));
    ctx.strokeStyle = 'rgba(196,160,86,0.45)';
    ctx.lineWidth = Math.max(1, 1.2 * z);
    ctx.beginPath(); ctx.moveTo(cx - 9 * z, feet - 44 * z); ctx.lineTo(cx + 9 * z, feet - 44 * z); ctx.stroke();
    // 肩甲
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#3f453a';
      ctx.beginPath();
      ctx.ellipse(cx + s * 13 * z, feet - 67 * z, 7 * z, 5 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#62695a';
      ctx.beginPath();
      ctx.ellipse(cx + s * 13 * z, feet - 68 * z, 4.5 * z, 2.8 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 盾牌(左手)
    ctx.fillStyle = '#2b2f27';
    ctx.beginPath();
    ctx.ellipse(cx - 16 * z, feet - 48 * z, 10 * z, 12 * z, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,82,0.55)';
    ctx.lineWidth = Math.max(1, 1.4 * z);
    ctx.beginPath();
    ctx.ellipse(cx - 16 * z, feet - 48 * z, 7.5 * z, 9.5 * z, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6d715f';
    ctx.beginPath();
    ctx.ellipse(cx - 16 * z, feet - 48 * z, 2.6 * z, 3 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    // 頭盔與盔纓
    ctx.fillStyle = '#4d5347';
    ctx.fillRect(Math.round(cx - 6 * z), Math.round(feet - 80 * z), Math.max(4, 12 * z), Math.round(11 * z));
    ctx.fillStyle = '#3b3f38';
    ctx.fillRect(Math.round(cx - 7 * z), Math.round(feet - 82 * z), Math.max(4, 14 * z), Math.max(2, 3 * z));
    ctx.fillStyle = '#8b907e';
    ctx.fillRect(Math.round(cx - 3 * z), Math.round(feet - 77 * z), Math.max(2, 6 * z), Math.max(1, 1.6 * z));
    ctx.fillStyle = '#5e6351';
    ctx.beginPath();
    ctx.moveTo(cx, feet - 82 * z);
    ctx.lineTo(cx - 3 * z, feet - 92 * z);
    ctx.lineTo(cx + 2 * z, feet - 88 * z);
    ctx.lineTo(cx + 4 * z, feet - 94 * z);
    ctx.lineTo(cx + 3 * z, feet - 82 * z);
    ctx.closePath(); ctx.fill();
    // 長槍(右手)
    ctx.strokeStyle = '#343830';
    ctx.lineWidth = Math.max(2, 2.6 * z);
    ctx.beginPath();
    ctx.moveTo(cx + 19 * z, feet + 2 * z);
    ctx.lineTo(cx + 19 * z, feet - 100 * z);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(196,160,86,0.5)';
    ctx.lineWidth = Math.max(1, 1.1 * z);
    ctx.beginPath();
    ctx.moveTo(cx + 20 * z, feet - 2 * z);
    ctx.lineTo(cx + 20 * z, feet - 92 * z);
    ctx.stroke();
    ctx.fillStyle = '#8a907b';
    ctx.beginPath();
    ctx.moveTo(cx + 19 * z, feet - 112 * z);
    ctx.lineTo(cx + 13 * z, feet - 95 * z);
    ctx.lineTo(cx + 25 * z, feet - 95 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(196,160,86,0.65)';
    ctx.beginPath();
    ctx.moveTo(cx + 19 * z, feet - 112 * z);
    ctx.lineTo(cx + 17 * z, feet - 98 * z);
    ctx.lineTo(cx + 21 * z, feet - 98 * z);
    ctx.closePath(); ctx.fill();
    // 槍纓
    ctx.fillStyle = 'rgba(128,42,30,0.85)';
    ctx.beginPath();
    ctx.ellipse(cx + 19 * z, feet - 92 * z, 3.5 * z, 6 * z, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // 青苔與風化
    ctx.fillStyle = 'rgba(78,96,58,0.5)';
    ctx.fillRect(Math.round(cx - 24 * z), Math.round(base - 10 * z), Math.max(2, 7 * z), Math.max(1, 2 * z));
    ctx.fillRect(Math.round(cx + 12 * z), Math.round(feet - 20 * z), Math.max(2, 5 * z), Math.max(1, 3 * z));
    ctx.fillStyle = 'rgba(255,244,210,0.10)';
    ctx.fillRect(Math.round(cx - 5 * z), Math.round(feet - 76 * z), Math.max(1, 2 * z), Math.round(30 * z));
    // 火盆映在石像右緣的暖光
    ctx.fillStyle = 'rgba(255,176,92,0.14)';
    ctx.fillRect(Math.round(cx + 10 * z), Math.round(feet - 66 * z), Math.max(1, 1.6 * z), Math.round(28 * z));

    // 基座兩側火盆
    const tt = performance.now() / 1000;
    for (const s of [-1, 1]) {
      const bx = cx + s * 40 * z;
      const by = base - 4 * z;
      // 石柱
      ctx.fillStyle = '#34332c';
      ctx.fillRect(Math.round(bx - 4 * z), Math.round(by - 16 * z), Math.max(4, 8 * z), Math.round(16 * z));
      ctx.fillStyle = '#4c4a3f';
      ctx.fillRect(Math.round(bx - 5 * z), Math.round(by - 18 * z), Math.max(5, 10 * z), Math.max(2, 3 * z));
      // 火盆
      ctx.fillStyle = '#3a3428';
      ctx.beginPath();
      ctx.ellipse(bx, by - 19 * z, 6 * z, 2.6 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5a2a';
      ctx.beginPath();
      ctx.ellipse(bx, by - 19.5 * z, 4.6 * z, 1.7 * z, 0, 0, Math.PI * 2);
      ctx.fill();
      // 火光
      const fl = 0.82 + Math.sin(tt * 7 + s * 2.1) * 0.18;
      const glow = ctx.createRadialGradient(bx, by - 24 * z, 1, bx, by - 24 * z, 22 * z);
      glow.addColorStop(0, `rgba(255,170,70,${0.34 * fl})`);
      glow.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(bx, by - 24 * z, 22 * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,120,38,${0.85 * fl})`;
      ctx.beginPath();
      ctx.ellipse(bx, by - 24 * z, 3.4 * z, (5 + Math.sin(tt * 9 + s) * 1.4) * z, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,224,130,${0.9 * fl})`;
      ctx.beginPath();
      ctx.ellipse(bx, by - 23 * z, 1.8 * z, (2.8 + Math.cos(tt * 11 + s) * 0.8) * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- 物件 ----------
  function objectKind(theme, idx) {
    if (theme === 'town') {
      if (idx >= 71 && idx <= 73) return 'lamp';
      if (idx === 74) return 'statue';
      if (idx >= 66) return 'wall';
      if (idx >= 48 && idx <= 62) return 'building';
      if (idx >= 43 && idx <= 47) return 'rock';
      if (idx >= 38 && idx <= 42) return 'bush';
      if (idx >= 26 && idx <= 37) return 'tree';
    } else if (theme === 'grass') {
      if (idx >= 43 && idx <= 47) return 'rock';
      if (idx >= 38 && idx <= 42) return 'bush';
      if (idx >= 26 && idx <= 37) return 'tree';
    } else if (theme === 'castle') {
      if (idx >= 2 && idx <= 8) return 'wall';
      if (idx >= 9) return 'statue';
    } else if (theme === 'temple') {
      if (idx >= 7) return 'pillar';
    }
    return 'prop';
  }

  function drawObjectTile(tx, ty, idx) {
    const m = G.state.map;
    const pos = worldToScreen(tx, ty);
    const kind = objectKind(m.theme, idx);
    const h = hash2(tx, ty, 19);
    if (kind === 'tree') {
      drawProp(pos, h < 0.25 ? 'dead' : h < 0.62 ? 'pine' : 'leaf', tx, ty);
    } else if (kind === 'bush') {
      drawProp(pos, 'bush', tx, ty);
    } else if (kind === 'lamp') {
      drawLamp(pos, tx, ty);
    } else if (kind === 'statue') {
      if (m.theme === 'town') drawStatue(pos);
      else drawProp(pos, 'rock', tx, ty);
    } else if (kind === 'rock') {
      drawProp(pos, 'rock', tx, ty);
    } else if (kind === 'wall') {
      drawBlock(pos, tx, ty, m, {
        height: 2.75,
        top: '#4e4a42',
        sideSW: '#2f2c26',
        sideSE: '#3a3630',
        edge: 'rgba(220,210,180,0.26)',
        courseColor: 'rgba(0,0,0,0.36)',
        jointColor: 'rgba(0,0,0,0.26)',
        topPattern: 'stone',
        courses: 8,
      });
      // 城垛:沿外牆每格交替
      const tw = TW(), th = TH();
      const southOpen = !isStructure(m.theme, tx, ty + 1, m);
      const eastOpen = !isStructure(m.theme, tx + 1, ty, m);
      if ((southOpen || eastOpen) && hash2(tx, ty, 23) < 0.7) {
        const cx = pos.x, cy = pos.y - 2.75 * th - th * 0.3;
        const mw = Math.max(5, tw * 0.13), mh = Math.max(7, th * 0.34);
        ctx.fillStyle = '#2a2722';
        ctx.fillRect(Math.round(cx - mw / 2 + 1), Math.round(cy + 2), Math.round(mw), Math.round(mh));
        ctx.fillStyle = '#555048';
        ctx.fillRect(Math.round(cx - mw / 2), Math.round(cy), Math.round(mw), Math.round(mh));
        ctx.fillStyle = '#6a6458';
        ctx.fillRect(Math.round(cx - mw / 2), Math.round(cy), Math.round(mw), 2);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(Math.round(cx - mw / 2), Math.round(cy), Math.max(1, tw * 0.025), Math.round(mh));
      }
    } else if (kind === 'building') {
      const st = buildingStyle(idx);
      const wall = ROOF_WALL[st] || ROOF_WALL[0];
      const doorB = bldCache && bldCache.doors && bldCache.doors.get(tx + ',' + ty);
      drawBlock(pos, tx, ty, m, {
        height: buildingHeight(st),
        top: '#332a20',
        sideSW: wall.sw,
        sideSE: wall.se,
        plaster: true,
        timber: wall.timber,
        base: wall.base,
        edge: 'rgba(255,240,200,0.16)',
        window: !doorB,
        courses: 3,
        topPattern: 'none',
      });
      if (doorB) paintBuildingFront(pos, tx, ty, st, doorB);
    } else if (kind === 'pillar') {
      drawBlock(pos, tx, ty, m, {
        height: 3.1,
        top: '#8a7a5a',
        sideSW: '#4a4034',
        sideSE: '#5a4e40',
        edge: 'rgba(255,235,180,0.4)',
        pattern: 'rgba(0,0,0,0.2)',
        ridges: 2,
        seams: 2,
      });
    } else if (kind === 'statue') {
      drawProp(pos, 'rock', tx, ty);
    }
  }

  function drawCaveWall(tx, ty) {
    const m = G.state.map;
    const pos = worldToScreen(tx, ty);
    drawBlock(pos, tx, ty, m, {
      height: 2.0,
      top: m.theme === 'temple' ? '#4a3c28' : '#2a241c',
      sideSW: m.theme === 'temple' ? '#2e2416' : '#14100c',
      sideSE: m.theme === 'temple' ? '#382c1c' : '#1c1812',
      edge: m.theme === 'temple' ? 'rgba(220,190,120,0.25)' : 'rgba(150,130,100,0.18)',
      pattern: 'rgba(0,0,0,0.35)',
      seams: 3,
    });
  }

  // ---------- 角色 ----------
  function entScale(e) {
    if (typeof e.sprite === 'string' && e.sprite.startsWith('gen_')) {
      // 怪物 w = 48 × 伺服器縮放;玩家/NPC 固定人形大小
      if (e.kind === 'monster') return Math.max(0.68, (e.w || 48) / 48);
      return 1;
    }
    return 1;
  }

  function entityMetrics(e) {
    const pos = worldToScreen(e.x, e.y);
    if (typeof e.sprite === 'string' && e.sprite.startsWith('gen_')) {
      const s = (zoom / 2) * entScale(e);
      const dw = GEN.FW * s, dh = GEN.FH * s;
      return { pos, dw, dh, topY: pos.y - dh + 4 * s, footY: pos.y, s };
    }
    const dw = (e.w || 16) * zoom / 2;
    const dh = (e.h || 16) * zoom / 2;
    return { pos, dw, dh, topY: pos.y - dh * 0.8, footY: pos.y, s: zoom / 2 };
  }

  // 世界 8 方向 → 四向素材(斜角鏡頭下:北=背面,東北/東=右側,東南/南=正面,西南/西=左側,西北=背面)
  const DIR_ROW = [1, 2, 2, 0, 0, 3, 3, 1];

  function drawGenEntity(e, t, attackUntil) {
    const sheet = GEN.get(e.sprite);
    if (!sheet) return;
    const { pos, dw, dh, s } = entityMetrics(e);
    const dir = ((e.dir | 0) % 8 + 8) % 8;
    const row = DIR_ROW[dir];
    let frame = 0;
    if (e.moving) frame = Math.floor(t / 145) % GEN.FRAMES;
    // 攻擊:朝世界方向在屏幕上正確前刺
    let lx = 0, ly = 0;
    if (attackUntil && t < attackUntil) {
      const k = 1 - (attackUntil - t) / 450;
      const lunge = Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 9 * (zoom / 2);
      const vec = [[0, -1], [0.7071, -0.7071], [1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071]][dir];
      lx = (vec[0] - vec[1]) * lunge;
      ly = (vec[0] + vec[1]) * lunge * 0.5;
    }
    const dx = Math.round(pos.x - dw / 2 + lx);
    const dy = Math.round(pos.y - dh + 4 * s + ly);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, frame * GEN.FW, row * GEN.FH, GEN.FW, GEN.FH, dx, dy, Math.round(dw), Math.round(dh));
  }

  function drawShadows() {
    for (const e of G.state.entities.values()) {
      if (e.kind !== 'player' && e.kind !== 'monster' && e.kind !== 'npc') continue;
      const { pos, dw } = entityMetrics(e);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      ctx.ellipse(pos.x + 1, pos.y + 2, dw * 0.34, TH() * 0.20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(pos.x + 1, pos.y + 2, dw * 0.24, TH() * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      if (e.boss) {
        const pulse = 0.65 + Math.sin(performance.now() / 260) * 0.2;
        ctx.strokeStyle = `rgba(255,70,40,${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 2, dw * 0.55, TH() * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawEntityUI(e, labels) {
    if (e.kind !== 'player' && e.kind !== 'monster' && e.kind !== 'npc') return;
    const { pos, dw, dh, topY } = entityMetrics(e);
    const showHp = e.hp !== undefined && e.maxHp && e.hp < e.maxHp - 0.5;
    let name = '';
    if (e.kind === 'player' && e.name) name = e.name;
    else if (e.kind === 'monster' && e.name && e.boss) name = I18N.t(e.name) || e.name;
    else if (e.kind === 'npc' && e.name) name = e.name;
    if (!name && !showHp) return;

    ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    let baseY = topY - (showHp ? 12 : 4);
    for (const l of labels) {
      if (Math.abs(l.x - pos.x) < 70 && Math.abs(l.y - baseY) < 12) baseY = l.y - 13;
    }
    labels.push({ x: pos.x, y: baseY });
    let color = '#f0e8d8';
    if (e.kind === 'player' && e.pk > 0) color = '#ff5040';
    else if (e.boss) color = '#ffcc33';
    else if (e.kind === 'npc') color = '#9ad8ff';
    if (name) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.strokeText(name, pos.x, baseY);
      ctx.fillStyle = color;
      ctx.fillText(name, pos.x, baseY);
    }
    if (showHp) {
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      const bw = Math.max(dw * 0.7, 30 * zoom);
      const by = baseY + 4;
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(pos.x - bw / 2 - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = pct > 0.5 ? '#4ad94a' : pct > 0.25 ? '#ffb52e' : '#ff4030';
      ctx.fillRect(pos.x - bw / 2, by, bw * pct, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(pos.x - bw / 2, by, bw * pct, 1);
    }
  }

  // ---------- 地面物品 ----------
  const QUALITY_COLORS = { 0: '#e8e0d0', 1: '#6ad0ff', 2: '#6ad0ff', 3: '#d06aff', 4: '#ffcc33' };
  function drawGroundItem(e, t) {
    const def = ATLAS.SPRITES[ATLAS.ITEM_ICONS[e.sprite] || e.sprite];
    const pos = worldToScreen(e.x, e.y);
    const q = e.q || 0;
    const col = QUALITY_COLORS[q] || '#e8e0d0';
    // 光柱
    if (q >= 3) {
      const g = ctx.createLinearGradient(pos.x, pos.y - 70 * zoom / 2, pos.x, pos.y);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.55, col + '44');
      g.addColorStop(1, col + '00');
      ctx.fillStyle = g;
      ctx.fillRect(pos.x - 7 * zoom / 2, pos.y - 70 * zoom / 2, 14 * zoom / 2, 70 * zoom / 2);
    }
    const bob = Math.sin(t / 280 + e.x * 2.1) * 2;
    if (def) {
      const sheet = sheetImgs[def.sheet];
      if (sheet) {
        const cfg = ATLAS.SHEETS[def.sheet];
        const s = cfg.tile + cfg.gap;
        const size = 14 * zoom / 2;
        ctx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile,
          Math.round(pos.x - size / 2), Math.round(pos.y - size + bob - 2), size, size);
      }
    }
    if (e.name) {
      ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.strokeText(e.name, pos.x, pos.y + 13 * zoom / 2);
      ctx.fillStyle = col;
      ctx.fillText(e.name, pos.x, pos.y + 13 * zoom / 2);
    }
  }

  function drawFire(e, t) {
    const pos = worldToScreen(e.x, e.y);
    const r = (7 + Math.sin(t / 80 + e.x) * 2) * zoom / 2;
    const g = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, r);
    g.addColorStop(0, 'rgba(255,240,150,0.95)');
    g.addColorStop(0.55, 'rgba(255,120,40,0.8)');
    g.addColorStop(1, 'rgba(200,40,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- 世界排序繪製 ----------
  function drawWorld(t) {
    const m = G.state.map;
    if (!m) return;
    const b = visibleBounds();
    const drawables = [];
    for (let ty = b.y0; ty <= b.y1; ty++) {
      for (let tx = b.x0; tx <= b.x1; tx++) {
        const i = ty * m.w + tx;
        const o = m.objects ? m.objects[i] : 0;
        if (o > 0) {
          drawables.push({ d: tx + ty, kind: 'obj', tx, ty, idx: o });
        } else if (isCaveTheme(m.theme) && m.blocked && m.blocked[i] && wallVisible(tx, ty, m)) {
          drawables.push({ d: tx + ty, kind: 'cavewall', tx, ty });
        }
      }
    }
    // 整棟建築的斜屋頂,依最南角排序
    for (const bb of buildingClusters()) {
      if (bb.x1 < b.x0 - 3 || bb.x0 > b.x1 + 3 || bb.y1 < b.y0 - 3 || bb.y0 > b.y1 + 3) continue;
      drawables.push({ d: bb.x1 + bb.y1 + 1.1, kind: 'roof', bb });
    }
    for (const e of G.state.entities.values()) {
      if (e.kind === 'fire') drawables.push({ d: e.x + e.y, kind: 'fire', e });
      else if (e.kind === 'item') drawables.push({ d: e.x + e.y, kind: 'item', e });
      else drawables.push({ d: e.x + e.y, kind: 'entity', e });
    }
    drawables.sort((a, b) => a.d - b.d || (a.kind === 'entity' ? 1 : 0) - (b.kind === 'entity' ? 1 : 0));
    const labels = [];
    for (const d of drawables) {
      if (d.kind === 'obj') drawObjectTile(d.tx, d.ty, d.idx);
      else if (d.kind === 'roof') drawBuildingRoof(d.bb);
      else if (d.kind === 'cavewall') drawCaveWall(d.tx, d.ty);
      else if (d.kind === 'fire') drawFire(d.e, t);
      else if (d.kind === 'item') drawGroundItem(d.e, t);
      else {
        const e = d.e;
        const attackUntil = G.state.attackAnims.get(e.id) || 0;
        drawGenEntity(e, t, attackUntil);
        drawEntityUI(e, labels);
      }
    }
  }

  function wallVisible(tx, ty, m) {
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (ox === 0 && oy === 0) continue;
        const x = tx + ox, y = ty + oy;
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
        if (!m.blocked[y * m.w + x]) return true;
      }
    }
    return false;
  }

  // ---------- 地面提示 ----------
  function drawPortalHints(t) {
    for (const p of G.state.portalList) {
      const pos = worldToScreen(p.fromX + 0.5, p.fromY + 0.5);
      const pulse = (7 + Math.sin(t / 220 + p.fromX) * 2) * zoom / 2;
      const g = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, pulse * 1.8);
      g.addColorStop(0, 'rgba(140,220,255,0.55)');
      g.addColorStop(1, 'rgba(60,140,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, pulse * 1.7, pulse * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(220,245,255,0.9)';
      ctx.fillText(I18N.t(p.toMap) || p.toMap, pos.x, pos.y - 14 * zoom / 2);
    }
  }

  function drawOreNodes(t) {
    const m = G.state.map;
    if (!m || m.theme !== 'mine') return;
    for (const node of G.state.oreNodes) {
      const pos = worldToScreen(node.x, node.y);
      const g = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 9 * zoom / 2);
      g.addColorStop(0, node.ready ? 'rgba(255,220,100,0.9)' : 'rgba(140,130,110,0.6)');
      g.addColorStop(1, 'rgba(255,180,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 4 * zoom, 8 * zoom / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- 技能特效 ----------
  function drawEffects(t) {
    const now2 = Date.now();
    G.state.effects = G.state.effects.filter(fx => now2 < fx.until);
    for (const fx of G.state.effects) {
      const dur = fx.type === 'death' ? 900 : 450;
      const age = now2 - (fx.until - dur);
      const k = Math.max(0, Math.min(1, 1 - age / dur));
      if (k <= 0) continue;
      const pos = worldToScreen(fx.x, fx.y);
      const z = zoom / 2;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      if (fx.type === 'attack') {
        ctx.strokeStyle = 'rgba(255,250,230,0.9)';
        ctx.lineWidth = 2.5 * z * k + 1;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - 24 * z, (16 + (1 - k) * 12) * z, -Math.PI * 0.15, Math.PI * 0.75);
        ctx.stroke();
      } else if (fx.type === 'hit') {
        const r = (8 + (1 - k) * 16) * z;
        const g = ctx.createRadialGradient(pos.x, pos.y - 22 * z, 1, pos.x, pos.y - 22 * z, r);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.4, 'rgba(255,210,120,0.65)');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 22 * z, r, 0, Math.PI * 2); ctx.fill();
        // 火星
        ctx.fillStyle = 'rgba(255,230,170,0.9)';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + fx.x;
          ctx.fillRect(pos.x + Math.cos(a) * r * 0.9, pos.y - 22 * z + Math.sin(a) * r * 0.7, 2, 2);
        }
      } else if (fx.type === 'magic') {
        const r = (24 + (1 - k) * 40) * z;
        const g = ctx.createRadialGradient(pos.x, pos.y - 20 * z, 1, pos.x, pos.y - 20 * z, r);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.25, 'rgba(200,230,255,0.85)');
        g.addColorStop(0.6, 'rgba(90,150,255,0.35)');
        g.addColorStop(1, 'rgba(40,80,220,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 20 * z, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(220,240,255,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 20 * z, r * 0.9, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.type === 'aoe') {
        ctx.strokeStyle = 'rgba(255,150,50,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, (20 + (1 - k) * 60) * z, (10 + (1 - k) * 30) * z, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,120,30,0.18)';
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, (20 + (1 - k) * 60) * z, (10 + (1 - k) * 30) * z, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.type === 'death') {
        const g = ctx.createRadialGradient(pos.x, pos.y - 12 * z, 1, pos.x, pos.y - 12 * z, (10 + k * 18) * z);
        g.addColorStop(0, `rgba(230,220,200,${k * 0.6})`);
        g.addColorStop(1, 'rgba(120,110,100,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pos.x, pos.y - 12 * z, (10 + k * 18) * z, 0, Math.PI * 2); ctx.fill();
      } else if (fx.type === 'levelup') {
        const g = ctx.createLinearGradient(pos.x, pos.y - 100 * z, pos.x, pos.y);
        g.addColorStop(0, 'rgba(255,230,120,0)');
        g.addColorStop(0.6, `rgba(255,220,90,${0.45 * k})`);
        g.addColorStop(1, 'rgba(255,180,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(pos.x - 18 * z, pos.y - 100 * z, 36 * z, 100 * z);
        ctx.strokeStyle = `rgba(255,230,140,${k})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, (10 + (1 - k) * 26) * z, (5 + (1 - k) * 13) * z, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.type === 'summon') {
        ctx.strokeStyle = `rgba(180,120,255,${k})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, (12 + (1 - k) * 20) * z, (6 + (1 - k) * 10) * z, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(150,90,255,${0.25 * k})`;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, (12 + (1 - k) * 20) * z, (6 + (1 - k) * 10) * z, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.type === 'teleport') {
        ctx.strokeStyle = `rgba(120,200,255,${k})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(pos.x, pos.y - i * 8 * z, (8 + i * 6) * z * k, (4 + i * 3) * z * k, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (fx.type === 'miss') {
        ctx.font = `bold ${12 * z}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(200,200,200,0.9)';
        ctx.fillText('MISS', pos.x, pos.y - 30 * z - (1 - k) * 10 * z);
      }
      ctx.restore();
    }
    // 傷害數字
    for (const d of G.state.dmgNums) {
      const age = Date.now() - (d.until - 900);
      const k = 1 - age / 900;
      const pos = worldToScreen(d.x, d.y);
      const px = pos.x + (d.dx || 0);
      const rise = Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 24 * zoom;
      const scale = 1 + (k < 0.15 ? (0.15 - k) * 3 : 0);
      const py = pos.y - 34 * (zoom / 2) - rise;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.4));
      ctx.font = `bold ${Math.round((d.crit ? 17 : 13) * (zoom / 2) * scale)}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      const txt = d.crit ? '會心 ' + d.text : String(d.text);
      ctx.strokeText(txt, px, py);
      ctx.fillStyle = d.crit ? '#ffcc00' : d.heal ? '#4aff6a' : '#ffffff';
      ctx.fillText(txt, px, py);
      ctx.restore();
    }
    G.state.dmgNums = G.state.dmgNums.filter(d => Date.now() < d.until);
  }

  function drawSelectedTarget(t) {
    const id = G.state.selectedTarget;
    if (!id) return;
    const e = G.state.entities.get(id);
    if (!e) return;
    const { pos, dw, dh, topY } = entityMetrics(e);
    const pulse = 0.93 + Math.sin(performance.now() / 180) * 0.03;
    const color = e.kind === 'player' || e.kind === 'npc' ? '#ffd54a' : '#ff5a4a';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const L = 8 * zoom * 0.7 * pulse;
    const x0 = pos.x - dw / 2 - 2, y0 = topY - 3;
    const x1 = pos.x + dw / 2 + 2, y1 = pos.y + 4;
    ctx.beginPath();
    ctx.moveTo(x0 + L, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 + L);
    ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
    ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
    ctx.moveTo(x1 - L, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - L);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,90,74,0.15)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 2, dw * 0.55, TH() * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- 色調 ----------
  const THEME_TINTS = {
    town: '#8a7844', grass: '#7a7a44', cave: '#1a2430', dungeon: '#181c2c',
    temple: '#6a5430', mine: '#241a10', castle: '#4a443a',
  };
  function drawGrade() {
    const w = window.innerWidth, h = window.innerHeight;
    const theme = G.state.map?.theme;
    const tint = THEME_TINTS[theme] || '#7a7a44';
    const outdoor = theme === 'town' || theme === 'grass';
    ctx.save();
    // 白天戶外用極淡的暖色乘算,保留草地亮度;洞窟維持壓暗
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = outdoor ? 0.08 : 0.18;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    if (outdoor) {
      // 由左上照下的暖陽,讓屋頂與人物有日光感
      const sun = ctx.createLinearGradient(0, 0, w * 0.7, h);
      sun.addColorStop(0, 'rgba(255,238,190,0.10)');
      sun.addColorStop(0.45, 'rgba(255,226,160,0.03)');
      sun.addColorStop(1, 'rgba(40,30,10,0.04)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
    }

    // 洞窟/夜晚:四周壓黑
    if (G.state.map && (isCaveTheme(G.state.map.theme) || G.state.map.theme === 'castle')) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.18, w / 2, h / 2, Math.max(w, h) * 0.58);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  let vignetteGrad = null;
  function drawVignette() {
    const w = window.innerWidth, h = window.innerHeight;
    const theme = G.state.map?.theme;
    const dark = isCaveTheme(theme) || theme === 'castle' ? 0.62 : 0.32;
    if (!vignetteGrad || vignetteGrad.w !== w || vignetteGrad.h !== h || vignetteGrad.a !== dark) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.46, w / 2, h / 2, Math.max(w, h) * 0.82);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${dark})`);
      vignetteGrad = { g, w, h, a: dark };
    }
    ctx.fillStyle = vignetteGrad.g;
    ctx.fillRect(0, 0, w, h);
  }

  // ---------- 主循環 ----------
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(t) {
    frames++;
    if (canvas.width !== Math.floor(window.innerWidth * Math.min(2, window.devicePixelRatio || 1))) resize();
    try {
      const shake = G.state.shakeUntil ? Math.max(0, G.state.shakeUntil - Date.now()) : 0;
      ctx.save();
      if (shake > 0) {
        const amp = 3 * (shake / 120);
        ctx.translate((Math.random() - 0.5) * 2 * amp, (Math.random() - 0.5) * 2 * amp);
      }
      follow();
      if (frames % 30 === 0) {
        const now2 = Date.now();
        for (const [id, until] of G.state.attackAnims) if (until < now2) G.state.attackAnims.delete(id);
      }
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = '#070604';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.imageSmoothingEnabled = false;
      drawGround();
      drawBuildingShadows();
      drawPortalHints(t);
      drawOreNodes(t);
      drawShadows();
      drawWorld(t);
      drawGrade();
      drawEffects(t);
      drawSelectedTarget(t);
      drawVignette();
      ctx.restore();
    } catch (e) {
      if (!frame.errorLogged) { frame.errorLogged = true; console.error('render frame error', e); }
    }
    requestAnimationFrame(frame);
  }

  // 螢幕座標拾取:以實際繪製矩形判定,斜角鏡頭下也準確
  function pickEntity(px, py) {
    let best = null, bestD = Infinity;
    for (const e of G.state.entities.values()) {
      if (e.kind !== 'player' && e.kind !== 'monster' && e.kind !== 'npc') continue;
      const m = entityMetrics(e);
      const left = m.pos.x - m.dw / 2 - 2;
      const right = m.pos.x + m.dw / 2 + 2;
      const top = m.topY - 6;
      const bottom = m.pos.y + 8;
      if (px < left || px > right || py < top || py > bottom) continue;
      const d = Math.abs(px - m.pos.x) + Math.abs(py - (top + bottom) / 2) * 0.35;
      if (d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  function start() {
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  return {
    start, loadSheets, worldToScreen, screenToWorld, follow, pickEntity,
    get zoom() { return zoom; }, set zoom(v) { zoom = Math.max(1.05, Math.min(3, v)); },
    debugInfo: () => ({ frames, zoom, camSX: Math.round(camSX), camSY: Math.round(camSY), tileW: TW(), tileH: TH() }),
    debugRoofOcclusion: () => {
      const self = G.state.self;
      if (!self) return null;
      const sp = worldToScreen(self.x, self.y);
      const th = TH(), tw = TW(), z = zoom / 2;
      const ov = Math.max(2.5, 3.2 * z);
      return buildingClusters().map(b => {
        const hPx = buildingHeight(b.style) * th;
        const A = worldToScreen(b.x0, b.y0), B = worldToScreen(b.x1, b.y0);
        const C = worldToScreen(b.x1, b.y1), D = worldToScreen(b.x0, b.y1);
        const N = { x: A.x, y: A.y - th / 2 }, E = { x: B.x + tw / 2, y: B.y };
        const S = { x: C.x, y: C.y + th / 2 }, W = { x: D.x - tw / 2, y: D.y };
        const rN = { x: N.x, y: N.y - hPx - ov }, rE = { x: E.x + ov, y: E.y - hPx };
        const rS = { x: S.x, y: S.y - hPx + ov }, rW = { x: W.x - ov, y: W.y - hPx };
        return { b: [b.x0, b.y0, b.x1, b.y1, b.style], hit: roofHitSelf(sp, rN, rE, rS, rW) };
      }).filter(r => r.hit);
    },
  };
})();

export default RENDER;
