import { describe, expect, it } from '@jest/globals';

import { formatCompact, formatDelta, formatNumber } from './format';

describe('formatCompact', () => {
  it('küçük sayıları olduğu gibi yazar', () => {
    expect(formatCompact(0, 'tr')).toBe('0');
    expect(formatCompact(999, 'en')).toBe('999');
  });

  it('binleri dile göre kısaltır', () => {
    expect(formatCompact(12400, 'tr')).toBe('12,4B');
    expect(formatCompact(12400, 'en')).toBe('12.4K');
    expect(formatCompact(1000, 'tr')).toBe('1B');
  });

  it('yukarı yuvarlamaz (999.999 takipçi 1M görünmez)', () => {
    expect(formatCompact(999_999, 'en')).toBe('999K');
    expect(formatCompact(1_049_000, 'tr')).toBe('1M');
  });

  it('milyonları ve milyarları kısaltır', () => {
    expect(formatCompact(2_500_000, 'tr')).toBe('2,5M');
    expect(formatCompact(3_200_000_000, 'en')).toBe('3.2B');
    expect(formatCompact(3_200_000_000, 'tr')).toBe('3,2Mr');
  });

  it('negatif değişimleri işaretiyle yazar', () => {
    expect(formatCompact(-1500, 'en')).toBe('-1.5K');
  });
});

describe('formatDelta', () => {
  it('işaret ekler', () => {
    expect(formatDelta(12, 'tr')).toBe('+12');
    expect(formatDelta(-1500, 'tr')).toBe('−1,5B');
    expect(formatDelta(-250, 'en', false)).toBe('−250');
    expect(formatDelta(0, 'en')).toBe('0');
  });
});

describe('formatNumber', () => {
  it('binlik ayraç ekler', () => {
    expect(formatNumber(3450, 'tr')).toBe('3.450');
    expect(formatNumber(3450, 'en')).toBe('3,450');
    expect(formatNumber(1234567, 'tr')).toBe('1.234.567');
    expect(formatNumber(12, 'tr')).toBe('12');
    expect(formatNumber(-2500, 'en')).toBe('-2,500');
  });
});
