/** Tohumlu rastgele sayı üreteci (mulberry32). Durumu tek bir sayıdır, oyun kaydında saklanır. */
export type Rng = {
  /** [0, 1) */
  next(): number;
  /** [min, max) */
  range(min: number, max: number): number;
  readonly seed: number;
};

export function createRng(seed: number): Rng {
  let t = seed >>> 0;
  const next = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    get seed() {
      return t;
    },
  };
}

/** Bir sayıyı karıştırıp tamsayıya çevirir (trend seçimi gibi durumsuz rastgelelik için). */
export function hash32(n: number): number {
  let x = n >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}
