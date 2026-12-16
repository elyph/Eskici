import type { Language } from '@/i18n';

const UNITS: Record<Language, [number, string][]> = {
  tr: [
    [1e9, 'Mr'],
    [1e6, 'M'],
    [1e3, 'B'],
  ],
  en: [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ],
};

const DECIMAL: Record<Language, string> = { tr: ',', en: '.' };
const THOUSANDS: Record<Language, string> = { tr: '.', en: ',' };

/** Takipçi gibi büyük sayıları kısaltır: 12400 → "12,4B" (tr) / "12.4K" (en). */
export function formatCompact(n: number, lang: Language): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  for (const [size, unit] of UNITS[lang]) {
    if (abs >= size) {
      // 100 ve üstünde ondalık gösterme (123B), altında bir ondalık (12,4B). Hep aşağı yuvarla.
      const tenths = Math.floor((abs * 10) / size);
      const text = tenths >= 1000 ? String(Math.floor(tenths / 10)) : String(tenths / 10);
      return sign + text.replace('.', DECIMAL[lang]) + unit;
    }
  }
  return sign + String(Math.floor(abs));
}

/** Değişimleri işaretli yazar: +12, −1,5B (eksi için gerçek eksi işareti). Sıfır "0" kalır. */
export function formatDelta(n: number, lang: Language, compact = true): string {
  const body = compact ? formatCompact(Math.abs(n), lang) : formatNumber(Math.abs(n), lang);
  if (n > 0) return '+' + body;
  if (n < 0) return '−' + body;
  return body;
}

/** Para gibi tam sayıları binlik ayraçla yazar: 3450 → "3.450" (tr) / "3,450" (en). */
export function formatNumber(n: number, lang: Language): string {
  const sign = n < 0 ? '-' : '';
  const digits = String(Math.floor(Math.abs(n)));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS[lang]);
}

/** Para: 3450 → "3.450₺"; eksi için gerçek eksi işareti. */
export function formatMoney(n: number, lang: Language): string {
  return (n < 0 ? '−' : '') + formatNumber(Math.abs(n), lang) + '₺';
}
