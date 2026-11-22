// 建立/移除 GM 帳號
// 用法:
//   node scripts/create-gm.mjs <username> [off]
//   (無參數則列出所有帳號)
import { DatabaseSync } from 'node:sqlite';
import path from 'path';

const dataDir = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
const db = new DatabaseSync(path.join(dataDir, 'game.db'));

const [username, mode] = process.argv.slice(2);
if (!username) {
  const rows = db.prepare('SELECT id, username, is_gm, banned, last_login FROM users ORDER BY id').all();
  console.log('id\tusername\tgm\tbanned\tlast_login');
  for (const r of rows) {
    console.log(`${r.id}\t${r.username}\t${r.is_gm}\t${r.banned}\t${r.last_login}`);
  }
  process.exit(0);
}
const row = db.prepare('SELECT id, username FROM users WHERE username = ?').get(username);
if (!row) {
  console.error(`帳號 "${username}" 不存在`);
  process.exit(1);
}
const gm = mode === 'off' ? 0 : 1;
db.prepare('UPDATE users SET is_gm = ? WHERE id = ?').run(gm, row.id);
console.log(`${row.username} ${gm ? '已設為 GM' : '已取消 GM'}`);
