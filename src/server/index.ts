// Server entry point
import express from 'express';
import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import { config } from './config';
import { log } from './util';
import { World } from './game/world';
import { createApi } from './api';
import { attachGameSocket } from './net';
import { startEventsLoop } from './game/events';

async function main() {
  const world = new World();
  world.start();
  startEventsLoop(world);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  const pubDir = path.resolve(__dirname, '../../public');
  app.use(express.static(pubDir, {
    index: 'index.html',
    setHeaders(res, filePath) {
      // 遊戲靜態資源體積小,禁緩存避免更新後客戶端跑舊代碼
      res.setHeader('Cache-Control', 'no-store');
    },
  }));

  app.use('/api', createApi(world));

  const server = http.createServer(app);
  const io = new Server(server, {
    maxHttpBufferSize: 1e5,
    cors: { origin: true, credentials: false },
  });
  world.io = io;
  attachGameSocket(io, world);

  server.listen(config.port, () => {
    log.info(`龍城傳奇 server listening on :${config.port}`);
    log.info(`data dir: ${config.dataDir}`);
  });

  // graceful shutdown
  const shutdown = () => {
    log.info('shutting down...');
    for (const p of world.playersByCharId.values()) {
      p.online = false;
      world.savePlayer(p);
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(err => {
  log.error('fatal', err);
  process.exit(1);
});
