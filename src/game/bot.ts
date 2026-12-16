import { nextVenue } from './balance';
import * as E from './engine';
import { itemDef } from './items';
import type { GameState, Outcome } from './types';

// Denge testleri için basit oyuncu. Oyunda kullanılmaz.

const ok = (o: Outcome): GameState => {
  if (!o.ok) throw new Error(`bot: beklenmedik hata: ${o.reason}`);
  return o.state;
};

/**
 * Temkinli bot: ucuz görünen malı inceler, almak istediği mal için satıcıdan biraz indirim ister,
 * kırık malı tamir ettirir. Satarken değerinin biraz üstünü ister ama müşteriyi kızdırmaz.
 * Taşınabilince (yedek para şartıyla) bir üst mekana taşınır.
 */
export function playDay(s: GameState): GameState {
  if (E.isStuck(s)) s = ok(E.bailout(s));
  if (nextVenue(s) && E.canMove(s) === null) s = ok(E.moveVenue(s));
  for (const o of [...s.offers]) {
    let cur = s.offers.find((x) => x.uid === o.uid)!;
    const avg = itemDef(cur.item).value * cur.mul;
    // sadece ucuz görünen malı incele, son parayı ücrete harcama
    if (cur.ask < avg * 0.75 && s.money > 600) {
      const i = E.inspect(s, cur.uid);
      if (i.ok) s = i.state;
    }
    cur = s.offers.find((x) => x.uid === o.uid)!;
    // incelenmemiş mala temkinli bak: ortalamanın %60'ı
    const worth = cur.seen ? (cur.fake ? cur.value : cur.perceived) : avg * 0.6;
    if (cur.ask > worth * 0.95) continue;
    const h = E.haggleSeller(s, cur.uid, 'soft');
    if (h.ok) s = h.state;
    cur = s.offers.find((x) => x.uid === o.uid)!;
    if (cur.quote !== 'offended' && cur.ask < worth * 0.8 && s.money - cur.ask > 300) {
      const b = E.buy(s, cur.uid);
      if (b.ok) s = b.state;
    }
  }
  for (const l of [...s.stock]) {
    if (E.workKind(l) && s.money - E.workFee(l) > 400) {
      const w = E.workshop(s, l.uid);
      if (w.ok) s = w.state;
    }
  }
  if (s.money > 6000 && s.upg.stall < 2) s = ok(E.buyUpgrade(s, 'stall'));
  if (s.money > 3000 && s.upg.workshop < 1) s = ok(E.buyUpgrade(s, 'workshop'));
  const o = E.openStall(s);
  if (!o.ok) return ok(E.nextDay({ ...s, phase: 'summary' }));
  s = o.state;
  while (s.phase === 'sell') {
    const v = s.visit!;
    if (!v.end) {
      const l = s.stock.find((x) => x.uid === v.lot)!;
      const target = (l.gem && l.seen ? l.value : l.perceived) * 1.1;
      if (E.canTellReplica(s)) s = ok(E.tellReplica(s));
      else if (v.offer >= target * 0.8 || v.hearts <= 1) s = ok(E.accept(s));
      else s = ok(E.counter(s, Math.min(target, v.offer * 1.5)));
    } else s = ok(E.nextCustomer(s));
  }
  return ok(E.nextDay(s));
}

/** Bir oyunu n gün oynatır. */
export function playGame(seed: number, days: number): GameState {
  let s = E.createGame(seed);
  for (let d = 0; d < days; d++) s = playDay(s);
  return s;
}
