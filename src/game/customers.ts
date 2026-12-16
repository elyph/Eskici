import type { Category } from './items';

export type CustomerType = 'aunt' | 'student' | 'dealer' | 'tourist' | 'collector' | 'influencer' | 'decorator' | 'curator';
export type Level = 'low' | 'mid' | 'high';

export type CustomerDef = {
  id: CustomerType;
  /** Albümde gösterilen kaba seviyeler (PLAN.md 3.2) */
  budget: Level;
  patience: Level;
  /** Gelme sıklığı (ağırlık) */
  weight: number;
  /** Algıladığı değerin kaç katına kadar öder */
  priceMul: number;
  /** İlk teklifi, ödeyebileceği en yüksek fiyatın bu oranı civarında */
  openRatio: number;
  /** Sabır (kalp sayısı) */
  hearts: number;
  /** Malın gerçek değerini bilir: replikayı ve hazineyi anlar */
  expert?: boolean;
  /** Memnun kalırsa ertesi gün kalabalık getirir, kızarsa itibarı düşürür */
  influencer?: boolean;
  /** Sadece bu mekan basamağından itibaren gelir */
  tier?: number;
  /** Bu kategorilerden bir şey arar (tezgahta varsa onu seçer) */
  likes?: Category[];
};

/** Sayılar HTML prototipinden (prototip/index.html) aynen alındı. */
export const CUSTOMERS: CustomerDef[] = [
  { id: 'aunt', budget: 'mid', patience: 'high', weight: 24, priceMul: 0.9, openRatio: 0.42, hearts: 4 },
  { id: 'student', budget: 'low', patience: 'low', weight: 20, priceMul: 0.7, openRatio: 0.55, hearts: 2 },
  { id: 'dealer', budget: 'low', patience: 'high', weight: 15, priceMul: 0.72, openRatio: 0.38, hearts: 4 },
  { id: 'tourist', budget: 'high', patience: 'low', weight: 12, priceMul: 1.6, openRatio: 0.78, hearts: 2 },
  { id: 'collector', budget: 'high', patience: 'mid', weight: 15, priceMul: 1.3, openRatio: 0.62, hearts: 3, expert: true },
  { id: 'influencer', budget: 'mid', patience: 'low', weight: 7, priceMul: 1.1, openRatio: 0.6, hearts: 2, influencer: true },
  // büyüdükçe gelenler
  { id: 'decorator', budget: 'high', patience: 'mid', weight: 12, priceMul: 1.4, openRatio: 0.6, hearts: 3, tier: 1, likes: ['home'] },
  { id: 'curator', budget: 'high', patience: 'low', weight: 8, priceMul: 1.6, openRatio: 0.65, hearts: 2, expert: true, tier: 2 },
];

/** Bu mekana gelebilir mi */
export const customerAvailable = (d: CustomerDef, tier: number) => (d.tier ?? 0) <= tier;

export function customerDef(id: CustomerType): CustomerDef {
  const d = CUSTOMERS.find((c) => c.id === id);
  if (!d) throw new Error(`bilinmeyen müşteri: ${id}`);
  return d;
}
