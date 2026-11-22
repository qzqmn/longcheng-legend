// SQLite database layer (node:sqlite — zero native deps)
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import path from 'path';
import { config, ensureDataDir } from './config';
import { now, log } from './util';
import type { AccountRow, CharRow, GuildRow, AuctionRow } from './types';

let db: DatabaseSync;

export function openDb(): DatabaseSync {
  ensureDataDir();
  const file = path.join(config.dataDir, 'game.db');
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA synchronous = NORMAL');
  db.exec('PRAGMA foreign_keys = ON');
  migrate();
  return db;
}

export function getDb(): DatabaseSync {
  return db;
}

function migrate() {
  db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    pass_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_login INTEGER NOT NULL DEFAULT 0,
    banned INTEGER NOT NULL DEFAULT 0,
    is_gm INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT UNIQUE NOT NULL,
    class_id INTEGER NOT NULL,
    gender INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    exp INTEGER NOT NULL DEFAULT 0,
    gold INTEGER NOT NULL DEFAULT 0,
    map TEXT NOT NULL DEFAULT 'longcheng',
    x REAL NOT NULL DEFAULT 0,
    y REAL NOT NULL DEFAULT 0,
    hp INTEGER NOT NULL DEFAULT 100,
    mp INTEGER NOT NULL DEFAULT 100,
    pk INTEGER NOT NULL DEFAULT 0,
    attackMode INTEGER NOT NULL DEFAULT 0,
    guild_id INTEGER,
    guild_rank INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL DEFAULT 0,
    deleted INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL DEFAULT '{}'
  );
  CREATE INDEX IF NOT EXISTS idx_chars_user ON characters(user_id);
  CREATE INDEX IF NOT EXISTS idx_chars_name ON characters(name);
  CREATE TABLE IF NOT EXISTS guilds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    leader_id INTEGER NOT NULL,
    notice TEXT NOT NULL DEFAULT '',
    treasury INTEGER NOT NULL DEFAULT 0,
    castle INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS auctions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL,
    seller_name TEXT NOT NULL,
    item TEXT NOT NULL,
    price INTEGER NOT NULL,
    listed_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS siege (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    state TEXT NOT NULL DEFAULT 'idle',
    next_at INTEGER NOT NULL DEFAULT 0,
    defender_id INTEGER,
    applicants TEXT NOT NULL DEFAULT '[]'
  );
  CREATE TABLE IF NOT EXISTS mutes (
    char_id INTEGER PRIMARY KEY,
    until INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stats (
    day TEXT NOT NULL,
    key TEXT NOT NULL,
    value INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, key)
  );
  `);
  db.prepare(`INSERT OR IGNORE INTO siege (id, state, next_at, applicants) VALUES (1, 'idle', 0, '[]')`).run();
  log.info('database ready');
}

// ---------- users ----------
export function findUserByName(username: string): AccountRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username) as unknown as AccountRow | undefined;
}
export function findUserById(id: number): AccountRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as unknown as AccountRow | undefined;
}
export function createUser(username: string, hash: string): AccountRow {
  const r = db.prepare(`INSERT INTO users (username, pass_hash, created_at) VALUES (?, ?, ?)`).run(username, hash, now());
  return findUserById(Number(r.lastInsertRowid))!;
}
export function touchLogin(id: number) {
  db.prepare(`UPDATE users SET last_login = ? WHERE id = ?`).run(now(), id);
}
export function setGm(userId: number, gm: number) {
  db.prepare(`UPDATE users SET is_gm = ? WHERE id = ?`).run(gm, userId);
}

// ---------- characters ----------
export function findCharsByUser(userId: number): CharRow[] {
  return db.prepare(`SELECT * FROM characters WHERE user_id = ? AND deleted = 0 ORDER BY id`).all(userId) as unknown as CharRow[];
}
export function findCharByName(name: string): CharRow | undefined {
  return db.prepare(`SELECT * FROM characters WHERE name = ? AND deleted = 0`).get(name) as unknown as CharRow | undefined;
}
export function findCharById(id: number): CharRow | undefined {
  return db.prepare(`SELECT * FROM characters WHERE id = ? AND deleted = 0`).get(id) as unknown as CharRow | undefined;
}
export function countChars(userId: number): number {
  const r = db.prepare(`SELECT COUNT(*) AS n FROM characters WHERE user_id = ? AND deleted = 0`).get(userId) as { n: number };
  return r.n;
}
export function createChar(row: Omit<CharRow, 'id'>): CharRow {
  const r = db.prepare(`
    INSERT INTO characters (user_id, name, class_id, gender, level, exp, gold, map, x, y, hp, mp, pk, attackMode, guild_id, guild_rank, created_at, updated_at, last_seen, deleted, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    row.user_id, row.name, row.class_id, row.gender, row.level, row.exp, row.gold, row.map, row.x, row.y,
    row.hp, row.mp, row.pk, row.attackMode, row.guild_id, row.guild_rank, row.created_at, row.updated_at,
    row.last_seen, row.deleted, row.data,
  );
  return findCharById(Number(r.lastInsertRowid))!;
}
export function saveCharRow(id: number, fields: Partial<CharRow>) {
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (k === 'id') continue;
    sets.push(`${k} = ?`);
    vals.push(v);
  }
  if (sets.length === 0) return;
  vals.push(id);
  db.prepare(`UPDATE characters SET ${sets.join(', ')} WHERE id = ?`).run(...(vals as SQLInputValue[]));
}
export function deleteChar(id: number) {
  db.prepare(`UPDATE characters SET deleted = 1 WHERE id = ?`).run(id);
}
export function markCharSeen(id: number, map: string, x: number, y: number) {
  db.prepare(`UPDATE characters SET last_seen = ?, map = ?, x = ?, y = ? WHERE id = ?`).run(now(), map, x, y, id);
}

// ---------- guilds ----------
export function findGuildByName(name: string): GuildRow | undefined {
  return db.prepare(`SELECT * FROM guilds WHERE name = ?`).get(name) as unknown as GuildRow | undefined;
}
export function findGuildById(id: number): GuildRow | undefined {
  return db.prepare(`SELECT * FROM guilds WHERE id = ?`).get(id) as unknown as GuildRow | undefined;
}
export function createGuild(name: string, leaderId: number): GuildRow {
  const r = db.prepare(`INSERT INTO guilds (name, leader_id, created_at) VALUES (?, ?, ?)`).run(name, leaderId, now());
  return findGuildById(Number(r.lastInsertRowid))!;
}
export function deleteGuild(id: number) {
  db.prepare(`DELETE FROM guilds WHERE id = ?`).run(id);
  db.prepare(`UPDATE characters SET guild_id = NULL, guild_rank = 0 WHERE guild_id = ?`).run(id);
}
export function updateGuild(id: number, fields: Partial<GuildRow>) {
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (k === 'id') continue;
    sets.push(`${k} = ?`);
    vals.push(v);
  }
  if (sets.length === 0) return;
  vals.push(id);
  db.prepare(`UPDATE guilds SET ${sets.join(', ')} WHERE id = ?`).run(...(vals as SQLInputValue[]));
}
export function guildMembers(guildId: number): CharRow[] {
  return db.prepare(`SELECT * FROM characters WHERE guild_id = ? AND deleted = 0 ORDER BY level DESC`).all(guildId) as unknown as CharRow[];
}

// ---------- auctions ----------
export function insertAuction(sellerId: number, sellerName: string, itemJson: string, price: number, expiresAt: number): AuctionRow {
  const r = db.prepare(`INSERT INTO auctions (seller_id, seller_name, item, price, listed_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(sellerId, sellerName, itemJson, price, now(), expiresAt);
  return db.prepare(`SELECT * FROM auctions WHERE id = ?`).get(Number(r.lastInsertRowid)) as unknown as AuctionRow;
}
export function listAuctions(): AuctionRow[] {
  return db.prepare(`SELECT * FROM auctions WHERE expires_at > ? ORDER BY listed_at DESC`).all(now()) as unknown as AuctionRow[];
}
export function findAuction(id: number): AuctionRow | undefined {
  return db.prepare(`SELECT * FROM auctions WHERE id = ?`).get(id) as unknown as AuctionRow | undefined;
}
export function removeAuction(id: number) {
  db.prepare(`DELETE FROM auctions WHERE id = ?`).run(id);
}
export function countAuctions(): number {
  const r = db.prepare(`SELECT COUNT(*) AS n FROM auctions WHERE expires_at > ?`).get(now()) as { n: number };
  return r.n;
}

// ---------- siege ----------
export function getSiege(): { state: string; next_at: number; defender_id: number | null; applicants: string } {
  return db.prepare(`SELECT * FROM siege WHERE id = 1`).get() as { state: string; next_at: number; defender_id: number | null; applicants: string };
}
export function setSiege(state: string, nextAt: number, defenderId: number | null, applicants: string) {
  db.prepare(`UPDATE siege SET state = ?, next_at = ?, defender_id = ?, applicants = ? WHERE id = 1`).run(state, nextAt, defenderId, applicants);
}

// ---------- mutes ----------
export function getMute(charId: number): number {
  const r = db.prepare(`SELECT until FROM mutes WHERE char_id = ?`).get(charId) as { until: number } | undefined;
  return r ? r.until : 0;
}
export function setMute(charId: number, until: number) {
  db.prepare(`INSERT INTO mutes (char_id, until) VALUES (?, ?) ON CONFLICT(char_id) DO UPDATE SET until = excluded.until`).run(charId, until);
}

// ---------- stats ----------
export function statBump(key: string, delta = 1) {
  const day = new Date().toISOString().slice(0, 10);
  db.prepare(`INSERT INTO stats (day, key, value) VALUES (?, ?, ?)
    ON CONFLICT(day, key) DO UPDATE SET value = value + excluded.value`).run(day, key, delta);
}
export function statGet(key: string): number {
  const r = db.prepare(`SELECT SUM(value) AS n FROM stats WHERE key = ?`).get(key) as { n: number };
  return r.n || 0;
}
export function statGetDay(day: string, key: string): number {
  const r = db.prepare(`SELECT value FROM stats WHERE day = ? AND key = ?`).get(day, key) as { value: number } | undefined;
  return r ? r.value : 0;
}
