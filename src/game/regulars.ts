import { FRIEND_MAX } from './balance';
import type { CustomerType } from './customers';
import type { Category } from './items';
import type { Rng } from './rng';
import type { GameState, RegularId } from './types';

export type RegularDef = {
  id: RegularId;
  type: CustomerType;
  /** Her N. günde gelir */
  every?: number;
  /** ya da her gün bu şansla */
  chance?: number;
  /** Bu kategorilerden bir şey arar */
  likes: Category[];
};

/**
 * Tanıdıklar. Adil fiyata satınca dostluk artar, kızdırınca azalır.
 * Dostluk 5 olunca bir kez hediye verirler (bkz. engine: giveGift).
 */
export const REGULARS: RegularDef[] = [
  { id: 'cemil', type: 'collector', every: 7, likes: ['watch'] },
  { id: 'nermin', type: 'aunt', every: 3, likes: ['home'] },
  { id: 'ege', type: 'student', chance: 0.2, likes: ['music', 'toy'] },
];

export const regularDef = (id: RegularId) => REGULARS.find((r) => r.id === id)!;
export const friendship = (s: GameState, id: RegularId) => s.friends[id] ?? 0;

/** Bugün uğrayacak tanıdık (en fazla bir tane). İlk gün kimse gelmez. */
export function dueRegular(s: GameState, rng: Rng): RegularId | null {
  if (s.day < 2) return null;
  for (const r of REGULARS) {
    if (r.every && s.day % r.every === 0) return r.id;
    if (r.chance && rng.next() < r.chance) return r.id;
  }
  return null;
}

export const isBestFriend = (s: GameState, id: RegularId) => friendship(s, id) >= FRIEND_MAX;
