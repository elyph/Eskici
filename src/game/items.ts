import type { SpriteId } from '@/pixel/sprites';

export type Category = 'watch' | 'music' | 'home' | 'toy';
/**
 * Albümdeki etiket ve üretim davranışı:
 * common: düz mal. rare: koleksiyoncu ilgilenir, küçük hazine şansı.
 * treasure: değersiz görünür, inceleyince büyük hazine çıkabilir. surprise: içinden bir şey çıkabilir.
 * suspect: replika çıkabilir.
 */
export type Rarity = 'common' | 'rare' | 'treasure' | 'suspect' | 'surprise';

export type ItemDef = {
  id: SpriteId;
  category: Category;
  rarity: Rarity;
  /** "İyi" durumdaki ortalama piyasa değeri (₺). Durum, replika ve hazine bunu çarpar. */
  value: number;
  /** Sadece bu mekan basamağından itibaren çıkar (yoksa her yerde) */
  tier?: number;
};

export const CATEGORIES: Category[] = ['watch', 'music', 'home', 'toy'];

export const ITEMS: ItemDef[] = [
  { id: 'saat', category: 'watch', rarity: 'treasure', value: 400 },
  { id: 'cepsaati', category: 'watch', rarity: 'treasure', value: 1200 },
  { id: 'guguklu', category: 'watch', rarity: 'rare', value: 900 },
  { id: 'tespih', category: 'watch', rarity: 'suspect', value: 600 },
  { id: 'gozluk', category: 'watch', rarity: 'common', value: 250 },
  { id: 'nazar', category: 'watch', rarity: 'common', value: 60 },
  { id: 'mucevher', category: 'watch', rarity: 'surprise', value: 400 },

  { id: 'gramofon', category: 'music', rarity: 'rare', value: 1300 },
  { id: 'plak', category: 'music', rarity: 'common', value: 140 },
  { id: 'radyo', category: 'music', rarity: 'common', value: 450 },
  { id: 'kaset', category: 'music', rarity: 'common', value: 50 },
  { id: 'telefon', category: 'music', rarity: 'common', value: 350 },
  { id: 'kamera', category: 'music', rarity: 'rare', value: 900 },
  { id: 'konsol', category: 'music', rarity: 'rare', value: 900 },
  { id: 'durbun', category: 'music', rarity: 'common', value: 500 },

  { id: 'vazo', category: 'home', rarity: 'suspect', value: 700 },
  { id: 'semaver', category: 'home', rarity: 'rare', value: 1500 },
  { id: 'ayna', category: 'home', rarity: 'suspect', value: 900 },
  { id: 'lamba', category: 'home', rarity: 'common', value: 220 },
  { id: 'samdan', category: 'home', rarity: 'common', value: 350 },
  { id: 'cezve', category: 'home', rarity: 'common', value: 220 },
  { id: 'caydanlik', category: 'home', rarity: 'common', value: 200 },
  { id: 'cay', category: 'home', rarity: 'common', value: 40 },
  { id: 'utu', category: 'home', rarity: 'common', value: 250 },
  { id: 'zil', category: 'home', rarity: 'common', value: 180 },
  { id: 'sepet', category: 'home', rarity: 'common', value: 120 },
  { id: 'saksi', category: 'home', rarity: 'common', value: 60 },

  { id: 'araba', category: 'toy', rarity: 'rare', value: 300 },
  { id: 'robot', category: 'toy', rarity: 'rare', value: 400 },
  { id: 'tavla', category: 'toy', rarity: 'suspect', value: 1100 },
  { id: 'kitap', category: 'toy', rarity: 'treasure', value: 150 },
  { id: 'daktilo', category: 'toy', rarity: 'common', value: 800 },
  { id: 'pipo', category: 'toy', rarity: 'common', value: 260 },

  // büyüdükçe açılanlar: dükkan
  { id: 'kilim', category: 'home', rarity: 'suspect', value: 1000, tier: 1 },
  { id: 'pikap', category: 'music', rarity: 'rare', value: 1100, tier: 1 },
  // antika mağazası
  { id: 'pusula', category: 'watch', rarity: 'treasure', value: 700, tier: 2 },
  { id: 'tablo', category: 'home', rarity: 'suspect', value: 1600, tier: 2 },
  // müzayede evi
  { id: 'madalya', category: 'watch', rarity: 'treasure', value: 900, tier: 3 },
  { id: 'heykel', category: 'toy', rarity: 'suspect', value: 2200, tier: 3 },
];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

export function itemDef(id: SpriteId): ItemDef {
  const d = BY_ID.get(id);
  if (!d) throw new Error(`bilinmeyen eşya: ${id}`);
  return d;
}

/** Koleksiyoncunun ilgilendiği (antika sayılan) eşyalar. */
/** Bu mekanda çıkabilir mi */
export const itemAvailable = (d: ItemDef, tier: number) => (d.tier ?? 0) <= tier;

/** Koleksiyoncunun ilgilendiği (antika sayılan) eşyalar. */
export const isCollectible = (d: ItemDef) => d.rarity !== 'common';
