import {
  BASE_SPREAD,
  COND_MUL,
  COND_WEIGHT,
  CONDITIONS,
  GEM,
  GEM_PERCEIVED_MUL,
  r5,
  RARITY_WEIGHT,
  venue,
  REPLICA_CHANCE,
  REPLICA_MUL,
  SOURCE_ASK,
  SOURCES,
} from './balance';
import { checkGoals } from './goals';
import { type ItemDef, itemAvailable, ITEMS } from './items';
import { createRng, type Rng } from './rng';
import type { Condition, Fail, GameState, Line, LineMood, Lot, Outcome, SourceId } from './types';

// Motor dosyalarının ortak yardımcıları: rastgele seçim, durum kopyalama ve eşya üretimi.

const VARIANT = 1000;

export const pick = <T>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng.next() * arr.length)];

export function weighted<T>(rng: Rng, items: readonly T[], weight: (t: T) => number): T {
  const total = items.reduce((a, t) => a + weight(t), 0);
  let r = rng.next() * total;
  for (const t of items) {
    r -= weight(t);
    if (r < 0) return t;
  }
  return items[items.length - 1];
}

/** Metin seçimi için rastgele sayı (dile göre dizi uzunluğuyla mod alınır) */
export const variant = (rng: Rng) => Math.floor(rng.next() * VARIANT);

export const line = (rng: Rng, mood: LineMood, extra: Omit<Line, 'mood' | 'v'> = {}): Line => {
  const l: Line = { mood, v: variant(rng) };
  if (extra.shout) l.shout = extra.shout;
  if (extra.story !== undefined) l.story = extra.story;
  return l;
};

/** Durumu kopyalayıp rastgele üreteçle değiştirir; tohum sonuca yazılır. */
export function step(state: GameState, fn: (s: GameState, rng: Rng) => Fail | void): Outcome {
  const s: GameState = JSON.parse(JSON.stringify(state));
  const rng = createRng(s.rng);
  const fail = fn(s, rng);
  if (fail) return { ok: false, reason: fail };
  checkGoals(s);
  s.rng = rng.seed;
  return { ok: true, state: s };
}

export type LotOptions = {
  /** Eşya seçme ağırlığı (varsayılan: nadirliğe göre) */
  weight?: (d: ItemDef) => number;
  /** Hazine olsun (eşyanın hazine şansı varsa) */
  gem?: boolean;
  source?: SourceId;
  /** Satıcının istediği fiyat oranı (varsayılan: kaynağa göre) */
  askRange?: [number, number];
  /** Albüme yaz (müzayede deposundaki mallar görülene kadar yazılmaz) */
  discover?: boolean;
};

export function makeLot(s: GameState, rng: Rng, o: LotOptions = {}): Lot {
  // mekana özel eşyalar ancak o mekana taşınınca çıkar
  const w = o.weight ?? ((d: ItemDef) => RARITY_WEIGHT[d.rarity]);
  const def = weighted(rng, ITEMS, (d) => (itemAvailable(d, s.tier) ? w(d) : 0));
  const cond = weighted(rng, CONDITIONS, (c) => COND_WEIGHT[c]) as Condition;
  const fake = !o.gem && def.rarity === 'suspect' && rng.next() < REPLICA_CHANCE;
  const g = GEM[def.rarity];
  const gem = !fake && !!g && (o.gem || rng.next() < g.chance);
  // büyük mekanda daha zengin evlerden, daha değerli mallar gelir
  const mul = venue(s).valueMul;
  const base = def.value * mul * rng.range(BASE_SPREAD[0], BASE_SPREAD[1]) * COND_MUL[cond];
  const value = r5(base * (fake ? REPLICA_MUL : 1) * (gem && g ? rng.range(g.mul[0], g.mul[1]) : 1));
  const perceived = r5(base * (gem ? GEM_PERCEIVED_MUL : 1));
  const source = o.source ?? pick(rng, SOURCES);
  const [lo, hi] = o.askRange ?? SOURCE_ASK[source];
  const ask = r5(def.value * mul * rng.range(lo, hi));
  if (o.discover !== false) s.album[def.id] ??= { sold: 0, best: 0 };
  return {
    uid: ++s.uid,
    item: def.id,
    cond,
    fake,
    gem,
    value,
    perceived,
    ask,
    cost: 0,
    seen: false,
    source,
    quote: 'intro',
    v: variant(rng),
    mul,
    age: 0,
  };
}
