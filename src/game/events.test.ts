import { describe, expect, it } from '@jest/globals';

import { AUCTION_LOTS, customersToday, FRIEND_MAX } from './balance';
import * as E from './engine';
import { itemDef } from './items';
import type { GameState, Lot, Outcome } from './types';

const ok = (o: Outcome): GameState => {
  if (!o.ok) throw new Error(`beklenmedik hata: ${o.reason}`);
  return o.state;
};

const lot = (over: Partial<Lot> = {}): Lot => ({
  uid: 900,
  item: 'cezve',
  cond: 2,
  fake: false,
  gem: false,
  value: 1000,
  perceived: 1000,
  age: 0,
  ask: 300,
  cost: 300,
  seen: false,
  source: 'estate',
  quote: 'intro',
  v: 0,
  mul: 1,
  ...over,
});

/** n. günün sabahına kadar boş günler geçirir */
function dayN(seed: number, n: number): GameState {
  let s = E.createGame(seed);
  while (s.day < n) s = ok(E.nextDay({ ...s, phase: 'summary', money: Math.max(s.money, 1000) }));
  return s;
}

describe('günlük olaylar', () => {
  it('yağmur müşteriyi azaltır, bayram artırır', () => {
    const g = E.createGame(1);
    const base = customersToday(g);
    expect(customersToday({ ...g, today: { weather: 'rain', holiday: false } })).toBeLessThan(base);
    expect(customersToday({ ...g, today: { weather: 'sunny', holiday: true } })).toBeGreaterThan(base);
  });

  it('uzun oyunda yağmur, bayram ve moda hepsi görülür; ilk gün sakin', () => {
    const first = E.createGame(3);
    expect(first.today).toEqual({ weather: 'sunny', holiday: false });
    expect(first.trend).toBeNull();
    let rain = 0, holiday = 0, trend = 0;
    let s = first;
    for (let d = 0; d < 120; d++) {
      s = ok(E.nextDay({ ...s, phase: 'summary', money: 1000 }));
      if (s.today.weather === 'rain') rain++;
      if (s.today.holiday) holiday++;
      if (s.trend) {
        trend++;
        expect(s.trend.until - s.day).toBeLessThan(3);
      }
    }
    expect(rain).toBeGreaterThan(5);
    expect(holiday).toBeGreaterThan(0);
    expect(trend).toBeGreaterThan(20);
  });

  it('moda olan kategori daha pahalıya satılır', () => {
    const maxFor = (trend: boolean) => {
      let sum = 0;
      for (let seed = 0; seed < 40; seed++) {
        const g = { ...E.createGame(seed), stock: [lot()], regularDue: null };
        g.trend = trend ? { category: itemDef('cezve').category, until: 99 } : null;
        sum += ok(E.openStall(g)).visit!.max;
      }
      return sum;
    };
    expect(maxFor(true)).toBeGreaterThan(maxFor(false) * 1.2);
  });
});

describe('tanıdıklar', () => {
  it('Nermin Teyze 3 günde bir, ilk müşteri olarak gelir ve ev eşyası arar', () => {
    const s = dayN(5, 3);
    expect(s.regularDue).toBe('nermin');
    const open = ok(E.openStall({ ...s, stock: [lot({ uid: 1, item: 'robot' }), lot({ uid: 2, item: 'cezve' })] }));
    expect(open.visit!.who.regular).toBe('nermin');
    expect(open.visit!.lot).toBe(2);
    expect(open.visit!.line.story).toBe(0);
    expect(open.friends.nermin).toBe(0);
  });

  it('adil fiyata satmak dostluğu artırır, kızdırmak azaltır', () => {
    const s = ok(E.openStall({ ...dayN(5, 3), stock: [lot()] }));
    const sold = ok(E.accept(s));
    expect(sold.friends.nermin).toBe(1);
    expect(sold.events.some((e) => e.kind === 'friend')).toBe(true);

    let mad = ok(E.openStall({ ...dayN(5, 3), stock: [lot()], friends: { nermin: 2 } }));
    while (!mad.visit!.end) mad = ok(E.counter(mad, mad.visit!.max * 5));
    expect(mad.friends.nermin).toBe(1);
  });

  it('en iyi dost olunca bir kez hediye: Cemil ertesi sabah hazine ipucu verir', () => {
    const s = ok(E.openStall({ ...dayN(2, 7), stock: [lot({ item: 'saat' })], friends: { cemil: FRIEND_MAX - 1 } }));
    expect(s.visit!.who.regular).toBe('cemil');
    const sold = ok(E.accept(s));
    expect(sold.friends.cemil).toBe(FRIEND_MAX);
    expect(sold.gifts).toEqual(['cemil']);
    expect(sold.lead).toBe(true);
    const done = ok(E.nextCustomer({ ...sold, queue: 0 }));
    expect(done.events.some((e) => e.kind === 'lead')).toBe(true);
    const morning = ok(E.nextDay(done));
    expect(morning.offers[0]).toMatchObject({ gem: true, source: 'estate' });
    expect(itemDef(morning.offers[0].item).rarity).toBe('treasure');
    expect(morning.lead).toBe(false);
  });

  it('dostluk tanıdığın ödeyeceği fiyatı artırır', () => {
    let a = 0, b = 0;
    for (let seed = 0; seed < 30; seed++) {
      const base = { ...dayN(seed, 3), stock: [lot()] };
      a += ok(E.openStall({ ...base, friends: {} })).visit!.max;
      b += ok(E.openStall({ ...base, friends: { nermin: 5 } })).visit!.max;
    }
    expect(b).toBeGreaterThan(a * 1.2);
  });
});

describe('depo müzayedesi', () => {
  /** Müzayedesi olan bir sabah bulur */
  function withAuction(): GameState {
    for (let seed = 0; seed < 200; seed++) {
      const s = dayN(seed, 3);
      if (s.auction) return { ...s, money: 50000 };
    }
    throw new Error('müzayede çıkmadı');
  }

  it('depo kapalı: mallar albüme yazılmaz, rakip önde başlar', () => {
    const s = withAuction();
    const a = s.auction!;
    expect(a.lots).toHaveLength(AUCTION_LOTS[a.size]);
    expect(a.leader).toBe('rival');
    expect(a.lots.some((l) => l.uid === a.peek)).toBe(true);
    for (const l of a.lots) expect(l.seen).toBe(false);
  });

  it('artırmaya devam edersen rakip bir noktada çekilir ve depo senin olur', () => {
    let s = withAuction();
    const money = s.money;
    const stock = s.stock.length;
    while (!s.auction!.result) s = ok(E.auctionRaise(s));
    const a = s.auction!;
    expect(a.result).toBe('won');
    expect(a.bid).toBeGreaterThan(a.rivalMax - a.step * 2);
    // +200: "ilk müzayede" hedefinin ödülü
    expect(s.money).toBe(money - a.bid + 200);
    expect(s.stats.auctionsWon).toBe(1);
    expect(s.stock).toHaveLength(stock + a.lots.length);
    // maliyetler teklifin tamamına eşit dağıtılır
    expect(s.stock.slice(stock).reduce((x, l) => x + l.cost, 0)).toBe(a.bid);
    for (const l of a.lots) expect(s.album[l.item]).toBeDefined();
    expect(E.auctionRaise(s).ok).toBe(false);
  });

  it('çekilirsen depo rakibe kalır, para gitmez', () => {
    const s = withAuction();
    const lost = ok(E.auctionPass(s));
    expect(lost.auction!.result).toBe('lost');
    expect(lost.money).toBe(s.money);
  });

  it('paran yetmezse artıramazsın', () => {
    const s = withAuction();
    expect(E.auctionRaise({ ...s, money: s.auction!.bid })).toEqual({ ok: false, reason: 'noMoney' });
  });

  it('ertesi gün müzayede kalkar', () => {
    const s = withAuction();
    const next = ok(E.nextDay({ ...s, phase: 'summary' }));
    expect(next.auction?.lots[0].uid).not.toBe(s.auction!.lots[0].uid);
  });
});
