import { StyleSheet, Text, View } from 'react-native';

import { maxLupa, maxStock } from '@/game/balance';
import type { GameState } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { block, colors, fonts } from '@/ui/theme';

/** Üstteki durum kutuları: gün, kasa, itibar, lupa, stok. */
export function Hud({ g }: { g: GameState }) {
  const { t, money } = useGameText();
  const cells: [string, string, boolean?][] = [
    [t('hud.day'), String(g.day)],
    [t('hud.money'), money(g.money), true],
    [t('hud.rep'), String(g.rep)],
    [t('hud.lupa'), `${g.lupa}/${maxLupa(g)}`],
    [t('hud.stock'), `${g.stock.length}/${maxStock(g)}`],
  ];
  return (
    <View style={styles.row}>
      {cells.map(([label, value, wide]) => (
        <View key={label} style={[styles.cell, wide && styles.wide]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={[styles.value, g.money < 0 && wide && { color: colors.accent }]} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  cell: { flex: 1, backgroundColor: colors.surface, paddingVertical: 5, paddingHorizontal: 6, ...block, borderBottomWidth: 3 },
  wide: { flex: 1.9 },
  label: { fontFamily: fonts.bold, fontSize: 10, color: colors.muted },
  // sayılar Nunito: piksel fontta 5 ile 8 karışıyor
  value: { fontFamily: fonts.black, fontSize: 16, color: colors.ink, fontVariant: ['tabular-nums'] },
});
