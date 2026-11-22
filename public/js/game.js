// Client game state
const G = (() => {
  const state = {
    token: null,
    account: null,
    chars: [],
    screen: 'login',       // login | charselect | game
    self: null,            // player self state
    map: null,             // {id,name,theme,w,h,pvp...}
    entities: new Map(),   // id -> entity snapshot
    effects: [],           // {x,y,type,until}
    dmgNums: [],           // {x,y,text,crit,until}
    chat: [],              // chat lines
    sys: [],               // system notifications
    selectedTarget: null,
    skillSlots: {},
    oreNodes: [],
    siege: null,
    shopData: null,
    auctionItems: [],
    guild: null,
    portalList: [],        // portals near player
    npcNear: null,         // npc entity near player
    questState: null,
    ranking: [],
    shakeUntil: 0,
    attackAnims: new Map(),   // entityId -> until(攻擊動畫)
  };

  function reset() {
    state.self = null;
    state.map = null;
    state.entities.clear();
    state.effects = [];
    state.dmgNums = [];
    state.chat = [];
    state.sys = [];
    state.selectedTarget = null;
    state.oreNodes = [];
    state.siege = null;
    state.guild = null;
    state.npcNear = null;
  }

  function addChat(line) {
    state.chat.push(line);
    if (state.chat.length > 100) state.chat.shift();
  }

  function addSys(key, params) {
    state.sys.push({ key, params, at: Date.now() });
    if (state.sys.length > 8) state.sys.shift();
  }

  function addEffect(x, y, type) {
    state.effects.push({ x, y, type, until: Date.now() + (type === 'death' ? 900 : 450) });
  }

  function addDmg(x, y, text, crit, heal, dx) {
    state.dmgNums.push({ x, y, text, crit, heal, dx: dx || (Math.random() - 0.5) * 14, until: Date.now() + 900 });
  }

  function entity(id) {
    return state.entities.get(id);
  }

  return { state, reset, addChat, addSys, addEffect, addDmg, entity };
})();

export default G;
