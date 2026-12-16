import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { CustomerType } from '@/game/customers';
import { PixelArt } from '@/pixel/PixelArt';
import { drawStall, SCENE_SIZE, type StallItem } from '@/pixel/scene';
import { colors } from '@/ui/theme';

const SLOTS = 7;
const FRAME_MS = 70;
/** Müşteri sahnenin sağından bu kadar piksel dışarıdan yürüyerek gelir */
const WALK_FROM = 40;
const WALK_FRAMES = 10;

/** 'arrive': yürüyerek gelir. 'happy': satın alınca zıplar. 'leave': yürüyüp gider. */
export type CustomerMove = 'arrive' | 'happy' | 'leave';

/** Bir kare dizisi: her kare müşterinin kayması [dx, dy]. Son kare yerinde durur. */
function frames(move: CustomerMove): [number, number][] {
  const walk = (from: number, to: number) =>
    Array.from({ length: WALK_FRAMES + 1 }, (_, i): [number, number] => [
      Math.round(from + ((to - from) * i) / WALK_FRAMES),
      i % 2 && i < WALK_FRAMES ? -1 : 0, // adım atarken 1 piksel sekme
    ]);
  if (move === 'arrive') return walk(WALK_FROM, 0);
  if (move === 'leave') return walk(0, WALK_FROM);
  return [[0, -3], [0, -1], [0, 0], [0, -3], [0, -1], [0, 0]];
}

/** Müşteri animasyonu: key değişince (yeni müşteri ya da yeni hareket) kareleri baştan oynatır. */
function useCustomerMotion(key: string | undefined, move: CustomerMove) {
  const [state, setState] = useState({ key, frame: 0 });
  const list = useMemo(() => frames(move), [move]);
  const frame = state.key === key ? state.frame : 0;
  const done = frame >= list.length - 1;
  useEffect(() => {
    if (key === undefined || done) return;
    const id = setTimeout(() => setState({ key, frame: frame + 1 }), FRAME_MS);
    return () => clearTimeout(id);
  }, [key, frame, done]);
  return list[Math.min(frame, list.length - 1)];
}

/**
 * Tezgah sahnesi. focus verilirse o eşya müşteriye en yakın yuvaya konur ve parıldar.
 * customerKey her yeni müşteride değişmeli; move müşterinin ne yaptığını söyler.
 * children sahnenin üstüne çizilir.
 */
export function StallScene({
  items,
  customer,
  customerKey,
  move = 'arrive',
  focus,
  rain,
  festive,
  venue,
  children,
}: {
  items: StallItem[];
  rain?: boolean;
  festive?: boolean;
  venue?: number;
  customer?: CustomerType;
  customerKey?: string;
  move?: CustomerMove;
  focus?: number;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const [glint, setGlint] = useState(false);
  const hasFocus = focus !== undefined && focus >= 0;
  // yağmur damlaları kayar
  const [rainPhase, setRainPhase] = useState(0);
  useEffect(() => {
    if (!rain) return;
    const id = setInterval(() => setRainPhase((p) => (p + 1) % 1000), 160);
    return () => clearInterval(id);
  }, [rain]);
  const [dx, dy] = useCustomerMotion(customer && customerKey ? `${customerKey}:${move}` : undefined, move);

  useEffect(() => {
    if (!hasFocus) return;
    let off: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setGlint(true);
      off = setTimeout(() => setGlint(false), 350);
    }, 1600);
    return () => {
      clearInterval(id);
      if (off) clearTimeout(off);
    };
  }, [hasFocus]);

  const { shown, slot } = useMemo(() => {
    if (!hasFocus) return { shown: items.slice(0, SLOTS), slot: undefined };
    // ilgilenilen eşyayı görünen son yuvaya (müşterinin önüne) taşı
    const rest = items.filter((_, i) => i !== focus).slice(0, SLOTS - 1);
    return { shown: [...rest, items[focus!]], slot: rest.length };
  }, [items, focus, hasFocus]);

  const rects = useMemo(
    () =>
      drawStall({
        items: shown,
        customer,
        customerDx: dx,
        customerDy: dy,
        glintSlot: glint ? slot : undefined,
        rain,
        rainPhase,
        festive,
        venue,
      }),
    [shown, customer, dx, dy, glint, slot, rain, rainPhase, festive, venue],
  );

  return (
    <View style={styles.scene}>
      <PixelArt rects={rects} w={SCENE_SIZE.w} h={SCENE_SIZE.h} fill label={t('tabs.stall')} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { borderWidth: 2, borderColor: colors.ink, borderRadius: 4, overflow: 'hidden' },
});
