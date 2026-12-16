import { useEffect, useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/i18n/settings';
import { rowsToRects, spriteSize } from '@/pixel/canvas';
import { conditionRects } from '@/pixel/condition';
import { drawFace, FACE_SIZE } from '@/pixel/people';
import { PixelArt } from '@/pixel/PixelArt';
import { drawStall, SCENE_SIZE } from '@/pixel/scene';
import { SPRITES } from '@/pixel/sprites';
import { Button } from './Button';
import { playSfx } from './feedback';
import { block, colors, fonts } from './theme';

const PAGES = ['welcome', 'buy', 'haggle', 'grow'] as const;
type Page = (typeof PAGES)[number];

/** Sayfanın resmi: oyunun kendi çizimleri */
function Picture({ page }: { page: Page }) {
  const art = useMemo(() => {
    if (page === 'welcome') return { rects: drawStall({ items: ['saat', 'gramofon', 'vazo', 'radyo'], customer: 'aunt' }), ...SCENE_SIZE, fill: true };
    if (page === 'grow') return { rects: drawStall({ items: ['cepsaati', 'semaver', 'kamera', 'tavla'], venue: 1 }), ...SCENE_SIZE, fill: true };
    if (page === 'haggle') return { rects: drawFace('aunt', 'shocked'), ...FACE_SIZE, fill: false };
    // tozlu saat → lupa → pırıl pırıl saat
    const rows = SPRITES.saat;
    const { w, h } = spriteSize(rows);
    const rects = [
      ...rowsToRects(rows),
      ...conditionRects(rows, 'dusty', 3),
      ...rowsToRects(rows, w + 10),
      ...conditionRects(rows, 3, 3).map((r) => ({ ...r, x: r.x + w + 10 })),
      // ok: gövde + üçgen uç
      { x: w + 1, y: h / 2 - 1, w: 4, h: 2, c: colors.ink },
      { x: w + 5, y: h / 2 - 3, w: 1, h: 6, c: colors.ink },
      { x: w + 6, y: h / 2 - 2, w: 1, h: 4, c: colors.ink },
      { x: w + 7, y: h / 2 - 1, w: 1, h: 2, c: colors.ink },
    ];
    return { rects, w: w * 2 + 10, h, fill: false };
  }, [page]);
  return (
    <View style={[styles.picture, art.fill && styles.pictureFill]}>
      <PixelArt rects={art.rects} w={art.w} h={art.h} fill={art.fill} scale={art.fill ? undefined : page === 'haggle' ? 4 : 5} />
    </View>
  );
}

/** İlk açılışta oyunu 4 sayfada anlatır. Ayarlardan tekrar açılabilir. */
export function IntroGuide() {
  const { t } = useTranslation();
  const seen = useSettings((s) => s.introSeen);
  const setSeen = useSettings((s) => s.setIntroSeen);
  const [i, setI] = useState(0);
  // ayarlar yüklenmeden karar verme: yoksa eski oyuncuya bir an rehber görünür
  const [hydrated, setHydrated] = useState(() => useSettings.persist.hasHydrated());
  useEffect(() => {
    const unsub = useSettings.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useSettings.persist.hasHydrated());
    return unsub;
  }, []);
  if (seen || !hydrated) return null;
  const page = PAGES[i];
  const last = i === PAGES.length - 1;
  const close = () => {
    playSfx('goal');
    setSeen(true);
    setI(0);
  };
  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Picture page={page} />
          <Text style={styles.title} accessibilityRole="header">
            {t(`intro.${page}.title`)}
          </Text>
          <Text style={styles.body}>{t(`intro.${page}.body`)}</Text>
          <View style={styles.dots}>
            {PAGES.map((p, k) => (
              <View key={p} style={[styles.dot, k === i && styles.dotOn]} />
            ))}
          </View>
          <View style={styles.btns}>
            {i > 0 ? (
              <Button label={t('intro.back')} onPress={() => setI(i - 1)} style={styles.grow} />
            ) : (
              <Button label={t('intro.skip')} onPress={close} style={styles.grow} />
            )}
            <Button
              kind="go"
              label={last ? t('intro.start') : t('intro.next')}
              onPress={() => {
                if (last) close();
                else {
                  playSfx('tap');
                  setI(i + 1);
                }
              }}
              style={styles.grow}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(43,29,22,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 420, backgroundColor: colors.surface, padding: 16, gap: 10, ...block },
  picture: { alignItems: 'center', justifyContent: 'center', minHeight: 110 },
  pictureFill: { borderWidth: 2, borderColor: colors.ink, borderRadius: 2, overflow: 'hidden' },
  // piksel fontta büyük G, Q gibi okunuyor ("Gün içi"): başlıklar okunaklı yazı tipinde
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  body: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.ink },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 8, height: 8, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.accent },
  btns: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
