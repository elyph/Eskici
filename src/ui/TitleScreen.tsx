import Constants from 'expo-constants';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { VENUES } from '@/game/balance';
import { useGame, useGameHydrated } from '@/game/store';
import type { GameState } from '@/game/types';
import { useSettings } from '@/i18n/settings';
import { useGameText } from '@/i18n/text';
import type { SpriteId } from '@/pixel/sprites';
import { StallScene } from '@/stall/StallScene';
import { Button } from './Button';
import { playSfx } from './feedback';
import { ItemSprite } from './ItemSprite';
import { block, colors, fonts } from './theme';

/** Başlangıç ekranı açık mı. Kaydedilmez: uygulama her açılışta buradan başlar. */
export const useTitle = create<{ open: boolean; show: () => void; hide: () => void }>()((set) => ({
  open: true,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));

/** Kayıtta ilerleme var mı (yoksa "Devam et" yerine "Oyuna başla" görünür) */
export const hasProgress = (g: GameState) => g.day > 1 || g.totalSold > 0 || g.stock.length > 0;

const FLOAT: SpriteId[] = ['cepsaati', 'gramofon', 'mucevher'];

/** Hafifçe aşağı yukarı süzülen eşya */
function Floating({ id, delay }: { id: SpriteId; delay: number }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(y, { toValue: -8, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [y, delay]);
  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <ItemSprite id={id} scale={4} layer={3} seed={delay} />
    </Animated.View>
  );
}

/** Oyun açılınca ilk görünen ekran: başlık, tezgah sahnesi, devam et / yeni oyun / nasıl oynanır. */
export function TitleScreen() {
  const { t, money } = useGameText();
  const hide = useTitle((s) => s.hide);
  const hydrated = useGameHydrated();
  const g = useGame((s) => s.game);
  const reset = useGame((s) => s.reset);
  const setIntroSeen = useSettings((s) => s.setIntroSeen);
  // yeni oyun kaydı siler: iki dokunuş ister, ilk dokunuş 4 saniye geçerli
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const id = setTimeout(() => setConfirm(false), 4000);
    return () => clearTimeout(id);
  }, [confirm]);

  const saved = hydrated && hasProgress(g);
  const enter = () => {
    playSfx('tap');
    hide();
  };
  const fresh = () => {
    if (saved && !confirm) return setConfirm(true);
    reset();
    playSfx('goal');
    hide();
  };
  const guide = () => {
    setIntroSeen(false);
    enter();
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.floats}>
            {FLOAT.map((id, i) => (
              <Floating key={id} id={id} delay={i * 300} />
            ))}
          </View>
          <Text style={styles.kicker}>{t('title.kicker')}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {t('appName')}
          </Text>
          <Text style={styles.tagline}>{t('title.tagline')}</Text>
          <View style={styles.scene}>
            <StallScene
              items={(['saat', 'vazo', 'radyo', 'semaver', 'kamera', 'tavla'] as SpriteId[]).map((id, i) => ({ id, layer: 'dusty', seed: i }))}
              customer="collector"
              customerKey="title"
              move="arrive"
              focus={0}
              festive
              venue={hydrated ? g.tier : 0}
            />
          </View>
          {saved && (
            <View style={styles.save}>
              <Text style={styles.saveLabel}>{t('title.saved')}</Text>
              <Text style={styles.saveText}>
                {t('title.summary', { day: g.day, money: money(g.money), venue: t(`venues.${VENUES[g.tier].id}.name`) })}
              </Text>
            </View>
          )}
          <View style={styles.btns}>
            <Button big kind="go" label={saved ? t('title.continue') : t('title.start')} onPress={enter} disabled={!hydrated} />
            {saved && (
              <Button kind={confirm ? 'stop' : 'plain'} label={confirm ? t('title.newConfirm') : t('title.new')} onPress={fresh} />
            )}
            <Button label={t('title.howTo')} onPress={guide} disabled={!hydrated} />
          </View>
          <Text style={styles.version}>{t('settings.version', { version: Constants.expoConfig?.version ?? '' })}</Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  floats: { flexDirection: 'row', alignItems: 'flex-end', gap: 22, height: 80 },
  // Nunito: piksel fontta Türkçe büyük İ bozuk çıkıyor
  kicker: { fontFamily: fonts.black, fontSize: 16, color: colors.accent, letterSpacing: 6 },
  // başlıkta piksel font: "Hurdadan Hazineye"de sorunlu harf (G, rakam, ₺, "fi") yok
  title: { fontFamily: fonts.pixel, fontSize: 40, lineHeight: 46, color: colors.ink, textAlign: 'center' },
  tagline: { fontFamily: fonts.bold, fontSize: 15, color: colors.muted, textAlign: 'center', maxWidth: 360 },
  scene: { width: '100%', maxWidth: 440, marginVertical: 4 },
  save: { width: '100%', maxWidth: 440, backgroundColor: colors.tintGold, padding: 10, gap: 2, ...block },
  saveLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  saveText: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  btns: { width: '100%', maxWidth: 440, gap: 8 },
  version: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted, marginTop: 4 },
});
