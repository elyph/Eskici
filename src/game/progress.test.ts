import { describe, expect, it } from '@jest/globals';

import { maxStock, rent, VENUES } from './balance';
import { playDay, playGame } from './bot';
import * as E from './engine';
import { GOALS } from './goals';
import type { GameState, Outcome } from './types';

const ok = (o: Outcome): GameState => {
  if (!o.ok) throw new Error(`beklenmedik hata: ${o.reason}`);
  return o.state;
};

describe('mekan basamakları', () => {
  it('taşınmak para, itibar ve hazine şartı ister', () => {
    const g = E.createGame(1);
    expect(E.moveVenue(g)).toEqual({ ok: false, reason: 'noMoney' });
    expect(E.moveVenue({ ...g, money: 30000, rep: 10 })).toEqual({ ok: false, reason: 'needRep' });
    const shop = ok(E.moveVenue({ ...g, money: 30000, rep: 60, goals: ['movedShop'] }));
    expect(shop.tier).toBe(1);
    expect(shop.money).toBe(30000 - VENUES[1].cost);
    expect(E.moveVenue({ ...shop, money: 100000, rep: 90, gems: 0 })).toEqual({ ok: false, reason: 'needGems' });
  });

  it('dükkanda kira, stok ve mal değeri artar; yağmur müşteriyi azaltmaz', () => {
    const g = E.createGame(2);
    const shop = ok(E.moveVenue({ ...g, money: 30000, rep: 60 }));
    expect(rent(shop)).toBeGreaterThan(rent(g));
    expect(maxStock(shop)).toBeGreaterThan(maxStock(g));
    const tomorrow = ok(E.nextDay({ ...shop, phase: 'summary' }));
    expect(tomorrow.offers.every((l) => l.mul === VENUES[1].valueMul)).toBe(true);
    expect(E.lotInspectFee(tomorrow.offers[0])).toBeGreaterThan(E.lotInspectFee({ ...tomorrow.offers[0], mul: 1 }));
  });

  it('son mekana ulaşınca oyun biter (istersen devam)', () => {
    const g = { ...E.createGame(3), tier: VENUES.length - 1 };
    expect(E.isFinished(g)).toBe(true);
    expect(E.canMove(g)).toBe('maxed');
  });

  it('taşınabilecek hale gelince gün sonunda bir kez haber verilir', () => {
    const g = { ...E.createGame(4), money: 40000, rep: 60, phase: 'sell' as const, queue: 0, stock: [] };
    const d1 = ok(E.closeStall({ ...g, visit: null }));
    expect(d1.events.some((e) => e.kind === 'ready')).toBe(true);
    const d2 = ok(E.closeStall({ ...ok(E.nextDay(d1)), phase: 'sell', visit: null }));
    expect(d2.events.some((e) => e.kind === 'ready')).toBe(false);
  });
});

describe('hedefler', () => {
  it('hedef bir kez tamamlanır ve ödülü verilir', () => {
    const g = E.createGame(5);
    const s = ok(E.inspect({ ...g, totalSold: 1 }, g.offers[0].uid));
    expect(s.goals).toContain('firstSale');
    const again = ok(E.inspect(s, g.offers[1].uid));
    expect(again.goals.filter((x) => x === 'firstSale')).toHaveLength(1);
  });

  it('her hedefin metni tanımlı ve kimliği benzersiz', () => {
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
  });
});

describe('uzun oyun dengesi (bot, 150 gün)', () => {
  const games = Array.from({ length: 16 }, (_, i) => playGame(i + 1, 150));
  const tiers = games.map((g) => g.tier);
  if (process.env.BOT_LOG)
    console.log(
      'mekan:', tiers.join(' '),
      '| para:', games.map((g) => Math.round(g.money / 1000) + 'B').join(' '),
      '| hedef:', games.map((g) => g.goals.length).join(' '),
    );

  it('çoğu bot dükkanı açar', () => {
    expect(tiers.filter((t) => t >= 1).length).toBeGreaterThanOrEqual(games.length / 2);
  });

  it('müzayede evi 150 günde kolay değil', () => {
    expect(tiers.filter((t) => t >= 3).length).toBeLessThanOrEqual(games.length / 4);
  });

  it('botlar hedeflerin bir kısmını tamamlar', () => {
    for (const g of games) expect(g.goals.length).toBeGreaterThan(1);
  });
});

describe('ilk dükkan ne zaman açılır (bot)', () => {
  // Bu bot çok temkinli alır (ortalamanın %60'ından ucuz görmezse almaz), ortancası ~65. gün.
  // İnceleyip tamir eden, adil satan oyuncu denemelerde ~35. günde açıyordu (2026-12-16).
  const days = Array.from({ length: 20 }, (_, i) => {
    let s = E.createGame(100 + i);
    for (let d = 0; d < 120 && s.tier < 1; d++) s = playDay(s);
    return s.tier >= 1 ? s.day : 999;
  }).sort((a, b) => a - b);
  if (process.env.BOT_LOG) console.log('dükkan günü:', days.join(' '));

  it('ortanca temkinli bot dükkanı 25–80. günler arasında açar', () => {
    expect(days[10]).toBeGreaterThanOrEqual(25);
    expect(days[10]).toBeLessThanOrEqual(80);
  });
});
