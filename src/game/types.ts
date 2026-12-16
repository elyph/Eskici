import type { SpriteId } from '@/pixel/sprites';

import type { CustomerType } from './customers';
import type { Category } from './items';

/** 0 kırık, 1 yıpranmış, 2 iyi, 3 kusursuz */
export type Condition = 0 | 1 | 2 | 3;
export type SourceId = 'estate' | 'scrap' | 'listing' | 'garage' | 'inheritance';
export type UpgradeId = 'stall' | 'lupa' | 'permit' | 'workshop';
export type Phase = 'buy' | 'sell' | 'summary';

/** Elde ya da teklifte duran tek bir eşya. */
export type Lot = {
  uid: number;
  item: SpriteId;
  cond: Condition;
  fake: boolean;
  gem: boolean;
  /** Gerçek değer (uzman gözü) */
  value: number;
  /** Sıradan müşterinin algıladığı değer */
  perceived: number;
  /** Satıcının istediği fiyat */
  ask: number;
  /** Bizim ödediğimiz fiyat (stoktaysa) */
  cost: number;
  /** Lupayla incelendi mi */
  seen: boolean;
  source: SourceId;
  /** Satıcı repliği. 'haggleOk' / 'haggleNo' satıcıyla pazarlıktan sonra; 'offended' satıcı alındı, malı geri çekti. */
  quote: 'intro' | 'haggleOk' | 'haggleNo' | 'offended';
  /** Değer çarpanı (geldiği mekana göre): inceleme ücreti ve piyasa aralığı bununla hesaplanır */
  mul: number;
  /** Metin seçimi için rastgele sayı (dile göre dizi uzunluğuyla mod alınır) */
  v: number;
  /** Stokta kaç gündür bekliyor (tozlanma). Tamir ya da temizlik sıfırlar. */
  age: number;
};

/** Satıcıyla pazarlık: biraz ya da çok indirim istemek */
export type HaggleLevel = 'soft' | 'hard';
/** Atölye işi: kırık/yıpranmış mal onarılır, tozlanmış mal temizlenir */
export type WorkKind = 'repair' | 'clean';

/** Müşterinin o anki repliği. Metin dilden bağımsız: ekran bunu çevirir. */
export type LineMood = 'open' | 'up' | 'mad' | 'ok' | 'bye' | 'replica' | 'gem' | 'honest';
export type Line = {
  mood: LineMood;
  v: number;
  /** Çok yüksek fiyata şaşırdıysa o fiyat */
  shout?: number;
  /** Tanıdık müşterinin hikaye satırı (gelişindeki dostluk seviyesi) */
  story?: number;
};

/** Tanıdık (sadık) müşteriler: belli günlerde gelir, dostluk kurulur, hikayeleri ilerler. */
export type RegularId = 'cemil' | 'nermin' | 'ege';

export type Who = { type: CustomerType; name: number; regular?: RegularId };

export type Weather = 'sunny' | 'rain';
/** Günün havası: yağmurda müşteri az, bayramda çok ve cömert */
export type DayMood = { weather: Weather; holiday: boolean };
/** Moda olan kategori: o eşyalar daha pahalıya satılır ve sabah daha sık çıkar */
export type Trend = { category: Category; until: number };

export type AuctionTheme = 'antique' | 'household' | 'mixed';
export type AuctionSize = 'small' | 'medium' | 'large';
/** Depo müzayedesi: kapalı depoya körlemesine teklif. Sadece kapıdan görünen bir eşya bilinir. */
export type Auction = {
  theme: AuctionTheme;
  size: AuctionSize;
  /** Depodaki mallar (oyuncuya gösterilmez, kazanınca stoka geçer) */
  lots: Lot[];
  /** Kapı aralığından görünen eşyanın uid'i */
  peek: number;
  bid: number;
  step: number;
  leader: 'you' | 'rival';
  /** Rakibin çıkabileceği en yüksek teklif (gizli) */
  rivalMax: number;
  /** Rakip adı varyantı */
  rival: number;
  result: 'won' | 'lost' | null;
};

export type VisitEnd = { kind: 'sold'; price: number; profit: number } | { kind: 'left'; angry: boolean };

export type Visit = {
  who: Who;
  lot: number;
  /** Ödeyebileceği en yüksek fiyat (oyuncuya gösterilmez) */
  max: number;
  offer: number;
  hearts: number;
  heartsMax: number;
  last: number | null;
  told: boolean;
  line: Line;
  end: VisitEnd | null;
};

export type Sale = { item: SpriteId; cost: number; price: number; who: Who };

export type DayEvent =
  | { kind: 'rent'; amount: number }
  | { kind: 'recover'; rep: number }
  | { kind: 'fine'; amount: number }
  | { kind: 'refund'; who: Who; item: SpriteId; amount: number; rep: number }
  | { kind: 'viral'; who: Who; rep: number }
  | { kind: 'shamed'; who: Who; rep: number }
  | { kind: 'goal' }
  | { kind: 'ready'; tier: number }
  | { kind: 'friend'; regular: RegularId; level: number }
  | { kind: 'gift'; regular: RegularId }
  | { kind: 'lead' }
  /** Bugün 3+ adil satış: yarın ağızdan ağıza ek müşteri */
  | { kind: 'word'; extra: number }
  /** Bugün kazık satış: itibar düştü */
  | { kind: 'greedy'; count: number; rep: number }
  /** Dost borcunun bir kısmı ciro üzerinden ödendi */
  | { kind: 'debt'; amount: number; left: number };

/** Albüm kaydı: oyuncunun kendi gördüğü ve yaşadığı bilgiler (spoiler yok). */
export type AlbumEntry = {
  /** Kaç kez sattın */
  sold: number;
  /** En yüksek satış fiyatın */
  best: number;
  /** Bu eşyadan hazine çıkardın mı */
  gem?: boolean;
  /** Bu eşyanın replikasına denk geldin mi */
  fake?: boolean;
};

export type Complaint = { who: Who; item: SpriteId; price: number; knew: boolean };

export type GameState = {
  version: 6;
  rng: number;
  uid: number;
  day: number;
  money: number;
  rep: number;
  lupa: number;
  upg: Record<UpgradeId, number>;
  offers: Lot[];
  stock: Lot[];
  phase: Phase;
  /** Bugün sırada bekleyen müşteri sayısı */
  queue: number;
  visit: Visit | null;
  sales: Sale[];
  events: DayEvent[];
  /** Fenomen etkisi: yarın gelecek ek müşteri */
  buzz: number;
  complaints: Complaint[];
  /** Mekan basamağı (balance.VENUES sırası) */
  tier: number;
  /** "Taşınmaya hazırsın" haberi bu basamak için verildi mi */
  readyTold: number;
  /** Tamamlanan hedefler */
  goals: GoalId[];
  stats: Stats;
  totalSold: number;
  /** Koleksiyoncuya satılan hazineler */
  gems: number;
  /** Albüm: teklifte ya da tezgahta gördüğün eşyalar */
  album: Partial<Record<SpriteId, AlbumEntry>>;
  /** Tanıştığın müşteri tipleri */
  met: CustomerType[];
  /** Bugünün havası */
  today: DayMood;
  trend: Trend | null;
  /** Tanıdıklarla dostluk (0–5) */
  friends: Partial<Record<RegularId, number>>;
  /** Hediyesini vermiş tanıdıklar (bir kez) */
  gifts: RegularId[];
  /** Cemil Bey'in ipucu: ertesi sabah bir hazine teklifi gelir */
  lead: boolean;
  /** Bugün uğrayacak tanıdık (tezgahın ilk müşterisi olur) */
  regularDue: RegularId | null;
  auction: Auction | null;
  /** Kaç kez yardım aldın (borç ya da devir) */
  bailouts: number;
  /** Ödenmemiş dost borcu: her akşam cironun bir kısmıyla ödenir */
  debt: number;
  /** Bugünkü kalan atölye hakkı */
  repairs: number;
  /** Bugünkü adil ve kazık satış sayıları */
  fair: number;
  greedy: number;
};

export type GoalId =
  | 'firstSale'
  | 'firstGem'
  | 'sales25'
  | 'replicas3'
  | 'bigDay'
  | 'auctionWin'
  | 'bestFriend'
  | 'collectorGem'
  | 'album20'
  | 'rep80'
  | 'firstRepair'
  | 'deals5'
  | 'fairDay'
  | 'movedShop'
  | 'repairs10';

/** Hedefler için sayaçlar */
export type Stats = {
  gemsFound: number;
  replicasFound: number;
  auctionsWon: number;
  bestDay: number;
  /** Tamir sayısı, satıcıdan alınan indirim sayısı, bir günde en çok adil satış */
  repairs: number;
  deals: number;
  bestFair: number;
};

/** İşlem yapılamadıysa nedeni (ekranda kısa uyarı olur). */
export type Fail =
  | 'stockFull'
  | 'noMoney'
  | 'noStock'
  | 'noLupa'
  | 'noRepair'
  | 'maxed'
  | 'needRep'
  | 'needGems'
  | 'needReserve'
  | 'invalid';
export type Outcome = { ok: true; state: GameState } | { ok: false; reason: Fail };
