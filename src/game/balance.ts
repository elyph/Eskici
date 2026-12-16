import type { Rarity } from './items';
import type { Condition, GameState, HaggleLevel, Lot, SourceId, UpgradeId } from './types';

// Denge sayıları tek yerde. Çoğu HTML prototipinden (prototip/index.html) alındı.

export const START_MONEY = 1500;
export const START_REP = 40;

// ---------- mekan basamakları ----------
export type VenueId = 'stall' | 'shop' | 'antique' | 'house';
export type Venue = {
  id: VenueId;
  /** Taşınma bedeli ve şartları */
  cost: number;
  rep: number;
  /** Koleksiyoncuya satılmış hazine sayısı */
  gems: number;
  rent: number;
  /** Ek müşteri, stok yeri ve sabah teklifi */
  customers: number;
  stock: number;
  offers: number;
  /** Müşterilerin ödediği fiyat çarpanı (mekanın prestiji) */
  price: number;
  /** Gelen malların değer çarpanı: büyüdükçe daha zengin evler, daha pahalı mallar */
  valueMul: number;
  /** Koleksiyoncuların gelme sıklığı çarpanı */
  collectorMul: number;
  /** Kapalı mekan: yağmur müşteriyi azaltmaz */
  indoor: boolean;
};

export const VENUES: Venue[] = [
  { id: 'stall', cost: 0, rep: 0, gems: 0, rent: 100, customers: 0, stock: 0, offers: 0, price: 1, valueMul: 1, collectorMul: 1, indoor: false },
  { id: 'shop', cost: 10000, rep: 50, gems: 0, rent: 350, customers: 2, stock: 4, offers: 1, price: 1.1, valueMul: 1.8, collectorMul: 1.3, indoor: true },
  { id: 'antique', cost: 90000, rep: 70, gems: 2, rent: 1000, customers: 3, stock: 6, offers: 1, price: 1.2, valueMul: 3.2, collectorMul: 2, indoor: true },
  { id: 'house', cost: 250000, rep: 85, gems: 5, rent: 2500, customers: 4, stock: 8, offers: 2, price: 1.3, valueMul: 5.5, collectorMul: 3, indoor: true },
];
export const venue = (s: GameState) => VENUES[s.tier];
export const nextVenue = (s: GameState): Venue | null => VENUES[s.tier + 1] ?? null;
/** İlk büyük hedef: kapalı çarşıda dükkan */
export const GOAL = VENUES[1].cost;

export const CONDITIONS: Condition[] = [0, 1, 2, 3];
export const COND_MUL: Record<Condition, number> = { 0: 0.3, 1: 0.65, 2: 1, 3: 1.45 };
export const COND_WEIGHT: Record<Condition, number> = { 0: 20, 1: 35, 2: 30, 3: 15 };

/** Sabah tekliflerinde hangi tür eşyanın ne sıklıkla çıktığı */
export const RARITY_WEIGHT: Record<Rarity, number> = { common: 5, rare: 3, suspect: 3, treasure: 2, surprise: 2 };

/** Aynı eşyanın değeri bu aralıkta oynar */
export const BASE_SPREAD: [number, number] = [0.8, 1.2];

/** 'suspect' eşyaların replika çıkma şansı ve replikanın gerçek değeri */
export const REPLICA_CHANCE = 0.35;
export const REPLICA_MUL = 0.15;

/** Hazine şansı ve gerçek değer çarpanı. Sıradan müşteri hazineyi sadece biraz daha değerli görür. */
export const GEM: Record<Rarity, { chance: number; mul: [number, number] } | null> = {
  treasure: { chance: 0.15, mul: [6, 10] },
  surprise: { chance: 0.25, mul: [2.5, 4] },
  rare: { chance: 0.04, mul: [3, 5] },
  common: null,
  suspect: null,
};
export const GEM_PERCEIVED_MUL = 1.4;

/**
 * Satıcı malın gerçek durumunu bilmez, ortalama değerin bir oranını ister. Oran kaynağa göre değişir:
 * ev boşaltma ve miras ucuz, ilan sahibi değerini az çok bilir ve pahalı ister.
 * Kırık/yıpranmış ya da replika çıkan mal bu fiyata zarar ettirir: incelemeden almak risklidir.
 */
export const SOURCE_ASK: Record<SourceId, [number, number]> = {
  estate: [0.25, 0.65],
  inheritance: [0.3, 0.7],
  scrap: [0.35, 0.8],
  garage: [0.4, 0.85],
  listing: [0.55, 1.05],
};

/** Lupayla inceleme (ekspertiz) ücreti: eşyanın ortalama değerinin %8'i, en az 10₺ */
export const inspectFee = (avgValue: number) => Math.max(10, r5(avgValue * 0.06));
/**
 * Satıcıyla pazarlık: biraz (−%15) ya da çok (−%35) indirim istenir.
 * Reddederse satıcı alınıp malı geri çekebilir: indirim istemek bedava değil.
 */
export const SELLER_HAGGLE: Record<HaggleLevel, { chance: number; mul: number; offend: number }> = {
  soft: { chance: 0.7, mul: 0.85, offend: 0.2 },
  hard: { chance: 0.35, mul: 0.65, offend: 0.5 },
};

export const SOURCES: SourceId[] = ['estate', 'scrap', 'listing', 'garage', 'inheritance'];

export const UPGRADE_COSTS: Record<UpgradeId, number[]> = {
  stall: [1500, 4000, 9000],
  lupa: [800, 2500, 6000],
  permit: [1200],
  workshop: [900, 3000],
};
export const UPGRADES: UpgradeId[] = ['stall', 'lupa', 'workshop', 'permit'];

export const maxStock = (s: GameState) => 7 + s.upg.stall * 3 + venue(s).stock;
export const maxLupa = (s: GameState) => 3 + s.upg.lupa * 2;
export const maxRepairs = (s: GameState) => 1 + s.upg.workshop;
export const rent = (s: GameState) => venue(s).rent + s.upg.stall * 80;
export const offersPerDay = (s: GameState) => 5 + s.upg.stall + venue(s).offers;
export const customersToday = (s: GameState): number => {
  let n = 4 + s.upg.stall * 2 + Math.floor(s.rep / 25) + s.buzz + venue(s).customers;
  if (s.today.weather === 'rain' && !venue(s).indoor) n = Math.round(n * RAIN_CUSTOMERS);
  if (s.today.holiday) n += HOLIDAY_CUSTOMERS;
  return Math.max(2, Math.min(22, n));
};

// ---------- günlük olaylar ----------
export const RAIN_CHANCE = 0.15;
/** Yağmurda müşteri sayısı bu oranla çarpılır */
export const RAIN_CUSTOMERS = 0.6;
export const HOLIDAY_CHANCE = 0.06;
export const HOLIDAY_CUSTOMERS = 3;
/** Bayramda müşteriler daha cömert */
export const HOLIDAY_PRICE = 1.15;
/** Moda yoksa her sabah yeni moda başlama şansı, kaç gün sürdüğü, fiyat etkisi ve sabah tekliflerinde sıklık */
export const TREND_CHANCE = 0.2;
export const TREND_DAYS = 3;
export const TREND_PRICE = 1.4;
export const TREND_OFFER_WEIGHT = 2.5;

// ---------- tanıdıklar ----------
export const FRIEND_MAX = 5;
/** Her dostluk seviyesi tanıdığın ödeyebileceği fiyatı bu kadar artırır */
export const FRIEND_PRICE_STEP = 0.06;
/** Dostluk bu seviyedeyse bir kalp fazla sabreder */
export const FRIEND_PATIENT_AT = 3;
export const NERMIN_GIFT_REP = 10;
export const EGE_GIFT_BUZZ = 4;

// ---------- depo müzayedesi ----------
/** Müzayede şu günden itibaren, her sabah bu şansla çıkar */
export const AUCTION_FROM_DAY = 3;
export const AUCTION_CHANCE = 0.3;
export const AUCTION_LOTS = { small: 3, medium: 5, large: 7 } as const;
export const AUCTION_SIZE_WEIGHT = { small: 50, medium: 35, large: 15 } as const;
/** Açılış teklifi ve artış adımı: depodaki malların (sıradan gözle) toplam değerinin oranı */
export const AUCTION_OPEN = 0.12;
export const AUCTION_STEP = 0.05;
/** Rakip toplam değerin bu aralığında bir yere kadar çıkar (gizli) */
export const AUCTION_RIVAL: [number, number] = [0.45, 0.85];
/** Rakibin iki adım birden artırıp gerilim yaratma şansı */
export const AUCTION_JUMP = 0.25;

// ---------- atölye ve tozlanma ----------
/** Tamir ücreti: müşterinin gözündeki değer artışının bu oranı (en az 15₺) */
export const REPAIR_FEE = 0.4;
/** Kırık malın tamiri bu şansla tutmaz (ücret gider, mal aynı kalır) */
export const REPAIR_FAIL = 0.25;
/** Temizlik ücreti: müşterinin gözündeki değerin bu oranı (en az 10₺) */
export const CLEAN_FEE = 0.05;
/** Stokta bu günden uzun bekleyen mal tozlanır: her gün bu kadar değer kaybeder, en fazla bu sınıra kadar */
export const DUST_FROM = 3;
export const DUST_STEP = 0.06;
export const DUST_MIN = 0.6;
/** Sıradan müşterinin gözünde tozun etkisi (1 = temiz) */
export const dustMul = (lot: Lot) => Math.max(DUST_MIN, 1 - Math.max(0, lot.age - DUST_FROM) * DUST_STEP);

// ---------- müşteriyle pazarlık ----------
/** Ödeyebileceğinin üstünde fiyat söylenirse müşteri bu şansla hemen kızıp gider: (oran − 1) × RATE, en fazla MAX */
export const WALK_RATE = 0.9;
export const WALK_MAX = 0.6;
/** Ödeyebileceğinin bu oranının üstünde satış "kazık": itibar düşer */
export const GREEDY_PRICE = 0.95;
export const GREEDY_REP = 1;
/** Bir günde her bu kadar adil satış yarın bir ek müşteri getirir (ağızdan ağıza) */
export const WORD_OF_MOUTH = 3;

/** Fenomen memnun kalınca: yarın ek müşteri ve itibar */
export const INFLUENCER_BUZZ = 3;
export const INFLUENCER_REP = 6;
/** Adil satış: müşterinin ödeyebileceğinin en fazla bu oranı. İtibar ve dostluk bununla artar */
export const FAIR_PRICE = 0.85;
export const SALE_REP = 1;
/** Kızıp giden müşteri itibarı bu kadar düşürür (fenomen daha çok) */
export const ANGRY_REP = 2;
/** Dürüstlük (replikayı söylemek) itibarı */
export const HONEST_REP = 3;

/**
 * Sıkışınca (parasız, malsız): tezgahta bir dost borç verir, borç her akşam cironun bir kısmıyla ödenir.
 * Dükkan ve üstünde mekan devredilir: bir basamak inilir, bedelin bir kısmı geri gelir.
 * İlk yardım bedava, sonrakiler itibar götürür.
 */
export const BAILOUT_MIN = 800;
export const DEBT_PAY = 0.25;
export const BAILOUT_REP = 5;
export const DOWNGRADE_REFUND = 0.5;
/** Taşınınca kasada yeni mekanın bu kadar günlük kirası kalmalı */
export const MOVE_RESERVE_DAYS = 7;
export const moveReserve = (v: Venue) => v.rent * MOVE_RESERVE_DAYS;

export const FINE_CHANCE = 0.18;
export const FINE = 300;
/** İtibar bu değerin altındaysa her gün biraz düzelir */
export const LOW_REP = 35;
export const RECOVER_REP = 4;
/** Replika şikayeti: geri gelme şansı ve itibar cezası (bilerek sattıysan daha ağır) */
export const COMPLAINT_CHANCE = 0.5;
export const COMPLAINT_REP = { knew: 8, unknowing: 6 };

/** 5'e yuvarlar, en az 5 */
export const r5 = (x: number) => Math.max(5, Math.round(x / 5) * 5);
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** İncelenmemiş eşya için gösterilen piyasa aralığı (hazine hariç olası bütün değerler). */
export function marketRange(value: number): [number, number] {
  return [r5(value * BASE_SPREAD[0] * COND_MUL[0]), r5(value * BASE_SPREAD[1] * COND_MUL[3])];
}
