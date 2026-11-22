// 程序化傳奇風角色生成器 — 原創 45° 俯視像素角色,四方向×4幀走路動畫
// 每幀 24x32 邏輯像素,烘焙時 2x = 48x64
const GEN = (() => {
  const FW = 24, FH = 32;           // 邏輯幀
  const DIRS = 4;                    // 上/左/下/右
  const FRAMES = 4;                  // 走路幀
  const SCALE = 2;

  const OUT = '#160c06';
  const SKIN = '#e8b888';
  const SKIN_TAN = '#c89058';
  const SKIN_DARK = '#8a6040';

  function makeSheet() {
    const c = document.createElement('canvas');
    c.width = FW * FRAMES;
    c.height = FH * DIRS;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c, x };
  }

  function finish(sheet) {
    // 放大 2x
    const c2 = document.createElement('canvas');
    c2.width = sheet.c.width * SCALE;
    c2.height = sheet.c.height * SCALE;
    const x2 = c2.getContext('2d');
    x2.imageSmoothingEnabled = false;
    x2.drawImage(sheet.c, 0, 0, sheet.c.width, sheet.c.height, 0, 0, c2.width, c2.height);
    return c2;
  }

  // 繪製到 1x 畫布(每方向偏移 offx),之後統一放大
  function px(x, c, y, w, h, color) {
    x.fillStyle = color;
    x.fillRect(Math.round(c), Math.round(y), Math.round(w), Math.round(h));
  }

  // 描邊矩形
  function box(x, cx, y, w, h, color) {
    px(x, cx - 1, y - 1, w + 2, h + 2, OUT);
    px(x, cx, y, w, h, color);
  }

  // ---- 人形角色 ----
  // dir: 0=上 1=左 2=下 3=右; frame 0-3; cfg: 外觀參數
  function drawHumanoid(x, ox, dir, frame, cfg) {
    const c = ox + 12;              // 幀中心 x
    const bob = frame === 1 || frame === 3 ? 1 : 0;   // 走路起伏
    const legA = [0, 2, -2, 0][frame];  // 左腿偏移(下/上視角用 x,側視用交替)
    const legB = [0, -2, 2, 0][frame];
    const isSide = dir === 1 || dir === 3;
    const sideSign = dir === 3 ? 1 : -1;

    // 腿
    const legColor = cfg.legs || '#4a3420';
    if (isSide) {
      box(x, c - 2 + (frame % 2 === 0 ? -1 : 1), 20 - bob, 4, 9, legColor);
      box(x, c + 0 + (frame % 2 === 0 ? 1 : -1), 20 - bob, 4, 9, legColor);
    } else {
      box(x, c - 4 + legA / 2, 20 - bob, 3, 9, legColor);
      box(x, c + 1 + legB / 2, 20 - bob, 3, 9, legColor);
    }
    // 鞋
    if (isSide) {
      px(x, c - 3 + (frame % 2 === 0 ? -1 : 1), 28 - bob, 5, 2, cfg.boots || '#2a1a10');
      px(x, c - 1 + (frame % 2 === 0 ? 1 : -1), 28 - bob, 5, 2, cfg.boots || '#2a1a10');
    } else {
      px(x, c - 5 + legA / 2, 28 - bob, 4, 2, cfg.boots || '#2a1a10');
      px(x, c + 1 + legB / 2, 28 - bob, 4, 2, cfg.boots || '#2a1a10');
    }

    // 身體(袍/甲)
    const bodyColor = cfg.body || '#8a3a28';
    const bodyTrim = cfg.trim || '#d8b878';
    if (dir === 2) {
      // 正面:寬肩梯形袍
      box(x, c - 5, 10 - bob, 10, 11, bodyColor);
      px(x, c - 4, 10 - bob, 8, 2, bodyTrim);       // 肩飾
      px(x, c - 1, 16 - bob, 2, 5, bodyTrim);        // 中縫
      px(x, c - 5, 17 - bob, 10, 1, bodyTrim);       // 腰帶
      px(x, c - 4, 18 - bob, 2, 3, cfg.belt || '#5a3a20'); // 腰扣
    } else if (dir === 0) {
      // 背面
      box(x, c - 5, 10 - bob, 10, 11, bodyColor);
      px(x, c - 5, 10 - bob, 10, 1, OUT);
      px(x, c - 5, 17 - bob, 10, 1, bodyTrim);
      px(x, c - 2, 11 - bob, 4, 6, bodyTrim);        // 披風褶
    } else {
      // 側面 3/4
      box(x, c - 5 + sideSign, 10 - bob, 10, 11, bodyColor);
      px(x, c - 5 + sideSign, 10 - bob, 10, 1, bodyTrim);
      px(x, c - 5 + sideSign, 17 - bob, 10, 1, bodyTrim);
    }

    // 手臂
    const armColor = cfg.arms || bodyColor;
    if (dir === 2) {
      box(x, c - 7, 12 - bob, 2, 6, armColor);
      box(x, c + 5, 12 - bob, 2, 6, armColor);
      px(x, c - 7, 17 - bob, 2, 1, cfg.skin2 || SKIN);  // 手
      px(x, c + 5, 17 - bob, 2, 1, cfg.skin2 || SKIN);
    } else if (dir === 0) {
      box(x, c - 7, 12 - bob, 2, 6, armColor);
      box(x, c + 5, 12 - bob, 2, 6, armColor);
    } else {
      // 側面:外側手拿武器
      box(x, c + sideSign * 5, 12 - bob, 2, 6, armColor);
      px(x, c + sideSign * 5, 17 - bob, 2, 1, cfg.skin2 || SKIN);
    }

    // 武器
    if (cfg.weapon === 'sword') {
      if (dir === 2) {
        px(x, c + 6, 8 - bob, 2, 8, '#2a1a08');        // 劍柄
        px(x, c + 6, 4 - bob, 2, 4, '#c8d0d8');        // 劍身
        px(x, c + 5, 7 - bob, 4, 1, '#d8a838');        // 護手
      } else if (dir === 3) {
        px(x, c + 7, 9 - bob, 5, 2, '#c8d0d8');
        px(x, c + 6, 9 - bob, 2, 2, '#d8a838');
      } else if (dir === 1) {
        px(x, c - 12, 9 - bob, 5, 2, '#c8d0d8');
        px(x, c - 8, 9 - bob, 2, 2, '#d8a838');
      } else {
        px(x, c + 5, 8 - bob, 2, 7, '#c8d0d8');
        px(x, c + 4, 8 - bob, 3, 1, '#d8a838');
      }
    } else if (cfg.weapon === 'staff') {
      const orb = cfg.orb || '#a858d8';
      if (dir === 2 || dir === 0) {
        px(x, c + 6, 5 - bob, 2, 14, '#6a4a28');
        px(x, c + 6, 3 - bob, 3, 3, orb);
      } else if (dir === 3) {
        px(x, c + 7, 6 - bob, 7, 2, '#6a4a28');
        px(x, c + 12, 5 - bob, 3, 3, orb);
      } else {
        px(x, c - 14, 6 - bob, 7, 2, '#6a4a28');
        px(x, c - 14, 5 - bob, 3, 3, orb);
      }
    } else if (cfg.weapon === 'fan') {
      if (dir === 2) {
        px(x, c + 6, 10 - bob, 4, 5, '#c8b858');
        px(x, c + 6, 9 - bob, 4, 1, '#8a6a2a');
      } else if (dir === 3) {
        px(x, c + 7, 10 - bob, 5, 4, '#c8b858');
      } else if (dir === 1) {
        px(x, c - 12, 10 - bob, 5, 4, '#c8b858');
      } else {
        px(x, c + 5, 8 - bob, 4, 5, '#c8b858');
      }
    }

    // 頭
    const skin = cfg.skin || SKIN;
    if (dir === 2) {
      // 正面:臉+髮
      box(x, c - 4, 1 - bob, 8, 7, skin);
      px(x, c - 5, 0 - bob, 10, 3, cfg.hair || '#3a2418');   // 頂髮
      px(x, c - 5, 0 - bob, 2, 7, cfg.hair || '#3a2418');    // 側髮
      px(x, c + 3, 0 - bob, 2, 7, cfg.hair || '#3a2418');
      if (cfg.eyes) {
        px(x, c - 2, 3 - bob, 1, 1, cfg.eyes);
        px(x, c + 1, 3 - bob, 1, 1, cfg.eyes);
      } else {
        px(x, c - 2, 3 - bob, 1, 1, OUT);
        px(x, c + 1, 3 - bob, 1, 1, OUT);
      }
      if (cfg.beard) px(x, c - 3, 6 - bob, 6, 2, cfg.beard);
    } else if (dir === 0) {
      // 背面:全髮
      box(x, c - 4, 1 - bob, 8, 7, cfg.hair || '#3a2418');
      px(x, c - 3, 6 - bob, 6, 2, cfg.hair || '#3a2418');
    } else {
      // 側面
      box(x, c - 4 + sideSign, 1 - bob, 8, 7, skin);
      px(x, c - 5 + sideSign, 0 - bob, 9, 3, cfg.hair || '#3a2418');
      px(x, c - 5 + sideSign, 0 - bob, 2, 7, cfg.hair || '#3a2418');
      px(x, c + sideSign * 2, 3 - bob, 1, 1, OUT);   // 眼
      if (cfg.beard) px(x, c - 3 + sideSign, 6 - bob, 6, 2, cfg.beard);
    }

    // 帽子/盔飾
    if (cfg.hat) {
      if (dir === 0) box(x, c - 4, -3 - bob, 8, 4, cfg.hat);
      else if (dir === 2) px(x, c - 5, -1 - bob, 10, 2, cfg.hat);
      else px(x, c - 5 + sideSign, -1 - bob, 9, 2, cfg.hat);
    }
    if (cfg.helm) {
      box(x, c - 4, 0 - bob, 8, 4, cfg.helm);
      px(x, c - 4, 0 - bob, 8, 1, cfg.trim || '#d8b878');
    }
  }

  // ---- 四足獸類(狼/豬/鹿等) ----
  function drawBeast(x, ox, dir, frame, cfg) {
    const c = ox + 12;
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const body = cfg.body;
    const head = cfg.head;
    // 身體
    box(x, c - 6, 16 - bob, 12, 7, body);
    px(x, c - 6, 15 - bob, 12, 1, OUT);
    // 頭(朝右為默認,dir 翻轉由渲染層做)
    box(x, c + 4, 14 - bob, 6, 5, head);
    px(x, c + 8, 15 - bob, 2, 1, '#2a1008');   // 鼻
    if (cfg.eye !== false) px(x, c + 6, 15 - bob, 1, 1, cfg.eye || '#101010');
    // 腿(4條,走路交替)
    const s1 = frame % 2 === 0 ? 0 : 2;
    const s2 = frame % 2 === 0 ? 2 : 0;
    px(x, c - 5 + s1, 22 - bob, 2, 6, cfg.legs || body);
    px(x, c - 1 + s2, 22 - bob, 2, 6, cfg.legs || body);
    px(x, c + 3 + s1, 22 - bob, 2, 6, cfg.legs || body);
    px(x, c + 7 + s2, 22 - bob, 2, 6, cfg.legs || body);
    // 耳/角
    if (cfg.horns) {
      px(x, c + 4, 11 - bob, 2, 3, cfg.horns);
      px(x, c + 6, 11 - bob, 2, 3, cfg.horns);
    } else {
      px(x, c + 4, 12 - bob, 2, 2, head);
      px(x, c + 6, 12 - bob, 2, 2, head);
    }
    if (cfg.tail) px(x, c - 7, 15 - bob, 2, 3, cfg.tail);
  }

  // ---- 飛行/爬行類(蝙蝠/蜘蛛/史萊姆) ----
  function drawCritter(x, ox, dir, frame, cfg) {
    const c = ox + 12;
    const bob = Math.sin((frame / FRAMES) * Math.PI * 2) * 1.5;
    if (cfg.kind === 'bat') {
      const wing = frame % 2 === 0 ? 8 : 5;
      px(x, c - wing, 14 + bob, wing, 3, cfg.body);
      px(x, c, 14 + bob, wing, 3, cfg.body);
      box(x, c - 2, 14 + bob, 4, 4, cfg.body);
      px(x, c - 1, 15 + bob, 1, 1, '#d84030');
      px(x, c + 0, 15 + bob, 1, 1, '#d84030');
    } else if (cfg.kind === 'spider') {
      for (let i = 0; i < 4; i++) {
        const ly = [20, 19, 19, 20][i];
        px(x, c - 8 + i * 4, ly, 4, 1, OUT);
        px(x, c - 8 + i * 4, ly + 1, 3, 1, OUT);
      }
      box(x, c - 3, 17, 6, 5, cfg.body);
      px(x, c - 2, 18, 1, 1, '#d84030');
      px(x, c + 1, 18, 1, 1, '#d84030');
    } else if (cfg.kind === 'slime') {
      const w = 7 + Math.floor((frame % 2) * 2);
      px(x, c - w / 2, 22 + bob, w, 6, cfg.body);
      px(x, c - w / 2 - 1, 22 + bob, 1, 3, cfg.body);
      px(x, c + w / 2, 22 + bob, 1, 3, cfg.body);
      px(x, c - 2, 20 + bob, 4, 2, cfg.body);
      px(x, c - 2, 21 + bob, 1, 1, OUT);
      px(x, c + 1, 21 + bob, 1, 1, OUT);
    } else if (cfg.kind === 'ghost') {
      const g = cfg.body;
      box(x, c - 4, 13 + bob, 8, 8, g);
      px(x, c - 4, 21 + bob, 8, 2, g);
      px(x, c - 3, 21 + bob, 2, 3, g);
      px(x, c - 1, 21 + bob, 2, 2, g);
      px(x, c + 1, 21 + bob, 2, 3, g);
      px(x, c - 2, 16 + bob, 1, 2, OUT);
      px(x, c + 1, 16 + bob, 1, 2, OUT);
    }
  }

  // ---- 角色定義 ----
  const DEFS = {
    // 玩家
    gen_warrior: { human: { body: '#8a3a28', trim: '#d8b878', legs: '#4a3420', hair: '#2a180c', weapon: 'sword', boots: '#3a2418' } },
    gen_wizard: { human: { body: '#2a3a70', trim: '#88a8d8', legs: '#2a2a48', hair: '#c8c8c8', weapon: 'staff', orb: '#c060e0', boots: '#3a2a48', beard: '#c8c8c8', hat: '#2a3a70' } },
    gen_taoist: { human: { body: '#5a6a30', trim: '#d8d090', legs: '#4a4028', hair: '#1a1008', weapon: 'fan', boots: '#3a2a18' } },
    // 人形怪
    gen_orc: { human: { skin: '#6a8a3a', body: '#5a3a20', trim: '#8a6a40', legs: '#4a3a20', hair: '#2a2008', eyes: '#d84020', weapon: 'sword' } },
    gen_orc_archer: { human: { skin: '#6a8a3a', body: '#6a5028', trim: '#a08040', legs: '#4a3a20', hair: '#1a2008', eyes: '#d84020' } },
    gen_orc_shaman: { human: { skin: '#7a6a3a', body: '#6a2030', trim: '#c87838', legs: '#3a2438', hair: '#1a1008', eyes: '#e8b838', weapon: 'staff', orb: '#e87828' } },
    gen_skeleton: { human: { skin: '#e0d8c8', body: '#c8c0b0', trim: '#8a8070', legs: '#b0a890', hair: '', eyes: '#100a08', weapon: 'sword' } },
    gen_skeleton_axe: { human: { skin: '#e0d8c8', body: '#c8c0b0', trim: '#8a8070', legs: '#b0a890', eyes: '#100a08' } },
    gen_zombie: { human: { skin: '#8a9a5a', body: '#3a3038', trim: '#5a4a48', legs: '#2a2430', hair: '#2a2818', eyes: '#d8c840' } },
    gen_zombie_warrior: { human: { skin: '#7a8a4a', body: '#4a3a38', trim: '#6a5040', legs: '#2a2430', hair: '#1a1808', eyes: '#d8c840', weapon: 'sword' } },
    gen_dark_warrior: { human: { skin: '#8a6040', body: '#202028', trim: '#585860', legs: '#181820', hair: '#080808', eyes: '#d84030', weapon: 'sword', helm: '#282830' } },
    gen_wraith: { human: { skin: '#3a3038', body: '#241c30', trim: '#403a50', legs: '#1a1420', eyes: '#d84030', weapon: 'staff', orb: '#9030c0', hat: '#241c30' } },
    gen_temple_guard: { human: { skin: SKIN_TAN, body: '#6a5a30', trim: '#c8a838', legs: '#4a3a20', hair: '#1a1008', weapon: 'sword', helm: '#8a7a40' } },
    gen_pontiff: { human: { skin: SKIN_TAN, body: '#4a1830', trim: '#c8a838', legs: '#2a1020', hair: '#c8c8c8', eyes: '#e8b838', weapon: 'staff', orb: '#e84040', beard: '#c8c8c8', hat: '#4a1830' } },
    gen_corrupted_orc: { human: { skin: '#6a3a3a', body: '#3a2028', trim: '#7a4040', legs: '#2a1820', hair: '#1a0808', eyes: '#e84040' } },
    gen_fire_demon: { human: { skin: '#a04828', body: '#782818', trim: '#e07838', legs: '#4a1810', hair: '#e86828', eyes: '#ffe838', weapon: 'sword' } },
    gen_ice_witch: { human: { skin: '#c8d8e8', body: '#4868a0', trim: '#c8e0f0', legs: '#283048', hair: '#e8f0f8', eyes: '#4080d8', weapon: 'staff', orb: '#80c8f0', hat: '#4868a0' } },
    gen_dragon_guard: { human: { skin: SKIN_DARK, body: '#202830', trim: '#8898a8', legs: '#181c24', hair: '#080808', eyes: '#f0c040', weapon: 'sword', helm: '#384048' } },
    gen_castle_guard: { human: { skin: SKIN, body: '#4a3828', trim: '#a88848', legs: '#2a2018', hair: '#1a1008', weapon: 'sword', helm: '#6a5a30' } },
    gen_siege_beast: { human: { skin: '#7a5a30', body: '#3a3028', trim: '#6a5848', legs: '#242018', hair: '#1a0c04', eyes: '#f0a030' } },
    gen_tomb_overlord: { human: { skin: SKIN_DARK, body: '#4a4018', trim: '#d8b848', legs: '#2a2410', hair: '#080808', eyes: '#f0e030', weapon: 'sword', helm: '#a88828' } },
    gen_blood_moon: { human: { skin: '#a03028', body: '#581818', trim: '#e04840', legs: '#381010', hair: '#2a0404', eyes: '#ffe838', weapon: 'sword', helm: '#8a2828' } },
    gen_dragon_boss: { human: { skin: '#5a7a2a', body: '#a88828', trim: '#f0d870', legs: '#6a5018', hair: '#1a2008', eyes: '#ffe838', weapon: 'sword', helm: '#e0c040' } },
    gen_summon_skeleton: { human: { skin: '#e0d8c8', body: '#c8c0b0', trim: '#8a8070', legs: '#b0a890', eyes: '#100a08' } },
    gen_summon_beast: { human: { skin: '#6a8a3a', body: '#5a3a20', trim: '#8a6a40', legs: '#4a3a20', hair: '#2a2008', eyes: '#d84020' } },
    // NPC
    gen_merchant: { human: { skin: SKIN, body: '#5a4828', trim: '#a89058', legs: '#3a2c18', hair: '#1a1008', beard: '#3a2c18' } },
    gen_elder: { human: { skin: SKIN_TAN, body: '#484020', trim: '#a89858', legs: '#302818', hair: '#c8c0b0', beard: '#c8c0b0', hat: '#5a4a28' } },
    gen_smith: { human: { skin: SKIN_TAN, body: '#4a3020', trim: '#8a6040', legs: '#2a1c10', hair: '#1a0c04', beard: '#2a1c10' } },
    gen_miner: { human: { skin: SKIN_TAN, body: '#5a4a30', trim: '#8a7850', legs: '#3a2c18', hair: '#1a1008' } },
    gen_keeper: { human: { skin: SKIN, body: '#4a4030', trim: '#807058', legs: '#302818', hair: '#2a1c10' } },
    gen_guard: { human: { skin: SKIN, body: '#4a3828', trim: '#a88848', legs: '#2a2018', hair: '#1a1008', weapon: 'sword', helm: '#6a5a30' } },
    gen_maiden: { human: { skin: '#e8c8a8', body: '#803040', trim: '#d89090', legs: '#482028', hair: '#a06030', hat: '#a03040' } },
    // 獸類
    gen_chicken: { beast: { body: '#d8b838', head: '#e8c858', legs: '#c89028', eye: '#101010' } },
    gen_deer: { beast: { body: '#b89058', head: '#c8a068', legs: '#8a6838', horns: '#6a4a28', tail: '#e8d8c0' } },
    gen_scarecrow: { human: { skin: '#e0c088', body: '#8a7038', trim: '#a88848', legs: '#5a4020', hair: '#d8c058', hat: '#6a5028' } },
    gen_cat: { beast: { body: '#8a8a90', head: '#9898a0', legs: '#6a6a70', eye: '#d84030', tail: '#8a8a90' } },
    gen_wolf: { beast: { body: '#5a4a48', head: '#6a5850', legs: '#3a3028', eye: '#f0c040', tail: '#5a4a48' } },
    gen_boar: { beast: { body: '#6a4a30', head: '#7a5a38', legs: '#3a2818', horns: '#e8e0d0', eye: '#101010' } },
    gen_bat: { critter: { kind: 'bat', body: '#4a3828' } },
    gen_spider: { critter: { kind: 'spider', body: '#2a2018' } },
    gen_worm: { critter: { kind: 'slime', body: '#7a6a48' } },
    gen_ghost: { critter: { kind: 'ghost', body: '#c8c8d8' } },
    gen_slime: { critter: { kind: 'slime', body: '#58a838' } },
    gen_golem: { human: { skin: '#8a8078', body: '#6a6258', trim: '#4a4438', legs: '#5a5248', hair: '', eyes: '#f0c040' } },
    gen_moth: { critter: { kind: 'bat', body: '#c8c0b8' } },
    gen_ant: { critter: { kind: 'spider', body: '#5a3a28' } },
  };

  const cache = new Map();

  function get(id) {
    if (cache.has(id)) return cache.get(id);
    const def = DEFS[id];
    if (!def) return null;
    const sheet = makeSheet();
    const x = sheet.x;
    for (let dir = 0; dir < DIRS; dir++) {
      for (let f = 0; f < FRAMES; f++) {
        const ox = f * FW;
        const oy = dir * FH;
        x.save();
        x.translate(ox, oy);
        if (def.human) drawHumanoid(x, 0, dir, f, def.human);
        else if (def.beast) drawBeast(x, 0, dir, f, def.beast);
        else drawCritter(x, 0, dir, f, def.critter);
        x.restore();
      }
    }
    const result = finish(sheet);
    cache.set(id, result);
    return result;
  }

  return { get, FW: FW * SCALE, FH: FH * SCALE, DIRS, FRAMES };
})();

export default GEN;
