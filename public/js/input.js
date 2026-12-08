// Input: keyboard + mouse + touch joystick
import G from './game.js?v=6';
import RENDER from './render.js?v=6';
import Net from './net.js?v=6';
import I18N from './i18n.js?v=6';
import SFX from './audio.js?v=6';

const INPUT = (() => {
  const keys = new Set();
  // 螢幕方向 → 世界方向(等距鏡頭旋轉 45°)
  const KEY_DIRS = {
    KeyW: 7, ArrowUp: 7,
    KeyE: 0,
    KeyD: 1, ArrowRight: 1,
    KeyC: 2,
    KeyS: 3, ArrowDown: 3,
    KeyZ: 4,
    KeyA: 5, ArrowLeft: 5,
    KeyQ: 6,
  };

  function isGame() { return G.state.screen === 'game'; }

  function betterDir() {
    let up = keys.has('KeyW') || keys.has('ArrowUp');
    let down = keys.has('KeyS') || keys.has('ArrowDown');
    let left = keys.has('KeyA') || keys.has('ArrowLeft');
    let right = keys.has('KeyD') || keys.has('ArrowRight');
    if (up && right) return 0;
    if (down && right) return 2;
    if (down && left) return 4;
    if (up && left) return 6;
    if (up) return 7;
    if (down) return 3;
    if (left) return 5;
    if (right) return 1;
    // QEZC:螢幕斜向
    if (keys.has('KeyE')) return 0;
    if (keys.has('KeyC')) return 2;
    if (keys.has('KeyZ')) return 4;
    if (keys.has('KeyQ')) return 6;
    return -1;
  }

  let lastSentDir = -2;
  function sendMove() {
    const dir = betterDir();
    if (dir !== lastSentDir) {
      lastSentDir = dir;
      Net.send('move', dir === -1 ? 255 : dir);
    }
  }

  // ================= 點擊尋路(A*) =================
  // 傳奇式操作:左鍵點地面 → 角色沿路徑走過去;點怪物 → 走近後攻擊。
  let clickMove = null;       // { path, i, mapId, pendingAttack, targetX, targetY }
  let lastWalkSend = 0;
  let stuckSince = 0;
  let lastPos = null;

  function tilePassable(m, x, y) {
    if (!m || x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
    if (m.blocked && m.blocked[y * m.w + x]) return false;
    return true;
  }

  function npcTiles(m) {
    const set = new Set();
    for (const n of (m && m.npcs) || []) set.add(`${n.x},${n.y}`);
    return set;
  }

  function nearestWalkable(m, tx, ty, maxR = 4) {
    const npcBlocked = npcTiles(m);
    const ok = (x, y) => tilePassable(m, x, y) && !npcBlocked.has(`${x},${y}`);
    if (ok(tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= maxR; r++) {
      let best = null, bestD = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx, y = ty + dy;
          if (!ok(x, y)) continue;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = { x, y }; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  function dirFromDelta(dx, dy) {
    const ang = Math.atan2(dy, dx);
    return ((Math.round(ang / (Math.PI / 4)) + 2) % 8 + 8) % 8;
  }

  // 二元堆,避免大地圖尋路時線性掃描
  class MinHeap {
    constructor() { this.a = []; }
    push(node) {
      const a = this.a;
      a.push(node);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].f <= a[i].f) break;
        [a[p], a[i]] = [a[i], a[p]];
        i = p;
      }
    }
    pop() {
      const a = this.a;
      if (!a.length) return null;
      const top = a[0];
      const last = a.pop();
      if (a.length && last) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let s = i;
          if (l < a.length && a[l].f < a[s].f) s = l;
          if (r < a.length && a[r].f < a[s].f) s = r;
          if (s === i) break;
          [a[s], a[i]] = [a[i], a[s]];
          i = s;
        }
      }
      return top;
    }
    get size() { return this.a.length; }
  }

  function findPath(m, sx, sy, tx, ty) {
    if (!m || !m.blocked) return null;
    const npcBlocked = npcTiles(m);
    const ok = (x, y) => tilePassable(m, x, y) && !npcBlocked.has(`${x},${y}`);
    if (!ok(tx, ty)) return null;
    const W = m.w, H = m.h, N = W * H;
    const start = sy * W + sx, goal = ty * W + tx;
    if (start === goal) return [];
    const gScore = new Float32Array(N);
    gScore.fill(Infinity);
    const came = new Int32Array(N);
    came.fill(-1);
    const closed = new Uint8Array(N);
    const heap = new MinHeap();
    const h = (i) => {
      const x = i % W, y = (i / W) | 0;
      const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
    };
    gScore[start] = 0;
    heap.push({ i: start, f: h(start) });
    const dirs = [
      [0, -1, 1], [1, -1, Math.SQRT2], [1, 0, 1], [1, 1, Math.SQRT2],
      [0, 1, 1], [-1, 1, Math.SQRT2], [-1, 0, 1], [-1, -1, Math.SQRT2],
    ];
    let iter = 0;
    while (heap.size && iter++ < 60000) {
      const cur = heap.pop();
      const ci = cur.i;
      if (closed[ci]) continue;
      closed[ci] = 1;
      if (ci === goal) {
        const path = [];
        let p = ci;
        while (p !== start) {
          path.push({ x: p % W, y: (p / W) | 0 });
          p = came[p];
          if (p < 0) return null;
        }
        path.reverse();
        return path;
      }
      const cx = ci % W, cy = (ci / W) | 0;
      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (!ok(nx, ny)) continue;
        // 斜向必須兩側正交格都可走,避免被牆角卡住
        if (dx !== 0 && dy !== 0) {
          if (!ok(cx + dx, cy) || !ok(cx, cy + dy)) continue;
        }
        const ni = ny * W + nx;
        if (closed[ni]) continue;
        const ng = gScore[ci] + cost;
        if (ng >= gScore[ni]) continue;
        gScore[ni] = ng;
        came[ni] = ci;
        heap.push({ i: ni, f: ng + h(ni) });
      }
    }
    return null;
  }

  function stopClickMove(sendStop = true) {
    if (!clickMove) return;
    clickMove = null;
    stuckSince = 0;
    lastPos = null;
    if (sendStop && isGame()) {
      lastSentDir = -1;
      Net.send('move', 255);
    }
  }

  function beginPathTo(tx, ty, pendingAttack = null) {
    const m = G.state.map;
    const me = G.state.self;
    if (!m || !me || !m.blocked) return false;
    const target = nearestWalkable(m, tx, ty, 5);
    if (!target) return false;
    const sx = Math.floor(me.x), sy = Math.floor(me.y);
    const path = findPath(m, sx, sy, target.x, target.y);
    if (!path) return false;
    if (!path.length) {
      // 已經站在目標格
      if (pendingAttack) tryPendingAttack(pendingAttack);
      return true;
    }
    clickMove = {
      path, i: 0, mapId: m.id, pendingAttack,
      targetX: target.x, targetY: target.y,
      startedAt: Date.now(),
    };
    stuckSince = 0;
    lastPos = { x: me.x, y: me.y, at: Date.now() };
    G.state.moveTarget = { x: target.x, y: target.y, until: Date.now() + 1400 };
    return true;
  }

  function tryPendingAttack(id) {
    const me = G.state.self;
    const t = G.state.entities.get(id);
    if (!me || !t || t.dead) return;
    const range = me.classId === 1 ? 2.0 : 5.6;
    if (Math.hypot(t.x - me.x, t.y - me.y) <= range) {
      Net.send('attack', id);
    }
  }

  function finishClickMove() {
    const cm = clickMove;
    clickMove = null;
    stuckSince = 0;
    lastPos = null;
    lastSentDir = -1;
    Net.send('move', 255);
    if (cm && cm.pendingAttack) tryPendingAttack(cm.pendingAttack);
  }

  function tickClickMove() {
    if (!clickMove) return;
    const me = G.state.self;
    const m = G.state.map;
    if (!me || !m || m.id !== clickMove.mapId) { stopClickMove(false); return; }
    if (keys.size) { stopClickMove(false); return; }
    const now = Date.now();
    if (now - lastWalkSend < 55) return;
    lastWalkSend = now;

    // 卡住偵測:1.4 秒內幾乎沒位移就放棄,避免被其他玩家/NPC 卡死
    if (lastPos && now - lastPos.at > 1400) {
      if (Math.hypot(me.x - lastPos.x, me.y - lastPos.y) < 0.12) {
        stopClickMove();
        return;
      }
      lastPos = { x: me.x, y: me.y, at: now };
    }

    // 追蹤中的怪物移動了 → 重新尋路
    if (clickMove.pendingAttack) {
      const t = G.state.entities.get(clickMove.pendingAttack);
      if (!t || t.dead) { finishClickMove(); return; }
      const range = me.classId === 1 ? 2.0 : 5.6;
      if (Math.hypot(t.x - me.x, t.y - me.y) <= range) {
        Net.send('attack', t.id);
        clickMove.pendingAttack = null;
      } else if (now - clickMove.startedAt > 700) {
        const nt = nearestWalkable(m, Math.floor(t.x), Math.floor(t.y), 5);
        if (nt && (nt.x !== clickMove.targetX || nt.y !== clickMove.targetY)) {
          const sx = Math.floor(me.x), sy = Math.floor(me.y);
          const path = findPath(m, sx, sy, nt.x, nt.y);
          if (path && path.length) {
            clickMove.path = path;
            clickMove.i = 0;
            clickMove.targetX = nt.x;
            clickMove.targetY = nt.y;
            clickMove.startedAt = now;
          }
        }
      }
    }

    // 抵達路徑點就推進;最後一點要走到格心附近
    for (let guard = 0; guard < 4; guard++) {
      const wp = clickMove.path[clickMove.i];
      if (!wp) { finishClickMove(); return; }
      const dx = wp.x + 0.5 - me.x;
      const dy = wp.y + 0.5 - me.y;
      const dist = Math.hypot(dx, dy);
      const isLast = clickMove.i === clickMove.path.length - 1;
      if (dist < (isLast ? 0.22 : 0.34)) {
        clickMove.i++;
        if (clickMove.i >= clickMove.path.length) { finishClickMove(); return; }
        continue;
      }
      const dir = dirFromDelta(dx, dy);
      if (dir !== lastSentDir) {
        lastSentDir = dir;
        Net.send('move', dir);
      }
      return;
    }
  }

  // ================= 鍵盤 =================
  function onKeyDown(e) {
    if (!isGame()) return;
    // chat input focus: don't hijack keys
    const chatInput = document.getElementById('chat-input');
    if (chatInput && document.activeElement === chatInput) {
      if (e.code === 'Enter') {
        UI.sendChat();
      }
      return;
    }
    // 只有真正的移動鍵才進移動分支,避免 B/M/G/Y/H/F 等快捷鍵被吃掉
    if (KEY_DIRS[e.code] !== undefined) {
      if (clickMove) stopClickMove(false);
      keys.add(e.code);
      sendMove();
      e.preventDefault();
      // KeyC 同時是「屬性」快捷鍵,繼續往下處理;其餘移動鍵到此為止
      if (e.code !== 'KeyC') return;
    }
    switch (e.code) {
      case 'Space':
      case 'KeyF': {
        const t = G.state.selectedTarget;
        if (t && G.entity(t)) {
          Net.send('attack', t);
        } else {
          Net.send('pickup', {});
        }
        e.preventDefault();
        break;
      }
      case 'KeyB': UI.togglePanel('bag'); break;
      case 'KeyC': keys.add('KeyC'); sendMove(); UI.togglePanel('char'); break;
      case 'KeyK': UI.togglePanel('skills'); break;
      case 'KeyM': UI.togglePanel('map'); break;
      case 'Digit1': castSkill(0); break;
      case 'Digit2': castSkill(1); break;
      case 'Digit3': castSkill(2); break;
      case 'Digit4': castSkill(3); break;
      case 'Digit5': castSkill(4); break;
      case 'Digit6': castSkill(5); break;
      case 'Digit7': castSkill(6); break;
      case 'Digit8': castSkill(7); break;
      case 'KeyG': UI.togglePanel('guild'); break;
      case 'KeyY': UI.togglePanel('auction'); break;
      case 'KeyH': UI.togglePanel('help'); break;
      case 'Escape': UI.closePanels(); break;
    }
  }

  function castSkill(i) {
    const slot = G.state.skillSlots[i];
    if (!slot) return;
    const s = G.state.self;
    if (!s || !s.skills[slot]) return;
    const target = G.state.selectedTarget;
    Net.send('cast', { skill: slot, target });
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    sendMove();
  }

  function isUiTarget(target) {
    return !!(target && target.closest && target.closest('#hud, #panel-layer, #screen-login, #screen-charselect'));
  }

  function onMouseDown(e) {
    if (!isGame()) return;
    if (e.button !== 0) return;
    if (e.target && e.target.id !== 'game-canvas') return;
    if (isUiTarget(e.target)) return;
    const best = RENDER.pickEntity(e.clientX, e.clientY);
    if (best) {
      // 點到 NPC/怪物時先真正停步,避免角色一邊走一邊開商店
      stopClickMove();
      G.state.selectedTarget = best.id;
      if (best.kind === 'monster' || (best.kind === 'player' && best.id !== G.state.self?.id)) {
        const me = G.state.self;
        if (me) {
          const range = me.classId === 1 ? 2.0 : 5.6;
          if (Math.hypot(best.x - me.x, best.y - me.y) <= range) {
            Net.send('attack', best.id);
          } else if (best.kind === 'monster') {
            beginPathTo(Math.floor(best.x), Math.floor(best.y), best.id);
          } else {
            Net.send('attack', best.id);
          }
        }
      } else if (best.kind === 'npc') {
        UI.openNpc(best.id);
      }
      return;
    }
    G.state.selectedTarget = null;
    const w = RENDER.screenToWorld(e.clientX, e.clientY);
    const m = G.state.map;
    if (!m || !m.blocked) return;
    const tx = Math.floor(w.x), ty = Math.floor(w.y);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return;
    beginPathTo(tx, ty, null);
  }

  function onMouseMove(e) {
    if (!isGame()) return;
    // hover: pick up nothing for now; right-click also attacks
  }

  function onContextMenu(e) {
    e.preventDefault();
    if (!isGame()) return;
    if (e.target && e.target.id !== 'game-canvas') return;
    const best = RENDER.pickEntity(e.clientX, e.clientY);
    if (best && (best.kind === 'monster' || best.kind === 'player')) {
      stopClickMove();
      G.state.selectedTarget = best.id;
      Net.send('attack', best.id);
    }
  }

  function onWheel(e) {
    if (!isGame()) return;
    if (isUiTarget(e.target)) return;
    if (e.deltaY < 0) RENDER.zoom = Math.min(3, RENDER.zoom + 0.25);
    else RENDER.zoom = Math.max(1.5, RENDER.zoom - 0.25);
  }

  // ---- touch joystick ----
  const joystick = { active: false, sx: 0, sy: 0, cx: 0, cy: 0, touchId: null };
  let joyEl = null;

  function setupTouch() {
    joyEl = document.getElementById('joystick');
    const base = document.getElementById('joystick-base');
    const knob = document.getElementById('joystick-knob');
    if (!joyEl || !base || !knob) return;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!isTouch) return;

    joyEl.addEventListener('touchstart', e => {
      const t = e.changedTouches[0];
      joystick.active = true;
      joystick.touchId = t.identifier;
      joystick.sx = t.clientX;
      joystick.sy = t.clientY;
      joyEl.style.display = 'block';
      base.style.left = `${t.clientX - 50}px`;
      base.style.top = `${t.clientY - 50}px`;
      knob.style.left = '38px';
      knob.style.top = '38px';
      joystick.cx = t.clientX;
      joystick.cy = t.clientY;
      e.preventDefault();
    }, { passive: false });

    joyEl.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joystick.touchId) continue;
        const dx = t.clientX - joystick.cx;
        const dy = t.clientY - joystick.cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        const max = 38;
        const cl = Math.min(max, d);
        knob.style.left = `${38 + (d > 0 ? (dx / d) * cl : 0)}px`;
        knob.style.top = `${38 + (d > 0 ? (dy / d) * cl : 0)}px`;
        // direction
        if (d > 12) {
          const ang = Math.atan2(dy, dx);
          const screenDir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
          // 螢幕方向轉世界方向(等距投影)
          const dir = (screenDir + 1) % 8;
          if (dir !== lastSentDir) {
            lastSentDir = dir;
            Net.send('move', dir);
          }
        } else if (lastSentDir !== -1) {
          lastSentDir = -1;
          Net.send('move', 255);
        }
        e.preventDefault();
      }
    }, { passive: false });

    joyEl.addEventListener('touchend', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joystick.touchId) {
          joystick.active = false;
          joyEl.style.display = 'none';
          knob.style.left = '38px';
          knob.style.top = '38px';
          lastSentDir = -1;
          Net.send('move', 255);
        }
      }
      e.preventDefault();
    }, { passive: false });

    // 手機:點畫面直接尋路(比隱形搖桿可靠),雙指仍保留給其他操作
    let tap = null;
    window.addEventListener('touchstart', e => {
      if (!isGame() || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.target && t.target.id !== 'game-canvas') return;
      tap = { x: t.clientX, y: t.clientY, at: Date.now() };
    }, { passive: true });
    window.addEventListener('touchend', e => {
      if (!tap) return;
      const t = e.changedTouches[0];
      if (!t || Date.now() - tap.at > 600) { tap = null; return; }
      if (Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 18) { tap = null; return; }
      const px = t.clientX, py = t.clientY;
      tap = null;
      const best = RENDER.pickEntity(px, py);
      if (best) {
        stopClickMove();
        if (best.kind === 'npc') UI.openNpc(best.id);
        else {
          G.state.selectedTarget = best.id;
          Net.send('attack', best.id);
        }
        return;
      }
      const w = RENDER.screenToWorld(px, py);
      const m = G.state.map;
      if (m && m.blocked) beginPathTo(Math.floor(w.x), Math.floor(w.y), null);
    }, { passive: true });
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('wheel', onWheel);
    setInterval(tickClickMove, 40);
    setupTouch();
  }

  return { init, sendMove, cancelClickMove: () => stopClickMove() };
})();

import UI from './ui.js?v=6';

export default INPUT;
