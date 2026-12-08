// 程序化傳奇風角色生成器 v2 — 原創 45° 斜角像素角色
// 邏輯幀 32x38,烘焙 2x = 64x76;四方向×4幀走路
// 設計取向:厚重肩甲、長斗篷、頭盔/髮髻、粗黑描邊、暗沉配色 —— 傳奇味
const GEN = (() => {
  const FW = 32, FH = 38;
  const SCALE = 2;
  const DIRS = 4;
  const FRAMES = 4;
  const OUT = '#120a06';
  const METAL = '#9aa3ad';
  const METAL_D = '#5a626c';
  const GOLD = '#d8b058';
  const SKIN = '#e2b088';
  const SKIN_D = '#a87650';

  // ---------- 基礎 ----------
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c, x };
  }

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, amt) {
    if (!hex) return hex;
    const [r, g, b] = hexToRgb(hex);
    const f = (v) => amt < 0
      ? Math.max(0, Math.round(v * (1 + amt)))
      : Math.min(255, Math.round(v + (255 - v) * amt));
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function px(x, cx, y, w, h, color) {
    x.fillStyle = color;
    x.fillRect(Math.round(cx), Math.round(y), Math.round(w), Math.round(h));
  }
  // 圓角頭/身體:逐行寬度表
  function rows(x, cx, y, widths, color) {
    for (let i = 0; i < widths.length; i++) {
      if (widths[i] > 0) px(x, cx - widths[i] / 2, y + i, widths[i], 1, color);
    }
  }
  // 稀疏抖色
  function dither(x, cx, y, w, h, color, density, seed = 1) {
    let hsh = seed * 2654435761;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        hsh = (Math.imul(hsh ^ (hsh >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
        if ((hsh & 255) / 255 < density) px(x, cx + i, y + j, 1, 1, color);
      }
    }
  }

  // ---------- 武器 ----------
  function drawWeapon(x, dir, frame, cfg, cx, bob) {
    const w = cfg.weapon;
    if (!w) return;
    const sway = [0, 1, 0, -1][frame];
    const side = dir === 1 ? -1 : 1;  // 背面時武器在左側
    const bx = dir === 2
      ? (side > 0 ? cx + 9 : cx - 10)   // 側面
      : (side > 0 ? cx + 9 : cx - 11);
    const by = 6 + bob + sway;
    if (w === 'sword') {
      const blade = cfg.weaponColor || METAL;
      // 劍身
      px(x, bx, by, 2, 13, blade);
      px(x, bx + 1, by, 1, 13, shade(blade, -0.35));
      px(x, bx, by, 1, 3, shade(blade, 0.5));
      // 劍尖
      px(x, bx, by - 2, 2, 2, blade);
      px(x, bx, by - 3, 1, 1, shade(blade, 0.5));
      // 護手
      px(x, bx - 2, by + 13, 6, 2, GOLD);
      px(x, bx - 2, by + 13, 6, 1, shade(GOLD, 0.4));
      // 握柄
      px(x, bx + 1, by + 15, 1, 4, '#5a3418');
      px(x, bx + 1, by + 18, 1, 1, GOLD);
    } else if (w === 'axe') {
      const blade = cfg.weaponColor || '#8a929c';
      px(x, bx + 1, by, 2, 19, '#5a3418');
      // 斧頭
      px(x, bx - 3, by + 2, 8, 6, blade);
      px(x, bx - 3, by + 2, 8, 1, shade(blade, 0.45));
      px(x, bx - 3, by + 7, 8, 1, shade(blade, -0.4));
      px(x, bx - 5, by + 3, 2, 4, shade(blade, 0.15));
      px(x, bx + 5, by + 4, 1, 2, shade(blade, -0.3));
      px(x, bx + 1, by + 8, 1, 3, GOLD);
    } else if (w === 'staff') {
      px(x, bx + 1, by - 2, 2, 27, '#5a3c20');
      px(x, bx + 1, by - 2, 1, 27, '#7a5430');
      const orb = cfg.orb || '#b060e0';
      px(x, bx - 1, by - 6, 6, 5, shade(orb, -0.45));
      px(x, bx, by - 5, 4, 3, orb);
      px(x, bx + 1, by - 5, 2, 1, shade(orb, 0.6));
    } else if (w === 'fan') {
      px(x, bx - 2, by + 11, 7, 4, cfg.weaponColor || '#d8c060');
      px(x, bx - 2, by + 11, 7, 1, '#8a6a2a');
      px(x, bx - 2, by + 14, 7, 1, '#8a6a2a');
      px(x, bx + 1, by + 15, 1, 5, '#5a3418');
    } else if (w === 'bow') {
      px(x, bx + 2, by + 1, 1, 4, '#7a5a30');
      px(x, bx + 1, by + 4, 1, 4, '#7a5a30');
      px(x, bx + 2, by + 8, 1, 4, '#7a5a30');
      px(x, bx + 3, by + 5, 1, 3, '#e8e0c0');
    } else if (w === 'spear') {
      px(x, bx + 1, by - 1, 2, 26, '#6a4a28');
      px(x, bx, by - 5, 3, 4, METAL);
      px(x, bx, by - 6, 2, 1, shade(METAL, 0.5));
      px(x, bx - 1, by - 1, 4, 1, GOLD);
    }
  }

  // ---------- 頭 ----------
  function drawHead(x, dir, cfg, cx, bob) {
    const skin = cfg.skin || SKIN;
    const hair = cfg.hair || '#241408';
    const helmet = cfg.helm;
    const hx = cx;
    const hy = 3 + bob;

    if (cfg.helmType === 'hood') {
      // 兜帽(術士/怨靈)
      const h = cfg.helm || '#241c30';
      const eye = cfg.eyes || '#ff4030';
      rows(x, hx, hy - 1, [7, 9, 10, 10, 10, 10, 9, 8, 6], h);
      px(x, hx - 4, hy + 3, 9, 5, shade(h, -0.55));
      if (dir === 1) {
        px(x, hx - 5, hy, 10, 9, h);
      } else if (dir === 2) {
        px(x, hx + 1, hy + 3, 2, 1, eye);
        px(x, hx + 4, hy + 3, 1, 1, eye);
      } else {
        px(x, hx - 3, hy + 3, 1, 1, eye);
        px(x, hx + 2, hy + 3, 1, 1, eye);
      }
      px(x, hx - 8, hy + 7, 17, 2, h);
      return;
    }

    if (cfg.skull) {
      // 骷髏
      rows(x, hx, hy, [6, 8, 9, 9, 9, 9, 8, 7], '#d8d0c0');
      px(x, hx - 3, hy + 3, 2, 2, '#0a0806');
      px(x, hx + 1, hy + 3, 2, 2, '#0a0806');
      px(x, hx - 1, hy + 5, 1, 1, '#0a0806');
      px(x, hx - 2, hy + 7, 4, 1, '#8a8070');
      // 牙
      for (let i = -2; i <= 2; i += 2) px(x, hx + i, hy + 6, 1, 1, '#8a8070');
      if (dir === 1) {
        // 背面:後腦杓
        px(x, hx - 4, hy + 1, 8, 8, '#c8c0b0');
        px(x, hx - 3, hy + 2, 6, 2, '#b0a890');
      }
      if (dir === 2) {
        // 側臉:單眼
        px(x, hx + 1, hy + 3, 1, 1, '#0a0806');
        px(x, hx + 3, hy + 4, 1, 2, '#c8c0b0');
        px(x, hx - 2, hy + 6, 4, 1, '#8a8070');
      }
      return;
    }

    if (dir === 0) {
      // 正面臉
      rows(x, hx, hy + 1, [8, 9, 9, 9, 9, 8, 7], skin);
      // 髮/盔
      if (helmet) {
        const h = cfg.helm;
        px(x, hx - 5, hy - 2, 10, 4, h);
        px(x, hx - 5, hy, 2, 9, h);
        px(x, hx + 3, hy, 2, 9, h);
        px(x, hx - 5, hy + 2, 10, 1, shade(h, 0.25));
        px(x, hx - 5, hy + 3, 10, 1, GOLD);
        if (cfg.helmType === 'horned') {
          px(x, hx - 7, hy - 4, 2, 4, '#c8c0b0');
          px(x, hx - 8, hy - 6, 1, 3, '#e0d8c8');
          px(x, hx + 5, hy - 4, 2, 4, '#c8c0b0');
          px(x, hx + 7, hy - 6, 1, 3, '#e0d8c8');
        } else if (cfg.helmType === 'crown') {
          px(x, hx - 5, hy - 5, 10, 3, GOLD);
          for (let i = -4; i <= 4; i += 4) px(x, hx + i, hy - 7, 2, 2, GOLD);
          px(x, hx - 5, hy - 3, 10, 1, '#ffe89a');
        } else if (cfg.helmType === 'plume') {
          px(x, hx - 1, hy - 8, 3, 6, cfg.plume || '#c03028');
          px(x, hx, hy - 9, 1, 2, shade(cfg.plume || '#c03028', 0.4));
        }
        // 面甲陰影 + 眼縫
        px(x, hx - 4, hy + 1, 8, 2, shade(h, -0.55));
        px(x, hx - 2, hy + 3, 1, 2, cfg.eyes || '#ffb030');
        px(x, hx + 1, hy + 3, 1, 2, cfg.eyes || '#ffb030');
        px(x, hx, hy + 5, 1, 2, shade(h, -0.2));
      } else {
        // 髮
        px(x, hx - 4, hy - 2, 8, 3, hair);
        px(x, hx - 5, hy - 1, 2, 8, hair);
        px(x, hx + 3, hy - 1, 2, 8, hair);
        px(x, hx - 4, hy - 2, 8, 1, shade(hair, 0.25));
        // 頭髮/頭巾
        if (cfg.headband) px(x, hx - 5, hy + 1, 10, 1, cfg.headband);
        // 眼
        px(x, hx - 3, hy + 3, 2, 1, cfg.eyes || '#1a0c08');
        px(x, hx + 1, hy + 3, 2, 1, cfg.eyes || '#1a0c08');
        if (cfg.eyes && cfg.eyes !== '#1a0c08') {
          px(x, hx - 3, hy + 3, 2, 1, cfg.eyes);
          px(x, hx + 1, hy + 3, 2, 1, cfg.eyes);
        }
        // 眉/鼻/嘴
        px(x, hx - 3, hy + 2, 2, 1, shade(hair, -0.2));
        px(x, hx + 1, hy + 2, 2, 1, shade(hair, -0.2));
        px(x, hx, hy + 4, 1, 2, shade(skin, -0.22));
        px(x, hx - 1, hy + 6, 2, 1, shade(skin, -0.45));
      }
      // 鬍
      if (cfg.beard) {
        px(x, hx - 3, hy + 6, 7, 2, cfg.beard);
        if (cfg.beardLong) px(x, hx - 2, hy + 8, 5, 3, cfg.beard);
        px(x, hx - 3, hy + 6, 7, 1, shade(cfg.beard, 0.2));
      }
      // 獠牙
      if (cfg.tusks) {
        px(x, hx - 4, hy + 5, 1, 3, '#f0e8d8');
        px(x, hx + 3, hy + 5, 1, 3, '#f0e8d8');
      }
      // 尖帽
      if (cfg.hat) {
        px(x, hx - 7, hy - 1, 14, 2, cfg.hat);
        px(x, hx - 2, hy - 8, 5, 7, cfg.hat);
        px(x, hx - 1, hy - 11, 3, 4, shade(cfg.hat, 0.15));
        px(x, hx - 7, hy, 14, 1, shade(cfg.hat, 0.35));
      }
      // 獸角
      if (cfg.horns) {
        const hc = cfg.hornColor || '#d8c8a8';
        px(x, hx - 7, hy + 1, 2, 2, hc);
        px(x, hx - 9, hy - 2, 2, 3, shade(hc, -0.15));
        px(x, hx - 10, hy - 5, 1, 3, shade(hc, 0.15));
        px(x, hx + 5, hy + 1, 2, 2, hc);
        px(x, hx + 7, hy - 2, 2, 3, shade(hc, -0.15));
        px(x, hx + 9, hy - 5, 1, 3, shade(hc, 0.15));
      }
    } else if (dir === 1) {
      // 背面:全髮/盔
      if (helmet) {
        const h = cfg.helm;
        px(x, hx - 5, hy - 2, 10, 10, h);
        px(x, hx - 5, hy - 2, 10, 1, shade(h, 0.3));
        px(x, hx - 5, hy + 4, 10, 1, GOLD);
        if (cfg.helmType === 'horned') {
          px(x, hx - 7, hy - 4, 2, 4, '#c8c0b0');
          px(x, hx + 5, hy - 4, 2, 4, '#c8c0b0');
        }
        if (cfg.helmType === 'crown') {
          px(x, hx - 5, hy - 4, 10, 2, GOLD);
        }
        if (cfg.helmType === 'plume') {
          px(x, hx - 1, hy - 8, 3, 6, cfg.plume || '#c03028');
        }
      } else {
        px(x, hx - 5, hy - 2, 10, 11, hair);
        px(x, hx - 5, hy + 5, 10, 4, shade(hair, -0.25));
        px(x, hx - 1, hy - 1, 2, 8, shade(hair, 0.18));
      }
      if (cfg.hat) {
        px(x, hx - 7, hy - 1, 14, 2, cfg.hat);
        px(x, hx - 2, hy - 8, 5, 7, cfg.hat);
      }
    } else {
      // 側面 (朝右)
      rows(x, hx + 1, hy + 1, [7, 8, 8, 8, 7, 6], skin);
      // 鼻子
      px(x, hx + 5, hy + 3, 2, 2, skin);
      px(x, hx + 6, hy + 4, 1, 1, shade(skin, -0.3));
      if (helmet) {
        const h = cfg.helm;
        px(x, hx - 4, hy - 2, 10, 4, h);
        px(x, hx - 5, hy, 3, 9, h);
        px(x, hx - 4, hy + 2, 10, 1, GOLD);
        px(x, hx - 2, hy + 2, 7, 2, shade(h, -0.5));
        px(x, hx + 1, hy + 3, 1, 2, cfg.eyes || '#ffb030');
        if (cfg.helmType === 'horned') {
          px(x, hx - 5, hy - 4, 2, 4, '#c8c0b0');
        }
        if (cfg.helmType === 'crown') {
          px(x, hx - 4, hy - 5, 9, 3, GOLD);
        }
        if (cfg.helmType === 'plume') {
          px(x, hx - 1, hy - 8, 3, 6, cfg.plume || '#c03028');
        }
      } else {
        px(x, hx - 4, hy - 2, 7, 3, hair);
        px(x, hx - 5, hy - 1, 4, 8, hair);
        px(x, hx - 4, hy + 6, 4, 2, hair);
        px(x, hx + 1, hy + 3, 2, 1, cfg.eyes || '#1a0c08');
        px(x, hx + 1, hy + 2, 2, 1, shade(hair, -0.2));
        px(x, hx + 3, hy + 6, 2, 1, shade(skin, -0.45));
      }
      if (cfg.beard) {
        px(x, hx + 1, hy + 6, 5, 2, cfg.beard);
        if (cfg.beardLong) px(x, hx + 2, hy + 8, 4, 3, cfg.beard);
      }
      if (cfg.tusks) px(x, hx + 3, hy + 5, 1, 3, '#f0e8d8');
      if (cfg.hat) {
        px(x, hx - 6, hy - 1, 13, 2, cfg.hat);
        px(x, hx - 1, hy - 8, 5, 7, cfg.hat);
      }
    }
  }

  // ---------- 人形 ----------
  function drawHumanoid(x, dir, frame, cfg) {
    const cx = 16;
    const stride = [0, 1, 0, -1][frame];
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const sway = [0, 1, 0, -1][frame];
    const bulk = cfg.bulk || 0;
    const body = cfg.body || '#7a2a20';
    const bodyD = shade(body, -0.4);
    const bodyL = shade(body, 0.28);
    const trim = cfg.trim || GOLD;
    const pants = cfg.pants || shade(body, -0.55);
    const boots = cfg.boots || '#1a1008';
    const skin = cfg.skin || SKIN;
    const cape = cfg.cape;
    const robe = cfg.robe;
    const hunch = cfg.hunch ? 1 : 0;
    const shoulderW = 8 + bulk * 2;
    const topY = 12 - bob + hunch;

    // 斗篷(背後)
    if (cape) {
      if (dir === 1) {
        // 背面:整片
        px(x, cx - 7 - bulk, topY, 14 + bulk * 2, 19, cape);
        px(x, cx - 7 - bulk, topY, 14 + bulk * 2, 1, shade(cape, 0.28));
        px(x, cx - 7 - bulk, topY + 17, 14 + bulk * 2, 2, shade(cape, -0.35));
        px(x, cx - 7 - bulk, topY + 18, 14 + bulk * 2, 1, trim);
        px(x, cx - 1, topY + 2, 2, 15, shade(cape, 0.15));
        px(x, cx - 5, topY + 3, 1, 13, shade(cape, -0.2));
        px(x, cx + 4, topY + 3, 1, 13, shade(cape, -0.2));
      } else {
        const dirOff = dir === 2 ? 3 : 0;
        px(x, cx - 6 - bulk - dirOff + sway, topY - 1, 12 + bulk * 2, 18, cape);
        px(x, cx - 6 - bulk - dirOff + sway, topY + 14, 12 + bulk * 2, 2, shade(cape, -0.35));
        px(x, cx - 6 - bulk - dirOff + sway, topY + 16, 12 + bulk * 2, 1, trim);
      }
    }

    // 腿 / 長袍
    if (robe) {
      // 下擺
      const hemY = 34 - bob;
      for (let y = 17; y <= hemY; y++) {
        const w = 12 + Math.floor((y - 17) * 0.42) + bulk * 2;
        const off = dir === 2 ? 1 : 0;
        px(x, cx - w / 2 + off, y, w, 1, body);
      }
      // 側褶
      px(x, cx - 5, 20 - bob, 1, 12, bodyD);
      px(x, cx + 4, 20 - bob, 1, 12, bodyD);
      px(x, cx - 1, 20 - bob, 1, 12, bodyL);
      // 下擺飾邊
      px(x, cx - 9, hemY - 1, 18 + bulk * 2, 2, trim);
      px(x, cx - 9, hemY + 1, 18 + bulk * 2, 1, OUT);
      // 腰帶
      px(x, cx - 7, 24 - bob, 14, 2, cfg.belt || '#3a2414');
      px(x, cx - 1, 24 - bob, 3, 2, trim);
      // 腳尖(袍下)
      if (!cfg.float) {
        px(x, cx - 5, 35, 4, 2, boots);
        px(x, cx + 2, 35, 4, 2, boots);
      }
    } else {
      // 褲腿
      const liftL = frame === 1 ? 1 : 0;
      const liftR = frame === 3 ? 1 : 0;
      if (dir === 2) {
        // 側面:前後跨步
        px(x, cx - 4 + stride, 24 - bob + liftL, 4, 11 - liftL, pants);
        px(x, cx + 1 - stride, 24 - bob + liftR, 4, 11 - liftR, pants);
        px(x, cx - 5 + stride, 34 - liftL, 6, 2, boots);
        px(x, cx + 1 - stride, 34 - liftR, 6, 2, boots);
      } else {
        px(x, cx - 5, 24 - bob + liftL, 4, 11 - liftL, pants);
        px(x, cx + 1, 24 - bob + liftR, 4, 11 - liftR, pants);
        px(x, cx - 5, 25 - bob, 1, 9, shade(pants, 0.2));
        px(x, cx + 2, 25 - bob, 1, 9, shade(pants, 0.2));
        px(x, cx - 6, 34 - liftL, 5, 2, boots);
        px(x, cx + 1, 34 - liftR, 5, 2, boots);
      }
      // 護膝
      if (cfg.knee) {
        px(x, cx - 5, 31 - bob, 4, 1, cfg.knee);
        px(x, cx + 1, 31 - bob, 4, 1, cfg.knee);
      }
    }

    // 身體(略短,把腿拉長,擺脫矮胖感)
    const tw = 12 + bulk * 2;
    px(x, cx - tw / 2, topY + 1, tw, 12, body);
    px(x, cx - tw / 2, topY + 1, 2, 11, bodyL);
    px(x, cx + tw / 2 - 2, topY + 1, 2, 11, bodyD);
    // 胸甲中央
    if (!robe) {
      px(x, cx - 3, topY + 3, 7, 7, bodyL);
      px(x, cx - 3, topY + 3, 7, 1, trim);
      px(x, cx - 1, topY + 4, 3, 6, body);
      px(x, cx - 2, topY + 9, 5, 1, trim);
    }
    // 腰帶
    px(x, cx - tw / 2, topY + 10, tw, 2, cfg.belt || '#3a2414');
    px(x, cx - 1, topY + 10, 3, 2, trim);
    px(x, cx - 1, topY + 10, 1, 1, shade(trim, 0.5));

    // 肩甲
    const sw = shoulderW;
    px(x, cx - sw, topY, 5 + bulk, 5, bodyD);
    px(x, cx + sw - 5 - bulk, topY, 5 + bulk, 5, bodyD);
    px(x, cx - sw, topY, 5 + bulk, 2, body);
    px(x, cx + sw - 5 - bulk, topY, 5 + bulk, 2, body);
    px(x, cx - sw, topY, 5 + bulk, 1, trim);
    px(x, cx + sw - 5 - bulk, topY, 5 + bulk, 1, trim);
    px(x, cx - sw, topY + 4, 5 + bulk, 1, trim);
    px(x, cx + sw - 5 - bulk, topY + 4, 5 + bulk, 1, trim);
    // 尖刺肩甲
    if (cfg.spikes) {
      px(x, cx - sw - 1, topY - 2, 2, 3, METAL);
      px(x, cx + sw - 1, topY - 2, 2, 3, METAL);
      px(x, cx - sw - 2, topY - 3, 1, 2, METAL);
      px(x, cx + sw, topY - 3, 1, 2, METAL);
    }

    // 手臂
    const armSwing = [0, 1, 0, -1][frame];
    if (dir === 2) {
      // 側面:前臂
      px(x, cx + 4 + armSwing, topY + 4, 3, 8, body);
      px(x, cx + 4 + armSwing, topY + 10, 3, 3, cfg.gauntlet || METAL_D);
      px(x, cx + 4 + armSwing, topY + 13, 3, 2, skin);
      // 後臂露出一點
      px(x, cx - 6, topY + 5, 2, 8, bodyD);
    } else {
      const la = frame === 1 ? 1 : 0;
      const ra = frame === 3 ? 1 : 0;
      px(x, cx - sw + 1, topY + 4 + la, 3, 8, body);
      px(x, cx + sw - 4, topY + 4 + ra, 3, 8, body);
      px(x, cx - sw + 1, topY + 10 + la, 3, 3, cfg.gauntlet || METAL_D);
      px(x, cx + sw - 4, topY + 10 + ra, 3, 3, cfg.gauntlet || METAL_D);
      px(x, cx - sw + 1, topY + 12 + la, 3, 2, skin);
      px(x, cx + sw - 4, topY + 12 + ra, 3, 2, skin);
      // 臂甲飾邊
      px(x, cx - sw + 1, topY + 7 + la, 3, 1, trim);
      px(x, cx + sw - 4, topY + 7 + ra, 3, 1, trim);
    }

    // 骨頭
    if (cfg.bones) {
      px(x, cx - 1, topY + 2, 2, 11, '#b0a890');
      for (let i = 0; i < 3; i++) {
        px(x, cx - 5, topY + 4 + i * 3, 10, 1, '#d8d0c0');
        px(x, cx - 6, topY + 4 + i * 3, 2, 2, '#c8c0b0');
        px(x, cx + 4, topY + 4 + i * 3, 2, 2, '#c8c0b0');
      }
    }
    // 破布
    if (cfg.ragged) {
      for (let i = 0; i < 5; i++) {
        const rx = cx - 6 + i * 3;
        px(x, rx, 24 - bob, 2, 4 + (i % 3), bodyD);
      }
    }

    // 頭 + 脖子
    px(x, cx - 2, topY - 1, 4, 3, shade(skin, -0.15));
    drawHead(x, dir, cfg, cx, bob);
    // 斗篷領
    if (cape && dir !== 1) {
      px(x, cx - 6, topY - 1, 12 + bulk * 2, 2, shade(cape, 0.18));
      px(x, cx - 6, topY - 1, 12 + bulk * 2, 1, trim);
    }

    // 武器
    drawWeapon(x, dir, frame, cfg, cx, bob);
  }

  // ---------- 四足獸 ----------
  function drawBeast(x, dir, frame, cfg) {
    const cx = 16;
    const stride = [0, 1, 0, -1][frame];
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const body = cfg.body || '#6a5a40';
    const bodyD = shade(body, -0.35);
    const head = cfg.head || body;
    const legs = cfg.legs || bodyD;
    const small = cfg.small || 0;
    const bulk = cfg.bulk || 0;
    const s = small ? 0.62 : 1 + bulk * 0.16;

    if (dir === 2) {
      // 側面(朝右)
      const L = 7, R = 24, T = 17 - bob, B = 27 - bob;
      // 尾
      px(x, cx - 10 - bulk, T + 2, 6, 2, cfg.tail || body);
      px(x, cx - 11 - bulk, T + 1, 2, 2, cfg.tail || body);
      // 身體
      px(x, cx - 8 - bulk, T, 16 + bulk * 2, 10, body);
      px(x, cx - 8 - bulk, T, 16 + bulk * 2, 2, shade(body, 0.22));
      px(x, cx - 8 - bulk, B - 2, 16 + bulk * 2, 2, bodyD);
      // 腿
      const legY = 26 - bob;
      px(x, cx - 6 - bulk + stride, legY, 2, 8, legs);
      px(x, cx - 2 - bulk - stride, legY, 2, 8, legs);
      px(x, cx + 3 + stride, legY, 2, 8, legs);
      px(x, cx + 7 - stride, legY, 2, 8, legs);
      px(x, cx - 6 - bulk + stride, legY + 7, 3, 1, '#1a1008');
      px(x, cx - 2 - bulk - stride, legY + 7, 3, 1, '#1a1008');
      px(x, cx + 3 + stride, legY + 7, 3, 1, '#1a1008');
      px(x, cx + 7 - stride, legY + 7, 3, 1, '#1a1008');
      // 頭
      px(x, cx + 7, T - 4, 7, 8, head);
      px(x, cx + 7, T - 4, 7, 2, shade(head, 0.22));
      // 吻部
      px(x, cx + 12, T + 1, 4, 3, shade(head, -0.15));
      px(x, cx + 15, T + 2, 1, 1, '#1a0c08');
      // 耳/角
      if (cfg.antlers) {
        px(x, cx + 9, T - 8, 1, 4, cfg.horns);
        px(x, cx + 11, T - 9, 1, 5, cfg.horns);
        px(x, cx + 8, T - 7, 2, 1, cfg.horns);
        px(x, cx + 12, T - 8, 2, 1, cfg.horns);
      } else if (cfg.ears) {
        px(x, cx + 8, T - 6, 2, 3, head);
        px(x, cx + 11, T - 6, 2, 3, head);
      }
      // 眼
      px(x, cx + 11, T + 1, 1, 1, cfg.eye || '#e8c040');
      // 獠牙
      if (cfg.tusks) {
        px(x, cx + 13, T + 4, 1, 2, '#f0e8d8');
      }
      // 斑紋
      if (cfg.stripes) {
        for (let i = 0; i < 3; i++) px(x, cx - 5 + i * 5, T + 3, 1, 4, bodyD);
      }
    } else {
      // 正面 / 背面
      const front = dir === 0;
      const T = 18 - bob, B = 28 - bob;
      // 尾巴(背面)
      if (!front) {
        px(x, cx - 1, T + 2, 2, 6, cfg.tail || body);
        px(x, cx - 2, T + 7, 4, 2, cfg.tail || body);
      }
      // 身體
      px(x, cx - 7 - bulk, T, 14 + bulk * 2, 9, body);
      px(x, cx - 7 - bulk, T, 14 + bulk * 2, 2, shade(body, 0.2));
      px(x, cx - 7 - bulk, B - 2, 14 + bulk * 2, 2, bodyD);
      // 四腿
      const legY = 27 - bob;
      px(x, cx - 6 - bulk, legY, 3, 7, legs);
      px(x, cx + 4 + bulk - 1, legY, 3, 7, legs);
      px(x, cx - 3, legY + 1, 2, 6, bodyD);
      px(x, cx + 1, legY + 1, 2, 6, bodyD);
      // 頭
      if (front) {
        px(x, cx - 5, T - 8, 10, 8, head);
        px(x, cx - 5, T - 8, 10, 2, shade(head, 0.22));
        px(x, cx - 6, T - 10, 3, 3, head);
        px(x, cx + 3, T - 10, 3, 3, head);
        if (cfg.antlers) {
          px(x, cx - 8, T - 13, 1, 4, cfg.horns);
          px(x, cx + 7, T - 13, 1, 4, cfg.horns);
        }
        if (cfg.horns) {
          px(x, cx - 7, T - 10, 2, 3, cfg.horns);
          px(x, cx + 5, T - 10, 2, 3, cfg.horns);
        }
        // 眼
        px(x, cx - 3, T - 4, 2, 2, cfg.eye || '#e8c040');
        px(x, cx + 2, T - 4, 2, 2, cfg.eye || '#e8c040');
        px(x, cx - 3, T - 4, 1, 1, '#100804');
        px(x, cx + 2, T - 4, 1, 1, '#100804');
        // 鼻/嘴
        px(x, cx - 1, T - 1, 3, 2, shade(head, -0.25));
        px(x, cx - 2, T + 1, 5, 1, '#1a0c08');
        if (cfg.tusks) {
          px(x, cx - 3, T, 1, 3, '#f0e8d8');
          px(x, cx + 2, T, 1, 3, '#f0e8d8');
        }
      } else {
        // 背面頭
        px(x, cx - 5, T - 8, 10, 7, head);
        px(x, cx - 5, T - 8, 10, 2, shade(head, 0.15));
        px(x, cx - 6, T - 10, 3, 3, head);
        px(x, cx + 3, T - 10, 3, 3, head);
      }
    }
  }

  // ---------- 蟲/靈體 ----------
  function drawCritter(x, dir, frame, cfg) {
    const cx = 16;
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const kind = cfg.kind;
    if (kind === 'bat') {
      const flap = frame % 2 === 0;
      const wy = 12 + (flap ? -2 : 2) + bob;
      // 翅膀
      px(x, cx - 13, wy, 10, 2, cfg.body);
      px(x, cx - 12, wy + 2, 8, 2, shade(cfg.body, -0.2));
      px(x, cx + 3, wy, 10, 2, cfg.body);
      px(x, cx + 4, wy + 2, 8, 2, shade(cfg.body, -0.2));
      // 身體
      px(x, cx - 3, 14 + bob, 6, 7, shade(cfg.body, 0.15));
      px(x, cx - 2, 13 + bob, 4, 2, cfg.body);
      // 耳
      px(x, cx - 3, 11 + bob, 1, 3, cfg.body);
      px(x, cx + 2, 11 + bob, 1, 3, cfg.body);
      // 眼
      px(x, cx - 2, 16 + bob, 1, 1, '#ff4030');
      px(x, cx + 1, 16 + bob, 1, 1, '#ff4030');
    } else if (kind === 'spider') {
      const s = frame % 2 === 0 ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        const ly = 19 + Math.abs(i - 1.5) * 2 + (i % 2 === 0 ? s : -s);
        px(x, cx - 10 + i * 1, ly, 4, 1, '#1a1008');
        px(x, cx - 13 + i * 2, ly + (i < 2 ? -1 : 1), 4, 1, '#1a1008');
        px(x, cx + 5 + i, ly, 4, 1, '#1a1008');
        px(x, cx + 8 + i, ly + (i < 2 ? -1 : 1), 4, 1, '#1a1008');
      }
      px(x, cx - 4, 19 + bob, 8, 6, cfg.body);
      px(x, cx - 4, 19 + bob, 8, 2, shade(cfg.body, 0.2));
      px(x, cx - 2, 21 + bob, 2, 2, '#ff3020');
      px(x, cx + 1, 21 + bob, 2, 2, '#ff3020');
    } else if (kind === 'slime') {
      const w = 12 + (frame % 2) * 2;
      const h = 8 - (frame % 2);
      px(x, cx - w / 2, 29 - h + bob, w, h, cfg.body);
      px(x, cx - w / 2 + 1, 29 - h + bob, w - 2, 1, shade(cfg.body, 0.35));
      px(x, cx - w / 2 + 2, 29 - h + bob + 1, 2, 2, shade(cfg.body, 0.5));
      px(x, cx - 3, 26 + bob, 1, 2, '#102010');
      px(x, cx + 2, 26 + bob, 1, 2, '#102010');
      px(x, cx - 1, 28 + bob, 2, 1, '#102010');
    } else if (kind === 'ghost') {
      const g = cfg.body;
      const f = frame % 2;
      // 兜帽
      rows(x, cx, 10 + bob, [5, 8, 10, 10, 10, 10, 9, 9, 8], g);
      // 下擺
      px(x, cx - 7, 19 + bob, 14, 8, g);
      for (let i = 0; i < 4; i++) {
        px(x, cx - 7 + i * 4, 27 + bob, 3, 3 + ((i + f) % 2) * 2, g);
      }
      // 眼
      px(x, cx - 3, 15 + bob, 2, 2, cfg.eye || '#ff4030');
      px(x, cx + 1, 15 + bob, 2, 2, cfg.eye || '#ff4030');
      px(x, cx - 1, 21 + bob, 2, 3, shade(g, -0.3));
    }
  }

  // ---------- 角色定義 ----------
  const DEFS = {
    // 玩家三職業:高飽和度、厚甲、明確剪影
    gen_warrior: { human: { body: '#8f2c20', trim: '#e8b84c', pants: '#2e1c12', boots: '#170c06', skin: SKIN, hair: '#180e06', cape: '#5a1410', helm: '#9aa2aa', helmType: 'plume', plume: '#d03028', weapon: 'sword', bulk: 0, spikes: true, eyes: '#1a0a08' } },
    gen_wizard: { human: { robe: true, body: '#354a90', trim: '#e0c060', pants: '#1c2040', boots: '#120c18', skin: '#e8b890', hair: '#e8e8e8', beard: '#e8e8e8', beardLong: true, hat: '#2c3a78', weapon: 'staff', orb: '#8a70ff', bulk: 0, eyes: '#2a1a10' } },
    gen_taoist: { human: { robe: true, body: '#3a6a3e', trim: '#e8d888', pants: '#1c2e1a', boots: '#120c08', skin: SKIN, hair: '#1a1008', headband: '#e8d060', weapon: 'sword', weaponColor: '#d8e8f0', bulk: 0, eyes: '#1a0a08' } },
    // 獸人
    gen_orc: { human: { body: '#5a4228', trim: '#8a6a40', pants: '#3a2a18', boots: '#1a1008', skin: '#6a8a3a', hair: '#1a1408', eyes: '#e84020', tusks: true, bulk: 1, weapon: 'axe', spikes: true } },
    gen_orc_archer: { human: { body: '#4a3a20', trim: '#a08040', pants: '#2a2010', boots: '#1a1008', skin: '#6a8a3a', hair: '#141a08', eyes: '#e84020', tusks: true, bulk: 0, weapon: 'bow' } },
    gen_orc_shaman: { human: { robe: true, body: '#5a2030', trim: '#c87838', pants: '#2a1020', boots: '#1a0c08', skin: '#7a6a3a', hair: '#1a1008', eyes: '#ffd040', tusks: true, bulk: 1, weapon: 'staff', orb: '#ff8020', headband: '#c87838' } },
    // 不死
    gen_skeleton: { human: { body: '#3a3428', trim: '#8a8070', pants: '#2a2418', boots: '#1a1408', skin: '#d8d0c0', hair: '', skull: true, bones: true, weapon: 'sword', weaponColor: '#8a929c', eyes: '#0a0806' } },
    gen_skeleton_axe: { human: { body: '#3a3428', trim: '#8a8070', pants: '#2a2418', boots: '#1a1408', skin: '#d8d0c0', skull: true, bones: true, weapon: 'axe', weaponColor: '#7a828c' } },
    gen_zombie: { human: { body: '#3a3038', trim: '#5a4a48', pants: '#2a2430', boots: '#141018', skin: '#8a9a5a', hair: '#2a2818', eyes: '#e8e040', hunch: true, ragged: true } },
    gen_zombie_warrior: { human: { body: '#4a3a38', trim: '#6a5040', pants: '#2a2430', boots: '#141018', skin: '#7a8a4a', hair: '#1a1808', eyes: '#e8e040', hunch: true, ragged: true, weapon: 'sword', weaponColor: '#8a8278' } },
    gen_ghoul: { human: { body: '#3a3038', trim: '#5a4a48', pants: '#2a2430', boots: '#141018', skin: '#8a9a5a', hair: '#2a2818', eyes: '#e8e040', hunch: true, ragged: true } },
    gen_dark_warrior: { human: { body: '#1c1c24', trim: '#687080', pants: '#141418', boots: '#0c0c10', skin: '#8a6040', helm: '#282830', helmType: 'horned', cape: '#100c10', eyes: '#ff4030', bulk: 1, weapon: 'sword', spikes: true } },
    gen_wraith: { human: { robe: true, float: true, body: '#241c30', trim: '#403a50', skin: '#3a3038', hair: '', eyes: '#ff3020', hood: true, helm: '#241c30', helmType: 'hood', weapon: 'staff', orb: '#a030e0', bulk: 0 } },
    // 神廟/魔王
    gen_temple_guard: { human: { body: '#6a5a30', trim: '#c8a838', pants: '#4a3a20', boots: '#241808', skin: SKIN, helm: '#8a7a40', helmType: 'plume', plume: '#c03028', weapon: 'spear', bulk: 1 } },
    gen_pontiff: { human: { robe: true, body: '#4a1830', trim: '#d8b848', pants: '#2a1020', boots: '#1a0810', skin: SKIN, hair: '#e8e8e8', beard: '#e8e8e8', beardLong: true, helm: '#d8b848', helmType: 'crown', eyes: '#ffd040', weapon: 'staff', orb: '#ff4040', bulk: 1, cape: '#2a0c18' } },
    gen_corrupted_orc: { human: { body: '#3a2028', trim: '#7a4040', pants: '#2a1820', boots: '#140c10', skin: '#6a3a3a', hair: '#1a0808', eyes: '#ff3030', tusks: true, bulk: 2, weapon: 'axe', spikes: true } },
    gen_fire_demon: { human: { body: '#782818', trim: '#ff8030', pants: '#4a1810', boots: '#2a0c08', skin: '#a04828', hair: '#ff6820', eyes: '#ffe838', horns: true, bulk: 2, weapon: 'axe', spikes: true } },
    gen_ice_witch: { human: { robe: true, body: '#4868a0', trim: '#c8e0f0', pants: '#283048', boots: '#1a2030', skin: '#c8d8e8', hair: '#e8f0f8', eyes: '#80d0ff', hat: '#4868a0', weapon: 'staff', orb: '#80d0ff', bulk: 0 } },
    gen_dragon_guard: { human: { body: '#202830', trim: '#8898a8', pants: '#181c24', boots: '#0c1014', skin: '#8a6040', helm: '#384048', helmType: 'horned', eyes: '#f0c040', bulk: 2, weapon: 'spear', spikes: true } },
    gen_castle_guard: { human: { body: '#4a3828', trim: '#a88848', pants: '#2a2018', boots: '#140c06', skin: SKIN, helm: '#6a5a30', helmType: 'cap', weapon: 'spear', bulk: 1 } },
    gen_siege_beast: { beast: { body: '#3a3028', head: '#7a5a30', legs: '#242018', eye: '#f0a030', horns: '#e8e0d0', bulk: 2, ears: true, tusks: true } },
    gen_tomb_overlord: { human: { body: '#4a4018', trim: '#e8c848', pants: '#2a2410', boots: '#141006', skin: '#8a6040', helm: '#a88828', helmType: 'crown', cape: '#2a2008', eyes: '#ffe838', bulk: 2, weapon: 'sword', spikes: true } },
    gen_blood_moon: { human: { body: '#581818', trim: '#e04840', pants: '#381010', boots: '#1a0604', skin: '#a03028', helm: '#8a2828', helmType: 'horned', cape: '#2a0404', eyes: '#ffe838', bulk: 2, weapon: 'sword', spikes: true } },
    gen_dragon_boss: { human: { body: '#a88828', trim: '#ffe070', pants: '#6a5018', boots: '#2a1c06', skin: '#5a7a2a', helm: '#e0c040', helmType: 'crown', cape: '#6a5018', eyes: '#ffe838', bulk: 2, weapon: 'sword', spikes: true } },
    gen_summon_skeleton: { human: { body: '#3a3428', trim: '#8a8070', pants: '#2a2418', boots: '#1a1408', skin: '#d8d0c0', skull: true, bones: true, weapon: 'sword', eyes: '#0a0806' } },
    gen_summon_beast: { beast: { body: '#4a3a28', head: '#6a5838', legs: '#2a2010', eye: '#ff4030', tail: '#4a3a28', bulk: 1, ears: true } },
    // NPC
    gen_merchant: { human: { robe: true, body: '#7a6030', trim: '#e0c068', pants: '#3a2c18', boots: '#1a1008', skin: SKIN, hair: '#1a1008', beard: '#3a2c18', hat: '#4a3820', belt: '#3a2414', bulk: 1 } },
    gen_elder: { human: { robe: true, body: '#5e5428', trim: '#c8b868', pants: '#302818', boots: '#1a1408', skin: SKIN_D, hair: '#e8e0d0', beard: '#e8e0d0', beardLong: true, hat: '#5a4a28', weapon: 'staff', orb: '#a0c0ff', bulk: 0 } },
    gen_smith: { human: { body: '#6a4428', trim: '#b07a48', pants: '#2a1c10', boots: '#1a0c04', skin: '#d09860', hair: '#1a0c04', beard: '#2a1c10', bulk: 2, belt: '#2a1a0c', knee: '#3a2414' } },
    gen_miner: { human: { body: '#6a5636', trim: '#a08a5a', pants: '#3a2c18', boots: '#1a1008', skin: '#d09860', helm: '#b08a38', helmType: 'cap', hair: '#1a1008', bulk: 1, belt: '#3a2414' } },
    gen_keeper: { human: { body: '#5c5240', trim: '#a09070', pants: '#302818', boots: '#1a1008', skin: SKIN, hair: '#2a1c10', hat: '#3a3020', bulk: 0, belt: '#2a2010' } },
    gen_guard: { human: { body: '#5e4a30', trim: '#c8a858', pants: '#2a2018', boots: '#140c06', skin: SKIN, helm: '#8a929a', helmType: 'plume', plume: '#d03028', weapon: 'spear', bulk: 1 } },
    gen_maiden: { human: { robe: true, body: '#a03a50', trim: '#f0b0b0', pants: '#482028', boots: '#2a1018', skin: '#f0d0b0', hair: '#b06a34', eyes: '#2a1408', headband: '#e8c060', bulk: 0 } },
    gen_scarecrow: { human: { body: '#8a7038', trim: '#a88848', pants: '#5a4020', boots: '#3a2810', skin: '#e0c088', hair: '#d8c058', hat: '#6a5028', bulk: 0 } },
    // 野獸
    gen_chicken: { beast: { body: '#d8b838', head: '#e8c858', legs: '#c89028', eye: '#101010', small: 1 } },
    gen_deer: { beast: { body: '#b89058', head: '#c8a068', legs: '#8a6838', horns: '#c8b890', antlers: true, tail: '#e8d8c0', ears: true } },
    gen_cat: { beast: { body: '#8a8a90', head: '#9898a0', legs: '#6a6a70', eye: '#ff4030', tail: '#8a8a90', small: 1, ears: true } },
    gen_wolf: { beast: { body: '#6a6258', head: '#7a7060', legs: '#3a3028', eye: '#f0c040', tail: '#6a6258', ears: true, stripes: true, bulk: 0 } },
    gen_boar: { beast: { body: '#6a4a30', head: '#7a5a38', legs: '#3a2818', eye: '#ff3020', horns: '#e8e0d0', tusks: true, bulk: 2, ears: true } },
    // 蟲/靈
    gen_bat: { critter: { kind: 'bat', body: '#4a3828' } },
    gen_spider: { critter: { kind: 'spider', body: '#2a2018' } },
    gen_worm: { critter: { kind: 'slime', body: '#7a6a48' } },
    gen_ghost: { critter: { kind: 'ghost', body: '#c8c8d8', eye: '#ff4030' } },
    gen_slime: { critter: { kind: 'slime', body: '#58a838' } },
    gen_golem: { human: { body: '#6a6258', trim: '#8a8078', pants: '#5a5248', boots: '#3a3428', skin: '#8a8078', hair: '', eyes: '#f0c040', bulk: 3, belt: '#4a4438' } },
    gen_moth: { critter: { kind: 'bat', body: '#c8c0b8' } },
    gen_ant: { critter: { kind: 'spider', body: '#5a3a28' } },
  };

  // ---------- 烘焙 ----------
  const cache = new Map();

  function bakeOne(dir, frame, def) {
    const body = makeCanvas(FW, FH);
    if (def.human) drawHumanoid(body.x, dir, frame, def.human);
    else if (def.beast) drawBeast(body.x, dir, frame, def.beast);
    else if (def.critter) drawCritter(body.x, dir, frame, def.critter);
    // 統一大黑描邊
    const out = makeCanvas(FW + 2, FH + 2);
    const ox = out.x;
    ox.globalCompositeOperation = 'source-over';
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) {
      ox.drawImage(body.c, dx, dy);
    }
    ox.globalCompositeOperation = 'source-in';
    ox.fillStyle = OUT;
    ox.fillRect(0, 0, FW + 2, FH + 2);
    ox.globalCompositeOperation = 'source-over';
    ox.drawImage(body.c, 1, 1);
    return out.c;
  }

  function get(id) {
    if (cache.has(id)) return cache.get(id);
    const def = DEFS[id];
    if (!def) return null;
    // 先以 1x 組 sheet(含描邊),再 2x
    const one = makeCanvas((FW + 2) * FRAMES, (FH + 2) * DIRS);
    for (let dir = 0; dir < DIRS; dir++) {
      for (let f = 0; f < FRAMES; f++) {
        // dir: 0 down, 1 up, 2 right, 3 left(鏡像)
        const drawDir = dir === 3 ? 2 : dir;
        const c = bakeOne(drawDir, f, def);
        if (dir === 3) {
          one.x.save();
          one.x.translate((f + 1) * (FW + 2), dir * (FH + 2));
          one.x.scale(-1, 1);
          one.x.drawImage(c, 0, 0);
          one.x.restore();
        } else {
          one.x.drawImage(c, f * (FW + 2), dir * (FH + 2));
        }
      }
    }
    // 2x 放大
    const c2 = makeCanvas(one.c.width * SCALE, one.c.height * SCALE);
    c2.x.imageSmoothingEnabled = false;
    c2.x.drawImage(one.c, 0, 0, one.c.width, one.c.height, 0, 0, c2.c.width, c2.c.height);
    // 記錄每個方向/幀的偏移(描邊多 1px)
    c2.c._pad = 1;
    cache.set(id, c2.c);
    return c2.c;
  }

  return { get, FW: (FW + 2) * SCALE, FH: (FH + 2) * SCALE, DIRS, FRAMES, PAD: 1 * SCALE };
})();

export default GEN;
