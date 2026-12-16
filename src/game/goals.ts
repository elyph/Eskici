import { clamp, FRIEND_MAX } from './balance';
import type { GameState, GoalId } from './types';

export type GoalDef = {
  id: GoalId;
  done: (s: GameState) => boolean;
  reward: { money?: number; rep?: number };
};

/**
 * Kısa vadeli hedefler: oyuncuya büyük hedefe (dükkan) giderken ara adımlar verir.
 * Ödüller küçük tutuldu: dengeyi değil hissi değiştirsin.
 */
export const GOALS: GoalDef[] = [
  { id: 'firstSale', done: (s) => s.totalSold >= 1, reward: { money: 50 } },
  { id: 'firstGem', done: (s) => s.stats.gemsFound >= 1, reward: { money: 200 } },
  { id: 'replicas3', done: (s) => s.stats.replicasFound >= 3, reward: { money: 300 } },
  { id: 'auctionWin', done: (s) => s.stats.auctionsWon >= 1, reward: { money: 200 } },
  { id: 'sales25', done: (s) => s.totalSold >= 25, reward: { rep: 5 } },
  { id: 'bigDay', done: (s) => s.stats.bestDay >= 1000, reward: { money: 300 } },
  { id: 'collectorGem', done: (s) => s.gems >= 1, reward: { money: 500 } },
  { id: 'bestFriend', done: (s) => Object.values(s.friends).some((f) => (f ?? 0) >= FRIEND_MAX), reward: { rep: 5 } },
  { id: 'album20', done: (s) => Object.keys(s.album).length >= 20, reward: { money: 500 } },
  { id: 'rep80', done: (s) => s.rep >= 80, reward: { money: 1000 } },
  { id: 'firstRepair', done: (s) => s.stats.repairs >= 1, reward: { money: 150 } },
  { id: 'deals5', done: (s) => s.stats.deals >= 5, reward: { money: 250 } },
  { id: 'fairDay', done: (s) => s.stats.bestFair >= 3, reward: { rep: 3 } },
  { id: 'repairs10', done: (s) => s.stats.repairs >= 10, reward: { money: 600 } },
  { id: 'movedShop', done: (s) => s.tier >= 1, reward: { money: 1500 } },
];

/** Yeni tamamlanan hedefleri işaretler ve ödüllerini verir. Her işlemden sonra çalışır. */
export function checkGoals(s: GameState): GoalId[] {
  const fresh: GoalId[] = [];
  for (const g of GOALS) {
    if (s.goals.includes(g.id) || !g.done(s)) continue;
    s.goals.push(g.id);
    fresh.push(g.id);
    if (g.reward.money) s.money += g.reward.money;
    if (g.reward.rep) s.rep = clamp(s.rep + g.reward.rep, 0, 100);
  }
  return fresh;
}
