// Auth: bcrypt password hashing + JWT sessions + rate limiting
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './config';
import { now } from './util';

export function hashPassword(pw: string): string {
  return bcrypt.hashSync(pw, 10);
}
export function verifyPassword(pw: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(pw, hash);
  } catch {
    return false;
  }
}

export interface JwtPayload {
  uid: number;
  username: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpireSec });
}
export function verifyToken(token: string): JwtPayload | null {
  try {
    const p = jwt.verify(token, config.jwtSecret) as JwtPayload;
    if (typeof p.uid !== 'number' || typeof p.username !== 'string') return null;
    return p;
  } catch {
    return null;
  }
}

// simple in-memory rate limiter
const buckets = new Map<string, { count: number; windowStart: number }>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const t = now();
  let b = buckets.get(key);
  if (!b || t - b.windowStart > windowMs) {
    b = { count: 1, windowStart: t };
    buckets.set(key, b);
    return true;
  }
  b.count++;
  if (b.count > max) return false;
  return true;
}
// periodic cleanup
setInterval(() => {
  const t = now();
  for (const [k, v] of buckets) {
    if (t - v.windowStart > 60000) buckets.delete(k);
  }
}, 60000).unref();

export function sanitizeName(name: string): string {
  // allow CJK, letters, digits, limited symbols; strip control chars
  return name.replace(/[\u0000-\u001f\u007f<>"'`\\]/g, '').trim();
}
