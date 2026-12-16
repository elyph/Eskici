import { hash32 } from '@/game/rng';
import type { Condition } from '@/game/types';
import type { PxRect, SpriteRows } from './canvas';

/**
 * Eşyanın üstüne çizilen durum katmanı.
 * 'dusty': incelenmemiş mal (hepsi aynı tozlu görünür, durumu ele vermez).
 * 0 kırık: çatlak + toz. 1 yıpranmış: solmuş lekeler + çizik. 2 iyi: temiz. 3 kusursuz: parlama ve pırıltı.
 */
export type Layer = Condition | 'dusty';

const DUST = 'rgba(105,84,58,0.6)';
const WEB = 'rgba(120,108,96,0.55)';
const FADE = 'rgba(255,248,235,0.42)';
const CRACK = '#2b1d16';
const SHINE = 'rgba(255,255,255,0.38)';
const SPARK = '#ffffff';

/** Konturu olmayan dolu pikseller: lekeler sadece buraya düşer */
function interior(rows: SpriteRows): [number, number][] {
  const out: [number, number][] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.' && row[x] !== 'k') out.push([x, y]);
  });
  return out;
}

const roll = (x: number, y: number, seed: number) => hash32(x * 73856093 + y * 19349663 + seed * 83492791) % 1000;

function spots(px: [number, number][], seed: number, perMille: number, color: string): PxRect[] {
  return px.filter(([x, y]) => roll(x, y, seed) < perMille).map(([x, y]) => ({ x, y, w: 1, h: 1, c: color }));
}

/** Sprite'ın üstüne konacak dikdörtgenler (sprite koordinatında). seed aynı eşyada hep aynı deseni verir. */
export function conditionRects(rows: SpriteRows, layer: Layer, seed: number): PxRect[] {
  const px = interior(rows);
  if (!px.length || layer === 2) return [];
  const filled = new Set(px.map(([x, y]) => `${x},${y}`));
  const has = (x: number, y: number) => filled.has(`${x},${y}`);

  if (layer === 'dusty') {
    // toz lekeleri + sol üst köşede örümcek ağı (sprite'ın boş köşesine düşer)
    const web: PxRect[] = [
      { x: 0, y: 0, w: 4, h: 1, c: WEB },
      { x: 0, y: 1, w: 1, h: 3, c: WEB },
      { x: 1, y: 1, w: 1, h: 1, c: WEB },
      { x: 2, y: 2, w: 1, h: 1, c: WEB },
    ];
    return [...spots(px, seed, 230, DUST), ...web];
  }

  if (layer === 1) {
    const out = spots(px, seed, 140, FADE);
    // kısa çapraz çizik
    const [sx, sy] = px[hash32(seed + 7) % px.length];
    for (let i = 0; i < 3; i++) if (has(sx + i, sy + i)) out.push({ x: sx + i, y: sy + i, w: 1, h: 1, c: FADE });
    return out;
  }

  if (layer === 0) {
    const out = spots(px, seed, 90, DUST);
    // yukarıdan aşağı zikzak çatlak: dolu bölgenin ortasından başlar
    const top = Math.min(...px.map(([, y]) => y));
    const bottom = Math.max(...px.map(([, y]) => y));
    const row0 = px.filter(([, y]) => y === top + 1);
    let x = row0.length ? row0[Math.floor(row0.length / 2)][0] : px[0][0];
    const len = Math.max(3, Math.round((bottom - top) * 0.6));
    for (let i = 0; i < len; i++) {
      const y = top + 1 + i;
      if (has(x, y)) out.push({ x, y, w: 1, h: 1, c: CRACK });
      // çatlağın yanında açık kenar: derinlik hissi
      if (has(x + 1, y)) out.push({ x: x + 1, y, w: 1, h: 1, c: FADE });
      x += (hash32(seed * 31 + i) % 3) - 1;
    }
    return out;
  }

  // kusursuz: sol tarafta parlama şeridi + iki pırıltı
  const minX = Math.min(...px.map(([x]) => x));
  const out: PxRect[] = px.filter(([x, y]) => x === minX + 1 && y % 3 !== 0).map(([x, y]) => ({ x, y, w: 1, h: 1, c: SHINE }));
  const maxX = Math.max(...px.map(([x]) => x));
  const top = Math.min(...px.map(([, y]) => y));
  const spark = (cx: number, cy: number) =>
    out.push({ x: cx, y: cy - 1, w: 1, h: 3, c: SPARK }, { x: cx - 1, y: cy, w: 3, h: 1, c: SPARK });
  spark(maxX - 1, top + 2);
  spark(minX + 2, top + Math.round((Math.max(...px.map(([, y]) => y)) - top) * 0.7));
  return out;
}
