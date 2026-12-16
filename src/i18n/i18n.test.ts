import { describe, expect, it } from '@jest/globals';

import { CUSTOMERS } from '@/game/customers';
import { CATEGORIES, ITEMS } from '@/game/items';
import en from './en.json';
import tr from './tr.json';
import { pickText } from './text';

// diziler (replik varyantları) yaprak sayılır: diller farklı sayıda varyant tutabilir
type Tree = { [k: string]: string | string[] | Tree };

function keys(o: Tree, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' || Array.isArray(v) ? [prefix + k] : keys(v, `${prefix}${k}.`)));
}

function get(o: Tree, path: string): unknown {
  return path.split('.').reduce<unknown>((n, k) => (n && typeof n === 'object' ? (n as Tree)[k] : undefined), o);
}

describe('çeviriler', () => {
  it('Türkçe ve İngilizce aynı anahtarlara sahip', () => {
    expect(keys(en as Tree).sort()).toEqual(keys(tr as Tree).sort());
  });

  it.each([
    ['tr', tr],
    ['en', en],
  ])('%s: her eşyanın, kategorinin ve müşterinin metni var', (_l, lang) => {
    for (const i of ITEMS) expect(typeof get(lang as Tree, `items.${i.id}`)).toBe('string');
    for (const c of CATEGORIES) expect(typeof get(lang as Tree, `categories.${c}`)).toBe('string');
    for (const c of CUSTOMERS) {
      expect(typeof get(lang as Tree, `customers.${c.id}.name`)).toBe('string');
      expect(typeof get(lang as Tree, `customers.${c.id}.line`)).toBe('string');
    }
  });
});

describe('oyun metinleri', () => {
  const MOODS = ['open', 'up', 'mad', 'ok'] as const;
  it.each([
    ['tr', tr],
    ['en', en],
  ])('%s: her müşterinin adları ve her ruh hali için replikleri var', (_l, lang) => {
    for (const c of CUSTOMERS) {
      expect((get(lang as Tree, `customers.${c.id}.names`) as string[]).length).toBeGreaterThan(0);
      for (const m of MOODS) {
        const lines = get(lang as Tree, `talk.${c.id}.${m}`) as string[];
        expect(lines.length).toBeGreaterThan(0);
        // teklif ve pazarlık repliklerinde fiyat geçmeli
        if (m === 'open' || m === 'up') for (const l of lines) expect(l).toContain('{{price}}');
      }
    }
    for (const c of CUSTOMERS.filter((x) => x.expert))
      for (const m of ['replica', 'gem']) expect(get(lang as Tree, `talk.${c.id}.${m}`)).toBeDefined();
  });

  it('pickText diziden v ile seçer ve değişkenleri yerleştirir', () => {
    const t = ((key: string) => (key === 'a' ? ['x {{price}}', 'y {{price}}'] : 'tek')) as never;
    expect(pickText(t, 'a', 3, { price: '5₺' })).toBe('y 5₺');
    expect(pickText(t, 'b', 7)).toBe('tek');
  });
});
