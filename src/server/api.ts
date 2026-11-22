// REST API: auth + character management
import express from 'express';
import { rateLimit, signToken, verifyToken, hashPassword, verifyPassword, sanitizeName } from './auth';
import { findUserByName, createUser, touchLogin, findCharsByUser, countChars, createChar, findCharById, deleteChar, findCharByName, statBump, statGet, statGetDay } from './db';
import { baseStatsFor, CLASS_NAMES, CLASS_SPRITES } from './data/exp';
import { validCharName } from './data/sensitive';
import { now } from './util';
import { MAPS } from './data/maps';
import { signToken as sign } from './auth';
import type { World } from './game/world';

export function createApi(world: World): express.Router {
  const api = express.Router();
  api.use(express.json({ limit: '64kb' }));

  api.get('/health', (_req, res) => {
    res.json({ ok: true, online: world.onlineCount(), monsters: world.monsters.size, time: now() });
  });

  // 地圖靜態數據(磁磚/NPC/傳送點)
  api.get('/mapdata/:id', (req, res) => {
    const map = world.maps.get(String(req.params.id));
    if (!map) return res.status(404).json({ error: 'not_found' });
    return res.json({
      id: map.id,
      w: map.w,
      h: map.h,
      theme: map.theme,
      ground: Array.from(map.ground),
      objects: Array.from(map.objects),
      blocked: Array.from(map.blocked),
      npcs: map.npcs.map(n => ({ id: n.id, name: n.name, role: n.role, x: n.x, y: n.y, sprite: n.sprite, shop: n.shop, dialog: n.dialog })),
      portals: map.portals.map(p => ({ id: p.id, fromX: p.fromX, fromY: p.fromY, toMap: p.toMap, minLevel: p.minLevel, cost: p.cost })),
    });
  });

  // 註冊
  api.post('/register', (req, res) => {
    const ip = req.ip || 'unknown';
    const { username, password } = req.body || {};
    if (!rateLimit('reg_' + ip, 5, 60000)) {
      return res.status(429).json({ error: 'too_many' });
    }
    const u = sanitizeName(String(username || ''));
    const pw = String(password || '');
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(u)) {
      return res.status(400).json({ error: 'bad_username' });
    }
    if (pw.length < 6 || pw.length > 64) {
      return res.status(400).json({ error: 'bad_password' });
    }
    if (findUserByName(u)) {
      return res.status(409).json({ error: 'exists' });
    }
    const user = createUser(u, hashPassword(pw));
    statBump('registers');
    return res.json({ token: signToken({ uid: user.id, username: user.username }) });
  });

  // 登入
  api.post('/login', (req, res) => {
    const ip = req.ip || 'unknown';
    const { username, password } = req.body || {};
    if (!rateLimit('login_' + ip, 10, 60000)) {
      return res.status(429).json({ error: 'too_many' });
    }
    const u = sanitizeName(String(username || ''));
    const pw = String(password || '');
    const user = findUserByName(u);
    if (!user || !verifyPassword(pw, user.pass_hash)) {
      return res.status(401).json({ error: 'bad_credentials' });
    }
    if (user.banned) {
      return res.status(403).json({ error: 'banned' });
    }
    touchLogin(user.id);
    statBump('logins');
    return res.json({ token: signToken({ uid: user.id, username: user.username }) });
  });

  // 當前帳號
  api.get('/me', (req, res) => {
    const auth = req.headers.authorization || '';
    const token = auth.replace(/^Bearer\s+/i, '');
    const payload = verifyToken(token);
    if (!payload) return res.status(401).json({ error: 'unauthorized' });
    return res.json({ uid: payload.uid, username: payload.username });
  });

  // 角色列表
  api.get('/characters', (req, res) => {
    const auth = req.headers.authorization || '';
    const payload = verifyToken(auth.replace(/^Bearer\s+/i, ''));
    if (!payload) return res.status(401).json({ error: 'unauthorized' });
    const chars = findCharsByUser(payload.uid);
    const online = world.playersByCharId;
    return res.json({
      chars: chars.map(c => ({
        id: c.id,
        name: c.name,
        classId: c.class_id,
        className: CLASS_NAMES[c.class_id],
        gender: c.gender,
        level: c.level,
        gold: c.gold,
        online: online.get(c.id)?.online ?? false,
      })),
      maxChars: 4,
    });
  });

  // 創角
  api.post('/characters', (req, res) => {
    const auth = req.headers.authorization || '';
    const payload = verifyToken(auth.replace(/^Bearer\s+/i, ''));
    if (!payload) return res.status(401).json({ error: 'unauthorized' });
    const { name, classId, gender } = req.body || {};
    const nm = sanitizeName(String(name || ''));
    if (!validCharName(nm)) {
      return res.status(400).json({ error: 'bad_name' });
    }
    const cls = parseInt(classId, 10);
    if (![1, 2, 3].includes(cls)) {
      return res.status(400).json({ error: 'bad_class' });
    }
    if (countChars(payload.uid) >= 4) {
      return res.status(400).json({ error: 'too_many_chars' });
    }
    if (findCharByName(nm)) {
      return res.status(409).json({ error: 'name_taken' });
    }
    const startMap = MAPS.find(m => m.id === 'longcheng')!;
    const stats = baseStatsFor(cls, 1);
    const row = createChar({
      user_id: payload.uid,
      name: nm,
      class_id: cls,
      gender: gender ? 1 : 0,
      level: 1,
      exp: 0,
      gold: 0,
      map: 'longcheng',
      x: startMap.safeZones[0]?.x ?? 40,
      y: startMap.safeZones[0]?.y ?? 40,
      hp: stats.maxHp,
      mp: stats.maxMp,
      pk: 0,
      attackMode: 0,
      guild_id: null,
      guild_rank: 0,
      created_at: now(),
      updated_at: now(),
      last_seen: now(),
      deleted: 0,
      data: JSON.stringify({ bag: [], equip: {}, warehouse: [], skills: {}, buffs: {}, signin: { last: '', streak: 0 }, quest: { step: 1, kills: 0 }, settings: { autoPickup: true, lang: 'zh-CN' }, redName: 0, diedAt: 0, dailyEvent: { lastClaim: '' }, mineLevel: 1, lastMineAt: 0 }),
    });
    statBump('char_created');
    return res.json({ id: row.id, name: row.name });
  });

  // 刪角
  api.delete('/characters/:id', (req, res) => {
    const auth = req.headers.authorization || '';
    const payload = verifyToken(auth.replace(/^Bearer\s+/i, ''));
    if (!payload) return res.status(401).json({ error: 'unauthorized' });
    const row = findCharById(parseInt(req.params.id, 10));
    if (!row || row.user_id !== payload.uid) {
      return res.status(404).json({ error: 'not_found' });
    }
    const onlinePlayer = world.playersByCharId.get(row.id);
    if (onlinePlayer && onlinePlayer.online) {
      return res.status(400).json({ error: 'online' });
    }
    deleteChar(row.id);
    return res.json({ ok: true });
  });

  // 排行榜
  api.get('/ranking', (_req, res) => {
    const db = require('./db').getDb();
    const levels = db.prepare(`SELECT name, level, class_id AS cls FROM characters WHERE deleted = 0 ORDER BY level DESC, exp DESC LIMIT 20`).all();
    const gold = db.prepare(`SELECT name, gold, level FROM characters WHERE deleted = 0 ORDER BY gold DESC LIMIT 20`).all();
    const pk = db.prepare(`SELECT name, pk, level FROM characters WHERE deleted = 0 AND pk > 0 ORDER BY pk DESC LIMIT 20`).all();
    return res.json({ levels, gold, pk });
  });

  // 管理統計(GM)
  api.get('/admin/stats', (req, res) => {
    const auth = req.headers.authorization || '';
    const payload = verifyToken(auth.replace(/^Bearer\s+/i, ''));
    if (!payload) return res.status(401).json({ error: 'unauthorized' });
    const user = require('./db').findUserById(payload.uid);
    if (!user || !user.is_gm) return res.status(403).json({ error: 'forbidden' });
    const day = new Date().toISOString().slice(0, 10);
    return res.json({
      online: world.onlineCount(),
      monsters: world.monsters.size,
      registers: statGet('registers'),
      logins: statGet('logins'),
      todayLogins: statGetDay(day, 'logins'),
      todayRegisters: statGetDay(day, 'registers'),
      monsterKills: statGet('monster_kills'),
      deaths: statGet('deaths'),
      signins: statGet('signins'),
      levelUps: statGet('level_ups'),
    });
  });

  return api;
}
