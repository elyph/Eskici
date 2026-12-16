import {
  AUCTION_JUMP,
  AUCTION_LOTS,
  AUCTION_OPEN,
  AUCTION_RIVAL,
  AUCTION_SIZE_WEIGHT,
  AUCTION_STEP,
  r5,
  RARITY_WEIGHT,
} from './balance';
import { makeLot, pick, step, variant, weighted } from './core';
import type { Rarity } from './items';
import type { Rng } from './rng';
import type { Auction, AuctionSize, AuctionTheme, GameState, Outcome } from './types';

const THEMES: AuctionTheme[] = ['antique', 'household', 'mixed'];
const SIZES: AuctionSize[] = ['small', 'medium', 'large'];

/** Deponun türü içindeki malların nadirliğini etkiler (ipucu oyuncuya söylenir). */
const THEME_MUL: Record<AuctionTheme, Record<Rarity, number>> = {
  antique: { common: 0.4, rare: 2.5, treasure: 2.5, suspect: 2, surprise: 2 },
  household: { common: 2.5, rare: 0.5, treasure: 0.6, suspect: 0.5, surprise: 1 },
  mixed: { common: 1, rare: 1, treasure: 1, suspect: 1, surprise: 1 },
};

/** Sabah çıkan kapalı depo. Malları albüme yazılmaz: içini görmeden alıyorsun. */
export function createAuction(s: GameState, rng: Rng): Auction {
  const theme = pick(rng, THEMES);
  const size = weighted(rng, SIZES, (z) => AUCTION_SIZE_WEIGHT[z]);
  const lots = Array.from({ length: AUCTION_LOTS[size] }, () =>
    makeLot(s, rng, { weight: (d) => RARITY_WEIGHT[d.rarity] * THEME_MUL[theme][d.rarity], discover: false }),
  );
  const total = lots.reduce((a, l) => a + l.perceived, 0);
  return {
    theme,
    size,
    lots,
    peek: pick(rng, lots).uid,
    bid: r5(total * AUCTION_OPEN),
    step: Math.max(10, r5(total * AUCTION_STEP)),
    leader: 'rival',
    rivalMax: r5(total * rng.range(AUCTION_RIVAL[0], AUCTION_RIVAL[1])),
    rival: variant(rng),
    result: null,
  };
}

const openAuction = (s: GameState) => (s.phase === 'buy' && s.auction && !s.auction.result ? s.auction : null);

/** Teklifi bir adım artırır. Rakip ya artırır ya da çekilir (o zaman depo senin). */
export function auctionRaise(state: GameState): Outcome {
  return step(state, (s, rng) => {
    const a = openAuction(s);
    if (!a || a.leader !== 'rival') return 'invalid';
    if (s.money < a.bid + a.step) return 'noMoney';
    a.bid += a.step;
    a.leader = 'you';
    if (a.bid + a.step <= a.rivalMax) {
      const jump = a.bid + 2 * a.step <= a.rivalMax && rng.next() < AUCTION_JUMP ? 2 : 1;
      a.bid += a.step * jump;
      a.leader = 'rival';
      return;
    }
    win(s);
  });
}

/** Çekilirsin: depo rakibe kalır. */
export function auctionPass(state: GameState): Outcome {
  return step(state, (s) => {
    const a = openAuction(s);
    if (!a) return 'invalid';
    a.result = 'lost';
  });
}

/** Depo senin: para düşer, mallar (incelenmemiş) stoka geçer. Maliyet istenen fiyata göre paylaştırılır. */
function win(s: GameState) {
  const a = s.auction!;
  a.result = 'won';
  s.stats.auctionsWon++;
  s.money -= a.bid;
  const askSum = a.lots.reduce((x, l) => x + l.ask, 0) || 1;
  let left = a.bid;
  a.lots.forEach((l, i) => {
    const share = i === a.lots.length - 1 ? left : Math.round((a.bid * l.ask) / askSum);
    left -= share;
    s.stock.push({ ...l, cost: share });
    s.album[l.item] ??= { sold: 0, best: 0 };
  });
}
