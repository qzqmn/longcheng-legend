// Experience curve + class growth tables
import { clamp } from '../util';
import type { PlayerStats } from '../types';

export const MAX_LEVEL = 60;

// Lv n -> n+1 所需經驗 ≈ 120 * n^2 * (1 + n/20)
export function expToNext(level: number): number {
  if (level >= MAX_LEVEL) return Infinity;
  const n = level;
  return Math.round(120 * n * n * (1 + n / 20));
}

const EXP_TABLE: number[] = [];
(function build() {
  let acc = 0;
  for (let lv = 1; lv <= MAX_LEVEL; lv++) {
    EXP_TABLE[lv] = acc; // exp needed to REACH level lv
    acc += expToNext(lv);
  }
})();

export function expForLevel(lv: number): number {
  return EXP_TABLE[clamp(lv, 1, MAX_LEVEL)] ?? 0;
}

export function levelFromExp(exp: number): number {
  let lv = 1;
  for (let i = 1; i <= MAX_LEVEL; i++) {
    if (exp < EXP_TABLE[i]) break;
    lv = i;
  }
  return lv;
}

// ---------- 職業成長 ----------
// class 1=戰士 2=法師 3=道士
export interface ClassGrowth {
  hp: number; mp: number;
  atkMin: number; atkMax: number;
  magic: number; tao: number;
  def: number; mdef: number;
  acc: number; agi: number;
  maxWeight: number;
  weightPerLevel: number;
}

export const CLASS_GROWTH: Record<number, ClassGrowth> = {
  1: { hp: 24, mp: 5, atkMin: 1.8, atkMax: 2.6, magic: 0, tao: 0, def: 1.6, mdef: 0.7, acc: 0.5, agi: 0.25, maxWeight: 120, weightPerLevel: 6 },
  2: { hp: 11, mp: 17, atkMin: 0.2, atkMax: 0.4, magic: 2.8, tao: 0, def: 0.7, mdef: 1.5, acc: 0.5, agi: 0.25, maxWeight: 80, weightPerLevel: 4 },
  3: { hp: 17, mp: 11, atkMin: 1.0, atkMax: 1.6, magic: 0, tao: 2.4, def: 1.1, mdef: 1.0, acc: 0.5, agi: 0.6, maxWeight: 100, weightPerLevel: 5 },
};

export const CLASS_BASE: Record<number, PlayerStats> = {
  1: { maxHp: 60, maxMp: 20, atkMin: 3, atkMax: 6, magic: 0, tao: 0, def: 3, mdef: 1, acc: 6, agi: 2, luck: 0, atkSpeed: 1.3, moveSpeed: 3.6, weight: 0, maxWeight: 120 },
  2: { maxHp: 30, maxMp: 45, atkMin: 1, atkMax: 2, magic: 5, tao: 0, def: 1, mdef: 2, acc: 6, agi: 2, luck: 0, atkSpeed: 1.5, moveSpeed: 3.4, weight: 0, maxWeight: 80 },
  3: { maxHp: 45, maxMp: 30, atkMin: 2, atkMax: 4, magic: 0, tao: 4, def: 2, mdef: 2, acc: 6, agi: 4, luck: 0, atkSpeed: 1.4, moveSpeed: 3.5, weight: 0, maxWeight: 100 },
};

export function baseStatsFor(classId: number, level: number): PlayerStats {
  const b = CLASS_BASE[classId];
  const g = CLASS_GROWTH[classId];
  const n = level - 1;
  return {
    maxHp: Math.round(b.maxHp + g.hp * n),
    maxMp: Math.round(b.maxMp + g.mp * n),
    atkMin: Math.round(b.atkMin + g.atkMin * n),
    atkMax: Math.round(b.atkMax + g.atkMax * n),
    magic: Math.round(b.magic + g.magic * n),
    tao: Math.round(b.tao + g.tao * n),
    def: Math.round(b.def + g.def * n),
    mdef: Math.round(b.mdef + g.mdef * n),
    acc: Math.round((b.acc + g.acc * n) * 10) / 10,
    agi: Math.round((b.agi + g.agi * n) * 10) / 10,
    luck: 0,
    atkSpeed: b.atkSpeed,
    moveSpeed: b.moveSpeed,
    weight: 0,
    maxWeight: b.maxWeight + g.weightPerLevel * n,
  };
}

export const CLASS_NAMES: Record<number, string> = {
  1: 'class.warrior',
  2: 'class.wizard',
  3: 'class.taoist',
};

export const CLASS_SPRITES: Record<number, string> = {
  1: 'gen_warrior',
  2: 'gen_wizard',
  3: 'gen_taoist',
};
