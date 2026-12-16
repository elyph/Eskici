import { describe, expect, it } from '@jest/globals';

import { ANGRY_REP, BAILOUT_REP, GOAL, marketRange, maxLupa, maxRepairs, maxStock, START_MONEY, VENUES } from './balance';
import { customerDef } from './customers';
import { playDay } from './bot';
import * as E from './engine';
import { itemDef } from './items';
import { createRng } from './rng';
import type { GameState, Lot, Outcome } from './types';

const ok = (o: Outcome): GameState => {
  if (!o.ok) throw new Error(`beklenmedik hata: ${o.reason}`);
  return o.state;
};

/** Testte durumu elle kurmak için */
const lot = (over: Partial<Lot> = {}): Lot => ({
  uid: 900,
  item: 'vazo',
  cond: 2,
  fake: false,
  gem: false,
  value: 1000,
  perceived: 1000,
  ask: 300,
  cost: 300,
  seen: false,
  source: 'estate',
  quote: 'intro',
  v: 0,
  mul: 1,
  age: 0,
  ...over,
});

/** Tezgahı açıp müşteriyi istenen tipe çevirir. */
function withVisit(type: 'aunt' | 'collector' | 'influencer' | 'tourist', l: Lot, max = 1000, offer = 400): GameState {
  const g = E.createGame(7);
  g.stock = [l];
  const s = ok(E.openStall(g));
  const d = customerDef(type);
  s.visit = { ...s.visit!, who: { type, name: 0 }, lot: l.uid, max, offer, hearts: d.hearts, heartsMax: d.hearts };
  return s;
}

describe('yeni oyun', () => {
  it('başlangıç durumu', () => {
    const g = E.createGame(1);
    expect(g.money).toBe(START_MONEY);
    expect(g.phase).toBe('buy');
    expect(g.offers).toHaveLength(5);
    expect(g.lupa).toBe(maxLupa(g));
    expect(new Set(g.offers.map((o) => o.uid)).size).toBe(5);
  });

  it('aynı tohum aynı oyunu üretir', () => {
    expect(E.createGame(42)).toEqual(E.createGame(42));
    expect(E.createGame(42)).not.toEqual(E.createGame(43));
  });

  it('girdi durumunu değiştirmez', () => {
    const g = E.createGame(5);
    const copy = JSON.parse(JSON.stringify(g));
    E.buy(g, g.offers[0].uid);
    E.inspect(g, g.offers[1].uid);
    expect(g).toEqual(copy);
  });
});

describe('eşya üretimi', () => {
  const lots: Lot[] = [];
  const g = E.createGame(3);
  const rng = createRng(123);
  for (let i = 0; i < 5000; i++) lots.push(E.makeLot(g, rng));

  it('replika sadece şüpheli eşyalarda, hazine sadece hazine/sürpriz/nadirde', () => {
    for (const l of lots) {
      const r = itemDef(l.item).rarity;
      if (l.fake) expect(r).toBe('suspect');
      if (l.gem) expect(['treasure', 'surprise', 'rare']).toContain(r);
      expect(l.fake && l.gem).toBe(false);
    }
  });

  it('replikanın gerçek değeri düşük, hazineninki çok yüksek', () => {
    for (const l of lots) {
      if (l.fake) expect(l.value).toBeLessThan(l.perceived * 0.3);
      if (l.gem) expect(l.value).toBeGreaterThan(l.perceived * 1.5);
    }
  });

  it('hazine ve replika ara sıra çıkar', () => {
    const gems = lots.filter((l) => l.gem).length / lots.length;
    const fakes = lots.filter((l) => l.fake).length / lots.length;
    expect(gems).toBeGreaterThan(0.01);
    expect(gems).toBeLessThan(0.08);
    expect(fakes).toBeGreaterThan(0.02);
    expect(fakes).toBeLessThan(0.12);
  });

  it('körlemesine alım bazen zarar ettirir (ama çoğu zaman etmez)', () => {
    const loss = lots.filter((l) => l.perceived < l.ask).length / lots.length;
    expect(loss).toBeGreaterThan(0.2);
    expect(loss).toBeLessThan(0.45);
    // ilan sahibi değeri bilir: en pahalı kaynak
    const rate = (src: string) => {
      const xs = lots.filter((l) => l.source === src);
      return xs.filter((l) => l.perceived < l.ask).length / xs.length;
    };
    expect(rate('listing')).toBeGreaterThan(rate('estate'));
  });

  it('inceleme ücreti gizli değeri ele vermez (aynı eşyaya hep aynı ücret)', () => {
    const fees = new Map<string, Set<number>>();
    for (const l of lots) (fees.get(l.item) ?? fees.set(l.item, new Set()).get(l.item)!).add(E.lotInspectFee(l));
    for (const s of fees.values()) expect(s.size).toBe(1);
  });

  it('hazine olmayan değerler piyasa aralığında', () => {
    for (const l of lots.filter((x) => !x.gem && !x.fake)) {
      const [lo, hi] = marketRange(itemDef(l.item).value);
      expect(l.value).toBeGreaterThanOrEqual(lo);
      expect(l.value).toBeLessThanOrEqual(hi);
    }
  });
});

describe('alım', () => {
  it('almak parayı düşer, malı stoka koyar', () => {
    const g = E.createGame(1);
    const o = g.offers[0];
    const s = ok(E.buy(g, o.uid));
    expect(s.money).toBe(g.money - o.ask);
    expect(s.stock[0]).toMatchObject({ uid: o.uid, cost: o.ask });
    expect(s.offers.find((x) => x.uid === o.uid)).toBeUndefined();
  });

  it('para yetmezse ya da tezgah doluysa alınmaz', () => {
    const g = E.createGame(1);
    expect(E.buy({ ...g, money: 0 }, g.offers[0].uid)).toEqual({ ok: false, reason: 'noMoney' });
    const full = { ...g, stock: Array.from({ length: maxStock(g) }, (_, i) => lot({ uid: 500 + i })) };
    expect(E.buy(full, g.offers[0].uid)).toEqual({ ok: false, reason: 'stockFull' });
  });

  it('inceleme lupa ve ücret harcar, bir eşya bir kez incelenir', () => {
    const g = E.createGame(1);
    const s = ok(E.inspect(g, g.offers[0].uid));
    expect(s.lupa).toBe(g.lupa - 1);
    expect(s.money).toBe(g.money - E.lotInspectFee(g.offers[0]));
    expect(E.lotInspectFee(g.offers[0])).toBeGreaterThanOrEqual(10);
    expect(E.inspect({ ...g, money: 5 }, g.offers[0].uid)).toEqual({ ok: false, reason: 'noMoney' });
    expect(s.offers[0].seen).toBe(true);
    expect(E.inspect(s, g.offers[0].uid).ok).toBe(false);
    expect(E.inspect({ ...s, lupa: 0 }, g.offers[1].uid)).toEqual({ ok: false, reason: 'noLupa' });
  });

  it('satıcıyla pazarlık bir kez yapılır: biraz indir çoğu zaman olur, çok indir nadiren; reddeden satıcı malı çekebilir', () => {
    const tally = (level: 'soft' | 'hard') => {
      let downs = 0;
      let offended = 0;
      for (let seed = 0; seed < 200; seed++) {
        const g = E.createGame(seed);
        const o = g.offers[0];
        const s = ok(E.haggleSeller(g, o.uid, level));
        const n = s.offers[0];
        if (n.quote === 'haggleOk') {
          downs++;
          expect(n.ask).toBeLessThan(o.ask);
        } else expect(n.ask).toBe(o.ask);
        if (n.quote === 'offended') {
          offended++;
          expect(E.buy(s, o.uid).ok).toBe(false);
        }
        expect(E.haggleSeller(s, o.uid, 'soft').ok).toBe(false);
      }
      return { downs, offended };
    };
    const soft = tally('soft');
    const hard = tally('hard');
    expect(soft.downs).toBeGreaterThan(hard.downs * 1.5);
    expect(hard.offended).toBeGreaterThan(soft.offended);
    expect(soft.offended).toBeGreaterThan(0);
  });

  it('geliştirmeler para düşer ve sınırı artırır', () => {
    const g = { ...E.createGame(1), money: 20000 };
    const s = ok(E.buyUpgrade(g, 'stall'));
    expect(s.money).toBe(20000 - 1500);
    expect(maxStock(s)).toBe(maxStock(g) + 3);
    expect(s.offers).toHaveLength(g.offers.length + 1);
    const l = ok(E.buyUpgrade(g, 'lupa'));
    expect(l.lupa).toBe(g.lupa + 2);
    const p = ok(E.buyUpgrade(g, 'permit'));
    expect(E.buyUpgrade(p, 'permit')).toEqual({ ok: false, reason: 'maxed' });
    const w = ok(E.buyUpgrade(g, 'workshop'));
    expect(maxRepairs(w)).toBe(maxRepairs(g) + 1);
    expect(w.repairs).toBe(g.repairs + 1);
  });
});

describe('tezgah ve pazarlık', () => {
  it('mal yoksa tezgah açılmaz', () => {
    expect(E.openStall(E.createGame(1))).toEqual({ ok: false, reason: 'noStock' });
  });

  it('tezgah açılınca müşteri gelir ve teklif ödeyebileceğinden fazla değildir', () => {
    for (let seed = 0; seed < 40; seed++) {
      const g = E.createGame(seed);
      g.stock = [lot()];
      const s = ok(E.openStall(g));
      expect(s.phase).toBe('sell');
      expect(s.visit!.offer).toBeLessThanOrEqual(s.visit!.max);
      expect(s.visit!.offer).toBeGreaterThan(0);
    }
  });

  it('teklifi kabul etmek malı satar', () => {
    const s = ok(E.accept(withVisit('aunt', lot())));
    // +50: "ilk satış" hedefinin ödülü
    expect(s.money).toBe(E.createGame(7).money + 400 + 50);
    expect(s.goals).toContain('firstSale');
    expect(s.stock).toHaveLength(0);
    expect(s.visit!.end).toEqual({ kind: 'sold', price: 400, profit: 100 });
    expect(s.sales).toHaveLength(1);
  });

  it('teklifin altında bir fiyat söylemek hemen satar', () => {
    const s = ok(E.counter(withVisit('aunt', lot()), 350));
    expect(s.visit!.end).toMatchObject({ kind: 'sold', price: 350 });
  });

  it('ödeyebileceği sınırın içindeki fiyat ya satar ya teklifi yükseltir, asla sınırı aşmaz', () => {
    for (let seed = 0; seed < 30; seed++) {
      let s = withVisit('aunt', lot(), 1000, 400);
      s.rng = seed;
      s = ok(E.counter(s, 900));
      if (s.visit!.end) expect(s.visit!.end).toMatchObject({ kind: 'sold', price: 900 });
      else {
        expect(s.visit!.offer).toBeGreaterThan(400);
        expect(s.visit!.offer).toBeLessThanOrEqual(1000);
        expect(s.visit!.hearts).toBe(3);
      }
    }
  });

  it('sınırın üstünde fiyat müşteriyi hemen kaçırabilir; açgözlülük arttıkça daha sık', () => {
    const walks = (price: number) => {
      let n = 0;
      for (let seed = 0; seed < 200; seed++) {
        const s = withVisit('aunt', lot(), 1000, 400);
        s.rng = seed;
        const r = ok(E.counter(s, price));
        if (r.visit!.end?.kind === 'left') n++;
      }
      return n;
    };
    expect(walks(1200)).toBeGreaterThan(10);
    expect(walks(1200)).toBeLessThan(walks(1600));
    expect(walks(1600)).toBeLessThan(170);
  });

  it('çok uçuk fiyat 2 kalp götürür, sabır bitince müşteri kızıp gider', () => {
    for (let seed = 0; seed < 20; seed++) {
      let s = withVisit('aunt', lot(), 1000, 400);
      s.rng = seed;
      const rep = s.rep;
      s = ok(E.counter(s, 5000));
      if (!s.visit!.end) {
        expect(s.visit!.hearts).toBe(2);
        expect(s.visit!.line.shout).toBe(5000);
        s = ok(E.counter(s, 5000));
      }
      expect(s.visit!.end).toEqual({ kind: 'left', angry: true });
      expect(s.rep).toBe(rep - ANGRY_REP);
      expect(s.stock).toHaveLength(1);
    }
  });

  it('adil satış itibar getirir, kazık satış götürür; 3 adil satış yarın müşteri getirir', () => {
    const fair = ok(E.accept(withVisit('aunt', lot(), 1000, 400)));
    expect(fair.rep).toBe(E.createGame(7).rep + 1);
    expect(fair.fair).toBe(1);
    const greedy = ok(E.accept(withVisit('aunt', lot(), 1000, 980)));
    expect(greedy.rep).toBe(E.createGame(7).rep - 1);
    expect(greedy.greedy).toBe(1);
    const evening = ok(E.closeStall({ ...greedy, fair: 3, buzz: 0 }));
    expect(evening.buzz).toBe(1);
    expect(evening.events.some((e) => e.kind === 'word')).toBe(true);
    expect(evening.events.some((e) => e.kind === 'greedy')).toBe(true);
  });

  it('kızgın fenomen itibarı çok düşürür, memnun fenomen yarın kalabalık getirir', () => {
    let s = withVisit('influencer', lot(), 1000, 400);
    const rep = s.rep;
    s = ok(E.counter(s, 5000));
    expect(s.rep).toBe(rep - 6);
    expect(s.events.some((e) => e.kind === 'shamed')).toBe(true);

    const h = ok(E.accept(withVisit('influencer', lot())));
    expect(h.buzz).toBe(3);
    expect(h.events.some((e) => e.kind === 'viral')).toBe(true);
  });

  it('bilerek replika satmak şikayet bırakır; söylersen bırakmaz ve itibar artar', () => {
    const fake = lot({ fake: true, seen: true, value: 100 });
    const sold = ok(E.accept(withVisit('aunt', fake)));
    expect(sold.complaints).toEqual([{ who: { type: 'aunt', name: 0 }, item: 'vazo', price: 400, knew: true }]);

    const v = withVisit('aunt', fake);
    expect(E.canTellReplica(v)).toBe(true);
    const told = ok(E.tellReplica(v));
    expect(told.rep).toBe(v.rep + 3);
    expect(told.visit!.offer).toBeLessThanOrEqual(v.visit!.offer);
    expect(ok(E.accept(told)).complaints).toEqual([]);
  });

  it('koleksiyoncuya replika söylenmez (zaten anlar), incelenmemiş replika da söylenemez', () => {
    expect(E.canTellReplica(withVisit('collector', lot({ fake: true, seen: true })))).toBe(false);
    expect(E.canTellReplica(withVisit('aunt', lot({ fake: true, seen: false })))).toBe(false);
  });

  it('koleksiyoncu incelenmemiş hazineyi fark eder ama sıradan fiyat verir', () => {
    let maxes = 0;
    for (let seed = 0; seed < 30; seed++) {
      const g = E.createGame(seed);
      g.stock = [lot({ item: 'saat', gem: true, seen: false, value: 4000, perceived: 500 })];
      const s = ok(E.openStall(g));
      if (s.visit!.who.type === 'collector') {
        expect(s.visit!.line.mood).toBe('open');
        maxes++;
        expect(s.visit!.max).toBeLessThan(1000);
        // satsan da hazine sayacına yazılmaz
        expect(ok(E.accept(s)).gems).toBe(0);
      }
    }
    expect(maxes).toBeGreaterThan(0);
  });

  it('koleksiyoncu incelenmiş hazineye gerçek değerini öder', () => {
    let maxes = 0;
    for (let seed = 0; seed < 30; seed++) {
      const g = E.createGame(seed);
      g.stock = [lot({ item: 'saat', gem: true, seen: true, value: 4000, perceived: 500 })];
      const s = ok(E.openStall(g));
      if (s.visit!.who.type === 'collector') {
        expect(s.visit!.line.mood).toBe('gem');
        maxes++;
        expect(s.visit!.max).toBeGreaterThan(2500);
      }
    }
    expect(maxes).toBeGreaterThan(0);
  });

  it('müşteri bitince sıradaki gelir, sıra bitince gün biter ve kira düşer', () => {
    let s = withVisit('aunt', lot());
    s.stock.push(lot({ uid: 901 }));
    s.queue = 1;
    s = ok(E.sendAway(s));
    expect(s.visit!.end).toEqual({ kind: 'left', angry: false });
    s = ok(E.nextCustomer(s));
    expect(s.visit!.end).toBeNull();
    expect(s.queue).toBe(0);
    s = ok(E.sendAway(s));
    const before = s.money;
    s = ok(E.nextCustomer(s));
    expect(s.phase).toBe('summary');
    expect(s.events[0]).toEqual({ kind: 'rent', amount: 100 });
    expect(s.money).toBeLessThanOrEqual(before - 100);
  });

  it('yeni gün yeni teklifler ve dolu lupa getirir, stok kalır', () => {
    let s = withVisit('aunt', lot());
    s = ok(E.closeStall(ok(E.sendAway(s))));
    s = ok(E.nextDay(s));
    expect(s.day).toBe(2);
    expect(s.phase).toBe('buy');
    expect(s.lupa).toBe(maxLupa(s));
    expect(s.stock).toHaveLength(1);
    expect(s.sales).toEqual([]);
  });

  it('tezgahta sıkışan dosttan borç alır; borç akşam cirodan ödenir, ikinci yardım itibar götürür', () => {
    const g = { ...E.createGame(1), money: -100, stock: [] };
    expect(E.isStuck(g)).toBe(true);
    expect(E.bailoutKind(g)).toBe('loan');
    const helped = ok(E.bailout(g));
    expect(helped.money).toBeGreaterThanOrEqual(800);
    expect(helped.money).toBeGreaterThanOrEqual(Math.min(...helped.offers.map((o) => o.ask)));
    expect(helped.debt).toBe(helped.money + 100);
    expect(helped.rep).toBe(g.rep);
    expect(E.isStuck(helped)).toBe(false);
    const again = ok(E.bailout({ ...helped, money: 0, stock: [] }));
    expect(again.rep).toBe(helped.rep - BAILOUT_REP);
    // akşam: cironun dörtte biri borca gider
    const sold = ok(E.accept({ ...withVisit('aunt', lot()), debt: 1000 }));
    const evening = ok(E.closeStall(sold));
    expect(evening.debt).toBe(900);
    expect(evening.events.some((e) => e.kind === 'debt')).toBe(true);
  });

  it('dükkanda sıkışan mekanı devreder: bir basamak iner, bedelin yarısı geri gelir', () => {
    const g = { ...E.createGame(1), tier: 1, readyTold: 1, money: 0, stock: [], offers: [] };
    expect(E.bailoutKind(g)).toBe('downgrade');
    const s = ok(E.bailout(g));
    expect(s.tier).toBe(0);
    expect(s.money).toBe(VENUES[1].cost / 2);
    expect(s.debt).toBe(0);
  });

  it('paran bir teklife yetiyorsa ya da malın varsa sıkışmış sayılmazsın', () => {
    const g = E.createGame(1);
    expect(E.isStuck({ ...g, stock: [] })).toBe(false);
    expect(E.isStuck({ ...g, money: 0, stock: [g.offers[0]] })).toBe(false);
  });

  it('eksi bakiyeyle de yeni güne geçilir', () => {
    const g = { ...E.createGame(1), money: -50, stock: [], phase: 'summary' as const };
    expect(E.nextDay(g).ok).toBe(true);
  });
});

describe('atölye ve tozlanma', () => {
  // hedef ödülleri parayı değiştirmesin
  const morning = (l: Lot, money = 5000): GameState => ({ ...E.createGame(3), stock: [l], money, goals: ['firstRepair', 'repairs10'] });

  it('incelenmiş kırık mal tamir edilir: durum ve değer artar, hak ve para düşer', () => {
    let fixedOnce = false;
    for (let seed = 0; seed < 20; seed++) {
      const g = { ...morning(lot({ cond: 1, seen: true, value: 650, perceived: 650 })), rng: seed };
      const fee = E.workFee(g.stock[0]);
      const s = ok(E.workshop(g, 900));
      expect(s.money).toBe(g.money - fee);
      expect(s.repairs).toBe(g.repairs - 1);
      // yıpranmış mal tamiri hep tutar
      expect(s.stock[0].cond).toBe(2);
      expect(s.stock[0].perceived).toBe(1000);
      fixedOnce = true;
    }
    expect(fixedOnce).toBe(true);
  });

  it('kırık malın tamiri bazen tutmaz; incelenmemiş mal tamir edilmez; hak bitince olmaz', () => {
    let fails = 0;
    for (let seed = 0; seed < 100; seed++) {
      const g = { ...morning(lot({ cond: 0, seen: true, value: 300, perceived: 300 })), rng: seed };
      if (ok(E.workshop(g, 900)).stock[0].cond === 0) fails++;
    }
    expect(fails).toBeGreaterThan(5);
    expect(fails).toBeLessThan(50);
    expect(E.workKind(lot({ cond: 0, seen: false }))).toBeNull();
    const none = { ...morning(lot({ cond: 1, seen: true })), repairs: 0 };
    expect(E.workshop(none, 900)).toEqual({ ok: false, reason: 'noRepair' });
  });

  it('stokta bekleyen mal tozlanır, sıradan müşteri daha az verir; temizlik tozu siler', () => {
    const fresh = lot();
    const dusty = lot({ age: 10 });
    expect(E.workKind(fresh)).toBeNull();
    expect(E.workKind(dusty)).toBe('clean');
    const maxFor = (l: Lot) => {
      const g = { ...E.createGame(11), stock: [l] };
      const s = ok(E.openStall(g));
      return { max: s.visit!.max, type: s.visit!.who.type };
    };
    const a = maxFor(fresh);
    const b = maxFor(dusty);
    if (a.type === b.type && a.type !== 'collector') expect(b.max).toBeLessThan(a.max);
    const cleaned = ok(E.workshop(morning(dusty), 900));
    expect(cleaned.stock[0].age).toBe(0);
    // gün geçince yaş artar
    const next = ok(E.nextDay({ ...morning(fresh), phase: 'summary' }));
    expect(next.stock[0].age).toBe(1);
  });
});

describe('mekana özel içerik ve taşınma', () => {
  it('yeni eşyalar ve müşteriler ancak büyük mekanda çıkar', () => {
    const tierItems = new Set(['kilim', 'pikap', 'pusula', 'tablo', 'madalya', 'heykel']);
    for (let seed = 0; seed < 30; seed++) {
      const g = E.createGame(seed);
      expect(g.offers.some((l) => tierItems.has(l.item))).toBe(false);
    }
    let seenAtTop = 0;
    for (let seed = 0; seed < 30; seed++) {
      const g = ok(E.nextDay({ ...E.createGame(seed), tier: 3, phase: 'summary' }));
      if (g.offers.some((l) => tierItems.has(l.item))) seenAtTop++;
    }
    expect(seenAtTop).toBeGreaterThan(5);
    const types = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const g = { ...E.createGame(seed), stock: [lot()] };
      types.add(ok(E.openStall(g)).visit!.who.type);
    }
    expect(types.has('decorator') || types.has('curator')).toBe(false);
  });

  it('taşınınca kasada yedek para kalmalı', () => {
    const g = { ...E.createGame(1), rep: 60 };
    expect(E.canMove({ ...g, money: VENUES[1].cost })).toBe('needReserve');
    expect(E.canMove({ ...g, money: VENUES[1].cost + VENUES[1].rent * 10 })).toBeNull();
  });
});

describe('albüm', () => {
  it('sadece görülen eşyalar albüme girer; hazine/replika sadece incelenince işaretlenir', () => {
    const g = E.createGame(1);
    const ids = new Set(g.offers.map((o) => o.item));
    expect(new Set(Object.keys(g.album))).toEqual(ids);
    expect(Object.keys(g.album).length).toBeLessThan(33);
    const s = withVisit('aunt', lot({ item: 'tavla', fake: true, seen: false }));
    expect(s.album.tavla?.fake).toBeUndefined();
    const sold = ok(E.accept(s));
    expect(sold.album.tavla).toMatchObject({ sold: 1, best: 400 });
    // tezgah açılınca gelen müşteri tanışılanlara yazılır
    expect(sold.met).toHaveLength(1);
  });

  it('eski (sürüm 1) kayıt albüm ve yeni alanlarla güncellenir', () => {
    const g = E.createGame(4);
    const v1 = { ...g, version: 1, album: undefined, met: undefined };
    const m = E.migrateGame(v1, 9);
    expect(m.version).toBe(6);
    expect(m.bailouts).toBe(0);
    expect(m.debt).toBe(0);
    expect(m.upg.workshop).toBe(0);
    expect(m.offers.every((l) => l.age === 0)).toBe(true);
    expect(m.tier).toBe(0);
    expect(m.offers.every((l) => l.mul === 1)).toBe(true);
    expect(m.friends).toEqual({});
    expect(m.auction).toBeNull();
    expect(m.day).toBe(g.day);
    expect(Object.keys(m.album).length).toBeGreaterThan(0);
    expect(E.migrateGame({ bozuk: true }, 9).day).toBe(1);
  });
});

describe('denge (bot)', () => {
  it('temkinli oynayan bot batmaz, 60 günde yol alır ama hedef kolay değil', () => {
    const finals: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      let s = E.createGame(seed);
      for (let d = 0; d < 60; d++) s = playDay(s);
      // temkinli oyuncu en fazla bir kez yardım ister
      expect(s.bailouts).toBeLessThanOrEqual(1);
      expect(s.rep).toBeGreaterThanOrEqual(0);
      expect(s.rep).toBeLessThanOrEqual(100);
      finals.push(s.money + s.stock.reduce((a, l) => a + l.cost, 0));
    }
    const avg = finals.reduce((a, b) => a + b, 0) / finals.length;
    if (process.env.BOT_LOG) console.log(finals.sort((a, b) => a - b).join(" "), "ort", Math.round(avg));
    // hedefe 60 günde yarı yolda olmalı, ama oyun da hemen bitmemeli
    expect(avg).toBeGreaterThan(GOAL * 0.25);
    // risk gerçek olmalı: her bot rahatça hedefe koşmasın
    expect(finals.filter((f) => f >= GOAL).length).toBeLessThan(finals.length * 0.75);
  });
});
