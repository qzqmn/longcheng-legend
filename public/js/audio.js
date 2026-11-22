// WebAudio SFX player
const SFX = (() => {
  let ctx = null;
  let enabled = true;
  const buffers = {};
  const SFX_FILES = {
    click: 'click', confirm: 'confirm', close: 'close', back: 'back',
    hit: 'hit', hithard: 'hithard', slash: 'slash', sword: 'sword', chop: 'chop',
    coins: 'coins', levelup: 'levelup', death: 'death', drop: 'drop',
    pickup: 'pickup', open: 'open', teleport: 'teleport', potion: 'open', equip: 'confirm',
  };

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { /* no audio */ }
    // preload
    for (const [name, file] of Object.entries(SFX_FILES)) {
      load(name, file);
    }
  }

  async function load(name, file) {
    if (!ctx) return;
    try {
      const res = await fetch(`/assets/sfx/${file}.ogg`);
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      buffers[name] = buf;
    } catch (e) { /* ignore */ }
  }

  function play(name, volume = 0.5) {
    if (!enabled || !ctx || !buffers[name]) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffers[name];
      const gain = ctx.createGain();
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
  }

  function setEnabled(v) {
    enabled = v;
  }

  return { init, play, setEnabled, get enabled() { return enabled; } };
})();

export default SFX;
