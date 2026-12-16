import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { CUSTOMERS, type CustomerDef } from '@/game/customers';
import { FRIEND_MAX } from '@/game/balance';
import { CATEGORIES, ITEMS, type ItemDef } from '@/game/items';
import { REGULARS, type RegularDef } from '@/game/regulars';
import { useGame, useGameHydrated } from '@/game/store';
import type { AlbumEntry } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { PixelArt } from '@/pixel/PixelArt';
import { BODY_SIZE, drawBody, drawFace, EXPRESSIONS, FACE_SIZE } from '@/pixel/people';
import { ItemSprite, SILHOUETTE } from '@/ui/ItemSprite';
import { Body, Screen, Section } from '@/ui/Screen';
import { Tag } from '@/ui/Tag';
import { block, colors, fonts } from '@/ui/theme';

const COLS = 3;
const GAP = 10;

/**
 * Albüm: sadece oyuncunun pazarda gördüğü eşyalar ve tanıştığı müşteriler açılır.
 * Fiyat bilgisi de oyuncunun kendi satışlarından gelir; oyunun gizli değerleri gösterilmez (spoiler yok).
 */
export default function AlbumScreen() {
  const { t } = useGameText();
  const hydrated = useGameHydrated();
  const album = useGame((s) => s.game.album);
  const met = useGame((s) => s.game.met);
  const friends = useGame((s) => s.game.friends);
  const { width } = useWindowDimensions();
  // sabit 3 sütun: satırda tek kalan kart bütün satıra yayılmasın
  const cardWidth = Math.floor((Math.min(width, 600) - 32 - GAP * (COLS - 1)) / COLS);
  if (!hydrated) return <Screen title={t('tabs.album')} />;
  const found = ITEMS.filter((i) => album[i.id]).length;
  return (
    <Screen title={t('tabs.album')}>
      <Body>{t('album.itemsHint', { count: found, total: ITEMS.length })}</Body>
      {CATEGORIES.map((cat) => (
        <View key={cat} style={styles.group}>
          <Section text={t(`categories.${cat}`)} />
          <View style={styles.grid}>
            {ITEMS.filter((i) => i.category === cat).map((item) => (
              <ItemCard key={item.id} item={item} entry={album[item.id]} width={cardWidth} />
            ))}
          </View>
        </View>
      ))}
      <Section text={t('album.customers')} />
      <Body>{t('album.customersHint', { count: met.length, total: CUSTOMERS.length })}</Body>
      {CUSTOMERS.map((c) => (
        <CustomerCard key={c.id} def={c} known={met.includes(c.id)} />
      ))}
      <Section text={t('regulars.title')} />
      <Body>{t('regulars.hint')}</Body>
      {REGULARS.map((r) => (
        <RegularCard key={r.id} def={r} level={friends[r.id]} />
      ))}
    </Screen>
  );
}

function ItemCard({ item, entry, width }: { item: ItemDef; entry?: AlbumEntry; width: number }) {
  const { t, money } = useGameText();
  const name = entry ? t(`items.${item.id}`) : t('album.unknown');
  return (
    <View style={[styles.item, { width }, !entry && styles.locked]}>
      <View style={styles.spriteBox}>
        <ItemSprite id={item.id} scale={4} label={name} silhouette={!entry} />
      </View>
      <Text style={styles.itemName} numberOfLines={2}>
        {name}
      </Text>
      {entry && (
        <>
          <Text style={styles.price}>
            {entry.sold ? t('album.sales', { count: entry.sold, price: money(entry.best) }) : t('album.notSold')}
          </Text>
          {(entry.gem || entry.fake) && (
            <View style={styles.tags}>
              {entry.gem && <Tag text={t('album.foundGem')} kind="gold" />}
              {entry.fake && <Tag text={t('album.foundFake')} kind="fake" />}
            </View>
          )}
        </>
      )}
    </View>
  );
}

function CustomerCard({ def, known }: { def: CustomerDef; known: boolean }) {
  const { t } = useGameText();
  const body = useMemo(
    () => (known ? drawBody(def.id) : drawBody(def.id).map((r) => ({ ...r, c: SILHOUETTE }))),
    [def.id, known],
  );
  const faces = useMemo(() => EXPRESSIONS.map((e) => [e, drawFace(def.id, e)] as const), [def.id]);
  const name = known ? t(`customers.${def.id}.name`) : t('album.unknown');
  return (
    <View style={[styles.cust, !known && styles.locked]}>
      <PixelArt rects={body} w={BODY_SIZE.w} h={BODY_SIZE.h} scale={3} label={name} />
      <View style={styles.custInfo}>
        <Text style={styles.custName}>{name}</Text>
        {known ? (
          <>
            <Text style={styles.custLine}>“{t(`customers.${def.id}.line`)}”</Text>
            <Text style={styles.custStat}>
              {t('album.budget')}: {t(`levels.${def.budget}`)} · {t('album.patience')}: {t(`levels.${def.patience}`)}
            </Text>
            <View style={styles.faces}>
              {faces.map(([e, rects]) => (
                <View key={e} style={styles.face}>
                  <View style={styles.faceFrame}>
                    <PixelArt rects={rects} w={FACE_SIZE.w} h={FACE_SIZE.h} scale={2} label={t(`expressions.${e}`)} />
                  </View>
                  <Text style={styles.faceLabel}>{t(`expressions.${e}`)}</Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.custStat}>{t('album.unmet')}</Text>
        )}
      </View>
    </View>
  );
}

/** Tanıdık: yüz, ad, ne zaman geldiği ve dostluk kalpleri. Tanışmadıysan gölge. */
function RegularCard({ def, level }: { def: RegularDef; level?: number }) {
  const { t } = useGameText();
  const known = level !== undefined;
  const face = useMemo(() => drawFace(def.type, 'happy'), [def.type]);
  const name = known ? t(`regulars.${def.id}.name`) : t('album.unknown');
  return (
    <View style={[styles.cust, !known && styles.locked]}>
      {known ? (
        <View style={styles.faceFrame}>
          <PixelArt rects={face} w={FACE_SIZE.w} h={FACE_SIZE.h} scale={3} label={name} />
        </View>
      ) : (
        // yüz portresi kare doldurduğu için gölgesi düz kutu olur; soru işareti daha anlaşılır
        <View style={[styles.faceFrame, styles.unknownFace]}>
          <Text style={styles.unknownMark}>?</Text>
        </View>
      )}
      <View style={styles.custInfo}>
        <Text style={styles.custName}>{name}</Text>
        {known ? (
          <>
            <Text style={styles.custStat}>{t(`regulars.${def.id}.when`)}</Text>
            <Text style={styles.hearts} accessibilityLabel={`${level}/${FRIEND_MAX}`}>
              <Text style={{ color: colors.accent }}>{'♥'.repeat(level)}</Text>
              <Text style={{ color: colors.line }}>{'♥'.repeat(FRIEND_MAX - level)}</Text>
            </Text>
          </>
        ) : (
          <Text style={styles.custStat}>{t('regulars.unknown')}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hearts: { fontSize: 18, letterSpacing: 2 },
  unknownFace: {
    width: FACE_SIZE.w * 3 + 4,
    height: FACE_SIZE.h * 3 + 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SILHOUETTE,
    borderColor: '#b9ab94',
  },
  unknownMark: { fontFamily: fonts.pixel, fontSize: 36, color: '#ece5d6' },
  group: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  item: { backgroundColor: colors.surface, padding: 8, gap: 2, ...block },
  locked: { backgroundColor: '#ece5d6', borderColor: '#b9ab94' },
  spriteBox: { height: 76, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 },
  itemName: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink, minHeight: 32 },
  price: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 2 },
  cust: { flexDirection: 'row', gap: 12, backgroundColor: colors.surface, padding: 12, ...block },
  custInfo: { flex: 1, gap: 4 },
  custName: { fontFamily: fonts.pixel, fontSize: 20, color: colors.ink },
  custLine: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  custStat: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  faces: { flexDirection: 'row', gap: 8, marginTop: 4 },
  face: { alignItems: 'center', gap: 2 },
  faceFrame: { borderWidth: 2, borderColor: colors.ink, borderRadius: 2 },
  faceLabel: { fontFamily: fonts.bold, fontSize: 10, color: colors.muted },
});
