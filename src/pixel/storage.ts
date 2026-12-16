import type { AuctionSize } from '@/game/types';
import { Pen, spriteSize, type PxRect } from './canvas';
import { conditionRects } from './condition';
import { P } from './palette';
import { SPRITES, type SpriteId } from './sprites';

export const STORAGE_SIZE = { w: 160, h: 80 };

const DOOR_W: Record<AuctionSize, number> = { small: 70, medium: 96, large: 124 };

/**
 * Depo cephesi. open=false: panjur kapı yerden biraz aralık, aradan tek bir eşya görünür (peek).
 * open=true: kapı tamamen açık, içindekiler tozlu halde dizili (müzayede bittiğinde).
 */
export function drawStorage({
  size,
  peek,
  open,
  items = [],
}: {
  size: AuctionSize;
  peek: SpriteId;
  open: boolean;
  items?: SpriteId[];
}): PxRect[] {
  const pen = new Pen();
  const { r, ob } = pen;
  const W = STORAGE_SIZE.w;
  // beton duvar ve zemin
  r(0, 0, W, 80, '#b9b2a6');
  for (let y = 6; y < 66; y += 8) r(0, y, W, 1, '#a8a196');
  r(0, 66, W, 14, '#8f887d');
  r(0, 66, W, 1, P.k);
  const dw = DOOR_W[size];
  const dx = Math.floor((W - dw) / 2);
  // içerisi karanlık
  ob(dx - 2, 10, dw + 4, 57, '#6d6559');
  r(dx, 12, dw, 54, '#2f2822');
  r(dx, 12, dw, 2, '#4a4038');
  const doorBottom = open ? 18 : 54;
  // içindekiler: açıkken hepsi, kapalıyken sadece görünen eşya (aralıktan altı görünür)
  const shown = open ? items.slice(0, 7) : [peek];
  const gap = Math.floor(dw / Math.max(shown.length, 1));
  shown.forEach((id, i) => {
    const rows = SPRITES[id];
    const { w, h } = spriteSize(rows);
    const x = open ? dx + i * gap + Math.floor((gap - w) / 2) : dx + Math.floor(dw * 0.6);
    const y = 66 - h;
    pen.sprite(rows, x, y);
    for (const p of conditionRects(rows, 'dusty', i + 1)) r(p.x + x, p.y + y, p.w, p.h, p.c);
  });
  // panjur kapı (oluklu)
  const doorTop = 12;
  r(dx, doorTop, dw, doorBottom - doorTop, '#8a96a0');
  for (let y = doorTop + 2; y < doorBottom; y += 3) r(dx, y, dw, 1, '#6f7a83');
  r(dx, doorBottom - 1, dw, 1, P.k);
  r(dx + Math.floor(dw / 2) - 3, doorBottom - 3, 6, 1, '#3d4348');
  // tabela
  ob(dx + dw / 2 - 10, 2, 20, 7, P.y);
  r(dx + dw / 2 - 7, 5, 14, 1, P.k);
  return pen.rects;
}
