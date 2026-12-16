import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { VENUES } from '@/game/balance';
import { useGame } from '@/game/store';
import { colors, fonts } from './theme';

/** Oyun uyarılarını (para yetmiyor, hazine çıktı...) ekranın altında kısa süre gösterir. */
export function NoticeToast() {
  const { t } = useTranslation();
  const notice = useGame((s) => s.notice);
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (!notice) return;
    setShown(notice.seq);
    const id = setTimeout(() => setShown(null), 2600);
    return () => clearTimeout(id);
  }, [notice]);

  if (!notice || shown !== notice.seq) return null;
  const gold = notice.key === 'gem' || notice.key === 'goal' || notice.key === 'moved';
  const special = gold ? styles.gem : notice.key === 'replica' ? styles.fake : null;
  const text = t(`notice.${notice.key}`, {
    name: notice.goal ? t(`goals.${notice.goal}`) : '',
    venue: notice.tier !== undefined ? t(`venues.${VENUES[notice.tier].id}.name`) : '',
  });
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={[styles.toast, special]} accessibilityLiveRegion="polite">
        <Text style={[styles.text, gold && { color: colors.ink }]}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, bottom: 16, alignItems: 'center' },
  toast: { backgroundColor: colors.ink, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 4, maxWidth: 440 },
  gem: { backgroundColor: '#ffd966', borderWidth: 2, borderColor: colors.ink },
  fake: { backgroundColor: '#4f3a8f' },
  text: { fontFamily: fonts.black, fontSize: 14, color: '#fff', textAlign: 'center' },
});
