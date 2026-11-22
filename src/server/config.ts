import path from 'path';
import fs from 'fs';

function envStr(key: string, def: string): string {
  const v = process.env[key];
  return v === undefined || v === '' ? def : v;
}
function envInt(key: string, def: number): number {
  const v = parseInt(process.env[key] || '', 10);
  return isNaN(v) ? def : v;
}

export const config = {
  port: envInt('PORT', 3000),
  jwtSecret: envStr('JWT_SECRET', 'dev-secret-change-me'),
  dataDir: envStr('DATA_DIR', path.resolve(process.cwd(), 'data')),
  siteUrl: envStr('SITE_URL', 'http://localhost:3000'),
  tickRate: envInt('TICK_RATE', 20),
  jwtExpireSec: envInt('JWT_EXPIRE_SEC', 60 * 60 * 24 * 30),
  featureSiege: envStr('FEATURE_SIEGE', '1') === '1',
  featureAuction: envStr('FEATURE_AUCTION', '1') === '1',
  featureMining: envStr('FEATURE_MINING', '1') === '1',
  featureEvents: envStr('FEATURE_EVENTS', '1') === '1',
};

export function ensureDataDir(): string {
  if (!fs.existsSync(config.dataDir)) {
    fs.mkdirSync(config.dataDir, { recursive: true });
  }
  return config.dataDir;
}
