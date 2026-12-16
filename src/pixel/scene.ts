import type { CustomerType } from '@/game/customers';
import { Pen, spriteSize, type PxRect } from './canvas';
import { conditionRects, type Layer } from './condition';
import { P } from './palette';
import { drawBody } from './people';
import { SPRITES, type SpriteId } from './sprites';

export const SCENE_SIZE = { w: 200, h: 130 };

/** Tezgahın üstündeki 7 yer (sol kenar x). Eşyaların alt kenarı y=76'ya oturur. */
const SLOTS = [20, 38, 56, 74, 90, 108, 126];

/** Tezgahtaki eşya: düz sprite ya da durum katmanıyla (seed desen için) */
export type StallItem = SpriteId | { id: SpriteId; layer?: Layer; seed?: number };

type Options = {
  /** Tezgahtaki eşyalar (en fazla 7) */
  items: StallItem[];
  /** Tezgahın önündeki müşteri */
  customer?: CustomerType;
  /** Müşterinin yerinden kayması (yürüyerek gelme/gitme, zıplama) */
  customerDx?: number;
  customerDy?: number;
  /** Bu sıradaki eşyanın üstünde hazine parıltısı */
  glintSlot?: number;
  /** Yağmur: gri gökyüzü ve düşen damlalar. rainPhase damlaları kaydırır (animasyon) */
  rain?: boolean;
  rainPhase?: number;
  /** Bayram: tentenin üstünde bayrak dizisi */
  festive?: boolean;
  /** Mekan basamağı: 0 bitpazarı, 1 kapalı çarşı dükkanı, 2 antika mağazası, 3 müzayede evi */
  venue?: number;
};

/** Mekana göre tente renkleri [koyu, açık, koyu gölge, açık gölge, koyu parlak] ve tabela */
const AWNING: [string, string, string, string, string][] = [
  [P.R, P.c, P.r, P.C, '#e8675a'],
  ['#2e7d73', '#f3ead8', '#1f5d55', '#d9ccb2', '#4fa396'],
  ['#2c3e6b', '#e9c46a', '#1d2a4a', '#c99a2e', '#45598f'],
  ['#6b2340', '#e9c46a', '#4a1529', '#c99a2e', '#8c3558'],
];

/** Pazar tezgahı sahnesi (200x130). tasarim/piksel.html'deki sahneyle aynı. */
export function drawStall({
  items,
  customer,
  customerDx = 0,
  customerDy = 0,
  glintSlot,
  rain,
  rainPhase = 0,
  festive,
  venue = 0,
}: Options): PxRect[] {
  const pen = new Pen();
  const { r, ob } = pen;
  const indoor = venue > 0;
  // kapalı mekanda yağmur görünmez
  if (indoor) rain = false;
  // gökyüzü ve bulutlar (yağmurda gri ve kalın bulutlu)
  const [sky, skyTop, cloud] = rain ? ['#9fb2bd', '#8a9ea9', '#d3d9dc'] : ['#a9daef', '#93cfe8', '#ffffff'];
  r(0, 0, 200, 130, sky); r(0, 0, 200, 14, skyTop);
  for (let x = 0; x < 200; x += 2) r(x, 14, 1, 1, skyTop);
  r(150, 6, 18, 3, cloud); r(153, 4, 10, 2, cloud); r(30, 9, 14, 2, cloud); r(33, 7, 7, 2, cloud);
  if (rain) { r(70, 3, 40, 5, cloud); r(76, 1, 26, 2, cloud); r(0, 2, 22, 4, cloud); }
  if (indoor) {
    // kapalı çarşı: taş tonozlu tavan, kemerler ve tepe pencereleri
    r(0, 0, 200, 22, '#c9a477'); r(0, 0, 200, 3, '#a8834e');
    for (let cx = 20; cx < 200; cx += 40) {
      for (let dx = -19; dx <= 19; dx++) {
        const y = 21 - Math.round(Math.sqrt(Math.max(0, 361 - dx * dx)) * 0.85);
        r(cx + dx, y, 1, 1, '#8a6a42');
        if (Math.abs(dx) < 4) r(cx + dx, y + 1, 1, 1, '#f0dcae');
      }
      r(cx - 1, 4, 3, 3, '#fff1c4');
    }
    r(0, 21, 200, 1, '#8a6a42');
  }
  // arka binalar
  ob(1, 22, 56, 60, '#d9b99a'); ob(59, 14, 58, 68, '#b7c4c9'); ob(119, 26, 80, 56, '#e2c8a0');
  r(1, 22, 56, 2, '#b8977a'); r(59, 14, 58, 2, '#93a3a9'); r(119, 26, 80, 2, '#c6a87e');
  const win = (x: number, y: number, c: string) => {
    ob(x, y, 6, 8, c); r(x, y + 3, 6, 1, P.k); r(x + 2, y, 1, 8, P.k); r(x - 1, y + 8, 8, 1, '#8f7b66');
  };
  [8, 22, 38].forEach((x) => win(x, 30, '#5d7d8c'));
  [66, 80, 94, 106].forEach((x) => win(x, 22, '#4e6670'));
  [128, 144, 160, 178].forEach((x) => win(x, 34, '#5d7d8c'));
  r(66, 36, 48, 1, '#93a3a9'); ob(178, 50, 10, 30, P.W); r(186, 64, 1, 2, P.y);
  // parke taşı
  r(0, 100, 200, 30, '#c9a46b');
  for (let y = 101, row = 0; y < 130; y += 5, row++) {
    for (let x = row % 2 ? -4 : 0; x < 200; x += 8) { r(x, y, 6, 3, '#d6b47c'); r(x, y + 3, 6, 1, '#a8834e'); }
  }
  // direkler ve tente
  ob(18, 28, 3, 74, P.W); ob(153, 28, 3, 74, P.W);
  r(13, 27, 148, 1, P.k);
  for (let i = 0; i < 18; i++) {
    const sx = 14 + i * 8;
    const red = i % 2 === 0;
    const [dark, light, darkSh, lightSh, darkHi] = AWNING[Math.min(venue, AWNING.length - 1)];
    const c = red ? dark : light;
    r(sx, 28, 8, 12, c); r(sx, 28, 8, 1, red ? darkHi : '#ffffff'); r(sx, 38, 8, 2, red ? darkSh : lightSh);
    r(sx + 1, 40, 6, 1, c); r(sx + 2, 41, 4, 1, c); r(sx + 1, 41, 1, 1, P.k); r(sx + 6, 41, 1, 1, P.k); r(sx + 2, 42, 4, 1, P.k);
  }
  if (festive) {
    // bayrak dizisi: tentenin üstünde kırmızı-beyaz üçgenler
    r(14, 20, 146, 1, '#4a3a2e');
    for (let fx = 16, i = 0; fx < 156; fx += 7, i++) {
      const c = i % 2 ? '#ffffff' : P.R;
      r(fx, 21, 5, 1, c); r(fx + 1, 22, 3, 1, c); r(fx + 2, 23, 1, 1, c);
    }
  }
  if (venue > 0) {
    // tabela: mekan büyüdükçe genişler, altın kenarlı
    const sw = 30 + venue * 12;
    const sx0 = 86 - sw / 2;
    ob(sx0, 17, sw, 10, AWNING[venue][0]);
    r(sx0 + 1, 18, sw - 2, 1, AWNING[venue][1]);
    for (let i = 0; i < venue; i++) r(sx0 + sw / 2 - venue * 3 + i * 6 + 1, 21, 4, 3, AWNING[venue][1]);
  }
  // ampul dizisi
  for (let lx = 16; lx < 158; lx++) {
    const t = ((lx - 16) % 20) / 20;
    const ly = 44 + Math.round(Math.sin(t * Math.PI) * 2);
    r(lx, ly, 1, 1, '#4a3a2e');
    if ((lx - 16) % 10 === 5) { r(lx, ly + 1, 1, 2, P.y); r(lx, ly + 3, 1, 1, P.Y); }
  }
  // kuş kafesi
  r(141, 42, 1, 3, P.k); r(139, 45, 5, 1, P.G); r(137, 46, 9, 1, P.G);
  for (let cx = 137; cx <= 145; cx += 2) r(cx, 47, 1, 10, P.G);
  ob(140, 51, 3, 3, P.y); r(142, 51, 1, 1, P.k); r(143, 52, 1, 1, '#f08a24'); r(138, 53, 7, 1, P.g);
  ob(136, 57, 11, 1, P.g);
  // tezgah üstü ve kilim
  r(13, 75, 146, 1, P.k); r(14, 76, 144, 4, P.b); r(14, 76, 144, 1, P.B); r(14, 79, 144, 1, P.W);
  ob(15, 80, 142, 22, P.r); r(15, 82, 142, 1, P.c); r(15, 99, 142, 1, P.c);
  for (let kx = 22; kx < 157; kx += 14) {
    for (let dy = -5; dy <= 5; dy++) { const w = 5 - Math.abs(dy); r(kx - w, 90 + dy, 2 * w + 1, 1, P.y); }
    for (let dy = -2; dy <= 2; dy++) { const w = 2 - Math.abs(dy); r(kx - w, 90 + dy, 2 * w + 1, 1, P.u); }
    r(kx + 7, 89, 1, 3, P.c);
  }
  for (let fx = 15; fx < 157; fx += 2) r(fx, 102, 1, 2, P.c);
  // eşyalar
  items.slice(0, SLOTS.length).forEach((it, i) => {
    const { id, layer, seed = 0 } = typeof it === 'string' ? { id: it } : it;
    const rows = SPRITES[id];
    const { w, h } = spriteSize(rows);
    const x = SLOTS[i] + Math.floor((16 - w) / 2);
    pen.sprite(rows, x, 76 - h);
    if (layer !== undefined) for (const p of conditionRects(rows, layer, seed)) r(p.x + x, p.y + 76 - h, p.w, p.h, p.c);
    if (glintSlot === i) {
      const gx = x + w - 2;
      const gy = 76 - h + 2;
      r(gx, gy - 2, 1, 5, '#ffffff'); r(gx - 2, gy, 5, 1, '#ffffff'); r(gx, gy, 1, 1, P.Y);
    }
  });
  // kitap yığını
  ob(143, 73, 14, 3, P.T); r(143, 73, 14, 1, P.h); ob(144, 69, 12, 3, P.r); r(144, 69, 12, 1, P.R);
  ob(143, 65, 13, 3, P.u); r(143, 65, 13, 1, P.U);
  // plak kasası
  ob(5, 103, 6, 8, P.R); r(6, 104, 4, 3, P.c); ob(12, 104, 6, 7, P.U); r(13, 105, 1, 5, P.l);
  ob(17, 101, 5, 10, P.y); r(18, 103, 3, 3, P.x);
  ob(3, 110, 20, 13, P.B); r(3, 114, 20, 1, P.b); r(3, 118, 20, 1, P.b); r(3, 110, 20, 1, '#d09460'); r(6, 116, 6, 1, P.w);
  // uyuyan kedi
  r(116, 121, 17, 1, '#a8834e');
  ob(120, 117, 11, 4, '#e08a3a'); r(122, 117, 1, 4, '#b8641f'); r(125, 117, 1, 4, '#b8641f'); r(128, 117, 1, 4, '#b8641f');
  ob(130, 115, 5, 5, '#e08a3a'); r(130, 114, 1, 1, P.k); r(134, 114, 1, 1, P.k);
  r(131, 117, 1, 1, P.k); r(133, 117, 1, 1, P.k); r(132, 119, 1, 1, '#f29a8f');
  r(116, 119, 3, 1, '#e08a3a'); r(116, 118, 1, 1, P.k); r(116, 120, 3, 1, P.k);
  // güvercin
  r(59, 121, 10, 1, '#a8834e'); ob(60, 116, 6, 4, P.e); r(61, 116, 3, 1, P.E); r(60, 119, 6, 1, P.D);
  ob(65, 113, 3, 3, P.D); r(66, 114, 1, 1, P.k); r(68, 114, 1, 1, P.y); r(65, 116, 1, 1, P.h);
  r(62, 120, 1, 1, P.R); r(64, 120, 1, 1, P.R);
  // müşteri
  if (customer) {
    for (const p of drawBody(customer)) pen.r(p.x + 164 + customerDx, p.y + 76 + customerDy, p.w, p.h, p.c);
  }
  if (rain) {
    // düşen damlalar: sabit ızgara, rainPhase ile aşağı kayar; sağa hafif eğik
    for (let i = 0; i < 70; i++) {
      const x = (i * 37) % 200;
      const y = ((i * 53) % 130 + rainPhase * 4) % 130;
      r(x, y, 1, 3, 'rgba(225,238,248,0.75)');
    }
  }
  return pen.rects;
}
