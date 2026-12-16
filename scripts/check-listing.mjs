// docs/store-listing.md içindeki etiketli kod bloklarının mağaza karakter sınırlarını denetler.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const md = readFileSync(join(root, 'docs', 'store-listing.md'), 'utf8').replace(/\r\n/g, '\n');

// Play: kısa 80, uzun 4000. App Store: alt başlık 30, tanıtım 170, anahtar kelime 100, açıklama 4000.
const LIMITS = { short: 80, subtitle: 30, promo: 170, keywords: 100, long: 4000 };

let failed = false;
for (const m of md.matchAll(/```(tr|en)-(\w+)\n([\s\S]*?)\n```/g)) {
  const [, lang, kind, text] = m;
  const len = [...text].length;
  const limit = LIMITS[kind];
  const ok = len <= limit && (kind !== 'keywords' || !/,\s/.test(text));
  if (!ok) failed = true;
  console.log(`${ok ? 'tamam' : 'AŞIM '} ${lang}-${kind}: ${len}/${limit}`);
}
if (failed) process.exit(1);
