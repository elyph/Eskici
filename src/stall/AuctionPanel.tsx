import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useGame } from '@/game/store';
import type { GameState } from '@/game/types';
import { pickText, useGameText } from '@/i18n/text';
import { PixelArt } from '@/pixel/PixelArt';
import { drawStorage, STORAGE_SIZE } from '@/pixel/storage';
import { Button } from '@/ui/Button';
import { Body, Card } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';

/** Depo müzayedesi: kapalı depo, rakiple artırma. Bitince kapı açılır ve içindekiler görünür. */
export function AuctionPanel({ g }: { g: GameState }) {
  const { t, money } = useGameText();
  const { auctionRaise, auctionPass } = useGame.getState();
  const a = g.auction!;
  const peek = a.lots.find((l) => l.uid === a.peek)!;
  const rival = pickText(t, 'auction.rivals', a.rival);
  const done = a.result !== null;
  const rects = useMemo(
    () => drawStorage({ size: a.size, peek: peek.item, open: done, items: a.lots.map((l) => l.item) }),
    [a.size, peek.item, done, a.lots],
  );
  return (
    <>
      <View>
        <Text style={styles.title}>{t('auction.title')}</Text>
        <Body>{t('auction.sub')}</Body>
      </View>
      <View style={styles.scene}>
        <PixelArt rects={rects} w={STORAGE_SIZE.w} h={STORAGE_SIZE.h} fill label={t('auction.title')} />
      </View>
      <Card>
        <Text style={styles.theme}>{t(`auction.theme.${a.theme}`)}</Text>
        <Text style={styles.small}>
          {t(`auction.size.${a.size}`, { count: a.lots.length })} · {t('auction.peek', { item: t(`items.${peek.item}`) })}
        </Text>
        {!done ? (
          <>
            <View style={styles.bidBox}>
              <Text style={styles.small}>{t('auction.bid')}</Text>
              <Text style={styles.bid}>{money(a.bid)}</Text>
              <Text style={[styles.leader, { color: a.leader === 'you' ? colors.teal : colors.accent }]}>
                {a.leader === 'you' ? t('auction.leaderYou') : t('auction.leaderRival', { rival })}
              </Text>
            </View>
            <View style={styles.btns}>
              <Button
                kind="go"
                label={t('auction.raise', { price: money(a.bid + a.step) })}
                onPress={auctionRaise}
                disabled={a.leader === 'you'}
                style={styles.grow}
              />
              <Button kind="stop" label={t('auction.pass')} onPress={auctionPass} style={styles.grow} />
            </View>
          </>
        ) : (
          <>
            <Text style={styles.result}>
              {a.result === 'won'
                ? t('auction.won', { price: money(a.bid), count: a.lots.length })
                : t('auction.lost', { rival, price: money(a.bid) })}
            </Text>
            <Text style={styles.small}>
              {t('auction.contents')} {a.lots.map((l) => t(`items.${l.item}`)).join(', ')}
            </Text>
          </>
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.pixel, fontSize: 22, color: colors.ink },
  scene: { borderWidth: 2, borderColor: colors.ink, borderRadius: 4, overflow: 'hidden' },
  theme: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  small: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  bidBox: { alignItems: 'center', paddingVertical: 4 },
  bid: { fontFamily: fonts.black, fontSize: 30, color: colors.ink },
  leader: { fontFamily: fonts.black, fontSize: 14 },
  btns: { flexDirection: 'row', gap: 6 },
  grow: { flex: 1 },
  result: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
});
