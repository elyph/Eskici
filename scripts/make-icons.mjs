// Uygulama simgelerini piksel saat sprite'ından üretir: npm run make-icons
// Simge: altın güneş ışınları üstünde pırıltılı saat ("çöpten hazine" anı).
// Kaynak sprite: src/pixel/sprites.ts (saat), palet: src/pixel/palette.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

// Paleti ve saat sprite'ını TS kaynaklarından okur (derleme gerekmesin diye basit ayrıştırma)
const palette = {};
for (const m of read('src/pixel/palette.ts').matchAll(/(\w):\s*'(#[0-9a-f]{6})'/gi)) palette[m[1]] = m[2];
const spr = read('src/pixel/sprites.ts');
const block = spr.slice(spr.indexOf('  saat: ['), spr.indexOf('],', spr.indexOf('  saat: [')));
const rows = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);

const W = Math.max(...rows.map((r) => r.length));
const H = rows.length;

const GOLD = '#f6d77a';
const RAY = '#efc24f';

/** Piksel güneş ışınları: 32x32 ızgarada açıya göre iki ton (hazine bulma anı) */
function sunburst(size) {
  const n = 32;
  const c = size / n;
  let out = `<rect width="${size}" height="${size}" fill="${GOLD}"/>`;
  for (let gy = 0; gy < n; gy++)
    for (let gx = 0; gx < n; gx++) {
      const a = Math.atan2(gy + 0.5 - n / 2, gx + 0.5 - n / 2);
      if (Math.floor(((a + Math.PI) / (2 * Math.PI)) * 16) % 2 === 0)
        out += `<rect x="${gx * c}" y="${gy * c}" width="${c}" height="${c}" fill="${RAY}"/>`;
    }
  return out;
}

/** Artı biçimli pırıltı (px: piksel boyutu) */
function sparkle(cx, cy, px, big) {
  const arm = big ? 2 : 1;
  return (
    `<rect x="${cx - px / 2}" y="${cy - px * (arm + 0.5)}" width="${px}" height="${px * (2 * arm + 1)}" fill="#ffffff"/>` +
    `<rect x="${cx - px * (arm + 0.5)}" y="${cy - px / 2}" width="${px * (2 * arm + 1)}" height="${px}" fill="#ffffff"/>`
  );
}

/** size: çıktı kenarı, fill: sprite'ın kapladığı oran, bg: 'burst' güneş ışınlı zemin, renk ya da yok (saydam) */
function svg(size, fill, bg, sparkles = true) {
  const px = Math.floor((size * fill) / Math.max(W, H));
  const ox = Math.floor((size - W * px) / 2);
  const oy = Math.floor((size - H * px) / 2);
  let body = bg === 'burst' ? sunburst(size) : bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : '';
  // hafif zemin gölgesi
  body += `<rect x="${ox + px}" y="${oy + H * px}" width="${(W - 2) * px}" height="${px}" fill="#2b1d16" opacity="0.18"/>`;
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== '.' && palette[ch]) body += `<rect x="${ox + x * px}" y="${oy + y * px}" width="${px}" height="${px}" fill="${palette[ch]}"/>`;
    });
  });
  if (sparkles) {
    body += sparkle(ox + (W + 1.5) * px, oy - px * 0.5, px, true);
    body += sparkle(ox - px * 1.5, oy + H * px * 0.35, px, false);
    body += sparkle(ox + (W + 1.8) * px, oy + H * px * 0.8, px, false);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges">${body}</svg>`;
}

function png(file, size, fill, bg, sparkles) {
  const out = new Resvg(svg(size, fill, bg, sparkles)).render().asPng();
  writeFileSync(new URL(`assets/${file}`, root), out);
  console.log('yazıldı', file, size);
}

png('icon.png', 1024, 0.56, 'burst');
// Android uyarlanabilir simge: ön plan saydam (güvenli alan için küçük), arka plan ayrı dosya
png('android-icon-foreground.png', 1024, 0.38);
png('android-icon-background.png', 1024, 0.38, 'burst', false);
png('splash-icon.png', 512, 0.8);
png('favicon.png', 48, 0.9, GOLD, false);
