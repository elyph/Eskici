import { describe, expect, it } from '@jest/globals';

import { CUSTOMERS } from '@/game/customers';
import { ITEMS } from '@/game/items';
import { rowsToRects, spriteSize } from './canvas';
import { conditionRects } from './condition';
import { P } from './palette';
import { BODY_SIZE, drawBody, drawFace, EXPRESSIONS, FACE_SIZE } from './people';
import { drawStall, SCENE_SIZE } from './scene';
import { SPRITES, type SpriteId } from './sprites';

const inside = (r: { x: number; y: number; w: number; h: number }, W: number, H: number) =>
  r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H;

describe('sprite haritaları', () => {
  it.each(Object.keys(SPRITES) as SpriteId[])('%s: yalnızca palet harfleri ve en fazla 16x18', (id) => {
    const rows = SPRITES[id];
    for (const row of rows) for (const ch of row) expect(ch === '.' || ch in P).toBe(true);
    const { w, h } = spriteSize(rows);
    expect(w).toBeLessThanOrEqual(16);
    expect(h).toBeLessThanOrEqual(18);
  });

  it('yan yana aynı renkler tek dikdörtgene birleşir', () => {
    expect(rowsToRects(['kkk.UU'])).toEqual([
      { x: 0, y: 0, w: 3, h: 1, c: P.k },
      { x: 4, y: 0, w: 2, h: 1, c: P.U },
    ]);
  });

  it('her eşyanın bir sprite\'ı var ve sprite\'sız eşya yok', () => {
    expect(ITEMS.map((i) => i.id).sort()).toEqual(Object.keys(SPRITES).sort());
  });
});

/** Kenardan taşan kontur kırpılır, sorun değil. Tamamen dışarıda kalan parça ise hatadır. */
const touches = (r: { x: number; y: number; w: number; h: number }, W: number, H: number) =>
  r.x < W && r.y < H && r.x + r.w > 0 && r.y + r.h > 0;

describe('müşteri çizimleri', () => {
  it.each(CUSTOMERS.map((c) => c.id))('%s: boydan ve yüz çizimleri çerçevenin içinde', (id) => {
    for (const r of drawBody(id)) expect(inside(r, BODY_SIZE.w, BODY_SIZE.h)).toBe(true);
    for (const e of EXPRESSIONS) for (const r of drawFace(id, e)) expect(touches(r, FACE_SIZE.w, FACE_SIZE.h)).toBe(true);
  });

  it('üç ifade birbirinden farklı', () => {
    const [a, b, c] = EXPRESSIONS.map((e) => JSON.stringify(drawFace('aunt', e)));
    expect(new Set([a, b, c]).size).toBe(3);
  });
});

describe('tezgah sahnesi', () => {
  it('eşyalar ve müşteri sahnenin içinde kalır', () => {
    const rects = drawStall({ items: ITEMS.slice(0, 7).map((i) => i.id), customer: 'collector', glintSlot: 0 });
    // sahne kenarından taşan tek şey parke taşı deseni olabilir (sol kenardan -4)
    const outside = rects.filter((r) => !inside(r, SCENE_SIZE.w + 8, SCENE_SIZE.h) && r.x >= 0);
    expect(outside).toEqual([]);
  });
});

describe('durum katmanları', () => {
  const LAYERS = ['dusty', 0, 1, 2, 3] as const;

  it.each(Object.keys(SPRITES) as SpriteId[])('%s: katmanlar sprite çerçevesinin içinde', (id) => {
    const { w, h } = spriteSize(SPRITES[id]);
    for (const l of LAYERS) for (const r of conditionRects(SPRITES[id], l, 42)) expect(inside(r, w, h)).toBe(true);
  });

  it('iyi durum temiz, diğerleri görünür ve birbirinden farklı', () => {
    const rows = SPRITES.saat;
    expect(conditionRects(rows, 2, 1)).toEqual([]);
    const sigs = (['dusty', 0, 1, 3] as const).map((l) => JSON.stringify(conditionRects(rows, l, 1)));
    for (const s of sigs) expect(s).not.toBe('[]');
    expect(new Set(sigs).size).toBe(4);
  });

  it('aynı seed aynı deseni verir, farklı seed farklı toz', () => {
    expect(conditionRects(SPRITES.vazo, 'dusty', 5)).toEqual(conditionRects(SPRITES.vazo, 'dusty', 5));
    expect(conditionRects(SPRITES.vazo, 'dusty', 5)).not.toEqual(conditionRects(SPRITES.vazo, 'dusty', 6));
  });

  it('kırık eşyada çatlak var (koyu piksel), kusursuzda pırıltı (beyaz)', () => {
    expect(conditionRects(SPRITES.vazo, 0, 3).some((r) => r.c === P.k)).toBe(true);
    expect(conditionRects(SPRITES.vazo, 3, 3).some((r) => r.c === '#ffffff')).toBe(true);
  });

  it('sahne katmanlı eşyaları ve yürüyen müşteriyi çizer', () => {
    const plain = drawStall({ items: ['vazo'] });
    const dusty = drawStall({ items: [{ id: 'vazo', layer: 'dusty', seed: 1 }] });
    expect(dusty.length).toBeGreaterThan(plain.length);
    const here = drawStall({ items: [], customer: 'aunt' });
    const walking = drawStall({ items: [], customer: 'aunt', customerDx: 20 });
    expect(Math.max(...walking.map((r) => r.x + r.w))).toBeGreaterThan(Math.max(...here.map((r) => r.x + r.w)));
  });
});
