// Input: keyboard + mouse + touch joystick
import G from './game.js?v=1';
import RENDER from './render.js?v=1';
import Net from './net.js?v=1';
import I18N from './i18n.js?v=1';
import SFX from './audio.js?v=1';

const INPUT = (() => {
  const keys = new Set();
  const KEY_DIRS = {
    KeyW: 0, ArrowUp: 0,
    KeyE: 1,
    KeyD: 2, ArrowRight: 2,
    KeyC: 3,
    KeyS: 4, ArrowDown: 4,
    KeyZ: 5,
    KeyA: 6, ArrowLeft: 6,
    KeyQ: 7,
  };

  function isGame() { return G.state.screen === 'game'; }

  function computeDir() {
    let dir = -1;
    for (const k of keys) {
      const d = KEY_DIRS[k];
      if (d !== undefined) {
        if (dir === -1) dir = d;
        // diagonal resolution: prefer combos via priority: if both cardinal axes pressed
      }
    }
    return dir;
  }

  function betterDir() {
    let up = keys.has('KeyW') || keys.has('ArrowUp');
    let down = keys.has('KeyS') || keys.has('ArrowDown');
    let left = keys.has('KeyA') || keys.has('ArrowLeft');
    let right = keys.has('KeyD') || keys.has('ArrowRight');
    const dirs = [];
    if (up) dirs.push(0);
    if (down) dirs.push(4);
    if (left) dirs.push(6);
    if (right) dirs.push(2);
    if (up && right) return 1;
    if (down && right) return 3;
    if (down && left) return 5;
    if (up && left) return 7;
    if (dirs.length > 0) return dirs[0];
    // QEZC diagonals
    if (keys.has('KeyE')) return 1;
    if (keys.has('KeyC')) return 3;
    if (keys.has('KeyZ')) return 5;
    if (keys.has('KeyQ')) return 7;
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
    if (e.code.startsWith('Key') || e.code.startsWith('Arrow')) {
      keys.add(e.code);
      sendMove();
      e.preventDefault();
      return;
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

  function onMouseDown(e) {
    if (!isGame()) return;
    if (e.button !== 0) return;
    const pos = RENDER.screenToWorld(e.clientX, e.clientY);
    // find clicked entity
    let best = null;
    let bestD = 1.2;
    for (const ent of G.state.entities.values()) {
      if (ent.kind !== 'monster' && ent.kind !== 'player' && ent.kind !== 'npc') continue;
      const h = ((ent.h || 16) / 16) / 2;
      const dx = ent.x - pos.x;
      const dy = ent.y - pos.y - h;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { best = ent; bestD = d; }
    }
    if (best) {
      G.state.selectedTarget = best.id;
      if (best.kind === 'monster' || (best.kind === 'player' && best.id !== G.state.self?.id)) {
        Net.send('attack', best.id);
      } else if (best.kind === 'npc') {
        UI.openNpc(best.id);
      }
    } else {
      G.state.selectedTarget = null;
    }
  }

  function onMouseMove(e) {
    if (!isGame()) return;
    // hover: pick up nothing for now; right-click also attacks
  }

  function onContextMenu(e) {
    e.preventDefault();
    if (!isGame()) return;
    const pos = RENDER.screenToWorld(e.clientX, e.clientY);
    let best = null;
    let bestD = 1.2;
    for (const ent of G.state.entities.values()) {
      if (ent.kind !== 'monster' && ent.kind !== 'player') continue;
      const h = ((ent.h || 16) / 16) / 2;
      const dx = ent.x - pos.x;
      const dy = ent.y - pos.y - h;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) { best = ent; bestD = d; }
    }
    if (best) {
      G.state.selectedTarget = best.id;
      Net.send('attack', best.id);
    }
  }

  function onWheel(e) {
    if (!isGame()) return;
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
          let dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
          // map joystick dir to server dir (screen coords same as world here)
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
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('wheel', onWheel);
    setupTouch();
  }

  return { init, sendMove };
})();

import UI from './ui.js?v=1';

export default INPUT;
