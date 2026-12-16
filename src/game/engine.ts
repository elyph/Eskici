import {
  ANGRY_REP,
  AUCTION_CHANCE,
  AUCTION_FROM_DAY,
  clamp,
  COMPLAINT_CHANCE,
  COMPLAINT_REP,
  customersToday,
  EGE_GIFT_BUZZ,
  FAIR_PRICE,
  FINE,
  FINE_CHANCE,
  FRIEND_MAX,
  FRIEND_PATIENT_AT,
  FRIEND_PRICE_STEP,
  BAILOUT_MIN,
  BAILOUT_REP,
  CLEAN_FEE,
  COND_MUL,
  DEBT_PAY,
  DOWNGRADE_REFUND,
  dustMul,
  GREEDY_PRICE,
  GREEDY_REP,
  maxRepairs,
  moveReserve,
  REPAIR_FAIL,
  REPAIR_FEE,
  VENUES,
  WALK_MAX,
  WALK_RATE,
  WORD_OF_MOUTH,
  HOLIDAY_CHANCE,
  HOLIDAY_PRICE,
  HONEST_REP,
  INFLUENCER_BUZZ,
  INFLUENCER_REP,
  inspectFee,
  LOW_REP,
  maxLupa,
  maxStock,
  NERMIN_GIFT_REP,
  offersPerDay,
  r5,
  RAIN_CHANCE,
  RARITY_WEIGHT,
  RECOVER_REP,
  rent,
  SALE_REP,
  SELLER_HAGGLE,
  START_MONEY,
  START_REP,
  TREND_CHANCE,
  TREND_DAYS,
  TREND_OFFER_WEIGHT,
  TREND_PRICE,
  UPGRADE_COSTS,
  venue,
  nextVenue,
} from './balance';
import { createAuction } from './auction';
import { line, makeLot, pick, step, variant, weighted } from './core';
import { CATEGORIES, isCollectible, itemDef } from './items';
import { customerAvailable, CUSTOMERS, customerDef } from './customers';
import { dueRegular, friendship, regularDef } from './regulars';
import { createRng, type Rng } from './rng';
import type { GameState, HaggleLevel, LineMood, Lot, Outcome, RegularId, UpgradeId, Visit, WorkKind } from './types';

export { makeLot } from './core';
export { auctionPass, auctionRaise } from './auction';

// Oyun mantığı saf fonksiyonlardır: durum alır, yeni durum döner. Rastgelelik durumdaki tohumdan gelir,
// böylece aynı tohum ve aynı hamleler hep aynı sonucu verir (testler buna dayanır).

// ---------- kurulum ----------

export function createGame(seed: number): GameState {
  const s: GameState = {
    version: 6,
    rng: seed >>> 0,
    uid: 0,
    day: 1,
    money: START_MONEY,
    rep: START_REP,
    lupa: 0,
    upg: { stall: 0, lupa: 0, permit: 0, workshop: 0 },
    offers: [],
    stock: [],
    phase: 'buy',
    queue: 0,
    visit: null,
    sales: [],
    events: [],
    buzz: 0,
    complaints: [],
    tier: 0,
    readyTold: 0,
    goals: [],
    stats: { gemsFound: 0, replicasFound: 0, auctionsWon: 0, bestDay: 0, repairs: 0, deals: 0, bestFair: 0 },
    totalSold: 0,
    gems: 0,
    album: {},
    met: [],
    today: { weather: 'sunny', holiday: false },
    trend: null,
    friends: {},
    gifts: [],
    lead: false,
    regularDue: null,
    auction: null,
    bailouts: 0,
    debt: 0,
    repairs: 0,
    fair: 0,
    greedy: 0,
  };
  const rng = createRng(s.rng);
  startDay(s, rng);
  s.rng = rng.seed;
  return s;
}

function startDay(s: GameState, rng: Rng) {
  s.phase = 'buy';
  s.lupa = maxLupa(s);
  s.repairs = maxRepairs(s);
  s.fair = 0;
  s.greedy = 0;
  // stokta bekleyen mallar bir gün daha tozlanır
  for (const l of s.stock) l.age++;
  s.sales = [];
  s.events = [];
  s.visit = null;
  // günün havası ve moda (ilk gün sakin başlar)
  const rain = s.day > 1 && rng.next() < RAIN_CHANCE;
  s.today = { weather: rain ? 'rain' : 'sunny', holiday: s.day > 1 && !rain && rng.next() < HOLIDAY_CHANCE };
  if (s.trend && s.trend.until < s.day) s.trend = null;
  if (!s.trend && s.day > 1 && rng.next() < TREND_CHANCE) s.trend = { category: pick(rng, CATEGORIES), until: s.day + TREND_DAYS - 1 };
  const trend = s.trend?.category;
  const weight = (d: { rarity: keyof typeof RARITY_WEIGHT; category: string }) =>
    RARITY_WEIGHT[d.rarity] * (d.category === trend ? TREND_OFFER_WEIGHT : 1);
  s.offers = Array.from({ length: offersPerDay(s) }, () => makeLot(s, rng, { weight }));
  // Cemil Bey'in ipucu: ucuz bir ev boşaltmada hazine
  if (s.lead) {
    s.lead = false;
    s.offers.unshift(
      makeLot(s, rng, { weight: (d) => (d.rarity === 'treasure' ? 1 : 0), gem: true, source: 'estate', askRange: [0.4, 0.7] }),
    );
  }
  s.regularDue = dueRegular(s, rng);
  s.auction = s.day >= AUCTION_FROM_DAY && rng.next() < AUCTION_CHANCE ? createAuction(s, rng) : null;
}

// ---------- sabah: alım ----------

/** İnceleme ücreti. Gizli değere değil ortalama değere bakar, yoksa ücret malı ele verirdi. */
export const lotInspectFee = (lot: Lot) => inspectFee(itemDef(lot.item).value * lot.mul);

/**
 * Lupayla inceler: durum, replika ve hazine ortaya çıkar. Lupa hakkı ve ücret ister.
 * Teklifteki ya da stoktaki eşya olabilir.
 */
export function inspect(state: GameState, uid: number): Outcome {
  return step(state, (s) => {
    const lot = s.offers.find((l) => l.uid === uid) ?? s.stock.find((l) => l.uid === uid);
    if (!lot || lot.seen || s.phase !== 'buy') return 'invalid';
    if (s.lupa <= 0) return 'noLupa';
    const fee = lotInspectFee(lot);
    if (s.money < fee) return 'noMoney';
    s.money -= fee;
    s.lupa--;
    lot.seen = true;
    const entry = (s.album[lot.item] ??= { sold: 0, best: 0 });
    if (lot.gem) {
      entry.gem = true;
      s.stats.gemsFound++;
    }
    if (lot.fake) {
      entry.fake = true;
      s.stats.replicasFound++;
    }
  });
}

/**
 * Satıcıdan bir kez indirim ister: biraz (çoğu zaman olur) ya da çok (nadiren olur).
 * Reddederse satıcı alınıp malı geri çekebilir: o mal artık alınamaz.
 */
export function haggleSeller(state: GameState, uid: number, level: HaggleLevel): Outcome {
  return step(state, (s, rng) => {
    const lot = s.offers.find((l) => l.uid === uid);
    if (!lot || lot.quote !== 'intro' || s.phase !== 'buy') return 'invalid';
    const h = SELLER_HAGGLE[level];
    if (rng.next() < h.chance) {
      lot.ask = Math.max(5, Math.min(lot.ask - 5, r5(lot.ask * h.mul)));
      lot.quote = 'haggleOk';
      s.stats.deals++;
    } else lot.quote = rng.next() < h.offend ? 'offended' : 'haggleNo';
    lot.v = variant(rng);
  });
}

export function buy(state: GameState, uid: number): Outcome {
  return step(state, (s) => {
    const lot = s.offers.find((l) => l.uid === uid);
    if (!lot || s.phase !== 'buy' || lot.quote === 'offended') return 'invalid';
    if (s.stock.length >= maxStock(s)) return 'stockFull';
    if (s.money < lot.ask) return 'noMoney';
    s.money -= lot.ask;
    lot.cost = lot.ask;
    lot.age = 0;
    s.stock.push(lot);
    s.offers = s.offers.filter((l) => l !== lot);
  });
}

export function upgradeCost(s: GameState, id: UpgradeId): number | null {
  return UPGRADE_COSTS[id][s.upg[id]] ?? null;
}

export function buyUpgrade(state: GameState, id: UpgradeId): Outcome {
  return step(state, (s, rng) => {
    const cost = upgradeCost(s, id);
    if (cost === null) return 'maxed';
    if (s.money < cost) return 'noMoney';
    s.money -= cost;
    s.upg[id]++;
    if (id === 'lupa' && s.phase === 'buy') s.lupa += 2;
    if (id === 'workshop' && s.phase === 'buy') s.repairs++;
    if (id === 'stall' && s.phase === 'buy') s.offers.push(makeLot(s, rng));
  });
}

// ---------- atölye ----------

/** Stoktaki mala atölyede ne yapılabilir: kırık/yıpranmışsa (incelendiyse) tamir, tozlandıysa temizlik. */
export function workKind(lot: Lot): WorkKind | null {
  if (lot.seen && lot.cond < 2) return 'repair';
  if (dustMul(lot) < 1) return 'clean';
  return null;
}

const condUp = (lot: Lot) => COND_MUL[(lot.cond + 1) as 1 | 2] / COND_MUL[lot.cond];

/** Atölye ücreti. Tamirde müşterinin gözündeki değer artışının bir kısmı, temizlikte küçük bir ücret. */
export function workFee(lot: Lot): number {
  if (workKind(lot) === 'repair') return Math.max(15, r5(lot.perceived * (condUp(lot) - 1) * REPAIR_FEE));
  return Math.max(10, r5(lot.perceived * CLEAN_FEE));
}

/**
 * Atölye: kırık ya da yıpranmış malı bir basamak onarır (en fazla "iyi"), tozlanmış malı temizler.
 * Kırık malın tamiri bazen tutmaz (ücret gider, mal aynı kalır). Günde sınırlı hak var.
 */
export function workshop(state: GameState, uid: number): Outcome {
  return step(state, (s, rng) => {
    const lot = s.stock.find((l) => l.uid === uid);
    const kind = lot ? workKind(lot) : null;
    if (!lot || !kind || s.phase !== 'buy') return 'invalid';
    if (s.repairs <= 0) return 'noRepair';
    const fee = workFee(lot);
    if (s.money < fee) return 'noMoney';
    s.money -= fee;
    s.repairs--;
    lot.age = 0;
    if (kind === 'clean' || (lot.cond === 0 && rng.next() < REPAIR_FAIL)) return;
    const k = condUp(lot);
    lot.cond = (lot.cond + 1) as 1 | 2;
    lot.value = r5(lot.value * k);
    lot.perceived = r5(lot.perceived * k);
    s.stats.repairs++;
  });
}

// ---------- gün içi: tezgah ----------

export function openStall(state: GameState): Outcome {
  return step(state, (s, rng) => {
    if (s.phase !== 'buy') return 'invalid';
    if (!s.stock.length) return 'noStock';
    s.phase = 'sell';
    s.queue = customersToday(s);
    s.buzz = 0;
    nextVisit(s, rng);
  });
}

/** Sıradaki müşteriyi çağırır; kimse kalmadıysa ya da mal bittiyse gün biter. */
function nextVisit(s: GameState, rng: Rng) {
  if (s.queue <= 0 || !s.stock.length) {
    finishDay(s, rng);
    return;
  }
  s.queue--;
  // günün tanıdığı varsa ilk o gelir
  const reg = s.regularDue ? regularDef(s.regularDue) : null;
  s.regularDue = null;
  const place = venue(s);
  const def = reg
    ? customerDef(reg.type)
    : weighted(rng, CUSTOMERS, (c) => (customerAvailable(c, s.tier) ? c.weight * (c.expert ? place.collectorMul : 1) : 0));
  const friend = reg ? friendship(s, reg.id) : 0;
  const likes = reg?.likes ?? def.likes;
  const liked = likes ? s.stock.filter((l) => likes.includes(itemDef(l.item).category)) : [];
  const wanted = liked.length ? liked : def.expert ? s.stock.filter((l) => isCollectible(itemDef(l.item))) : [];
  const lot = pick(rng, wanted.length ? wanted : s.stock);
  // uzman gerçek değeri görür; ama incelenmemiş hazineyi sana söylemez, sıradan mal fiyatı verir.
  // sıradan müşteri tozlanmış malı daha ucuz görür.
  const hiddenGem = def.expert && lot.gem && !lot.seen;
  const seen = def.expert && !hiddenGem ? lot.value : lot.perceived * (def.expert ? 1 : dustMul(lot));
  const mods =
    place.price *
    (s.today.holiday ? HOLIDAY_PRICE : 1) *
    (s.trend?.category === itemDef(lot.item).category ? TREND_PRICE : 1) *
    (1 + friend * FRIEND_PRICE_STEP);
  const max = r5(seen * def.priceMul * rng.range(0.85, 1.15) * (1 + (s.rep - 50) / 400) * mods);
  const offer = Math.min(max, r5(max * def.openRatio * rng.range(0.9, 1.1)));
  if (!s.met.includes(def.id)) s.met.push(def.id);
  // tanıdıkla ilk karşılaşma: albümde açılır
  if (reg) s.friends[reg.id] ??= 0;
  const mood: LineMood = def.expert && lot.fake ? 'replica' : def.expert && lot.gem && lot.seen ? 'gem' : 'open';
  const hearts = def.hearts + (friend >= FRIEND_PATIENT_AT ? 1 : 0);
  s.visit = {
    who: reg ? { type: def.id, name: 0, regular: reg.id } : { type: def.id, name: variant(rng) },
    lot: lot.uid,
    max,
    offer,
    hearts,
    heartsMax: hearts,
    last: null,
    told: false,
    line: line(rng, mood, reg && mood === 'open' ? { story: friend } : {}),
    end: null,
  };
}

/** Müşteri bittikten sonra sıradakine geçer. */
export function nextCustomer(state: GameState): Outcome {
  return step(state, (s, rng) => {
    if (s.phase !== 'sell' || !s.visit?.end) return 'invalid';
    nextVisit(s, rng);
  });
}

const visitLot = (s: GameState, v: Visit) => s.stock.find((l) => l.uid === v.lot)!;

function sell(s: GameState, rng: Rng, price: number) {
  const v = s.visit!;
  const def = customerDef(v.who.type);
  const lot = visitLot(s, v);
  s.money += price;
  s.stock = s.stock.filter((l) => l !== lot);
  s.totalSold++;
  s.sales.push({ item: lot.item, cost: lot.cost, price, who: v.who });
  // hazine sayacı: sadece incelediğin (değerini bildiğin) hazineyi uzmana sattıysan
  if (lot.gem && lot.seen && def.expert) s.gems++;
  const entry = (s.album[lot.item] ??= { sold: 0, best: 0 });
  entry.sold++;
  entry.best = Math.max(entry.best, price);
  v.end = { kind: 'sold', price, profit: price - lot.cost };
  v.line = line(rng, 'ok');
  // adil fiyat (ödeyebileceğinin ≤%85'i) itibar getirir; kazık (≥%95) itibar götürür
  if (price <= v.max * FAIR_PRICE) {
    s.rep = clamp(s.rep + SALE_REP, 0, 100);
    s.fair++;
  } else if (price >= v.max * GREEDY_PRICE) {
    s.rep = clamp(s.rep - GREEDY_REP, 0, 100);
    s.greedy++;
  }
  if (def.influencer) {
    s.buzz += INFLUENCER_BUZZ;
    s.rep = clamp(s.rep + INFLUENCER_REP, 0, 100);
    s.events.push({ kind: 'viral', who: v.who, rep: INFLUENCER_REP });
  }
  if (lot.fake && !v.told && !def.expert) s.complaints.push({ who: v.who, item: lot.item, price, knew: lot.seen });
  // tanıdığa adil fiyata satmak dostluğu artırır
  if (v.who.regular && price <= v.max * FAIR_PRICE) befriend(s, v.who.regular, +1);
}

function befriend(s: GameState, id: RegularId, delta: number) {
  const before = friendship(s, id);
  const level = clamp(before + delta, 0, FRIEND_MAX);
  if (level === before) return;
  s.friends[id] = level;
  if (delta > 0) s.events.push({ kind: 'friend', regular: id, level });
  if (level === FRIEND_MAX && !s.gifts.includes(id)) giveGift(s, id);
}

/** En iyi dost olunca bir kez: Cemil ipucu verir, Nermin dua eder (itibar), Ege arkadaşlarını getirir. */
function giveGift(s: GameState, id: RegularId) {
  s.gifts.push(id);
  s.events.push({ kind: 'gift', regular: id });
  if (id === 'cemil') s.lead = true;
  if (id === 'nermin') s.rep = clamp(s.rep + NERMIN_GIFT_REP, 0, 100);
  if (id === 'ege') s.buzz += EGE_GIFT_BUZZ;
}

function leave(s: GameState, rng: Rng, angry: boolean) {
  const v = s.visit!;
  const def = customerDef(v.who.type);
  v.end = { kind: 'left', angry };
  v.line = line(rng, angry ? 'mad' : 'bye');
  if (angry) {
    const loss = def.influencer ? INFLUENCER_REP : ANGRY_REP;
    s.rep = clamp(s.rep - loss, 0, 100);
    if (def.influencer) s.events.push({ kind: 'shamed', who: v.who, rep: loss });
    if (v.who.regular) befriend(s, v.who.regular, -1);
  }
}

const activeVisit = (s: GameState) => (s.phase === 'sell' && s.visit && !s.visit.end ? s.visit : null);

/** Müşterinin teklifini kabul eder. */
export function accept(state: GameState): Outcome {
  return step(state, (s, rng) => {
    const v = activeVisit(s);
    if (!v) return 'invalid';
    sell(s, rng, v.offer);
  });
}

/** Karşı fiyat söyler. Müşteri kabul eder, teklifini yükseltir ya da sabrı biterse kızıp gider. */
export function counter(state: GameState, price: number): Outcome {
  return step(state, (s, rng) => {
    const v = activeVisit(s);
    if (!v) return 'invalid';
    const p = r5(price);
    if (p <= v.offer) return sell(s, rng, p);
    const greedy = p / v.max;
    v.last = p;
    if (p <= v.max) {
      // sınıra yaklaştıkça kabul etmesi zorlaşır, her kaybedilen kalp de şansı düşürür
      const near = (p - v.offer) / Math.max(5, v.max - v.offer);
      if (rng.next() < 0.9 - 0.5 * near - 0.1 * (v.heartsMax - v.hearts)) return sell(s, rng, p);
    } else if (rng.next() < Math.min(WALK_MAX, (greedy - 1) * WALK_RATE)) {
      // ödeyebileceğinin üstü: hakarete uğramış gibi hemen gidebilir
      return leave(s, rng, true);
    }
    v.hearts -= greedy > 1.8 ? 2 : 1;
    if (v.hearts <= 0) return leave(s, rng, true);
    const stepUp = greedy > 1.25 ? rng.range(0.05, 0.15) : greedy > 1 ? rng.range(0.25, 0.45) : rng.range(0.35, 0.6);
    v.offer = Math.min(v.max, Math.max(v.offer + 5, r5(v.offer + (v.max - v.offer) * stepUp)));
    v.line = line(rng, 'up', greedy > 1.8 ? { shout: p } : {});
  });
}

/** Müşteriyi kibarca gönderir. */
export function sendAway(state: GameState): Outcome {
  return step(state, (s, rng) => {
    if (!activeVisit(s)) return 'invalid';
    leave(s, rng, false);
  });
}

/** Replika olduğunu dürüstçe söyler: itibar artar, müşteri fiyatı düşürür ama şikayet gelmez. */
export function tellReplica(state: GameState): Outcome {
  return step(state, (s, rng) => {
    const v = activeVisit(s);
    if (!v || v.told || !canTellReplica(s)) return 'invalid';
    const lot = visitLot(s, v);
    v.told = true;
    s.rep = clamp(s.rep + HONEST_REP, 0, 100);
    v.max = r5(Math.max(lot.value * 2.2, v.max * 0.3));
    v.offer = Math.min(v.offer, r5(v.max * 0.6));
    v.line = line(rng, 'honest');
  });
}

/** Replika olduğunu bildiğin bir malı uzman olmayan birine satarken söyleyebilirsin. */
export function canTellReplica(s: GameState): boolean {
  const v = s.visit;
  if (!v || v.end || v.told || customerDef(v.who.type).expert) return false;
  const lot = s.stock.find((l) => l.uid === v.lot);
  return !!lot && lot.fake && lot.seen;
}

// ---------- akşam ----------

function finishDay(s: GameState, rng: Rng) {
  s.phase = 'summary';
  s.visit = null;
  s.queue = 0;
  const r = rent(s);
  s.money -= r;
  s.events.unshift({ kind: 'rent', amount: r });
  // ağızdan ağıza: adil satışlar yarın müşteri getirir; kazıklar itibarı zaten düşürdü
  if (s.fair >= WORD_OF_MOUTH) {
    const extra = Math.floor(s.fair / WORD_OF_MOUTH);
    s.buzz += extra;
    s.events.push({ kind: 'word', extra });
  }
  if (s.greedy) s.events.push({ kind: 'greedy', count: s.greedy, rep: s.greedy * GREEDY_REP });
  s.stats.bestFair = Math.max(s.stats.bestFair, s.fair);
  // dost borcu: günün cirosunun bir kısmı borca gider
  const { revenue } = dayTotals(s);
  if (s.debt > 0 && revenue > 0) {
    const pay = Math.min(s.debt, Math.max(5, r5(revenue * DEBT_PAY)));
    s.money -= pay;
    s.debt -= pay;
    s.events.push({ kind: 'debt', amount: pay, left: s.debt });
  }
  if (s.rep < LOW_REP) {
    s.rep += RECOVER_REP;
    s.events.push({ kind: 'recover', rep: RECOVER_REP });
  }
  if (!s.upg.permit && rng.next() < FINE_CHANCE) {
    s.money -= FINE;
    s.events.push({ kind: 'fine', amount: FINE });
  }
  const pending = [];
  for (const c of s.complaints) {
    if (rng.next() < COMPLAINT_CHANCE) {
      const pen = c.knew ? COMPLAINT_REP.knew : COMPLAINT_REP.unknowing;
      s.rep = clamp(s.rep - pen, 0, 100);
      s.money -= c.price;
      s.events.push({ kind: 'refund', who: c.who, item: c.item, amount: c.price, rep: pen });
    } else pending.push(c);
  }
  // gelmeyen şikayetlerin yarısı unutulur
  s.complaints = pending.filter(() => rng.next() < 0.5);
  if (s.lead) s.events.push({ kind: 'lead' });
  s.stats.bestDay = Math.max(s.stats.bestDay, dayTotals(s).profit);
  // bir sonraki mekana taşınabilecek hale geldiysen bir kez haber ver
  const next = nextVenue(s);
  if (next && canMove(s) === null && s.readyTold <= s.tier) {
    s.readyTold = s.tier + 1;
    s.events.push({ kind: 'ready', tier: s.tier + 1 });
  }
}

/** Satış sırasında tezgahı erkenden kapatır (kalan müşteriler gelmez). */
export function closeStall(state: GameState): Outcome {
  return step(state, (s, rng) => {
    if (s.phase !== 'sell' || (s.visit && !s.visit.end)) return 'invalid';
    finishDay(s, rng);
  });
}

export function nextDay(state: GameState): Outcome {
  return step(state, (s, rng) => {
    if (s.phase !== 'summary') return 'invalid';
    s.day++;
    startDay(s, rng);
  });
}

/** Bir sonraki mekana taşınmanın önündeki engel; taşınabiliyorsan null. */
export function canMove(s: GameState): 'maxed' | 'noMoney' | 'needReserve' | 'needRep' | 'needGems' | null {
  const next = nextVenue(s);
  if (!next) return 'maxed';
  if (s.money < next.cost) return 'noMoney';
  // taşınınca kasada birkaç günlük kira kalmalı, yoksa ilk haftada batılır
  if (s.money < next.cost + moveReserve(next)) return 'needReserve';
  if (s.rep < next.rep) return 'needRep';
  if (s.gems < next.gems) return 'needGems';
  return null;
}

/** Bir üst mekana taşınır (sabah). Para düşer; ertesi günden itibaren daha çok müşteri ve daha değerli mal gelir. */
export function moveVenue(state: GameState): Outcome {
  return step(state, (s) => {
    if (s.phase !== 'buy') return 'invalid';
    const why = canMove(s);
    if (why) return why;
    s.money -= nextVenue(s)!.cost;
    s.tier++;
    s.readyTold = Math.max(s.readyTold, s.tier);
  });
}

/** En son mekana (müzayede evi) ulaştın: oyunu bitirdin. İstersen devam edersin. */
export const isFinished = (s: GameState) => !nextVenue(s);

/** Teklifler arasındaki en ucuz fiyat (teklif yoksa sonsuz). */
const cheapestAsk = (s: GameState) => s.offers.reduce((m, l) => Math.min(m, l.ask), Infinity);

/**
 * Sıkıştın: sabah elinde mal yok ve hiçbir teklife (müzayede dahil) paran yetmiyor.
 * Bu durumda tezgah açılamaz, oyun ilerleyemezdi.
 */
export function isStuck(s: GameState): boolean {
  if (s.phase !== 'buy' || s.stock.length) return false;
  const a = s.auction && !s.auction.result ? s.auction : null;
  if (a && s.money >= a.bid + a.step) return false;
  return s.money < cheapestAsk(s);
}

/** Sıkışınca ne olur: dükkan ve üstünde mekan devredilir (bir basamak inilir), tezgahta dosttan borç alınır. */
export const bailoutKind = (s: GameState): 'downgrade' | 'loan' => (s.tier > 0 ? 'downgrade' : 'loan');

/** Devir parası ya da borç miktarı (ekranda gösterilir) */
export function bailoutAmount(s: GameState): number {
  if (bailoutKind(s) === 'downgrade') return r5(VENUES[s.tier].cost * DOWNGRADE_REFUND);
  const need = Number.isFinite(cheapestAsk(s)) ? r5(cheapestAsk(s) * 1.5 + 100) : 0;
  return Math.max(BAILOUT_MIN, need) - Math.min(0, s.money);
}

/**
 * Yardım: oyun hiç bitmez ama bedeli var. Dükkandaysan mekanı devredip bir basamak inersin.
 * Tezgahtaysan dost borç verir, borç her akşam cironun bir kısmıyla ödenir. İlk yardımdan sonrası itibar götürür.
 */
export function bailout(state: GameState): Outcome {
  return step(state, (s) => {
    if (!isStuck(s)) return 'invalid';
    const amount = bailoutAmount(s);
    if (bailoutKind(s) === 'downgrade') {
      s.tier--;
      s.readyTold = Math.min(s.readyTold, s.tier);
    } else s.debt += amount;
    s.money += amount;
    if (s.bailouts > 0) s.rep = clamp(s.rep - BAILOUT_REP, 0, 100);
    s.bailouts++;
  });
}

/** Bugünün cirosu ve satılan malların kârı */
export function dayTotals(s: GameState) {
  return {
    revenue: s.sales.reduce((a, x) => a + x.price, 0),
    profit: s.sales.reduce((a, x) => a + x.price - x.cost, 0),
  };
}

/** Eski kaydı günceller; bozuk kayıt gelirse yeni oyun başlar. */
export function migrateGame(raw: unknown, seed: number): GameState {
  const g = raw as (Omit<GameState, 'version'> & { version: number }) | null;
  if (!g || !Array.isArray(g.stock)) return createGame(seed);
  if (g.version === 1) {
    // 1 → 2: albüm ve tanışılan müşteriler eklendi; eldeki mallar albüme yazılır
    const album: GameState['album'] = {};
    for (const l of [...g.offers, ...g.stock]) album[l.item] ??= { sold: 0, best: 0 };
    return migrateGame({ ...g, version: 2, album, met: g.visit ? [g.visit.who.type] : [] }, seed);
  }
  if (g.version === 2) {
    // 2 → 3: günlük olaylar, tanıdıklar, müzayede
    return migrateGame({
      ...(g as unknown as GameState),
      version: 3,
      today: { weather: 'sunny', holiday: false },
      trend: null,
      friends: {},
      gifts: [],
      lead: false,
      regularDue: null,
      auction: null,
    }, seed);
  }
  if (g.version === 3) {
    // 3 → 4: mekan basamakları, hedefler. Eski 'won' alanı kalkar; mallara değer çarpanı 1 yazılır.
    const old = g as unknown as GameState & { won?: boolean };
    const withMul = <T extends { mul?: number }>(l: T) => ({ ...l, mul: l.mul ?? 1 });
    const { won: _won, ...rest } = old;
    return migrateGame({
      ...rest,
      version: 4,
      tier: 0,
      readyTold: 0,
      goals: [],
      stats: { gemsFound: 0, replicasFound: 0, auctionsWon: 0, bestDay: 0 },
      offers: old.offers.map(withMul),
      stock: old.stock.map(withMul),
      auction: old.auction ? { ...old.auction, lots: old.auction.lots.map(withMul) } : null,
    } as unknown as GameState, seed);
  }
  if (g.version === 4) {
    // 4 → 5: yardım (borç) hakkı sayacı
    return migrateGame({ ...(g as unknown as GameState), version: 5, bailouts: 0 }, seed);
  }
  if (g.version === 5) {
    // 5 → 6: atölye, tozlanma, borç, satıcı pazarlığı seviyeleri, yeni sayaçlar
    const old = g as unknown as GameState;
    const withAge = (l: Lot) => ({ ...l, age: l.age ?? 0 });
    return migrateGame({
      ...old,
      version: 6,
      upg: { ...old.upg, workshop: 0 },
      stats: { ...old.stats, repairs: 0, deals: 0, bestFair: 0 },
      offers: old.offers.map(withAge),
      stock: old.stock.map(withAge),
      auction: old.auction ? { ...old.auction, lots: old.auction.lots.map(withAge) } : null,
      debt: 0,
      repairs: 1,
      fair: 0,
      greedy: 0,
    }, seed);
  }
  if (g.version === 6) return g as GameState;
  return createGame(seed);
}
