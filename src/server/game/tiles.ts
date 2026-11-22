// Tile definitions per theme.
// Sheets: roguelike (17px pitch incl 1px gap), dungeon (16px, no gap, packed),
//         cave (17px pitch), rpgpack (16px, no gap), town (17px pitch)
export interface TileDef {
  sheet: 'roguelike' | 'dungeon' | 'cave' | 'rpgpack' | 'town';
  c: number;
  r: number;
  blocked?: boolean;
}

export interface ThemeTiles {
  defaultGround: number;
  tiles: TileDef[];
}

const R = (c: number, r: number, blocked = false): TileDef => ({ sheet: 'roguelike', c, r, blocked });
const D = (c: number, r: number, blocked = false): TileDef => ({ sheet: 'dungeon', c, r, blocked });
const C = (c: number, r: number, blocked = false): TileDef => ({ sheet: 'cave', c, r, blocked });
const RP = (c: number, r: number, blocked = false): TileDef => ({ sheet: 'rpgpack', c, r, blocked });
const T = (c: number, r: number, blocked = false): TileDef => ({ sheet: 'town', c, r, blocked });

// ---- 草原 (roguelike, tmx-verified) ----
const grass: ThemeTiles = {
  defaultGround: 0,
  tiles: [
    // 0..4 綠草地變體
    R(3, 0), R(2, 0), R(4, 0), R(5, 0), R(5, 1),
    // 5..7 黃土變體(低頻點綴)
    R(6, 1), R(7, 1), R(6, 2),
    // 8..13 水
    R(0, 0, true), R(1, 0, true), R(0, 3, true), R(1, 3, true), R(0, 1, true), R(1, 1, true),
    // 14..23 泥土路
    R(5, 9), R(6, 9), R(7, 9), R(8, 9), R(9, 9), R(5, 10), R(6, 10), R(7, 10), R(8, 10), R(9, 10),
    // 24..25 花
    R(0, 9), R(1, 9),
    // 26..37 樹(阻擋)
    R(16, 24, true), R(18, 10, true), R(27, 11, true), R(16, 7, true), R(17, 8, true), R(23, 14, true),
    R(33, 15, true), R(16, 25, true), R(23, 10, true), R(32, 10, true), R(24, 11, true), R(22, 9, true),
    // 38..42 灌木(阻擋)
    R(19, 9, true), R(20, 9, true), R(21, 9, true), R(14, 9, true), R(15, 9, true),
    // 43..47 岩石(阻擋)
    R(33, 15, true), R(32, 15, true), R(34, 15, true), R(31, 15, true), R(15, 8, true),
  ],
};

// ---- 城鎮 (grass + buildings) ----
const town: ThemeTiles = {
  defaultGround: 0,
  tiles: [
    ...grass.tiles,
    // 48..52 屋頂(roguelike, tmx-verified)
    R(41, 21, true), R(42, 21, true), R(43, 22, true), R(43, 23, true), R(44, 23, true),
    // 53..56 木屋頂 (rpgpack)
    RP(0, 34, true), RP(1, 34, true), RP(4, 36, true), RP(5, 36, true),
    // 57..59 石屋頂 (rpgpack)
    RP(40, 34, true), RP(41, 34, true), RP(42, 34, true),
    // 60..62 門
    RP(34, 34, true), RP(37, 34, true), RP(48, 34, true),
    // 63..65 石地(廣場)
    R(7, 2), R(8, 2), R(7, 2),
    // 66..70 城牆(石牆)
    R(2, 46, true), R(3, 47, true), R(2, 44, true), R(3, 22, true), R(3, 48, true),
  ],
};

// ---- 洞窟/地牢 (cave + dungeon sheets; 座標待素材確認後微調) ----
const cave: ThemeTiles = {
  defaultGround: 0,
  tiles: [
    C(1, 0),             // 0 地板(暫)
    C(0, 0, true),       // 1 牆(暫)
    C(2, 0, true),       // 2 牆變體
    C(3, 0, true),       // 3 牆變體
    C(4, 0, true),       // 4 牆變體
    C(5, 0, true),       // 5 岩石(阻擋)
    C(6, 0, true),       // 6 岩石變體
    C(7, 0),             // 7 地板變體
    C(8, 0),             // 8 地板變體
    D(2, 1),             // 9 dungeon 地板(暫)
    D(0, 0, true),       // 10 dungeon 牆(暫)
    D(1, 0, true),       // 11 dungeon 牆變體
    D(2, 0, true),       // 12 dungeon 牆變體
    D(1, 1),             // 13 dungeon 地板變體
  ],
};

// ---- 神廟 (dungeon-based, tinted client-side) ----
const temple: ThemeTiles = {
  defaultGround: 0,
  tiles: [
    D(2, 1),             // 0 地板
    D(0, 0, true),       // 1 牆
    D(1, 0, true),       // 2 牆
    D(2, 0, true),       // 3 牆
    D(1, 1),             // 4 地板
    D(3, 1),             // 5 地板
    D(4, 1),             // 6 地板
    D(3, 0, true),       // 7 柱(阻擋)
    D(4, 0, true),       // 8 柱
  ],
};

// ---- 城堡/王城 ----
const castle: ThemeTiles = {
  defaultGround: 0,
  tiles: [
    // 0..1 石地
    R(7, 2), R(8, 2),
    // 2..5 石牆
    R(2, 46, true), R(3, 47, true), R(2, 44, true), R(2, 47, true),
    // 6..8 牆
    R(3, 22, true), R(3, 23, true), R(3, 48, true),
    // 9..11 雕像/物(阻擋)
    R(29, 0, true), R(28, 0, true), R(31, 0, true),
  ],
};

// ---- 礦洞 ----
const mine: ThemeTiles = {
  defaultGround: 0,
  tiles: [...cave.tiles],
};

export const THEMES: Record<string, ThemeTiles> = {
  grass, town, cave, dungeon: cave, temple, castle, mine,
};

export function tilesOf(theme: string): ThemeTiles {
  return THEMES[theme] || grass;
}
