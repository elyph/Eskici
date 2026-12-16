import type { CustomerType } from '@/game/customers';
import { Pen, type PxRect } from './canvas';
import { P } from './palette';

type Acc =
  | 'glasses' | 'sunglasses' | 'headphones' | 'backpack' | 'hoodie' | 'camera'
  | 'lupe' | 'file' | 'tie' | 'vest' | 'mustache' | 'beard' | 'phone' | 'sunburn';

type Look = {
  bg: string;
  skin: string; skinD: string;
  hair: 'scarf' | 'short' | 'cap' | 'sunhat' | 'bald' | 'long';
  hairC: string; brow?: string; beard?: string; capC?: string; capD?: string;
  top: string; topD: string; pattern?: string; vest?: string;
  bottom: string; bottomD?: string; bottomType?: 'skirt' | 'shorts' | 'pants'; leg?: string;
  shoe: string;
  acc: Acc[];
};

export type Expression = 'angry' | 'happy' | 'shocked';
export const EXPRESSIONS: Expression[] = ['angry', 'happy', 'shocked'];

/** Müşteri görünümleri (tasarim/piksel.html ile aynı). */
export const LOOKS: Record<CustomerType, Look> = {
  aunt: {
    bg: '#f6d9c9', skin: '#f0c39a', skinD: '#e3ad85', hair: 'scarf', hairC: '#6a5a4c', brow: '#6a5a4c',
    top: '#7b4fa0', topD: '#5e3a7e', bottom: '#3a4a6b', bottomD: '#2a3550', bottomType: 'skirt', leg: '#d9a88a',
    shoe: P.k, acc: ['glasses', 'file'],
  },
  student: {
    bg: '#cfe8e2', skin: '#e8b48a', skinD: '#cf9a70', hair: 'short', hairC: '#3a2414',
    top: '#3fa08f', topD: '#2e7d73', bottom: '#24407a', bottomD: '#1a2f5c', shoe: '#f4efe6',
    acc: ['headphones', 'backpack', 'hoodie'],
  },
  dealer: {
    bg: '#e7dcc6', skin: '#d9a07a', skinD: '#bd845e', hair: 'cap', hairC: '#2b1d16', capC: '#5d646c', capD: '#3a3f45',
    top: '#d9cfbd', topD: '#bfb39d', vest: '#6b4226', bottom: '#3a3f45', bottomD: '#2a2e33', shoe: '#4a2c1a',
    acc: ['mustache', 'vest'],
  },
  tourist: {
    bg: '#ffe1b5', skin: '#f6d3c0', skinD: '#e6b9a3', hair: 'sunhat', hairC: '#e8c25a', capC: '#efd9a0', capD: '#c9b277',
    top: '#f08a24', topD: '#c96e18', pattern: '#fff1a8', bottom: '#d9cfbd', bottomType: 'shorts', shoe: '#8f5a33',
    acc: ['camera', 'sunburn'],
  },
  collector: {
    bg: '#e9e0cf', skin: '#e8b48a', skinD: '#cf9a70', hair: 'bald', hairC: '#d3d8dc', brow: '#9aa3ab', beard: '#d3d8dc',
    top: '#8a6a3c', topD: '#6b5230', pattern: '#a8834e', bottom: '#4a2c1a', bottomD: '#3a2214', shoe: P.k,
    acc: ['beard', 'glasses', 'lupe', 'tie'],
  },
  influencer: {
    bg: '#f7d3e4', skin: '#f0c39a', skinD: '#e3ad85', hair: 'long', hairC: '#e35d6a', brow: '#b83a4e',
    top: '#f4efe6', topD: '#d9cfbd', bottom: '#141414', bottomD: '#000000', shoe: '#ffffff',
    acc: ['sunglasses', 'phone'],
  },
  decorator: {
    bg: '#d9ecd0', skin: '#e8b48a', skinD: '#cf9a70', hair: 'long', hairC: '#3a2414', brow: '#2b1d16',
    top: '#2e7d73', topD: '#1f5c55', pattern: '#f0c94a', bottom: '#d9cfbd', bottomD: '#bfb39d', shoe: '#8f5a33',
    acc: ['glasses'],
  },
  curator: {
    bg: '#dcd6ee', skin: '#f0c39a', skinD: '#e3ad85', hair: 'short', hairC: '#9aa3ab', brow: '#5d646c',
    top: '#f4efe6', topD: '#d9cfbd', vest: '#24407a', bottom: '#3a3f45', bottomD: '#2a2e33', shoe: P.k,
    acc: ['glasses', 'vest', 'tie', 'lupe'],
  },
};

export const BODY_SIZE = { w: 28, h: 48 };
export const FACE_SIZE = { w: 24, h: 24 };

/** Boydan müşteri çizimi (28x48). */
export function drawBody(type: CustomerType): PxRect[] {
  const c = LOOKS[type];
  const has = (a: Acc) => c.acc.includes(a);
  const pen = new Pen();
  const { r, ob } = pen;
  const K = P.k;
  r(4, 46, 20, 1, 'rgba(43,29,22,0.25)');
  if (has('backpack')) { ob(18, 18, 5, 11, '#d64541'); r(18, 18, 5, 1, '#e8675a'); }
  if (c.bottomType === 'skirt') {
    r(10, 39, 3, 4, c.leg ?? c.skin); r(15, 39, 3, 4, c.leg ?? c.skin);
    ob(8, 29, 12, 11, c.bottom); r(17, 29, 3, 11, c.bottomD ?? c.bottom);
  } else if (c.bottomType === 'shorts') {
    r(10, 35, 3, 8, c.skin); r(15, 35, 3, 8, c.skin); ob(9, 29, 4, 6, c.bottom); ob(15, 29, 4, 6, c.bottom);
  } else {
    ob(9, 29, 4, 14, c.bottom); ob(15, 29, 4, 14, c.bottom); r(17, 29, 2, 14, c.bottomD ?? c.bottom);
  }
  ob(9, 43, 4, 2, c.shoe); ob(15, 43, 4, 2, c.shoe);
  ob(5, 18, 2, 10, c.top); r(5, 28, 2, 2, c.skin);
  if (has('phone')) { ob(21, 11, 2, 9, c.top); r(21, 9, 2, 2, c.skin); ob(20, 4, 3, 5, P.x); r(21, 5, 1, 3, P.l); }
  else { ob(21, 18, 2, 10, c.top); r(21, 28, 2, 2, c.skin); }
  ob(8, 17, 12, 13, c.top); r(17, 17, 3, 13, c.topD);
  if (c.pattern) for (let x = 9; x < 17; x += 3) for (let y = 19; y < 29; y += 3) r(x + (y % 2), y, 1, 1, c.pattern);
  if (has('vest') && c.vest) { r(8, 17, 3, 13, c.vest); r(17, 17, 3, 13, c.vest); }
  if (has('tie')) { r(13, 18, 2, 1, P.r); r(13, 19, 2, 6, P.R); }
  if (has('hoodie')) { r(12, 22, 4, 1, c.topD); r(12, 18, 1, 4, P.c); r(15, 18, 1, 4, P.c); }
  if (has('camera')) { r(10, 17, 1, 5, K); r(17, 17, 1, 5, K); ob(11, 22, 6, 4, P.d); r(13, 23, 2, 2, P.l); r(15, 22, 1, 1, P.e); }
  if (has('lupe')) { r(22, 28, 1, 3, P.W); ob(22, 24, 4, 4, P.G); r(23, 25, 2, 2, '#d3e8f0'); }
  if (has('file')) {
    r(1, 27, 1, 2, K); r(5, 27, 1, 2, K); r(2, 26, 3, 1, K); ob(1, 29, 5, 8, '#e8d9b0');
    r(2, 31, 1, 1, '#f08a24'); r(3, 33, 2, 2, '#f08a24'); r(4, 22, 1, 7, '#e8f2d9'); r(4, 19, 1, 3, P.N);
  }
  if (has('backpack')) r(9, 18, 1, 10, '#a8322c');
  // baş
  r(12, 15, 4, 3, c.skin);
  if (c.hair === 'long') ob(7, 6, 14, 12, c.hairC);
  ob(9, 6, 10, 10, c.skin); r(17, 7, 2, 9, c.skinD);
  r(11, 10, 1, 2, K); r(16, 10, 1, 2, K); r(13, 13, 3, 1, '#9a4a40');
  if (has('beard') && c.beard) { r(9, 12, 10, 4, c.beard); r(11, 16, 6, 1, c.beard); r(13, 13, 3, 1, K); }
  if (has('mustache')) r(12, 12, 5, 1, c.hairC);
  switch (c.hair) {
    case 'short': ob(9, 5, 10, 3, c.hairC); r(9, 8, 1, 3, c.hairC); r(18, 8, 1, 2, c.hairC); break;
    case 'long': ob(9, 4, 10, 3, c.hairC); r(9, 7, 2, 2, c.hairC); break;
    case 'bald': r(9, 8, 1, 4, c.hairC); r(18, 8, 1, 4, c.hairC); r(11, 6, 3, 1, '#ffe9d6'); break;
    case 'scarf':
      ob(8, 4, 12, 5, P.M); r(8, 4, 12, 1, '#f08592'); r(8, 9, 2, 8, P.M); r(18, 9, 2, 8, P.M);
      r(7, 9, 1, 8, K); r(20, 9, 1, 8, K); r(9, 9, 10, 1, P.m); r(11, 6, 1, 1, P.Y); r(15, 5, 1, 1, P.Y); r(13, 16, 3, 2, P.m);
      break;
    case 'cap': ob(8, 4, 12, 3, c.capC!); r(7, 7, 13, 1, c.capD!); r(9, 8, 1, 2, c.hairC); r(18, 8, 1, 2, c.hairC); break;
    case 'sunhat': r(9, 7, 1, 3, c.hairC); r(18, 7, 1, 3, c.hairC); ob(3, 6, 22, 1, c.capC!); ob(9, 2, 10, 4, c.capC!); r(9, 5, 10, 1, P.R); break;
  }
  if (has('glasses')) { r(10, 9, 3, 3, K); r(11, 10, 1, 1, '#d3e8f0'); r(15, 9, 3, 3, K); r(16, 10, 1, 1, '#d3e8f0'); r(13, 10, 2, 1, K); }
  if (has('sunglasses')) { r(10, 9, 8, 3, K); r(11, 10, 1, 1, P.D); r(16, 10, 1, 1, P.D); }
  if (has('headphones')) { r(9, 3, 10, 1, P.d); r(8, 4, 1, 4, P.d); r(19, 4, 1, 4, P.d); ob(7, 8, 2, 4, P.R); ob(19, 8, 2, 4, P.R); }
  if (has('sunburn')) { r(10, 12, 2, 1, '#f29a8f'); r(16, 12, 2, 1, '#f29a8f'); r(13, 11, 2, 1, '#f29a8f'); }
  return pen.rects;
}

/** Pazarlık ekranı için yakın plan portre (24x24). */
export function drawFace(type: CustomerType, ex: Expression): PxRect[] {
  const c = LOOKS[type];
  const has = (a: Acc) => c.acc.includes(a);
  const pen = new Pen();
  const { r, ob } = pen;
  const K = P.k;
  const br = c.brow ?? c.hairC;
  const M = '#9a4a40';
  r(0, 0, 24, 24, c.bg);
  if (c.hair === 'long') { r(3, 4, 18, 17, c.hairC); r(2, 5, 1, 15, K); r(21, 5, 1, 15, K); }
  if (has('backpack')) { r(2, 21, 3, 3, '#d64541'); r(19, 21, 3, 3, '#d64541'); }
  ob(3, 21, 18, 3, c.top); r(16, 21, 5, 3, c.topD);
  if (has('vest') && c.vest) { r(3, 21, 4, 3, c.vest); r(17, 21, 4, 3, c.vest); }
  if (has('tie')) r(11, 21, 2, 3, P.R);
  r(10, 18, 4, 3, c.skin);
  ob(5, 4, 14, 14, c.skin); r(16, 5, 3, 13, c.skinD);
  if (has('beard') && c.beard) { r(5, 13, 14, 5, c.beard); r(8, 18, 8, 1, c.beard); }
  if (has('mustache')) r(8, 13, 8, 1, c.hairC);
  if (ex === 'angry') {
    r(7, 7, 1, 1, br); r(8, 8, 1, 1, br); r(9, 9, 2, 1, br); r(16, 7, 1, 1, br); r(15, 8, 1, 1, br); r(13, 9, 2, 1, br);
    r(8, 10, 2, 1, K); r(14, 10, 2, 1, K);
    r(9, 15, 6, 1, M); r(8, 16, 1, 1, M); r(15, 16, 1, 1, M);
    r(6, 12, 2, 1, '#e0675d'); r(16, 12, 2, 1, '#e0675d');
    r(20, 2, 1, 3, P.R); r(19, 3, 3, 1, P.R); r(21, 5, 1, 1, P.R); r(18, 1, 1, 1, P.R);
  } else if (ex === 'happy') {
    r(7, 10, 1, 1, K); r(8, 9, 2, 1, K); r(10, 10, 1, 1, K); r(13, 10, 1, 1, K); r(14, 9, 2, 1, K); r(16, 10, 1, 1, K);
    r(7, 7, 3, 1, br); r(14, 7, 3, 1, br);
    r(9, 13, 1, 1, K); r(10, 14, 4, 1, K); r(14, 13, 1, 1, K); r(10, 15, 4, 1, M);
    r(6, 12, 2, 1, '#f29a8f'); r(16, 12, 2, 1, '#f29a8f');
    r(20, 3, 1, 1, P.y); r(19, 4, 3, 1, P.y); r(20, 5, 1, 1, P.y);
  } else {
    r(7, 6, 3, 1, br); r(14, 6, 3, 1, br);
    r(7, 9, 3, 3, K); r(8, 10, 1, 1, '#ffffff'); r(14, 9, 3, 3, K); r(15, 10, 1, 1, '#ffffff');
    r(11, 14, 2, 3, K); r(11, 15, 2, 1, M);
    r(19, 7, 1, 2, P.l); r(19, 9, 1, 1, '#bcd6f7');
  }
  switch (c.hair) {
    case 'short': ob(5, 3, 14, 3, c.hairC); r(5, 6, 1, 3, c.hairC); r(18, 6, 1, 3, c.hairC); r(8, 3, 3, 1, c.hairC); break;
    case 'long': ob(5, 2, 14, 3, c.hairC); r(5, 5, 3, 2, c.hairC); break;
    case 'bald': r(5, 7, 1, 5, c.hairC); r(18, 7, 1, 5, c.hairC); r(8, 5, 3, 1, '#ffe9d6'); break;
    case 'scarf':
      ob(4, 2, 16, 4, P.M); r(4, 2, 16, 1, '#f08592'); r(3, 6, 2, 12, P.M); r(19, 6, 2, 12, P.M); r(5, 6, 14, 1, P.m);
      r(7, 3, 1, 1, P.Y); r(12, 4, 1, 1, P.Y); r(16, 3, 1, 1, P.Y); r(10, 19, 4, 2, P.m);
      break;
    case 'cap': ob(4, 1, 16, 4, c.capC!); r(4, 1, 16, 1, '#7d858d'); r(3, 5, 17, 1, c.capD!); r(5, 6, 1, 3, c.hairC); r(18, 6, 1, 3, c.hairC); break;
    case 'sunhat': r(5, 6, 1, 3, c.hairC); r(18, 6, 1, 3, c.hairC); ob(5, 0, 14, 4, c.capC!); r(5, 3, 14, 1, P.R); ob(0, 4, 24, 1, c.capC!); break;
  }
  if (has('glasses')) {
    r(7, 9, 4, 1, K); r(7, 12, 4, 1, K); r(7, 9, 1, 4, K); r(10, 9, 1, 4, K);
    r(13, 9, 4, 1, K); r(13, 12, 4, 1, K); r(13, 9, 1, 4, K); r(16, 9, 1, 4, K); r(11, 10, 2, 1, K);
  }
  if (has('sunglasses')) { r(6, 9, 5, 3, K); r(13, 9, 5, 3, K); r(11, 10, 2, 1, K); r(7, 10, 1, 1, P.D); r(14, 10, 1, 1, P.D); }
  if (has('headphones')) { r(5, 1, 14, 1, P.d); r(4, 2, 1, 5, P.d); r(19, 2, 1, 5, P.d); ob(3, 7, 2, 5, P.R); ob(19, 7, 2, 5, P.R); }
  if (has('sunburn')) r(11, 11, 2, 1, '#f29a8f');
  return pen.rects;
}
