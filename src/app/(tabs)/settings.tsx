import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useGame } from '@/game/store';
import type { LanguagePref } from '@/i18n';
import { useSettings } from '@/i18n/settings';
import { Button } from '@/ui/Button';
import { Body, Screen, Section } from '@/ui/Screen';
import { useTitle } from '@/ui/TitleScreen';
import { colors, fonts } from '@/ui/theme';

// Dil adları her zaman kendi dilinde yazılır, böylece yanlış dile geçen kullanıcı geri dönebilir.
const OPTIONS: { value: LanguagePref; label?: string }[] = [
  { value: 'system' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const language = useSettings((s) => s.language);
  const setLanguage = useSettings((s) => s.setLanguage);
  const settings = useSettings();
  const reset = useGame((s) => s.reset);
  // kaydı silmek iki dokunuş ister; ilk dokunuş 4 saniye geçerli
  const [resetStep, setResetStep] = useState<'idle' | 'confirm' | 'done'>('idle');
  useEffect(() => {
    if (resetStep === 'idle') return;
    const id = setTimeout(() => setResetStep('idle'), 4000);
    return () => clearTimeout(id);
  }, [resetStep]);
  const onReset = () => {
    if (resetStep !== 'confirm') return setResetStep('confirm');
    reset();
    setResetStep('done');
  };

  return (
    <Screen title={t('tabs.settings')}>
      <Section text={t('settings.language')} />
      <View style={styles.segs} accessibilityRole="radiogroup">
        {OPTIONS.map(({ value, label }) => {
          const on = language === value;
          return (
            <Pressable
              key={value}
              onPress={() => setLanguage(value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.seg, on && styles.segOn]}
            >
              <Text style={styles.segText}>{label ?? t('settings.system')}</Text>
            </Pressable>
          );
        })}
      </View>
      <Section text={t('settings.audio')} />
      {(
        [
          ['sound', settings.sound, settings.setSound],
          ['music', settings.music, settings.setMusic],
          ['haptics', settings.haptics, settings.setHaptics],
        ] as const
      ).map(([key, on, set]) => (
        <Pressable
          key={key}
          onPress={() => set(!on)}
          accessibilityRole="switch"
          accessibilityState={{ checked: on }}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>{t(`settings.${key}`)}</Text>
          <View style={[styles.pill, on && styles.pillOn]}>
            <Text style={[styles.pillText, on && styles.pillTextOn]}>{on ? t('settings.on') : t('settings.off')}</Text>
          </View>
        </Pressable>
      ))}
      <Button label={t('settings.intro')} onPress={() => settings.setIntroSeen(false)} />
      <Button label={t('settings.title')} onPress={useTitle.getState().show} />
      <Section text={t('settings.save')} />
      <Button
        kind={resetStep === 'confirm' ? 'stop' : 'plain'}
        label={resetStep === 'confirm' ? t('settings.resetConfirm') : resetStep === 'done' ? t('settings.resetDone') : t('settings.reset')}
        onPress={onReset}
        disabled={resetStep === 'done'}
      />
      <Body>{t('settings.version', { version: Constants.expoConfig?.version ?? '' })}</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segs: { flexDirection: 'row', gap: 8 },
  seg: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 4,
  },
  segOn: { backgroundColor: colors.tintGold, borderBottomWidth: 4 },
  segText: { fontFamily: fonts.pixelMedium, fontSize: 15, color: colors.ink },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 4,
  },
  toggleText: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  pill: { minWidth: 64, alignItems: 'center', paddingVertical: 4, borderWidth: 2, borderColor: colors.ink, borderRadius: 2, backgroundColor: colors.line },
  pillOn: { backgroundColor: colors.teal },
  pillText: { fontFamily: fonts.black, fontSize: 13, color: colors.ink },
  pillTextOn: { color: '#fff' },
});
