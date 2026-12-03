// Sensitive word filter (base list; server operators can extend via env or DB later)
const WORDS = [
  // 政治敏感(略舉,部署者自行擴充)
  '法轮功', '法輪功', 'falun', '台独', '臺獨', '藏独', '藏獨', '疆独', '疆獨',
  '六四', '天安门事件', '天安門事件', '共产党的', '共產黨的',
  // 髒話
  '傻逼', '煞笔', '煞筆', 'SB', 'sb', '草泥马', '草泥馬', '操你', '艹你', '妈的', '媽的', '妈逼', '媽逼',
  'fuck', 'shit', 'nigger', 'bitch',
  // 賭博/詐騙
  '赌博', '賭博', '博彩', '菠菜网', '菠菜網', '棋牌', '时时彩', '時時彩', '六合彩',
  '充值返利', '加qq', '加QQ', '加微信', '加v信', 'V信', 'v信', '私聊我', '代充', '工作室',
];
const REGEX = new RegExp(WORDS.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');

export function containsSensitive(text: string): boolean {
  // normalize: strip spaces/symbols for evasive spelling
  const normalized = text.replace(/[\s·•*_~^@#$.!?~～\-—]/g, '');
  return REGEX.test(normalized);
}

export function filterText(text: string): string {
  return text
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, 200);
}

// character name validation
export function validCharName(name: string): boolean {
  if (name.length < 2 || name.length > 12) return false;
  if (!/^[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7afa-zA-Z0-9]+$/.test(name)) return false;
  if (containsSensitive(name)) return false;
  return true;
}
