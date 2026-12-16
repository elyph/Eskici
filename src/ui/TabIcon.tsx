import { useMemo } from 'react';
import { View } from 'react-native';

import { rowsToRects, spriteSize, type SpriteRows } from '@/pixel/canvas';
import { PixelArt } from '@/pixel/PixelArt';
import { SPRITES } from '@/pixel/sprites';

export type TabName = 'stall' | 'progress' | 'album' | 'settings';

// Ayarlar için küçük bir dişli çark (12x12)
const GEAR: SpriteRows = [
  '....kkkk....',
  '.kk.kDDk.kk.',
  '.kDkkDDkkDk.',
  '..kDDDDDDk..',
  'kkDDkkkkDDkk',
  'kDDDkEEkDDDk',
  'kDDDkEEkDDDk',
  'kkDDkkkkDDkk',
  '..kDDDDDDk..',
  '.kDkkDDkkDk.',
  '.kk.kDDk.kk.',
  '....kkkk....',
];

const ICONS: Record<TabName, SpriteRows> = {
  stall: SPRITES.saat,
  progress: SPRITES.mucevher,
  album: SPRITES.kitap,
  settings: GEAR,
};

/** Alt sekme simgesi: oyunun kendi sprite'ları. Seçili değilse soluk görünür. */
export function TabIcon({ name, focused }: { name: TabName; focused: boolean }) {
  const rows = ICONS[name];
  const { w, h } = spriteSize(rows);
  const rects = useMemo(() => rowsToRects(rows), [rows]);
  const scale = Math.floor(24 / Math.max(w, h)) || 1;
  return (
    <View style={{ opacity: focused ? 1 : 0.45 }}>
      <PixelArt rects={rects} w={w} h={h} scale={scale} />
    </View>
  );
}
