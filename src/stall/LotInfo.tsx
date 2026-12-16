import { StyleSheet, Text, View } from 'react-native';

import { dustMul, marketRange } from '@/game/balance';
import { itemDef } from '@/game/items';
import type { Lot } from '@/game/types';
import type { Layer } from '@/pixel/condition';
import type { StallItem } from '@/pixel/scene';
import { useGameText } from '@/i18n/text';
import { ItemSprite } from '@/ui/ItemSprite';
import { Tag, type TagKind } from '@/ui/Tag';
import { colors, fonts } from '@/ui/theme';

const COND_TAG: TagKind[] = ['bad', 'mid', 'good', 'good'];

/** İncelenmemiş mal tozlu görünür (durumu ele vermez); incelenince gerçek durumu çizilir. */
export const lotLayer = (lot: Lot): Layer => (lot.seen ? lot.cond : 'dusty');
export const stallItem = (lot: Lot): StallItem => ({ id: lot.item, layer: lotLayer(lot), seed: lot.uid });

/** Durum / replika / hazine etiketleri; incelenmediyse "İncelenmedi". */
export function LotTags({ lot }: { lot: Lot }) {
  const { t } = useGameText();
  const dust = Math.round((1 - dustMul(lot)) * 100);
  const dustTag = dust > 0 && <Tag text={t('tags.dusty', { pct: dust })} kind="bad" />;
  if (!lot.seen)
    return (
      <View style={styles.tags}>
        <Tag text={t('tags.unseen')} kind="mid" />
        {dustTag}
      </View>
    );
  return (
    <View style={styles.tags}>
      <Tag text={t(`cond.${lot.cond}`)} kind={COND_TAG[lot.cond]} />
      {lot.fake && <Tag text={t('tags.replica')} kind="fake" />}
      {lot.gem && <Tag text={t('tags.gem')} kind="gold" />}
      {dustTag}
    </View>
  );
}

/** İncelendiyse gerçek değer, değilse piyasa aralığı. */
export function useValueText() {
  const { t, money } = useGameText();
  return (lot: Lot) => {
    if (lot.seen) return t('buy.value', { value: money(lot.value) });
    const [lo, hi] = marketRange(itemDef(lot.item).value * lot.mul);
    return t('buy.market', { lo: money(lo), hi: money(hi) });
  };
}

/** Sprite kutusu + ad + alt satır + etiketler */
export function LotHeader({ lot, sub }: { lot: Lot; sub: string }) {
  const { t } = useGameText();
  const name = t(`items.${lot.item}`);
  return (
    <View style={styles.row}>
      <View style={styles.box}>
        <ItemSprite id={lot.item} scale={3} label={name} layer={lotLayer(lot)} seed={lot.uid} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.sub}>{sub}</Text>
        <LotTags lot={lot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  box: {
    width: 62,
    height: 64,
    backgroundColor: '#f3ead8',
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  sub: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
});
