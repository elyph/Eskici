import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { formatMoney } from '@/game/format';
import type { Line, Lot, Who } from '@/game/types';
import type { Language } from './index';

/**
 * Dizi olarak çevrilmiş metinlerden birini seçer. v oyunda saklanan rastgele sayıdır;
 * dizinin uzunluğuyla mod alındığı için diller farklı sayıda varyant tutabilir.
 */
export function pickText(t: TFunction, key: string, v: number, vars: Record<string, string> = {}): string {
  const raw = t(key, { returnObjects: true }) as unknown;
  const list = Array.isArray(raw) ? (raw as string[]) : [String(raw)];
  return list[v % list.length].replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '');
}

/** Ekranlar için kısa yol: t, dil, para biçimi ve oyun metinleri. */
export function useGameText() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Language;
  const money = (n: number) => formatMoney(n, lang);
  const who = (w: Who) => (w.regular ? t(`regulars.${w.regular}.name`) : pickText(t, `customers.${w.type}.names`, w.name));
  /** Müşterinin repliği; teklif fiyatı {{price}} yerine yazılır. */
  const line = (w: Who, l: Line, price: number) => {
    // tanıdığın ilk repliği hikayesinden: dostluk arttıkça hikaye ilerler
    if (w.regular && l.story !== undefined) return pickText(t, `regulars.${w.regular}.story`, l.story, { price: money(price) });
    const own = `talk.${w.type}.${l.mood}`;
    const key = i18n.exists(own) ? own : `talk.any.${l.mood}`;
    const text = pickText(t, key, l.v, { price: money(price) });
    return l.shout ? `${t('sell.shout', { price: money(l.shout) })} ${text}` : text;
  };
  /** Satıcının repliği */
  const quote = (lot: Lot) =>
    lot.quote === 'intro'
      ? pickText(t, `sources.${lot.source}.lines`, lot.v)
      : pickText(t, `sources.${lot.quote}`, lot.v, { price: money(lot.ask) });
  return { t, lang, money, who, line, quote };
}
