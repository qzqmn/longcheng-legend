// Bootstrap
import I18N from './i18n.js?v=6';
import UI from './ui.js?v=6';
import RENDER from './render.js?v=6';
import INPUT from './input.js?v=6';
import SFX from './audio.js?v=6';
import Net from './net.js?v=6';
import G from './game.js?v=6';

async function boot() {
  // 除錯/測試用途:僅暴露唯讀狀態指標,不影響遊戲流程
  window.__lcl = { G, RENDER, UI, Net };
  const lang = I18N.detectLang();
  await I18N.load(lang);
  const sound = localStorage.getItem('lcl-sound') !== '0';
  SFX.setEnabled(sound);
  startFireParticles();
  UI.init();
  UI.showScreen('login');
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = I18N.t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.placeholder = I18N.t(el.dataset.i18nPh);
  });
  // game canvas renderer starts lazily on game screen
  await RENDER.loadSheets();
  RENDER.start();
  INPUT.init();
  // auto pickup loop: server handles pickup on key; client sends periodically when autoPickup on
  setInterval(() => {
    if (G.state.screen === 'game' && G.state.self && G.state.self.settings && G.state.self.settings.autoPickup) {
      Net.send('pickup', {});
    }
  }, 800);
  // restore token
  const token = localStorage.getItem('lcl-token');
  if (token) {
    G.state.token = token;
    try {
      await Net.api('GET', '/me');
      await UI.loadCharSelect();
    } catch (e) { /* invalid token */ }
  }
}

// 登入頁火焰粒子
function startFireParticles() {
  const canvas = document.getElementById('fire-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  const parts = [];
  for (let i = 0; i < 50; i++) {
    parts.push({ x: Math.random() * 2000, y: Math.random() * 2000, vy: 20 + Math.random() * 45, vx: (Math.random() - 0.5) * 16, r: 1 + Math.random() * 1.8, hue: 18 + Math.random() * 28, ph: Math.random() * Math.PI * 2 });
  }
  let start = performance.now();
  function tick(t) {
    if (document.getElementById('screen-login').style.display !== 'none') {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const dt = Math.min(50, t - start);
      start = t;
      for (const p of parts) {
        p.y -= p.vy * dt / 1000;
        p.x += p.vx * dt / 1000 + Math.sin(t / 800 + p.ph) * 0.3;
        if (p.y < -10) { p.y = H + 20; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        const tw = Math.sin(t / 300 + p.ph);
        ctx.globalAlpha = Math.max(0, tw) * 0.55;
        ctx.fillStyle = `hsl(${p.hue}, 90%, ${55 + tw * 10}%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + tw * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

boot();
