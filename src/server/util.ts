// Utilities: ids, rng, time, logging, math
export function now(): number {
  return Date.now();
}

let idCounter = 0;
export function nextId(): string {
  idCounter = (idCounter + 1) % 0xffffff;
  return `${now().toString(36)}${idCounter.toString(36).padStart(4, '0')}${Math.floor(Math.random() * 0x1000).toString(36).padStart(3, '0')}`;
}

// Deterministic RNG (mulberry32)
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
export function randIntRng(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function pickRng<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}
export function chance(p: number): boolean {
  return Math.random() < p;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
export function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}

export function fmtNum(n: number): string {
  if (n >= 1e8) return (n / 1e8).toFixed(2) + 'e';
  if (n >= 1e4) return (n / 1e4).toFixed(1) + 'w';
  return Math.floor(n).toString();
}

const LOG_PREFIX = () => new Date().toISOString().slice(11, 19);
export const log = {
  info: (...a: unknown[]) => console.log(`[${LOG_PREFIX()}] [info]`, ...a),
  warn: (...a: unknown[]) => console.warn(`[${LOG_PREFIX()}] [warn]`, ...a),
  error: (...a: unknown[]) => console.error(`[${LOG_PREFIX()}] [error]`, ...a),
  game: (...a: unknown[]) => console.log(`[${LOG_PREFIX()}] [game]`, ...a),
};

export function deepClone<T>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}

export function debounceTime(): number {
  return now();
}
