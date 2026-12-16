import { StyleSheet, Text } from 'react-native';

import { nextVenue } from '@/game/balance';
import { canMove } from '@/game/engine';
import type { GameState } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { Card } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';

/** Sabah bilgisi: hava, bayram, moda, tanıdık ve müzayede. Sakin bir günde hiç görünmez. */
export function TodayCard({ g }: { g: GameState }) {
  const { t } = useGameText();
  const lines: string[] = [];
  if (g.today.weather === 'rain') lines.push(`• ${t('today.rain')}`);
  if (g.today.holiday) lines.push(`• ${t('today.holiday')}`);
  if (g.trend)
    lines.push(
      `• ${t('today.trend', { category: t(`categories.${g.trend.category}`), days: g.trend.until - g.day + 1 })}`,
    );
  if (g.regularDue) lines.push(`• ${t('today.regular')}`);
  if (g.auction && !g.auction.result) lines.push(`• ${t('today.auction')}`);
  const next = nextVenue(g);
  if (next && canMove(g) === null) lines.push(`• ${t('today.ready', { venue: t(`venues.${next.id}.name`) })}`);
  if (!lines.length) return null;
  return (
    <Card tint={colors.tintTeal} style={styles.card}>
      <Text style={styles.title}>{t('today.title')}</Text>
      {lines.map((l) => (
        <Text key={l} style={styles.line}>
          {l}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, paddingVertical: 10 },
  title: { fontFamily: fonts.pixel, fontSize: 16, color: colors.ink },
  line: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
});
