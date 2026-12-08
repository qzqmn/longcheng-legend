// UI: screens, HUD, panels
import G from './game.js?v=6';
import I18N from './i18n.js?v=6';
import Net from './net.js?v=6';
import SFX from './audio.js?v=6';
import ATLAS from './atlas.js?v=6';

const T = (k, p) => I18N.t(k, p);
const $ = id => document.getElementById(id);

const UI = (() => {
  const panelOpen = new Set();
  let chatChannel = 'world';
  let privateTarget = '';
  let shopCtx = null;
  let auctionFilter = 'all';
  let auctionPage = 0;

  // ============ screens ============
  function showScreen(name) {
    for (const s of ['login', 'charselect', 'game']) {
      $(`screen-${s}`).style.display = s === name ? 'flex' : 'none';
    }
    G.state.screen = name;
  }

  function initLogin() {
    $('btn-login').onclick = async () => {
      const username = $('login-username').value.trim();
      const password = $('login-password').value;
      try {
        const data = await Net.api('POST', '/login', { username, password });
        G.state.token = data.token;
        UI.persistToken();
        SFX.play('confirm');
        loadCharSelect();
      } catch (e) {
        alert('登入失敗: ' + e.message);
      }
    };
    $('btn-register').onclick = async () => {
      const username = $('login-username').value.trim();
      const password = $('login-password').value;
      const confirm = $('login-confirm').value;
      if (password !== confirm) {
        alert('兩次密碼不一致');
        return;
      }
      try {
        const data = await Net.api('POST', '/register', { username, password });
        G.state.token = data.token;
        UI.persistToken();
        SFX.play('confirm');
        loadCharSelect();
      } catch (e) {
        alert('註冊失敗: ' + e.message);
      }
    };
    const saved = localStorage.getItem('lcl-username');
    if (saved) $('login-username').value = saved;
    $('login-username').onchange = () => localStorage.setItem('lcl-username', $('login-username').value);
  }

  async function loadCharSelect() {
    const data = await Net.api('GET', '/characters');
    G.state.chars = data.chars;
    showScreen('charselect');
    renderCharList();
    // 綁定創角
    $('btn-create-char').onclick = async () => {
      const name = $('char-name').value.trim();
      const classId = parseInt($('char-class').value, 10);
      const gender = parseInt($('char-gender').value, 10);
      if (!name) { alert(T('ui.name') + '?'); return; }
      try {
        await Net.api('POST', '/characters', { name, classId, gender });
        SFX.play('confirm');
        loadCharSelect();
      } catch (e) {
        alert('創角失敗: ' + e.message);
      }
    };
    $('char-class').onchange = () => renderCharList();
    $('btn-back-login').onclick = () => {
      localStorage.removeItem('lcl-token');
      G.state.token = null;
      showScreen('login');
    };
    applyLang();
  }

  function renderCharList() {
    const list = $('char-list');
    list.innerHTML = '';
    const selectedClass = parseInt($('char-class').value, 10);
    for (const c of G.state.chars) {
      const div = document.createElement('div');
      div.className = 'char-card';
      div.innerHTML = `
        <div class="char-name">${escapeHtml(c.name)}</div>
        <div class="char-info">${T(c.className)} · ${T('stat.level')} ${c.level}${c.online ? ' · <span style="color:#3ad93a">' + T('ui.online') + '</span>' : ''}</div>
        <div class="char-btns">
          <button class="btn btn-gold" data-enter="${c.id}">${T('ui.enter_game')}</button>
          <button class="btn btn-red" data-del="${c.id}">${T('ui.delete_char')}</button>
        </div>`;
      list.appendChild(div);
    }
    list.querySelectorAll('[data-enter]').forEach(btn => {
      btn.onclick = () => enterGame(parseInt(btn.dataset.enter, 10));
    });
    list.querySelectorAll('[data-del]').forEach(btn => {
      btn.onclick = async () => {
        if (!confirm(T('ui.delete_char') + '?')) return;
        try {
          await Net.api('DELETE', '/characters/' + btn.dataset.del);
          loadCharSelect();
        } catch (e) {
          alert(e.message);
        }
      };
    });
    // class preview
    const cls = parseInt($('char-class').value, 10);
    $('char-class-desc').textContent = T('class.d_' + ['warrior', 'wizard', 'taoist'][cls - 1]);
  }

  async function enterGame(charId) {
    Net.connect(G.state.token);
    // wait for connect
    await new Promise(resolve => {
      if (Net.connected) return resolve();
      const check = setInterval(() => {
        if (Net.connected) { clearInterval(check); resolve(); }
      }, 50);
      setTimeout(() => { clearInterval(check); resolve(); }, 5000);
    });
    const result = await Net.enter(charId);
    if (!result || !result.ok) {
      alert('進入遊戲失敗');
      return;
    }
    G.state.self = result.self;
    G.state.map = { ...result.map, portals: [], ground: null, objects: null };
    G.state.siege = result.siege;
    applyLang();
    showScreen('game');
    buildHud();
    refreshSelf();
    Net.send('siege', { op: 'status' });
  }

  function applyLang() {
    // apply language to all [data-i18n] elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = T(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      el.placeholder = T(el.dataset.i18nPh);
    });
  }

  // ============ HUD ============
  function buildHud() {
    $('hud').style.display = 'block';
    $('hud').innerHTML = `
      <div id="hud-top">
        <div class="hud-left">
          <div class="hud-avatar" id="hud-avatar"></div>
          <div id="hud-info">
            <div class="hud-line1"><span id="hud-name"></span><span id="hud-level" class="badge-lv"></span><span id="hud-class"></span></div>
            <div class="hud-bars">
              <div class="bar hp"><div id="hud-hp-fill" class="fill"></div><span id="hud-hp-text"></span></div>
              <div class="bar mp"><div id="hud-mp-fill" class="fill"></div><span id="hud-mp-text"></span></div>
              <div class="bar exp"><div id="hud-exp-fill" class="fill"></div><span id="hud-exp-text"></span></div>
            </div>
            <div class="hud-line2">
              <span id="hud-mapname" class="hud-mapname"></span>
              <span id="hud-gold" class="hud-gold">💰 0</span>
            </div>
          </div>
        </div>
        <div class="hud-right">
          <div id="minimap-wrap"><canvas id="minimap-canvas" width="160" height="160"></canvas></div>
          <div class="hud-right-row">
            <div id="mode-select">
              <span class="mode-cap">PK</span>
              <select id="mode-sel">
                <option value="0">${T('ui.mode_peace')}</option>
                <option value="1">${T('ui.mode_all')}</option>
                <option value="2">${T('ui.mode_guild')}</option>
                <option value="3">${T('ui.mode_justice')}</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div id="target-bar" style="display:none">
        <div class="tb-name" id="target-name"></div>
        <div class="tb-hp"><div id="target-hp-fill"></div></div>
        <span class="tb-num" id="target-hp-text"></span>
      </div>
      <div id="sys-msg"></div>
      <div id="announce-bar"></div>
      <div id="bottom-ui">
        <div class="bu-rail"></div>
        <div class="bu-left">
          <div class="orb-wrap">
            <div class="orb hp-orb"><div class="orb-liquid" id="orb-hp"></div><div class="orb-gloss"></div><span class="orb-text" id="orb-hp-text"></span></div>
            <span class="orb-cap">HP</span>
          </div>
          <div class="bu-chat">
            <div id="chat-box"></div>
            <div id="chat-panel">
              <div id="chat-channels">
                <button data-ch="world">${T('ui.ch_world')}</button>
                <button data-ch="guild">${T('ui.ch_guild')}</button>
                <button data-ch="private">${T('ui.ch_private')}</button>
              </div>
              <input id="chat-input" placeholder="" />
              <button id="chat-send">${T('ui.send')}</button>
            </div>
          </div>
        </div>
        <div class="bu-center">
          <div id="skill-bar"></div>
        </div>
        <div class="bu-right">
          <div id="action-bar">
            <button class="abtn" data-panel="bag" title="${T('ui.bag')}">🎒<span>${T('ui.bag')}</span></button>
            <button class="abtn" data-panel="char" title="${T('ui.attributes')}">👤<span>${T('ui.attributes')}</span></button>
            <button class="abtn" data-panel="skills" title="${T('ui.skills')}">📖<span>${T('ui.skills')}</span></button>
            <button class="abtn" data-panel="guild" title="${T('ui.guild')}">⚔️<span>${T('ui.guild')}</span></button>
            <button class="abtn" data-panel="auction" title="${T('ui.auction')}">🏛️<span>${T('ui.auction')}</span></button>
            <button class="abtn" data-panel="signin" title="${T('ui.signin')}">🎁<span>${T('ui.signin')}</span></button>
            <button class="abtn" data-panel="ranking" title="${T('ui.ranking')}">🏆<span>${T('ui.ranking')}</span></button>
            <button class="abtn" data-panel="settings" title="${T('ui.settings')}">⚙️<span>${T('ui.settings')}</span></button>
            <button class="abtn" data-panel="help" title="${T('ui.help')}">❓<span>${T('ui.help')}</span></button>
          </div>
          <div class="orb-wrap">
            <div class="orb mp-orb"><div class="orb-liquid" id="orb-mp"></div><div class="orb-gloss"></div><span class="orb-text" id="orb-mp-text"></span></div>
            <span class="orb-cap">MP</span>
          </div>
        </div>
      </div>
      <div id="panel-layer"></div>
      <div id="joystick"><div id="joystick-base"><div id="joystick-knob"></div></div></div>
    `;
    // chat
    $('chat-send').onclick = sendChat;
    $('chat-input').addEventListener('keydown', e => { if (e.code === 'Enter') sendChat(); });
    $('chat-channels').querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        chatChannel = b.dataset.ch;
        $('chat-channels').querySelectorAll('button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        $('chat-input').placeholder = chatChannel === 'private' ? T('ui.to_whom') + '(玩家名) ' : '';
        privateTarget = '';
      };
    });
    $('chat-channels').querySelector('[data-ch="world"]').classList.add('active');
    // action buttons
    $('action-bar').querySelectorAll('.abtn').forEach(b => {
      b.onclick = () => togglePanel(b.dataset.panel);
    });
    // attack mode
    $('mode-sel').value = String(G.state.self.attackMode || 0);
    $('mode-sel').onchange = () => Net.send('attackmode', parseInt($('mode-sel').value, 10));
    // skill bar
    renderSkillBar();
    // minimap canvas
    drawMinimap();
    // 點小地圖 → 放大世界地圖(傳奇式)
    const mm = $('minimap-wrap');
    if (mm) {
      mm.title = T('ui.map_hint');
      mm.onclick = () => togglePanel('map');
    }
  }

  function sendChat() {
    const input = $('chat-input');
    const text = input.value.trim();
    if (!text) return;
    if (text.startsWith('/gm ')) {
      Net.send('gm', text.slice(4));
      input.value = '';
      return;
    }
    if (chatChannel === 'private') {
      if (!privateTarget) {
        privateTarget = text.split(' ')[0];
        input.value = '';
        input.placeholder = '對 ' + privateTarget + ' 說:';
        return;
      }
      Net.send('chat', { ch: 'private', text, target: privateTarget });
    } else {
      Net.send('chat', { ch: chatChannel, text });
    }
    input.value = '';
  }

  function renderSkillBar() {
    const bar = $('skill-bar');
    bar.innerHTML = '';
    const s = G.state.self;
    if (!s) return;
    const PASSIVE = { warrior_basic: 1 };
    const ids = Object.keys(s.skills || {}).filter(id => !PASSIVE[id]).slice(0, 8);
    for (let i = 0; i < 8; i++) {
      const sk = ids[i];
      G.state.skillSlots[i] = sk || '';
      const btn = document.createElement('button');
      btn.className = 'skill-slot' + (sk ? '' : ' empty');
      if (!sk) {
        btn.innerHTML = `<b>${i + 1}</b>`;
        btn.disabled = true;
        bar.appendChild(btn);
        continue;
      }
      const full = T('skill.' + sk) || sk;
      const short = full.slice(0, 2);
      const rec = s.skills[sk];
      const lv = (rec && typeof rec === 'object' ? rec.level : rec) || 1;
      btn.title = `${full} Lv${lv}  [${i + 1}]`;
      btn.innerHTML = `<b>${i + 1}</b><i>${escapeHtml(short)}</i><s>${lv}</s>`;
      btn.onclick = () => {
        const target = G.state.selectedTarget;
        Net.send('cast', { skill: sk, target });
      };
      bar.appendChild(btn);
    }
  }

  function refreshSelf() {
    const s = G.state.self;
    if (!s) return;
    $('hud-name').textContent = s.name;
    $('hud-class').textContent = T(['class.warrior', 'class.wizard', 'class.taoist'][s.classId - 1]);
    $('hud-level').textContent = 'Lv' + s.level;
    const hpPct = Math.max(0, Math.min(1, s.hp / s.maxHp));
    const mpPct = Math.max(0, Math.min(1, s.mp / s.maxMp));
    const expPct = s.expNext > 0 ? Math.min(1, s.exp / s.expNext) : 1;
    $('hud-hp-fill').style.width = (hpPct * 100) + '%';
    $('hud-mp-fill').style.width = (mpPct * 100) + '%';
    $('hud-exp-fill').style.width = (expPct * 100) + '%';
    $('hud-hp-text').textContent = `${Math.ceil(s.hp)}/${s.maxHp}`;
    $('hud-mp-text').textContent = `${Math.ceil(s.mp)}/${s.maxMp}`;
    $('hud-exp-text').textContent = `經驗 ${s.exp}/${s.expNext}`;
    // 紅藍球:液面高度,不是圓餅圖
    const orbHp = $('orb-hp'), orbMp = $('orb-mp');
    if (orbHp) {
      const cut = (1 - hpPct) * 100;
      orbHp.style.background = `linear-gradient(180deg,#1c0503 0%,#1c0503 ${cut}%,#ff5a38 ${cut}%,#c01808 62%,#7a0a04 100%)`;
      $('orb-hp-text').textContent = Math.ceil(s.hp);
    }
    if (orbMp) {
      const cut = (1 - mpPct) * 100;
      orbMp.style.background = `linear-gradient(180deg,#030a1c 0%,#030a1c ${cut}%,#5aa8ff ${cut}%,#1c50c8 62%,#0a2478 100%)`;
      $('orb-mp-text').textContent = Math.ceil(s.mp);
    }
    $('hud-gold').textContent = '💰 ' + s.gold.toLocaleString();
    if (G.state.map) {
      $('hud-mapname').textContent = T(G.state.map.name || '') || G.state.map.id;
    }
    // avatar color by class
    $('hud-avatar').style.background = ['#b33', '#36c', '#3a6'][s.classId - 1];
    $('hud-avatar').textContent = s.name.slice(0, 1);
    // panel refresh if open
    if (panelOpen.has('char')) renderCharPanel();
    if (panelOpen.has('bag')) renderBagPanel();
    if (panelOpen.has('skills')) renderSkillsPanel();
  }

  const MAP_GROUND = {
    grass: '#2f3a1e', town: '#3b421f', cave: '#1a1712', dungeon: '#15151d',
    temple: '#2a2117', mine: '#211b11', castle: '#26241f',
  };
  const MAP_ROAD = '#6e5d3f';
  const MAP_PLAZA = '#5c574b';
  const MAP_WATER = '#24434b';
  const MAP_BLOCK = 'rgba(132,106,66,0.78)';

  function mapTileColor(m, i) {
    if (!m.ground) return MAP_GROUND[m.theme] || '#1a1a1a';
    const g = m.ground[i];
    if (m.theme === 'town' || m.theme === 'grass') {
      if (g >= 8 && g <= 13) return MAP_WATER;
      if (g >= 14 && g <= 23) return MAP_ROAD;
      if (g >= 63) return MAP_PLAZA;
      if (g >= 5 && g <= 7) return '#4a4028';
    }
    if (m.theme === 'castle') return '#45413a';
    return MAP_GROUND[m.theme] || '#2a2a22';
  }

  // 小地圖與大地圖共用同一套繪製,羊皮地圖風格
  function drawMapTo(canvas, size) {
    if (!canvas) return;
    if (canvas.width !== size) canvas.width = size;
    if (canvas.height !== size) canvas.height = size;
    const ctx = canvas.getContext('2d');
    const m = G.state.map;
    const me = G.state.self;
    if (!m || !me) return;
    ctx.clearRect(0, 0, size, size);
    const scale = size / Math.max(m.w, m.h);
    const ox = (size - m.w * scale) / 2;
    const oy = (size - m.h * scale) / 2;

    // 地形:逐格上色,讓道路/廣場/草地一眼可辨
    ctx.fillStyle = MAP_GROUND[m.theme] || '#181818';
    ctx.fillRect(0, 0, size, size);
    if (m.ground) {
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) {
          const i = y * m.w + x;
          ctx.fillStyle = mapTileColor(m, i);
          ctx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
        }
      }
    }
    // 阻擋格:建築/城牆/樹木
    if (m.blocked) {
      ctx.fillStyle = MAP_BLOCK;
      for (let i = 0; i < m.w * m.h; i++) {
        if (!m.blocked[i]) continue;
        ctx.fillRect(ox + (i % m.w) * scale, oy + Math.floor(i / m.w) * scale, Math.max(1, scale), Math.max(1, scale));
      }
    }
    // 傳送點
    for (const p of m.portals || []) {
      const px = ox + (p.fromX + 0.5) * scale, py = oy + (p.fromY + 0.5) * scale;
      ctx.fillStyle = '#55ccff';
      ctx.beginPath(); ctx.arc(px, py, Math.max(2, size / 90), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // NPC
    for (const n of m.npcs || []) {
      const px = ox + (n.x + 0.5) * scale, py = oy + (n.y + 0.5) * scale;
      ctx.fillStyle = '#ffcc33';
      ctx.fillRect(px - Math.max(1.5, size / 160), py - Math.max(1.5, size / 160), Math.max(3, size / 80), Math.max(3, size / 80));
    }
    // 其他玩家
    for (const e of G.state.entities.values()) {
      if (e.kind !== 'player') continue;
      if (me && e.id === me.id) continue;
      ctx.fillStyle = '#f0f0f0';
      const d = Math.max(2, size / 120);
      ctx.fillRect(ox + e.x * scale - d / 2, oy + e.y * scale - d / 2, d, d);
    }
    // 怪物
    for (const e of G.state.entities.values()) {
      if (e.kind !== 'monster') continue;
      ctx.fillStyle = '#ff6040';
      const d = Math.max(1.5, size / 200);
      ctx.fillRect(ox + e.x * scale, oy + e.y * scale, d, d);
    }
    // 自己:金點 + 黑心
    const sx = ox + me.x * scale, sy = oy + me.y * scale;
    const rr = Math.max(3, size / 60);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(sx, sy, rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1a1008';
    ctx.beginPath(); ctx.arc(sx, sy, rr * 0.42, 0, Math.PI * 2); ctx.fill();

    // 邊框
    ctx.strokeStyle = '#6a4e20';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, m.w * scale, m.h * scale);
    if (size >= 300) {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      for (let x = 0; x <= m.w; x += 10) {
        ctx.beginPath();
        ctx.moveTo(ox + x * scale, oy);
        ctx.lineTo(ox + x * scale, oy + m.h * scale);
        ctx.stroke();
      }
      for (let y = 0; y <= m.h; y += 10) {
        ctx.beginPath();
        ctx.moveTo(ox, oy + y * scale);
        ctx.lineTo(ox + m.w * scale, oy + y * scale);
        ctx.stroke();
      }
    }
  }

  function drawMinimap() {
    drawMapTo($('minimap-canvas'), 160);
  }

  // ============ panels ============
  function togglePanel(name) {
    if (panelOpen.has(name)) {
      closePanel(name);
    } else {
      openPanel(name);
    }
  }

  function openPanel(name) {
    panelOpen.add(name);
    SFX.play('open');
    const layer = $('panel-layer');
    let html = '';
    switch (name) {
      case 'bag': html = panelBag(); break;
      case 'char': html = panelChar(); break;
      case 'skills': html = panelSkills(); break;
      case 'guild': html = panelGuild(); break;
      case 'auction': html = panelAuction(); break;
      case 'signin': html = panelSignin(); break;
      case 'ranking': html = panelRanking(); break;
      case 'settings': html = panelSettings(); break;
      case 'help': html = panelHelp(); break;
      case 'map': html = panelMap(); break;
    }
    const div = document.createElement('div');
    div.className = 'panel';
    div.id = 'panel-' + name;
    div.innerHTML = html;
    layer.appendChild(div);
    bindPanel(name);
  }

  function closePanel(name) {
    panelOpen.delete(name);
    const el = $('panel-' + name);
    if (el) el.remove();
  }

  function closePanels() {
    for (const name of [...panelOpen]) closePanel(name);
  }

  function bindPanel(name) {
    const el = $('panel-' + name);
    if (!el) return;
    el.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closePanel(name));
    switch (name) {
      case 'bag': bindBag(el); break;
      case 'char': bindChar(el); break;
      case 'skills': bindSkills(el); break;
      case 'guild': bindGuild(el); break;
      case 'auction': bindAuction(el); break;
      case 'signin': bindSignin(el); break;
      case 'ranking': {
        loadRanking('levels');
        el.querySelectorAll('[data-rk]').forEach(b => {
          b.onclick = () => {
            el.querySelectorAll('[data-rk]').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            loadRanking(b.dataset.rk);
          };
        });
        break;
      }
      case 'settings': bindSettings(el); break;
      case 'map': drawMapTo($('world-map-canvas'), 680); break;
    }
  }

  function itemHtml(item, opts = {}) {
    if (!item) return '<div class="cell empty"></div>';
    const qColors = ['#d8d8d8', '#4cff4c', '#4cb8ff', '#c44cff', '#ffcc33'];
    const qNames = ['quality.white', 'quality.green', 'quality.blue', 'quality.purple', 'quality.gold'];
    const name = T(item.def && item.def.startsWith('item.') ? item.def : 'item.' + item.def) || item.def;
    const color = qColors[item.q] || '#ffffff';
    let title = `${name} [${T(qNames[item.q] || '')}]`;
    if (item.bonus && Object.keys(item.bonus).length > 0) {
      for (const [k, v] of Object.entries(item.bonus)) {
        title += `\n+${v} ${T('stat.' + k) || k}`;
      }
    }
    return `<div class="cell item-cell" data-uid="${item.uid}" style="color:${color}" title="${escapeHtml(title)}">
      ${itemIcon(item)}<span class="cnt">${item.n > 1 ? item.n : ''}</span></div>`;
  }

  function itemIcon(item) {
    const def = item.def;
    const spriteId = ATLAS.ITEM_ICONS[def] || (def && def.startsWith('item.') ? def : 'item_gem_gold');
    // map item def id to icon key
    const keyMap = { p_hp_s: 'potion_red', p_hp_m: 'potion_red', p_hp_l: 'potion_red', p_mp_s: 'potion_blue', p_mp_m: 'potion_blue', p_mp_l: 'potion_blue', p_hpmp: 'potion_both' };
    const iconKey = keyMap[def] || (def || '').split('_')[0];
    const emojis = {
      sword: '🗡️', staff: '🪄', fan: '🪭', armor: '🥋', helmet: '🪖', necklace: '📿', ring: '💍',
      bracelet: '⛓️', medal: '🎖️', potion_red: '🧪', potion_blue: '🧪', potion_both: '🧪',
      book: '📕', ore_copper: '🪨', ore_silver: '🪨', ore_gold: '🪨', token: '🎫', pickaxe: '⛏️',
      scroll: '📜', elixir: '⚗️',
    };
    return `<span class="item-emoji">${emojis[iconKey] || emojis[def] || '✨'}</span>`;
  }

  // ---- bag ----
  function panelBag() {
    const s = G.state.self;
    let cells = '';
    for (let i = 0; i < 40; i++) {
      cells += itemHtml(s.bag[i] || null);
    }
    let whCells = '';
    for (let i = 0; i < 40; i++) {
      whCells += itemHtml(s.warehouse[i] || null, { wh: true });
    }
    return `
      <div class="panel-title">${T('ui.bag')} (${s.bag.filter(x => x).length}/40) <button class="x" data-close>✕</button></div>
      <div class="bag-grid">${cells}</div>
      <div class="item-actions" id="item-actions">
        <button data-act="use">${T('ui.use')}</button>
        <button data-act="equip">${T('ui.equip_btn')}</button>
        <button data-act="sell">${T('ui.sell')}</button>
        <button data-act="drop">${T('ui.drop')}</button>
        <button data-act="warehouse">${T('ui.put_warehouse')}</button>
        <button data-act="auction">${T('ui.auction')}</button>
      </div>
      <div class="panel-subtitle">${T('ui.warehouse')} (${s.warehouse.length}/100)</div>
      <div class="bag-grid wh">${whCells}</div>`;
  }

  let selectedItemUid = null;
  function bindBag(el) {
    el.querySelectorAll('.item-cell').forEach(cell => {
      cell.onclick = () => {
        el.querySelectorAll('.item-cell').forEach(x => x.classList.remove('selected'));
        cell.classList.add('selected');
        selectedItemUid = cell.dataset.uid;
      };
    });
    el.querySelectorAll('[data-act]').forEach(b => {
      b.onclick = () => {
        if (!selectedItemUid) return;
        const act = b.dataset.act;
        switch (act) {
          case 'use': Net.send('use', selectedItemUid); break;
          case 'equip': Net.send('equip', { slot: 'auto', uid: selectedItemUid }); break;
          case 'sell': Net.send('shop', { op: 'sell', uid: selectedItemUid, n: 1 }); break;
          case 'drop': Net.send('drop', { uid: selectedItemUid, n: 1 }); break;
          case 'warehouse': Net.send('warehouse', { op: 'put', uid: selectedItemUid }); break;
          case 'auction': openAuctionPut(selectedItemUid); break;
        }
        selectedItemUid = null;
      };
    });
  }

  function renderBagPanel() {
    const el = $('panel-bag');
    if (!el) return;
    const html = panelBag();
    const newEl = document.createElement('div');
    newEl.className = 'panel';
    newEl.id = 'panel-bag';
    newEl.innerHTML = html;
    el.replaceWith(newEl);
    bindBag(newEl);
  }

  // ---- char/equip ----
  function panelChar() {
    const s = G.state.self;
    const slots = ['weapon', 'armor', 'helmet', 'necklace', 'ring1', 'ring2', 'bracelet1', 'bracelet2', 'medal'];
    let equipCells = '';
    for (const slot of slots) {
      equipCells += `<div class="equip-slot" data-slot="${slot}">
        <div class="slot-label">${T('slot.' + slot)}</div>
        ${itemHtml(s.equip[slot] || null)}
      </div>`;
    }
    const stats = [
      ['stat.atk', `${s.atkMin}-${s.atkMax}`],
      ['stat.magic', s.magic], ['stat.tao', s.tao],
      ['stat.def', s.def], ['stat.mdef', s.mdef],
      ['stat.acc', s.acc], ['stat.agi', s.agi],
      ['stat.luck', s.luck], ['stat.weight', `${s.weight}/${s.maxWeight}`],
      ['stat.pk', s.pk],
    ];
    const statRows = stats.map(([k, v]) => `<div class="stat-row"><span>${T(k)}</span><span>${v}</span></div>`).join('');
    return `
      <div class="panel-title">${T('ui.attributes')} <button class="x" data-close>✕</button></div>
      <div class="char-panel">
        <div class="equip-grid">${equipCells}</div>
        <div class="stats-box">${statRows}</div>
      </div>`;
  }

  function bindChar(el) {
    el.querySelectorAll('.equip-slot .item-cell').forEach(cell => {
      cell.onclick = () => {
        const slot = cell.closest('.equip-slot').dataset.slot;
        Net.send('unequip', { slot });
      };
    });
  }

  function renderCharPanel() {
    const el = $('panel-char');
    if (!el) return;
    const newEl = document.createElement('div');
    newEl.className = 'panel';
    newEl.id = 'panel-char';
    newEl.innerHTML = panelChar();
    el.replaceWith(newEl);
    bindChar(newEl);
  }

  // ---- skills ----
  function panelSkills() {
    const s = G.state.self;
    const rows = Object.entries(s.skills || {}).map(([id, sk]) => `
      <div class="skill-row" data-skill="${id}">
        <span class="skill-name">${T('skill.' + id) || id}</span>
        <span class="skill-lv">Lv${sk.level}</span>
        <span class="skill-desc">${T('skill.d_' + id) || ''}</span>
      </div>`).join('');
    return `
      <div class="panel-title">${T('ui.skills')} <button class="x" data-close>✕</button></div>
      <div class="skills-list">${rows || T('msg.skill_unknown')}</div>`;
  }

  function bindSkills(el) {
    el.querySelectorAll('.skill-row').forEach(row => {
      row.onclick = () => {
        const skill = row.dataset.skill;
        Net.send('cast', { skill, target: G.state.selectedTarget });
      };
    });
  }

  function renderSkillsPanel() {
    const el = $('panel-skills');
    if (!el) return;
    const newEl = document.createElement('div');
    newEl.className = 'panel';
    newEl.id = 'panel-skills';
    newEl.innerHTML = panelSkills();
    el.replaceWith(newEl);
    bindSkills(newEl);
  }

  // ---- shop ----
  function openShop(shopId) {
    shopCtx = shopId;
    Net.send('shop', { op: 'list', shopId });
    panelOpen.add('shop');
  }

  function onShopList(data) {
    const old = $('panel-shop');
    if (old) old.remove();
    let rows = '';
    for (const it of data.items) {
      rows += `<div class="shop-row">
        <span class="shop-name">${T(it.name) || it.name}</span>
        <span class="shop-price">${it.price} 💰</span>
        <button class="btn-sm" data-buy="${it.item}">${T('ui.buy')}</button>
      </div>`;
    }
    const div = document.createElement('div');
    div.className = 'panel';
    div.id = 'panel-shop';
    div.innerHTML = `<div class="panel-title">${T('ui.shop')} <button class="x" data-close>✕</button></div>
      <div class="shop-list">${rows}</div>`;
    $('panel-layer').appendChild(div);
    div.querySelector('[data-close]').onclick = () => { div.remove(); panelOpen.delete('shop'); };
    div.querySelectorAll('[data-buy]').forEach(b => {
      b.onclick = () => {
        Net.send('shop', { op: 'buy', shopId: shopCtx, item: b.dataset.buy, n: 1 });
        SFX.play('coins');
      };
    });
  }

  // ---- warehouse standalone ----
  function openWarehouse() {
    Net.send('warehouse', { op: 'put', uid: '__none__' });
  }

  // ---- guild ----
  function panelGuild() {
    const g = G.state.guild;
    if (!g) {
      return `
        <div class="panel-title">${T('ui.guild')} <button class="x" data-close>✕</button></div>
        <div class="guild-empty">
          <p>${T('msg.no_guild')}</p>
          <p>${T('msg.guild_level')}</p>
          <input id="guild-name-input" placeholder="${T('ui.guild_name')}" maxlength="10" />
          <button class="btn btn-gold" data-guild="create">${T('ui.create_guild')}</button>
        </div>`;
    }
    const members = g.members.map(m => `
      <div class="member-row">
        <span>${escapeHtml(m.name)}</span>
        <span>Lv${m.level}</span>
        <span>${m.online ? '🟢' : '⚪'}</span>
        <span>${m.rank === 2 ? T('ui.leader') : m.rank === 1 ? T('ui.vice') : T('ui.member')}</span>
      </div>`).join('');
    return `
      <div class="panel-title">${T('ui.guild')} — ${escapeHtml(g.name)} <button class="x" data-close>✕</button></div>
      <div class="guild-info">
        <p>${T('ui.leader')}: ${escapeHtml(g.leader)} · ${T('ui.online')}: ${g.members.filter(m => m.online).length}/${g.members.length}</p>
        <p>${T('ui.notice')}: ${escapeHtml(g.notice || '-')}</p>
      </div>
      <div class="guild-actions">
        <input id="guild-target" placeholder="${T('ui.name')}" />
        <button class="btn-sm" data-guild="invite">${T('ui.join_guild')}</button>
        <button class="btn-sm" data-guild="kick">${T('ui.kick')}</button>
        <button class="btn-sm" data-guild="rank">${T('ui.promote')}</button>
        <button class="btn-sm" data-guild="transfer">${T('ui.transfer')}</button>
        <button class="btn-sm" data-guild="leave">${T('ui.leave_guild')}</button>
        <button class="btn-sm btn-red" data-guild="disband">${T('ui.disband_guild')}</button>
      </div>
      <div class="members-list">${members}</div>`;
  }

  function bindGuild(el) {
    el.querySelectorAll('[data-guild]').forEach(b => {
      b.onclick = () => {
        const op = b.dataset.guild;
        const target = $('guild-target') ? $('guild-target').value.trim() : '';
        if (op === 'create') {
          const name = $('guild-name-input').value.trim();
          Net.send('guild', { op, name });
        } else if (op === 'invite' || op === 'kick' || op === 'rank' || op === 'transfer') {
          if (!target) return;
          Net.send('guild', { op, name: target, rank: op === 'rank' ? 1 : 0 });
        } else {
          Net.send('guild', { op });
        }
        SFX.play('click');
      };
    });
  }

  function onGuildInfo(data) {
    G.state.guild = data.guild;
    if (panelOpen.has('guild')) {
      const el = $('panel-guild');
      if (el) {
        const newEl = document.createElement('div');
        newEl.className = 'panel';
        newEl.id = 'panel-guild';
        newEl.innerHTML = panelGuild();
        el.replaceWith(newEl);
        bindGuild(newEl);
      }
    }
  }

  function onGuildInvite(data) {
    if (confirm(`${data.inviter} ${T('msg.invited')} — ${data.name}?`)) {
      Net.send('guild', { op: 'accept', accept: true });
    } else {
      Net.send('guild', { op: 'accept', accept: false });
    }
  }

  // ---- auction ----
  function panelAuction() {
    const filterOpts = ['all', 'weapon', 'armor', 'helmet', 'necklace', 'ring', 'bracelet', 'medal', 'potion', 'book', 'ore', 'material']
      .map(f => `<option value="${f}" ${f === auctionFilter ? 'selected' : ''}>${f === 'all' ? T('ui.filter_all') : T('ui.filter_' + f) || f}</option>`).join('');
    const rows = (G.state.auctionItems || []).map(a => `
      <div class="auction-row">
        <span style="color:${['#d8d8d8', '#4cff4c', '#4cb8ff', '#c44cff', '#ffcc33'][a.q]}">${T(a.name) || a.name}${a.n > 1 ? ' x' + a.n : ''}</span>
        <span>Lv${a.levelReq}+</span>
        <span>${a.price.toLocaleString()} 💰</span>
        <button class="btn-sm" data-buy="${a.id}">${T('ui.buy')}</button>
      </div>`).join('');
    return `
      <div class="panel-title">${T('ui.auction')} <button class="x" data-close>✕</button></div>
      <div class="auction-filters">
        <select id="auction-filter">${filterOpts}</select>
        <button class="btn-sm" data-a="refresh">🔄</button>
      </div>
      <div class="auction-list">${rows || '—'}</div>`;
  }

  function bindAuction(el) {
    el.querySelectorAll('[data-buy]').forEach(b => {
      b.onclick = () => {
        Net.send('auction', { op: 'buy', id: parseInt(b.dataset.buy, 10) });
        SFX.play('coins');
      };
    });
    const f = $('auction-filter');
    if (f) f.onchange = () => {
      auctionFilter = f.value;
      Net.send('auction', { op: 'list', filter: auctionFilter, page: auctionPage });
    };
    el.querySelectorAll('[data-a]').forEach(b => {
      b.onclick = () => Net.send('auction', { op: 'list', filter: auctionFilter, page: auctionPage });
    });
  }

  function onAuctionList(data) {
    G.state.auctionItems = data.items;
    const el = $('panel-auction');
    if (el) {
      const newEl = document.createElement('div');
      newEl.className = 'panel';
      newEl.id = 'panel-auction';
      newEl.innerHTML = panelAuction();
      el.replaceWith(newEl);
      bindAuction(newEl);
    }
  }

  function openAuctionPut(uid) {
    const price = prompt(T('ui.price') + ':');
    if (!price) return;
    Net.send('auction', { op: 'put', uid, price: parseInt(price, 10) });
  }

  // ---- signin ----
  function panelSignin() {
    const s = G.state.self;
    const today = new Date();
    const ystr = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    const done = s.signin && s.signin.last === ystr;
    return `
      <div class="panel-title">${T('ui.signin')} <button class="x" data-close>✕</button></div>
      <div class="signin-box">
        <p>${T('ui.signin')}: ${done ? '✅ ' + T('msg.signed_today') : '⬜'}</p>
        <p>${T('msg.signin_done', { day: 1, gold: 100 })}</p>
        ${done ? '' : `<button class="btn btn-gold" data-signin>${T('ui.signin')}</button>`}
      </div>`;
  }

  function bindSignin(el) {
    el.querySelectorAll('[data-signin]').forEach(b => {
      b.onclick = () => {
        Net.send('signin', {});
        SFX.play('coins');
        setTimeout(() => { closePanel('signin'); }, 600);
      };
    });
  }

  // ---- ranking ----
  function panelRanking() {
    return `
      <div class="panel-title">${T('ui.ranking')} <button class="x" data-close>✕</button></div>
      <div class="ranking-tabs">
        <button data-rk="levels" class="active">${T('stat.level')}</button>
        <button data-rk="gold">${T('stat.gold')}</button>
        <button data-rk="pk">${T('stat.pk')}</button>
      </div>
      <div class="ranking-list" id="ranking-list">${T('ui.attack_hint')}</div>`;
  }

  async function loadRanking(kind) {
    try {
      const data = await Net.api('GET', '/ranking');
      const list = data[kind] || [];
      const el = $('ranking-list');
      if (!el) return;
      el.innerHTML = list.map((r, i) => `
        <div class="member-row">
          <span>${i + 1}. ${escapeHtml(r.name)}</span>
          <span>${T(['class.warrior', 'class.wizard', 'class.taoist'][(r.cls || 1) - 1] || '')}</span>
          <span>Lv${r.level}</span>
          <span>${kind === 'levels' ? '─' : kind === 'gold' ? r.gold.toLocaleString() + ' 💰' : r.pk}</span>
        </div>`).join('') || '—';
    } catch (e) { /* ignore */ }
  }

  // ---- settings ----
  function panelSettings() {
    const s = G.state.self;
    return `
      <div class="panel-title">${T('ui.settings')} <button class="x" data-close>✕</button></div>
      <div class="settings-box">
        <label><input type="checkbox" id="set-autopickup" ${s.settings && s.settings.autoPickup ? 'checked' : ''} /> ${T('ui.auto_pickup')}</label>
        <label>${T('ui.language')}:
          <select id="set-lang">
            <option value="zh-CN" ${I18N.lang === 'zh-CN' ? 'selected' : ''}>简体中文</option>
            <option value="zh-TW" ${I18N.lang === 'zh-TW' ? 'selected' : ''}>繁體中文</option>
          </select>
        </label>
        <label><input type="checkbox" id="set-sound" checked /> 🔊</label>
        <button class="btn" id="set-apply">${T('ui.confirm')}</button>
      </div>`;
  }

  function bindSettings(el) {
    $('set-apply').onclick = async () => {
      const auto = $('set-autopickup').checked;
      const lang = $('set-lang').value;
      const sound = $('set-sound').checked;
      SFX.setEnabled(sound);
      localStorage.setItem('lcl-sound', sound ? '1' : '0');
      Net.send('settings', { autoPickup: auto, lang });
      if (lang !== I18N.lang) {
        await I18N.load(lang);
        applyLang();
        buildHud();
        refreshSelf();
      }
      closePanel('settings');
    };
  }

  // ---- world map ----
  function panelMap() {
    return `
      <div class="panel-title">${T('ui.world_map')} — ${T((G.state.map && G.state.map.name) || '')} <button class="x" data-close>✕</button></div>
      <div class="world-map-wrap"><canvas id="world-map-canvas" width="680" height="680"></canvas></div>
      <div class="map-legend">
        <span><i style="background:#ffd94a"></i>${T('ui.map_you')}</span>
        <span><i style="background:#ffcc33"></i>${T('ui.map_npc')}</span>
        <span><i style="background:#55ccff"></i>${T('ui.map_portal')}</span>
        <span><i style="background:#ff6040"></i>${T('ui.map_monster')}</span>
        <span><i style="background:#846a42"></i>${T('ui.map_blocked')}</span>
      </div>
      <div class="map-hint">${T('ui.map_hint')}</div>`;
  }

  // ---- help ----
  function panelHelp() {
    return `
      <div class="panel-title">${T('ui.help')} <button class="x" data-close>✕</button></div>
      <div class="help-box">
        <p>WASD/方向鍵 移動 · 滑鼠左鍵點擊怪物攻擊 · 右鍵亦攻擊</p>
        <p>F/空白鍵 攻擊或拾取 · B 背包 · C 屬性 · K 技能 · G 行會 · Y 拍賣</p>
        <p>1-8 快捷技能 · 滾輪縮放 · ESC 關閉面板</p>
        <p>GM指令(僅GM): /gm help</p>
      </div>`;
  }

  // ---- NPC ----
  function openNpc(npcId) {
    const id = npcId.replace('npc_', '');
    const npc = (G.state.map.npcs || []).find(n => n.id === id);
    if (!npc) return;
    if (npc.role === 'shop') {
      openShop(npc.shop);
    } else if (npc.role === 'warehouse') {
      togglePanel('bag');
    } else if (npc.role === 'auction') {
      togglePanel('auction');
      Net.send('auction', { op: 'list', filter: auctionFilter, page: 0 });
    } else if (npc.role === 'guild') {
      Net.send('guild', { op: 'info' });
      togglePanel('guild');
    } else if (npc.role === 'quest') {
      Net.send('quest', { op: 'state' });
    } else if (npc.role === 'teleport') {
      showTeleportDialog();
    } else if (npc.role === 'mine') {
      Net.send('mine', { list: true });
    }
  }

  function showTeleportDialog() {
    const map = G.state.map;
    const portals = map.portals || [];
    let rows = portals.map(p => `<button class="btn" data-portal="${p.id}">${T(p.toMap) || p.toMap}${p.minLevel ? ' (Lv' + p.minLevel + '+)' : ''}</button>`).join('');
    if (!rows) rows = T('msg.unknown');
    const div = document.createElement('div');
    div.className = 'panel';
    div.id = 'panel-teleport';
    div.innerHTML = `<div class="panel-title">${T('ui.teleport')} <button class="x">✕</button></div><div class="teleport-list">${rows}</div>`;
    $('panel-layer').appendChild(div);
    div.querySelector('.x').onclick = () => div.remove();
    div.querySelectorAll('[data-portal]').forEach(b => {
      b.onclick = () => {
        Net.send('teleport', { to: b.dataset.portal });
        div.remove();
        SFX.play('teleport');
      };
    });
  }

  // ---- siege ----
  function onSiegeStatus(data) {
    G.state.siege = data;
    const el = $('panel-siege');
    if (!el) return;
    let html = `
      <div class="panel-title">${T('ui.siege_info')} <button class="x" data-close>✕</button></div>
      <div class="siege-box">
        <p>${T('ui.defender')}: ${data.defender || T('ui.no_defender')}</p>
        <p>${data.state === 'war' ? '⚔️ ' + T('msg.siege_start', { defender: data.defender }) : ''}</p>
        ${G.state.self && G.state.self.guildId ? `<button class="btn btn-gold" data-siege-apply>${T('ui.apply_siege')}</button>` : ''}
      </div>`;
    el.innerHTML = html;
    el.querySelector('[data-close]').onclick = () => closePanel('siege');
    const apply = el.querySelector('[data-siege-apply]');
    if (apply) apply.onclick = () => { Net.send('siege', { op: 'apply' }); };
  }

  // ---- ore nodes ----
  function onOres(data) {
    G.state.oreNodes = data.nodes;
  }

  // ---- quest ----
  function onQuestState(data) {
    const div = document.createElement('div');
    div.className = 'panel';
    div.id = 'panel-quest';
    div.innerHTML = `
      <div class="panel-title">${T('ui.quest')} <button class="x">✕</button></div>
      <div class="quest-box">
        <p>${T('npc.d_quest')}</p>
        <p>${T('ui.attack_hint')}</p>
        <p>進度: ${data.kills}/10</p>
      </div>`;
    $('panel-layer').appendChild(div);
    div.querySelector('.x').onclick = () => div.remove();
  }

  // ============ socket callbacks ============
  function onSocketConnected() {
    document.getElementById('conn-status').textContent = '🟢';
  }
  function onSocketDisconnected(msg) {
    const el = document.getElementById('conn-status');
    if (el) el.textContent = '🔴';
  }

  function updateTargetBar() {
    const bar = $('target-bar');
    if (!bar) return;
    const id = G.state.selectedTarget;
    const e = id ? G.state.entities.get(id) : null;
    if (!e || e.kind === 'item' || e.kind === 'fire' || e.hp === undefined) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    bar.dataset.kind = e.kind;
    const nm = e.name ? (T(e.name) || e.name) : '';
    $('target-name').textContent = nm + (e.level ? '  Lv' + e.level : '');
    const pct = Math.max(0, Math.min(1, e.hp / (e.maxHp || 1)));
    $('target-hp-fill').style.width = (pct * 100) + '%';
    $('target-hp-text').textContent = `${Math.ceil(e.hp)} / ${e.maxHp || '?'}`;
  }

  function onSnap() {
    if (panelOpen.has('bag') || panelOpen.has('char')) {
      // light refresh only on self events
    }
    drawMinimap();
    if (panelOpen.has('map')) drawMapTo($('world-map-canvas'), 680);
    updateTargetBar();
  }

  function onSelf(data) {
    G.state.self = data;
    refreshSelf();
    if (G.state.self.guildId && !G.state.guild) {
      Net.send('guild', { op: 'info' });
    }
  }

  function onMapJoin(data) {
    G.state.map = { ...data, ground: null, objects: null };
    // fetch map tiles
    fetchMapTiles(data);
  }

  async function fetchMapTiles(mapInfo) {
    try {
      const res = await fetch(`/api/mapdata/${mapInfo.id}`);
      const tiles = await res.json();
      G.state.map.ground = new Uint16Array(tiles.ground);
      G.state.map.objects = new Uint16Array(tiles.objects);
      G.state.map.blocked = new Uint8Array(tiles.blocked);
      G.state.map.npcs = tiles.npcs;
      G.state.map.portals = tiles.portals;
    } catch (e) {
      console.warn('map tiles fetch failed', e);
    }
  }

  function onChat(msg) {
    const box = $('chat-box');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'chat-line';
    let chTag = '';
    if (msg.ch === 'guild') chTag = '<span class="ch-tag guild">行</span>';
    else if (msg.ch === 'private') chTag = '<span class="ch-tag private">私</span>';
    const clsColor = ['#ff8f8f', '#8fb4ff', '#8fff9a'][(msg.cls || 1) - 1] || '#fff';
    div.innerHTML = `${chTag}<span class="chat-name" style="color:${clsColor}">${escapeHtml(msg.name)}</span>: <span class="chat-text">${escapeHtml(msg.text)}</span>`;
    box.appendChild(div);
    while (box.children.length > 60) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  const ANNOUNCE_KEYS = new Set(['msg.gm_announce', 'msg.siege_start', 'msg.siege_end_winner', 'msg.siege_end_none', 'msg.world_boss_spawn', 'msg.world_boss_down', 'msg.gold_drop', 'msg.level_announce', 'msg.guild_founded', 'msg.siege_hold', 'msg.pk_notice']);

  function onSys(key, params) {
    const box = $('sys-msg');
    if (!box) return;
    // 翻譯參數中的 i18n key
    const p2 = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (typeof v === 'string' && /^(item\.|mon\.|skill\.|map\.|npc\.|class\.)/.test(v)) {
          p2[k] = T(v) || v;
        } else if (k === 'mode' && typeof v === 'string') {
          p2[k] = T('ui.mode_' + v) || v;
        } else {
          p2[k] = v;
        }
      }
    }
    const text = T(key, p2);
    // 大型公告走頂部橫幅
    if (ANNOUNCE_KEYS.has(key)) {
      const bar = $('announce-bar');
      if (bar) {
        bar.textContent = '『' + text + '』';
        bar.classList.add('show');
        clearTimeout(bar._hideT);
        bar._hideT = setTimeout(() => bar.classList.remove('show'), 6000);
      }
      return;
    }
    const div = document.createElement('div');
    div.className = 'sys-line';
    div.textContent = text;
    box.appendChild(div);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { if (div.parentNode) div.remove(); }, 6000);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // init
  function init() {
    initLogin();
    // restore session
    const token = localStorage.getItem('lcl-token');
    if (token) {
      G.state.token = token;
      Net.api('GET', '/me').then(() => loadCharSelect()).catch(() => {});
    }
  }

  function persistToken() {
    localStorage.setItem('lcl-token', G.state.token || '');
  }

  return {
    init, showScreen, loadCharSelect, enterGame, refreshSelf,
    onSocketConnected, onSocketDisconnected, onSnap, onSelf, onMapJoin,
    onChat, onSys, openNpc, onShopList, onAuctionList, onGuildInfo,
    onGuildInvite, onSiegeStatus, onOres, onQuestState,
    togglePanel, closePanels, sendChat, persistToken,
  };
})();

export default UI;
