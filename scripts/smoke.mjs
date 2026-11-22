// E2E smoke test: boots a fresh server on a test port and plays through the core loop
import { io } from 'socket.io-client';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const PORT = 3999;
const DATA_DIR = path.join(process.env.TEMP || '/tmp', `lcl-smoke-${Date.now()}`);
const server = spawn(process.execPath, ['dist/server/index.js'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(PORT), JWT_SECRET: 'smoke', DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOut = '';
server.stdout.on('data', d => (serverOut += d));
server.stderr.on('data', d => (serverOut += d));

const sleep = ms => new Promise(r => setTimeout(r, ms));
const API = `http://localhost:${PORT}/api`;
let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) failures++;
}

async function api(method, url, body, token) {
  const res = await fetch(API + url, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function main() {
  await sleep(2500);
  try {
    // health
    const health = await fetch(`http://localhost:${PORT}/api/health`).then(r => r.json());
    check('health', health.ok === true && health.monsters > 500, `monsters=${health.monsters}`);

    // register
    const reg = await api('POST', '/register', { username: 'smoke_' + Date.now().toString().slice(-6), password: 'pass123' });
    check('register', !!reg.token);
    const token = reg.token;

    // duplicate register
    const dup = await api('POST', '/register', { username: 'x', password: 'short' });
    check('register validation', dup.error === 'bad_password' || dup.error === 'bad_username', String(dup.error));

    // create char
    const created = await api('POST', '/characters', { name: '測試戰士', classId: 1, gender: 0 }, token);
    check('create char', created.id > 0, JSON.stringify(created));

    // char list
    const chars = await api('GET', '/characters', undefined, token);
    check('char list', chars.chars.length === 1 && chars.chars[0].classId === 1);

    // 授予 GM(進遊戲前)
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(path.join(DATA_DIR, 'game.db'));
    const realUser = db.prepare(`SELECT * FROM users ORDER BY id DESC LIMIT 1`).get();
    db.prepare(`UPDATE users SET is_gm = 1 WHERE id = ?`).run(realUser.id);

    // socket enter
    const socket = io(`http://localhost:${PORT}`, { auth: { token } });
    const enterResult = await new Promise(resolve => {
      socket.on('connect', () => {
        socket.emit('enter', created.id, resolve);
      });
      setTimeout(() => resolve({ error: 'timeout' }), 3000);
    });
    check('enter game', enterResult.ok === true && enterResult.self.name === '測試戰士', JSON.stringify(enterResult?.error || ''));

    // move
    socket.emit('move', 2);
    await sleep(400);
    socket.emit('move', 255);

    // chat
    const chatMsg = await new Promise(resolve => {
      socket.on('chat', resolve);
      socket.emit('chat', { ch: 'world', text: '大家好' });
      setTimeout(() => resolve(null), 2000);
    });
    check('chat', chatMsg && chatMsg.text === '大家好');

    // sensitive chat
    socket.emit('chat', { ch: 'world', text: '这是傻逼测试' });
    await sleep(300);

    // gm command (before granting: should be allowed now)
    const sysMsgs = [];
    socket.on('sys', m => sysMsgs.push(m));
    socket.emit('gm', 'gold 5000');
    await sleep(300);
    check('gm gold works', sysMsgs.some(m => m.key === 'msg.gm_gold'));

    // pickup attempt / skill
    socket.emit('cast', { skill: 'warrior_basic' });
    await sleep(200);

    // snapshots arriving
    let snaps = 0;
    socket.on('snap', () => snaps++);
    await sleep(700);
    check('snapshots', snaps >= 5, `snaps=${snaps}`);

    // attack a monster: teleport near spawn
    socket.emit('gm', 'tele cangye 110 190');
    await sleep(500);
    // find a monster id from snapshot
    let targetId = null;
    socket.on('snap', s => {
      if (!targetId) {
        const mon = s.ents.find(e => e.kind === 'monster');
        if (mon) targetId = mon.id;
      }
    });
    await sleep(600);
    if (targetId) {
      socket.emit('attack', targetId);
      await sleep(400);
      socket.emit('cast', { skill: 'warrior_basic' });
    }
    check('found monster', !!targetId);

    // signin
    socket.emit('signin');
    await sleep(300);

    // siege status
    const siege = await new Promise(resolve => {
      socket.on('siegestatus', resolve);
      socket.emit('siege', { op: 'status' });
      setTimeout(() => resolve(null), 2000);
    });
    check('siege status', siege && (siege.state === 'idle' || siege.state === 'war'), JSON.stringify(siege));

    // admin stats (gm)
    const stats = await api('GET', '/admin/stats', undefined, token);
    check('admin stats', stats.online >= 0 && typeof stats.registers === 'number');

    socket.disconnect();
  } catch (e) {
    console.log('EXCEPTION', e);
    failures++;
  }
  server.kill();
  console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURES`);
  if (serverOut.includes('error') || serverOut.includes('Error')) console.log('--- server log ---\n' + serverOut.slice(-2000));
  process.exit(failures === 0 ? 0 : 1);
}

main();
