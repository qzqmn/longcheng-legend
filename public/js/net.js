// Socket.IO client wrapper
import G from './game.js?v=3';
import I18N from './i18n.js?v=3';
import SFX from './audio.js?v=3';
import RENDER from './render.js?v=3';

const Net = (() => {
  let socket = null;
  let connected = false;

  function api(method, url, body) {
    return fetch('/api' + url, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(G.state.token ? { authorization: `Bearer ${G.state.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || r.status);
      return data;
    });
  }

  function connect(token) {
    socket = io({ auth: { token } });
    socket.on('connect', () => {
      connected = true;
      UI.onSocketConnected();
    });
    socket.on('disconnect', () => {
      connected = false;
      UI.onSocketDisconnected();
    });
    socket.on('connect_error', err => {
      UI.onSocketDisconnected(err.message);
    });

    // game events
    socket.on('snap', onSnap);
    socket.on('self', onSelf);
    socket.on('mapjoin', onMapJoin);
    socket.on('chat', onChat);
    socket.on('sys', onSys);
    socket.on('fx', onFx);
    socket.on('dmg', onDmg);
    socket.on('sfx', name => SFX.play(name));
    socket.on('shoplist', UI.onShopList);
    socket.on('auctionlist', UI.onAuctionList);
    socket.on('guildinfo', UI.onGuildInfo);
    socket.on('guildinvite', UI.onGuildInvite);
    socket.on('siegestatus', UI.onSiegeStatus);
    socket.on('ores', UI.onOres);
    socket.on('queststate', UI.onQuestState);
  }

  function onSnap(data) {
    const me = G.state.self;
    const seen = new Set();
    for (const e of data.ents) {
      seen.add(e.id);
      const prev = G.state.entities.get(e.id);
      const moving = prev && (Math.abs(prev.x - e.x) > 0.01 || Math.abs(prev.y - e.y) > 0.01);
      G.state.entities.set(e.id, { ...e, moving });
      if (e.kind === 'player' && me && e.id === me.id) {
        // update own pos
        me.x = e.x;
        me.y = e.y;
      }
    }
    // remove stale entities
    for (const [id, e] of G.state.entities) {
      if (!seen.has(id) && (e.kind === 'monster' || e.kind === 'item' || e.kind === 'fire')) {
        G.state.entities.delete(id);
      }
    }
    // portals near player
    if (me && G.state.map) {
      const list = [];
      for (const p of G.state.map.portals || []) {
        const dx = p.fromX + 0.5 - me.x;
        const dy = p.fromY + 0.5 - me.y;
        if (dx * dx + dy * dy < 4) list.push(p);
      }
      G.state.portalList = list;
    }
    UI.onSnap();
  }

  function onSelf(data) {
    const wasLevel = G.state.self?.level;
    G.state.self = data;
    UI.onSelf(data);
    if (wasLevel && data.level > wasLevel) {
      SFX.play('levelup');
    }
  }

  function onMapJoin(data) {
    G.state.map = data;
    G.state.entities.clear();
    UI.onMapJoin(data);
    Net.send('pickup', {});
  }

  function onChat(msg) {
    G.addChat(msg);
    UI.onChat(msg);
  }

  function onSys(msg) {
    G.addSys(msg.key, msg.params);
    UI.onSys(msg.key, msg.params);
  }

  function onFx(fx) {
    const e = G.state.entities.get(fx.id);
    const x = e ? e.x : fx.x;
    const y = e ? e.y : fx.y;
    G.addEffect(x, y, fx.type);
    if (fx.type === 'attack') {
      G.state.attackAnims.set(fx.id, Date.now() + 450);
    }
    if (fx.type === 'death' || fx.type === 'levelup') SFX.play(fx.type);
  }

  function onDmg(d) {
    const e = G.state.entities.get(d.id);
    if (!e) return;
    G.addDmg(e.x, e.y, String(d.n), d.crit, d.heal);
    if (!d.heal && d.n > 0) {
      G.addEffect(e.x, e.y, 'hitflash');
      if (d.crit) G.state.shakeUntil = Date.now() + 120;
    }
  }

  function send(ev, data, ack) {
    if (!socket || !connected) return;
    if (ack) socket.emit(ev, data, ack);
    else socket.emit(ev, data);
  }

  function enter(charId) {
    return new Promise(resolve => {
      socket.emit('enter', charId, resolve);
    });
  }

  return {
    api, connect, send, enter,
    get socket() { return socket; },
    get connected() { return connected; },
  };
})();

import UI from './ui.js?v=3';

export default Net;
