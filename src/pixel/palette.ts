/**
 * Oyunun sınırlı piksel paleti. Bütün sprite'lar ve çizimler yalnızca bu renkleri kullanır.
 * Sprite haritalarında her harf bir renge karşılık gelir, '.' boş pikseldir.
 * Kaynak: tasarim/piksel.html
 */
export const P = {
  k: '#2b1d16', // kontur
  w: '#4a2c1a', W: '#6b4226', b: '#8f5a33', B: '#b47a45', // ahşap
  g: '#8a6416', G: '#c99a2e', y: '#f0c94a', Y: '#fff1a8', // altın / pirinç
  c: '#f4efe6', C: '#d9cfbd', // krem
  u: '#24407a', U: '#3b6fd1', l: '#7fa6ee', // mavi
  d: '#3a3f45', D: '#5d646c', e: '#9aa3ab', E: '#d3d8dc', x: '#141414', // gri / siyah
  r: '#a8322c', R: '#d64541', // kırmızı
  n: '#2f6b2f', N: '#4f9a3f', // yeşil
  o: '#ffffff',
  p: '#5e3a7e', P: '#7b4fa0', // mor
  s: '#c98a64', S: '#f0c39a', // ten
  m: '#b83a4e', M: '#e35d6a', // pembe
  t: '#1f5c55', T: '#2e7d73', h: '#3fa08f', // camgöbeği
} as const;

export type PaletteKey = keyof typeof P;
