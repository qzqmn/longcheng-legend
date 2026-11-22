// i18n loader
const I18N = (() => {
  let dict = {};
  let lang = 'zh-CN';

  async function load(l) {
    try {
      const res = await fetch(`/i18n/${l}.json`);
      dict = await res.json();
      lang = l;
      localStorage.setItem('lcl-lang', l);
    } catch (e) {
      console.error('i18n load failed', e);
    }
  }

  function t(key, params) {
    let s = dict[key] ?? dict['msg.unknown'] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return s;
  }

  function detectLang() {
    const saved = localStorage.getItem('lcl-lang');
    if (saved === 'zh-CN' || saved === 'zh-TW') return saved;
    const nav = (navigator.language || 'zh-CN').toLowerCase();
    if (nav.startsWith('zh-tw') || nav.startsWith('zh-hk') || nav.startsWith('zh-mo')) return 'zh-TW';
    return 'zh-CN';
  }

  return { load, t, detectLang, get lang() { return lang; } };
})();

export default I18N;
