// Bootstrap
import I18N from './i18n.js?v=1';
import UI from './ui.js?v=1';
import RENDER from './render.js?v=1';
import INPUT from './input.js?v=1';
import SFX from './audio.js?v=1';
import Net from './net.js?v=1';
import G from './game.js?v=1';

async function boot() {
  const lang = I18N.detectLang();
  await I18N.load(lang);
  const sound = localStorage.getItem('lcl-sound') !== '0';
  SFX.setEnabled(sound);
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

boot();
