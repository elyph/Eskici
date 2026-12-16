import { P } from './palette';

/** Tek renkli dikdörtgen. Bütün piksel çizimler bu listelere çevrilip SVG olarak basılır. */
export type PxRect = { x: number; y: number; w: number; h: number; c: string };

/** Sprite harita satırları: her karakter bir palet anahtarı, '.' boş. */
export type SpriteRows = readonly string[];

export function spriteSize(rows: SpriteRows): { w: number; h: number } {
  let w = 0;
  for (const row of rows) w = Math.max(w, row.length);
  return { w, h: rows.length };
}

/**
 * Sprite haritasını dikdörtgenlere çevirir. Aynı renkteki yan yana pikseller tek dikdörtgende birleşir,
 * böylece telefonda çizilecek şekil sayısı azalır.
 */
export function rowsToRects(rows: SpriteRows, ox = 0, oy = 0): PxRect[] {
  const out: PxRect[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const color = (P as Record<string, string>)[ch];
      if (ch === '.' || !color) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      out.push({ x: ox + x, y: oy + y, w: end - x, h: 1, c: color });
      x = end;
    }
  });
  return out;
}

/** Yordamsal çizim için kalem: r() düz dikdörtgen, ob() 1 piksel konturlu dikdörtgen. */
export class Pen {
  readonly rects: PxRect[] = [];
  r = (x: number, y: number, w: number, h: number, c: string): void => {
    this.rects.push({ x, y, w, h, c });
  };
  ob = (x: number, y: number, w: number, h: number, c: string): void => {
    this.r(x - 1, y - 1, w + 2, h + 2, P.k);
    this.r(x, y, w, h, c);
  };
  sprite = (rows: SpriteRows, x: number, y: number): void => {
    this.rects.push(...rowsToRects(rows, x, y));
  };
}
