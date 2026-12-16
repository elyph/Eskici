import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { useGame } from '@/game/store';
import { useGameText } from '@/i18n/text';
import { Button } from './Button';
import { ItemSprite } from './ItemSprite';
import { colors, fonts } from './theme';

const RAYS = 12;
const SIZE = 260;

/** Dönen altın ışınlar (eşyanın arkasında) */
function Rays() {
  const c = SIZE / 2;
  const pts = Array.from({ length: RAYS }, (_, i) => {
    const a = (i / RAYS) * Math.PI * 2;
    const w = Math.PI / RAYS / 2;
    const p = (ang: number, r: number) => `${c + Math.cos(ang) * r},${c + Math.sin(ang) * r}`;
    return `${p(a - w, 20)} ${p(a - w * 1.6, c)} ${p(a + w * 1.6, c)} ${p(a + w, 20)}`;
  });
  return (
    <Svg width={SIZE} height={SIZE}>
      {pts.map((p, i) => (
        <Polygon key={i} points={p} fill={i % 2 ? '#ffd966' : '#fff1a8'} />
      ))}
    </Svg>
  );
}

/**
 * Hazine anı: lupayla hazine çıkınca tam ekran kutlama.
 * Değer, sıradan gözün gördüğünden gerçek değere doğru sayarak yükselir; ödenen fiyatla kıyaslanır.
 */
export function GemReveal() {
  const { t, money } = useGameText();
  const reveal = useGame((s) => s.reveal);
  const close = useGame((s) => s.closeReveal);
  const spin = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!reveal) return;
    spin.setValue(0);
    pop.setValue(0);
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
    // değer sayacı: 1,4 saniyede gerçek değere çıkar
    const start = Date.now();
    setShown(reveal.from);
    const id = setInterval(() => {
      const k = Math.min(1, (Date.now() - start) / 1400);
      const eased = 1 - (1 - k) ** 3;
      setShown(Math.round((reveal.from + (reveal.to - reveal.from) * eased) / 5) * 5);
      if (k >= 1) clearInterval(id);
    }, 40);
    return () => {
      loop.stop();
      clearInterval(id);
    };
  }, [reveal, spin, pop]);

  if (!reveal) return null;
  const times = reveal.cost > 0 ? Math.max(1, Math.round(reveal.to / reveal.cost)) : 0;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <View style={styles.back}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('reveal.title')}</Text>
          <View style={styles.stage}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.center, { transform: [{ rotate }] }]}>
              <Rays />
            </Animated.View>
            <Animated.View style={{ transform: [{ scale: pop }] }}>
              <ItemSprite id={reveal.item} scale={7} layer={3} label={t(`items.${reveal.item}`)} />
            </Animated.View>
          </View>
          <Text style={styles.item}>{t(`items.${reveal.item}`)}</Text>
          <Text style={styles.label}>{t('reveal.value')}</Text>
          <Text style={styles.value}>{money(shown)}</Text>
          <Text style={styles.small}>{t('reveal.paid', { price: money(reveal.cost) })}</Text>
          {times >= 2 && <Text style={styles.times}>{t('reveal.times', { count: times })}</Text>}
          <Text style={styles.small}>{t('reveal.tip')}</Text>
          <Button big kind="go" label={t('reveal.ok')} onPress={close} style={styles.btn} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(20,14,10,0.78)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    backgroundColor: colors.tintGold,
    borderWidth: 3,
    borderColor: colors.ink,
    borderRadius: 6,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 4,
    overflow: 'hidden',
  },
  // Nunito: piksel fontta Türkçe büyük İ güvenilir değil
  title: { fontFamily: fonts.black, fontSize: 34, color: colors.ink, letterSpacing: 2 },
  stage: { width: SIZE, height: 200, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  item: { fontFamily: fonts.black, fontSize: 18, color: colors.ink, textAlign: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted, marginTop: 4 },
  value: { fontFamily: fonts.black, fontSize: 36, color: colors.ink, fontVariant: ['tabular-nums'] },
  small: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, textAlign: 'center' },
  times: { fontFamily: fonts.black, fontSize: 16, color: colors.teal },
  btn: { alignSelf: 'stretch', marginTop: 8 },
});
