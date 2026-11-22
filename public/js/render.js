// Canvas renderer — 統一座標:TILE = 16px 素材像素,屏幕像素 = 世界座標 × TILEPX
// TILEPX = 16 * zoom(縮放倍率)
import ATLAS from './atlas.js?v=1';
import G from './game.js?v=1';
import I18N from './i18n.js?v=1';

const RENDER = (() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const sheetImgs = {};
  const tintedCache = new Map();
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
    await Promise.all(jobs);
  }

  // 色調變體(整張 sprite 染色)
  function tintedSprite(spriteId, tint) {
    if (!tint) return null;
    const key = spriteId + ':' + tint;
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
    octx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile, 0, 0, cfg.tile, cfg.tile);
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},0.55)`;
    octx.fillRect(0, 0, cfg.tile, cfg.tile);
    tintedCache.set(key, off);
    return off;
  }

  // 畫一個素材格(角色/怪物/道具通用)
  function drawSprite(spriteId, x, y, wTiles, hTiles, tint, dir, moving, t) {
    const def = ATLAS.SPRITES[spriteId];
    if (!def) return;
    const cfg = ATLAS.SHEETS[def.sheet];
    const sheet = tint ? tintedSprite(spriteId, tint) : sheetImgs[def.sheet];
    if (!sheet) return;
    const s = cfg.tile + cfg.gap;
    const sx = def.c * s, sy = def.r * s;
    const pos = worldToScreen(x, y);
    let bob = 0;
    if (moving) bob = Math.sin(t / 90) * 2;
    const dw = Math.round(wTiles * TILEPX());
    const dh = Math.round(hTiles * TILEPX());
    const dx = Math.round(pos.x - dw / 2);
    // 腳底錨定在 y(hTiles 中心在 y)
    const dy = Math.round(pos.y - dh / 2 + bob * 0.4);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (dir >= 2 && dir <= 4) {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet, sx, sy, cfg.tile, cfg.tile, 0, 0, dw, dh);
    } else {
      ctx.drawImage(sheet, sx, sy, cfg.tile, cfg.tile, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  function drawTile(idx, tx, ty) {
    const theme = ATLAS.THEMES[G.state.map.theme] || ATLAS.THEMES.grass;
    const def = theme.tiles[idx];
    if (!def) return;
    const sheet = sheetImgs[def.sheet];
    if (!sheet) return;
    const cfg = ATLAS.SHEETS[def.sheet];
    const s = cfg.tile + cfg.gap;
    const ts = TILEPX();
    ctx.drawImage(sheet, def.c * s, def.r * s, cfg.tile, cfg.tile,
      Math.round((tx - camX) * ts), Math.round((ty - camY) * ts), ts, ts);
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
        if (o > 0) drawTile(o, tx, ty);
      }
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
      const wT = (e.w || 16) / 16;
      const hT = (e.h || 16) / 16;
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
    const pos = worldToScreen(e.x, e.y);
    const hT = (e.h || 16) / 16;
    const wT = (e.w || 16) / 16;
    const dw = Math.round(wT * TILEPX());
    const dh = Math.round(hT * TILEPX());
    const px = pos.x, py = pos.y;
    // hp bar
    if (e.hp !== undefined && e.maxHp) {
      const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      const barW = Math.max(dw, 26 * zoom);
      const by = py - dh / 2 - 6;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(px - barW / 2 - 1, by - 1, barW + 2, 5);
      ctx.fillStyle = hpPct > 0.5 ? '#3ad93a' : hpPct > 0.25 ? '#ffb52e' : '#ff4030';
      ctx.fillRect(px - barW / 2, by, barW * hpPct, 3);
    }
    // name label(標籤避讓)
    let name = '';
    if (e.kind === 'player' && e.name) {
      name = e.name;
    } else if (e.kind === 'monster' && e.name && e.boss) {
      name = I18N.t(e.name) || e.name;
    }
    if (name) {
      ctx.font = '10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      let baseY = py - dh / 2 - 12;
      // 避讓:與已畫標籤同水平範圍則上移
      for (const l of labels) {
        if (Math.abs(l.x - px) < 60 && Math.abs(l.y - baseY) < 10) baseY = l.y - 12;
      }
      labels.push({ x: px, y: baseY });
      let color = '#ffffff';
      if (e.kind === 'player' && e.pk > 0) color = '#ff5040';
      else if (e.boss) color = '#ffcc33';
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText(name, px + 1, baseY + 1);
      ctx.fillStyle = color;
      ctx.fillText(name, px, baseY);
    }
    // boss frame
    if (e.boss) {
      ctx.strokeStyle = '#ffcc33';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - dw / 2 - 3, py - dh / 2 - 3, dw + 6, dh + 6);
    }
  }

  function drawEffects(t) {
    for (const fx of G.state.effects) {
      const age = Date.now() - (fx.until - 450);
      const pos = worldToScreen(fx.x, fx.y);
      const k = 1 - age / 450;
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
      const px = pos.x + (Math.random() - 0.5) * 8;
      const py = pos.y - 12 * zoom - k * 22 * zoom;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.font = `bold ${d.crit ? 15 : 12}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = d.crit ? '#ffcc00' : '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeText(d.text, px, py);
      ctx.fillText(d.text, px, py);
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
    const pos = worldToScreen(e.x, e.y);
    const dh = Math.round(((e.h || 16) / 16) * TILEPX());
    ctx.strokeStyle = '#ff4040';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(pos.x - 10, pos.y - dh / 2 - 12, 20, dh + 12);
    ctx.setLineDash([]);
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
      follow();
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.fillStyle = '#0a0805';
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.imageSmoothingEnabled = false;
      drawGroundLayer();
      drawOreNodes();
      drawObjectLayer();
      drawEntities(t);
      drawPortalHints();
      drawEffects(t);
      drawSelectedTarget();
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
