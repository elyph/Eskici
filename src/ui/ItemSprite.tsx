import { useMemo } from 'react';

import { rowsToRects, spriteSize } from '@/pixel/canvas';
import { conditionRects, type Layer } from '@/pixel/condition';
import { PixelArt } from '@/pixel/PixelArt';
import { SPRITES, type SpriteId } from '@/pixel/sprites';

/** Albümde keşfedilmemiş eşyanın gölgesi */
export const SILHOUETTE = '#cbbfa9';

/**
 * Bir eşyanın sprite'ı. scale: piksel başına ekran noktası.
 * silhouette: tek renk gölge (keşfedilmedi). layer: durum katmanı (toz, çatlak, pırıltı); seed deseni sabitler.
 */
export function ItemSprite({
  id,
  scale = 4,
  label,
  silhouette,
  layer,
  seed = 0,
}: {
  id: SpriteId;
  scale?: number;
  label?: string;
  silhouette?: boolean;
  layer?: Layer;
  seed?: number;
}) {
  const rows = SPRITES[id];
  const { w, h } = spriteSize(rows);
  const rects = useMemo(() => {
    if (silhouette) return rowsToRects(rows).map((r) => ({ ...r, c: SILHOUETTE }));
    const base = rowsToRects(rows);
    return layer === undefined ? base : [...base, ...conditionRects(rows, layer, seed)];
  }, [rows, silhouette, layer, seed]);
  return <PixelArt rects={rects} w={w} h={h} scale={scale} label={label} />;
}
