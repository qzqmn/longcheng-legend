// Canvas renderer — 統一座標:TILE = 16px 素材像素,屏幕像素 = 世界座標 × TILEPX
// TILEPX = 16 * zoom(縮放倍率)
import ATLAS from './atlas.js?v=1';
import G from './game.js?v=1';
import I18N from './i18n.js?v=1';
import GEN from './genchars.js?v=1';

const RENDER = (() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const sheetImgs = {};
  const tintedCache = new Map();
  const lpcImgs = {};
  const bakedChars = new Map();
  let zoom = 2;                 // 素材像素縮放倍數
  let camX = 0, camY = 0;       // 世界座標(格)
  let frames = 0;

  const TILEPX = () => 16 * zoom;  // 一格 = 多少屏幕像素

  // ---- 座標換算 ----
  function worldToScreen(x, y) {
    return { x: (x - camX) * TILEPX(), y: (y - camY) * TILEPX() };
  }
  function screenToWorld(px, py) {
    return { x: px / TILEPX() + camX, y: py / TILEPX() + camY };
  }

  // camera follows player
  function follow() {
    const s = G.state.self;
    const m = G.state.map;
    if (!s || !m) return;
    const vw = window.innerWidth / TILEPX();
    const vh = window.innerHeight / TILEPX();
    camX = Math.max(0, Math.min(m.w - vw, s.x - vw / 2));
    camY = Math.max(0, Math.min(m.h - vh, s.y - vh / 2));
    if (isNaN(camX) || camX < 0) camX = 0;
    if (isNaN(camY) || camY < 0) camY = 0;
  }

  async function loadSheets() {
    const jobs = Object.entries(ATLAS.SHEETS).map(async ([name, cfg]) => {
      const img = new Image();
      img.src = cfg.src;
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      sheetImgs[name] = img;
    });
    // LPC 部件層
    const layerNames = new Set();
    for (const def of Object.values(ATLAS.CHARACTERS)) {
      for (const l of def.layers) layerNames.add(l);
    }
    const lpcJobs = [...layerNames].map(async name => {
      const img = new Image();
      img.src = ATLAS.LPC.base + name + '.png';
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      lpcImgs[name] = img;
    });
    await Promise.all([...jobs, ...lpcJobs]);
  }

  // 紙娃娃烘焙:複合層 → 832x1344 完整 sheet
  function bakeChar(charId) {
    if (bakedChars.has(charId)) return bakedChars.get(charId);
    const def = ATLAS.CHARACTERS[charId];
    if (!def) return null;
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS.LPC.cols * ATLAS.LPC.tile;
    canvas.height = ATLAS.LPC.rows * ATLAS.LPC.tile;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    for (const layer of def.layers) {
      const img = lpcImgs[layer];
      if (img) c.drawImage(img, 0, 0);
    }
    bakedChars.set(charId, canvas);
    return canvas;
  }

  // LPC 角色繪製:方向映射(8向→4向) + 動畫狀態
  function drawLpcChar(charId, x, y, dir, moving, t, attackUntil, scale = 1) {
    const sheet = bakeChar(charId);
    if (!sheet) return;
    const pos = worldToScreen(x, y);
    // 動畫選擇:攻擊中→slash,移動→walk,否則 idle(站立=walk frame 0)
    let anim = ATLAS.LPC_ANIM.walk;
    let frameIdx = 0;
    if (attackUntil && t < attackUntil) {
      anim = ATLAS.LPC_ANIM.slash;
      const el = attackUntil - t;
      frameIdx = Math.min(anim.frames - 1, Math.floor((450 - el) / 75));
    } else if (moving) {
      frameIdx = Math.floor(t / 110) % anim.frames;
    }
    // 8向 → 4向行
    const dirRow = dir >= 0 && dir < 2 ? 0 : dir >= 2 && dir < 4 ? 3 : dir >= 4 && dir < 6 ? 2 : 1;
    const row = anim.rows[dirRow];
    const dw = Math.round(64 * scale);
    const dh = Math.round(64 * scale);
    const dx = Math.round(pos.x - dw / 2);
    const dy = Math.round(pos.y - dh * 0.78);
    const sx = frameIdx * ATLAS.LPC.tile;
    const sy = row * ATLAS.LPC.tile;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, sx, sy, ATLAS.LPC.tile, ATLAS.LPC.tile, dx, dy, dw, dh);
    ctx.restore();
  }

  // 畫一個素材格(角色/怪物/道具通用)
  // spriteDef 支持兩種:單幀 {sheet,c,r} 與 四方向動畫 {sheet,dirs:{up:[],down:[],left:[],right:[]}}
  function drawSprite(spriteId, x, y, wTiles, hTiles, tint, dir, moving, t) {
    const def = ATLAS.SPRITES[spriteId];
    if (!def) return;
    const cfg = ATLAS.SHEETS[def.sheet];
    const pos = worldToScreen(x, y);
    const ts = TILEPX();
    let srcCell;
    let dirName = 'down';
    if (def.dirs) {
      dirName = dir >= 0 && dir < 2 ? 'up' : dir >= 2 && dir < 4 ? 'right' : dir >= 4 && dir < 6 ? 'down' : 'left';
      const frames = def.dirs[dirName] || def.dirs.down || [];
      if (frames.length === 0) return;
      const frameIdx = moving ? Math.floor(t / 150) % frames.length : 0;
      srcCell = frames[frameIdx];
    } else {
      srcCell = def;
    }
    const img = outlinedCell(def.sheet, srcCell.c, srcCell.r, tint) || sheetImgs[def.sheet];
    if (!img) return;
    const pad = img.width === cfg.tile + 2 ? 1 : 0;
    let bob = 0;
    if (moving && !def.dirs) bob = Math.sin(t / 90) * 2;
    const dw = Math.round(wTiles * ts);
    const dh = Math.round(hTiles * ts);
    const dx = Math.round(pos.x - dw / 2);
    const dy = Math.round(pos.y - dh / 2 + bob * 0.4);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (def.dirs && dirName === 'left') {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, pad, pad, cfg.tile, cfg.tile, 0, 0, dw, dh);
    } else {
      ctx.drawImage(img, pad, pad, cfg.tile, cfg.tile, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  // 色調變體(單格染色)
  function tintedSpriteCell(spriteId, cell, tint) {
    if (!tint) return null;
    const key = spriteId + ':' + cell.c + ',' + cell.r + ':' + tint;
    if (tintedCache.has(key)) return tintedCache.get(key);
    const def = ATLAS.SPRITES[spriteId];
    if (!def) return null;
    const sheet = sheetImgs[def.sheet];
    if (!sheet) return null;
    const t = ATLAS.TINTS[tint];
    if (!t) return null;
    const cfg = ATLAS.SHEETS[def.sheet];
    const s = cfg.tile + cfg.gap;
    const off = document.createElement('canvas');
    off.width = cfg.tile;
    off.height = cfg.tile;
    const octx = off.getContext('2d');
    octx.imageSmoothingEnabled = false;
    octx.drawImage(sheet, cell.c * s, cell.r * s, cfg.tile, cfg.tile, 0, 0, cfg.tile, cfg.tile);
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},0.5)`;
    octx.fillRect(0, 0, cfg.tile, cfg.tile);
    tintedCache.set(key, off);
    return off;
  }

  // ---- 像素質感工具 ----
  const outlineCache = new Map();   // sheet:c:r -> 描邊canvas
  function outlinedCell(sheetName, c, r, tint) {
    const key = sheetName + ':' + c + ',' + r + ':' + (tint || '');
    if (outlineCache.has(key)) return outlineCache.get(key);
    const cfg = ATLAS.SHEETS[sheetName];
    const sheet = sheetImgs[sheetName];
    if (!sheet) return null;
    const t = ATLAS.TINTS[tint || ''];
    const off = document.createElement('canvas');
    off.width = cfg.tile + 2;
    off.height = cfg.tile + 2;
    const octx = off.getContext('2d');
    octx.imageSmoothingEnabled = false;
    const s = cfg.tile + cfg.gap;
    // 1px 黑描邊(四向剪影)+ 原圖
    octx.globalCompositeOperation = 'source-over';
    for (const [ox, oy] of [[1, 0], [1, 2], [0, 1], [2, 1], [1, 1]]) {
      octx.drawImage(sheet, c * s, r * s, cfg.tile, cfg.tile, ox, oy, cfg.tile, cfg.tile);
    }
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#000';
    octx.fillRect(0, 0, cfg.tile + 2, cfg.tile + 2);
    octx.globalCompositeOperation = 'source-over';
    if (t) {
      // 染色:先畫原圖再 source-atop 罩色
      octx.drawImage(sheet, c * s, r * s, cfg.tile, cfg.tile, 1, 1, cfg.tile, cfg.tile);
      octx.globalCompositeOperation = 'source-atop';
      octx.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},0.5)`;
      octx.fillRect(1, 1, cfg.tile, cfg.tile);
    } else {
      octx.drawImage(sheet, c * s, r * s, cfg.tile, cfg.tile, 1, 1, cfg.tile, cfg.tile);
    }
    outlineCache.set(key, off);
    return off;
  }

  // 確定性 hash(裝飾撒點/翻轉)
  function tileHash(tx, ty) {
    let h = Math.imul(tx * 374761393 + ty * 668265263, 1) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return h >>> 0;
  }

  function drawTile(idx, tx, ty, allowFlip = false) {
    const theme = ATLAS.THEMES[G.state.map.theme] || ATLAS.THEMES.grass;
    const def = theme.tiles[idx];
    if (!def) return;
    const sheet = sheetImgs[def.sheet];
    if (!sheet) return;
    const cfg = ATLAS.SHEETS[def.sheet];
    const s = cfg.tile + cfg.gap;
    const ts = TILEPX();
    const dx = Math.floor((tx - camX) * ts);
    const dy = Math.floor((ty - camY) * ts);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const h = tileHash(tx, ty);
    if (allowFlip && (h & 1)) {
      ctx.translate(dx + ts, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile, 0, 0, ts, ts);
    } else {
      ctx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile, dx, dy, ts, ts);
    }
    ctx.restore();
  }

  function visibleBounds() {
    const m = G.state.map;
    const ts = TILEPX();
    const x0 = Math.max(0, Math.floor(camX) - 1);
    const y0 = Math.max(0, Math.floor(camY) - 1);
    const x1 = Math.min(m.w - 1, Math.ceil(camX + window.innerWidth / ts) + 1);
    const y1 = Math.min(m.h - 1, Math.ceil(camY + window.innerHeight / ts) + 1);
    return { x0, y0, x1, y1 };
  }

  function drawGroundLayer() {
    const m = G.state.map;
    if (!m || !m.ground) return;
    const b = visibleBounds();
    for (let ty = b.y0; ty <= b.y1; ty++) {
      for (let tx = b.x0; tx <= b.x1; tx++) {
        drawTile(m.ground[ty * m.w + tx], tx, ty);
      }
    }
  }

  function drawObjectLayer() {
    const m = G.state.map;
    if (!m || !m.objects) return;
    const b = visibleBounds();
    for (let ty = b.y0; ty <= b.y1; ty++) {
      for (let tx = b.x0; tx <= b.x1; tx++) {
        const o = m.objects[ty * m.w + tx];
        if (o > 0) drawTile(o, tx, ty, true);
      }
    }
  }

  // 物體+實體統一 y 排序(立體遮擋)
  function drawWorldSorted(t) {
    const m = G.state.map;
    if (!m) return;
    const drawables = [];
    // 物體(樹/牆/建築)中心 = 格中心
    if (m.objects) {
      const b = visibleBounds();
      for (let ty = b.y0; ty <= b.y1; ty++) {
        for (let tx = b.x0; tx <= b.x1; tx++) {
          const o = m.objects[ty * m.w + tx];
          if (o > 0) drawables.push({ y: ty + 0.5, kind: 'tile', idx: o, tx, ty });
        }
      }
    }
    for (const e of G.state.entities.values()) {
      if (e.kind === 'fire') drawables.push({ y: e.y, kind: 'fire', e, t });
      else if (e.kind === 'item') drawables.push({ y: e.y, kind: 'item', e, t });
      else drawables.push({ y: e.y, kind: 'entity', e, t });
    }
    drawables.sort((a, b) => a.y - b.y);
    const labels = [];
    for (const d of drawables) {
      if (d.kind === 'tile') {
        drawTile(d.idx, d.tx, d.ty, true);
      } else if (d.kind === 'fire') {
        drawFire(d.e, d.t);
      } else if (d.kind === 'item') {
        drawGroundItem(d.e, d.t);
      } else {
        const e = d.e;
        const attackUntil = G.state.attackAnims.get(e.id) || 0;
        const isGen = typeof e.sprite === 'string' && e.sprite.startsWith('gen_');
        const isChar = !isGen && typeof e.sprite === 'string' && e.sprite.startsWith('char_');
        if (isGen) {
          const scale = (e.w || 48) / 48;
          drawGenChar(e.sprite, e.x, e.y, e.dir || 2, e.moving || false, d.t, attackUntil, scale);
        } else if (isChar) {
          const scale = (e.w || 16) / 16;
          drawLpcChar(e.sprite, e.x, e.y, e.dir || 2, e.moving || false, d.t, attackUntil, scale);
        } else {
          let wT = (e.w || 16) / 16;
          let hT = (e.h || 16) / 16;
          if (e.kind === 'player') { wT = 1.4; hT = 1.4; }
          drawSprite(e.sprite, e.x, e.y, wT, hT, e.tint || '', e.dir || 2, e.moving || false, d.t);
        }
        drawEntityUI(e, labels);
      }
    }
  }

  // 程序化傳奇風角色:48x64,四方向×4幀
  function drawGenChar(spriteId, x, y, dir, moving, t, attackUntil, scale) {
    const sheet = GEN.get(spriteId);
    if (!sheet) return;
    const pos = worldToScreen(x, y);
    const fw = GEN.FW, fh = GEN.FH;
    // 8向 → 4向行(上/左/下/右)
    const dirRow = dir >= 0 && dir < 2 ? 0 : dir >= 2 && dir < 4 ? 3 : dir >= 4 && dir < 6 ? 2 : 1;
    let frameIdx = 0;
    if (moving) frameIdx = Math.floor(t / 130) % GEN.FRAMES;
    // 攻擊:前衝偏移
    let lunge = 0;
    if (attackUntil && t < attackUntil) {
      const k = 1 - (attackUntil - t) / 450;
      lunge = Math.sin(k * Math.PI) * 5 * zoom;
    }
    const dw = Math.round(fw * scale);
    const dh = Math.round(fh * scale);
    const dirV = [[0, -1], [-1, 0], [0, 1], [1, 0]][dirRow];
    const dx = Math.round(pos.x - dw / 2 + dirV[0] * lunge);
    const dy = Math.round(pos.y - dh * 0.82 + dirV[1] * lunge);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, frameIdx * fw, dirRow * fh, fw, fh, dx, dy, dw, dh);
    ctx.restore();
  }

  // 實體屏幕尺寸(格)
  function entitySize(e) {
    if (typeof e.sprite === 'string' && e.sprite.startsWith('gen_')) {
      const scale = (e.w || 48) / 48;
      return { wT: (GEN.FW / TILEPX()) * scale, hT: (GEN.FH / TILEPX()) * scale, isChar: true };
    }
    if (typeof e.sprite === 'string' && e.sprite.startsWith('char_')) {
      const scale = (e.w || 16) / 16;
      return { wT: (64 / TILEPX()) * scale, hT: (64 / TILEPX()) * scale, isChar: true };
    }
    if (e.kind === 'player') return { wT: 1.4, hT: 1.4, isChar: false };
    return { wT: (e.w || 16) / 16, hT: (e.h || 16) / 16, isChar: false };
  }

  // 陰影獨立 pass(先畫所有影子,再畫本體)
  function drawShadows() {
    for (const e of G.state.entities.values()) {
      if (e.kind !== 'player' && e.kind !== 'monster' && e.kind !== 'npc') continue;
      const { wT, hT } = entitySize(e);
      const pos = worldToScreen(e.x, e.y);
      const dh = Math.round(hT * TILEPX());
      const dw = Math.round(wT * TILEPX());
      const footY = pos.y + dh * 0.40;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(pos.x + 2, footY + 1, dw * 0.30, dw * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(pos.x + 2, footY + 1, dw * 0.22, dw * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEntities(t) {
    const ents = [...G.state.entities.values()];
    ents.sort((a, b) => a.y - b.y);
    const labels = []; // 標籤避讓
    for (const e of ents) {
      if (e.kind === 'fire') {
        drawFire(e, t);
        continue;
      }
      if (e.kind === 'item') {
        drawGroundItem(e, t);
        continue;
      }
      // 玩家/人形怪 1.5 格高(48px),貼近經典比例
      let wT = (e.w || 16) / 16;
      let hT = (e.h || 16) / 16;
      if (e.kind === 'player') { wT = 1.4; hT = 1.4; }
      drawSprite(e.sprite, e.x, e.y, wT, hT, e.tint || '', e.dir || 2, e.moving || false, t);
      drawEntityUI(e, labels);
    }
  }

  function drawFire(e, t) {
    const pos = worldToScreen(e.x, e.y);
    const r = (6 + Math.sin(t / 80 + e.x) * 2) * zoom;
    const grad = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, r);
    grad.addColorStop(0, 'rgba(255,240,150,0.95)');
    grad.addColorStop(0.6, 'rgba(255,120,40,0.8)');
    grad.addColorStop(1, 'rgba(200,40,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGroundItem(e, t) {
    const def = ATLAS.SPRITES[ATLAS.ITEM_ICONS[e.sprite] || e.sprite];
    const sheet = def ? sheetImgs[def.sheet] : null;
    if (!sheet) return;
    const cfg = ATLAS.SHEETS[def.sheet];
    const s = cfg.tile + cfg.gap;
    const pos = worldToScreen(e.x, e.y);
    const bob = Math.sin(t / 300 + e.x * 3) * 1.5;
    const size = Math.round(12 * zoom);
    const glows = { 0: null, 1: null, 2: 'rgba(76,184,255,0.5)', 3: 'rgba(196,76,255,0.65)', 4: 'rgba(255,204,51,0.8)' };
    const glow = glows[e.q || 0];
    if (glow) {
      const pr = (12 + Math.sin(t / 150) * 3) * zoom;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile, Math.round(pos.x - size / 2), Math.round(pos.y - size + bob), size, size);
  }

  function drawEntityUI(e, labels) {
    if (e.kind !== 'player' && e.kind !== 'monster') return;
    const { wT, hT } = entitySize(e);
    const pos = worldToScreen(e.x, e.y);
    const dw = Math.round(wT * TILEPX());
    const dh = Math.round(hT * TILEPX());
    const px = pos.x, py = pos.y;
    const showHp = e.hp !== undefined && e.maxHp && e.hp < e.maxHp - 0.5;
    let name = '';
    if (e.kind === 'player' && e.name) name = e.name;
    else if (e.kind === 'monster' && e.name && e.boss) name = I18N.t(e.name) || e.name;
    if (name || showHp) {
      ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      let baseY = py - dh / 2 - (showHp ? 16 : 8);
      for (const l of labels) {
        if (Math.abs(l.x - px) < 70 && Math.abs(l.y - baseY) < 12) baseY = l.y - 14;
      }
      labels.push({ x: px, y: baseY });
      let color = '#ffffff';
      if (e.kind === 'player' && e.pk > 0) color = '#ff5040';
      else if (e.boss) color = '#ffcc33';
      if (name) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(name, px, baseY);
        ctx.fillStyle = color;
        ctx.fillText(name, px, baseY);
      }
      if (showHp) {
        const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
        const barW = Math.max(dw, 30 * zoom);
        const by = baseY + 4;
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(px - barW / 2 - 1, by - 1, barW + 2, 5);
        ctx.fillStyle = hpPct > 0.5 ? '#3ad93a' : hpPct > 0.25 ? '#ffb52e' : '#ff4030';
        ctx.fillRect(px - barW / 2, by, barW * hpPct, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(px - barW / 2, by, barW * hpPct, 1);
      }
    }
    if (e.boss) {
      ctx.strokeStyle = '#ffcc33';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - dw / 2 - 3, py - dh / 2 - 3, dw + 6, dh + 6);
    }
  }

  function drawEffects(t) {
    const now2 = Date.now();
    G.state.effects = G.state.effects.filter(fx => now2 < fx.until);
    for (const fx of G.state.effects) {
      const age = now2 - (fx.until - 450);
      const k = Math.max(0, Math.min(1, 1 - age / 450));
      if (k <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      const z = zoom;
      switch (fx.type) {
        case 'slash': {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 8 * z, 10 * z * k, -Math.PI * 0.7, Math.PI * 0.2);
          ctx.stroke();
          break;
        }
        case 'magic': {
          ctx.fillStyle = '#ffd54a';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 6 * z, (1 - k) * 6 * z + 2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'heal': {
          ctx.strokeStyle = '#4aff6a';
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y - 8 * z, (1 - k) * 8 * z + i * 2, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case 'death': {
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 4 * z, k * 14 * z, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'levelup': {
          ctx.strokeStyle = '#ffd54a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 8 * z, (1 - k) * 20 * z + 4, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'aoe': {
          ctx.strokeStyle = '#ff8030';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, Math.max(1, (1 - k) * 30 * z), 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'summon': {
          ctx.fillStyle = 'rgba(150,120,255,0.7)';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 4 * z, (1 - k) * 12 * z + 2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'hitflash': {
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 6 * z, 7 * z * k, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'miss': {
          ctx.font = `bold ${12 * z}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#bbbbbb';
          ctx.fillText('MISS', pos.x, pos.y - 10 * z - (1 - k) * 8 * z);
          break;
        }
      }
      ctx.restore();
    }
    G.state.effects = G.state.effects.filter(fx => Date.now() < fx.until);
    for (const d of G.state.dmgNums) {
      const age = Date.now() - (d.until - 900);
      const k = 1 - age / 900;
      const pos = worldToScreen(d.x, d.y);
      const px = pos.x + (d.dx || 0);
      // 彈跳:先上浮再下落,帶一點縮放
      const rise = Math.sin(k * Math.PI) * 26 * zoom;
      const scale = 1 + (k < 0.15 ? (0.15 - k) * 3 : 0);
      const py = pos.y - 14 * zoom - rise;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.4));
      ctx.font = `bold ${Math.round((d.crit ? 16 : 13) * zoom * scale)}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      const txt = d.crit ? '會心 ' + d.text : String(d.text);
      ctx.strokeText(txt, px, py);
      ctx.fillStyle = d.crit ? '#ffcc00' : d.heal ? '#4aff6a' : '#ffffff';
      ctx.fillText(txt, px, py);
      ctx.restore();
    }
    G.state.dmgNums = G.state.dmgNums.filter(d => Date.now() < d.until);
  }

  function drawOreNodes() {
    const m = G.state.map;
    if (!m || m.theme !== 'mine') return;
    for (const node of G.state.oreNodes) {
      const pos = worldToScreen(node.x, node.y);
      ctx.fillStyle = node.ready ? 'rgba(255,215,80,0.9)' : 'rgba(120,110,100,0.8)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 4 * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSelectedTarget() {
    const t = G.state.selectedTarget;
    if (!t) return;
    const e = G.state.entities.get(t);
    if (!e) return;
    const { wT, hT } = entitySize(e);
    const pos = worldToScreen(e.x, e.y);
    const dh = Math.round(hT * TILEPX());
    const dw = Math.round(wT * TILEPX());
    const pulse = 0.93 + Math.sin(performance.now() / 180) * 0.03;
    const color = e.kind === 'player' || e.kind === 'npc' ? '#ffd54a' : '#ff5a4a';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const L = 8 * zoom * pulse;
    const x0 = pos.x - dw / 2 - 4, y0 = pos.y - dh / 2 - 4;
    const x1 = pos.x + dw / 2 + 4, y1 = pos.y + dh / 2 + 4;
    // 四角 L 形
    ctx.beginPath();
    ctx.moveTo(x0 + L, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 + L);
    ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
    ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
    ctx.moveTo(x1 - L, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - L);
    ctx.stroke();
    // 腳下光環
    ctx.fillStyle = 'rgba(255,90,74,0.18)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + dh / 2, 9 * zoom, 4 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPortalHints() {
    for (const p of G.state.portalList) {
      const pos = worldToScreen(p.fromX + 0.5, p.fromY + 0.5);
      const pulse = (4 + Math.sin(performance.now() / 200) * 2) * zoom;
      ctx.fillStyle = 'rgba(80,200,255,0.85)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(I18N.t(p.toMap) || p.toMap, pos.x, pos.y - 10 * zoom);
    }
  }

  const THEME_TINTS = { town: '#4a3a22', grass: '#4a5a2a', cave: '#1a2740', dungeon: '#181c30', temple: '#4a3418', mine: '#241a10', castle: '#3a3020' };
  function drawThemeTint() {
    const w = window.innerWidth, h = window.innerHeight;
    const tint = THEME_TINTS[G.state.map?.theme] || '#4a5a2a';
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  let vignetteGrad = null;
  function drawVignette() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!vignetteGrad || vignetteGrad.w !== w || vignetteGrad.h !== h) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.45)');
      vignetteGrad = { g, w, h };
    }
    ctx.fillStyle = vignetteGrad.g;
    ctx.fillRect(0, 0, w, h);
  }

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
    if (canvas.width !== Math.floor(window.innerWidth * Math.min(2, window.devicePixelRatio || 1))) {
      resize();
    }
    try {
      // 暴擊震屏
      const shake = G.state.shakeUntil ? Math.max(0, G.state.shakeUntil - Date.now()) : 0;
      ctx.save();
      if (shake > 0) {
        const amp = 3 * (shake / 120);
        ctx.translate((Math.random() - 0.5) * 2 * amp, (Math.random() - 0.5) * 2 * amp);
      }
      follow();
      // 清理過期攻擊動畫
      if (frames % 30 === 0) {
        const now2 = Date.now();
        for (const [id, until] of G.state.attackAnims) {
          if (until < now2) G.state.attackAnims.delete(id);
        }
      }
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = '#0a0805';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.imageSmoothingEnabled = false;
      drawGroundLayer();
      drawOreNodes();
      drawShadows();
      drawWorldSorted(t);
      drawPortalHints();
      drawEffects(t);
      drawSelectedTarget();
      drawThemeTint();
      drawVignette();
      ctx.restore();
    } catch (e) {
      if (!frame.errorLogged) {
        frame.errorLogged = true;
        console.error('render frame error', e);
      }
    }
    requestAnimationFrame(frame);
  }

  function start() {
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  return {
    start, loadSheets, worldToScreen, screenToWorld, follow,
    get zoom() { return zoom; }, set zoom(v) { zoom = v; },
    debugInfo: () => ({ frames, sheets: Object.keys(sheetImgs).map(k => k + ':' + (sheetImgs[k].width || 0)), zoom, camX: Math.round(camX), camY: Math.round(camY), tilepx: TILEPX() }),
  };
})();

export default RENDER;
