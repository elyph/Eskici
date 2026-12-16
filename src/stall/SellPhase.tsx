import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { marketRange, r5 } from '@/game/balance';
import { canTellReplica } from '@/game/engine';
import { itemDef } from '@/game/items';
import { useGame } from '@/game/store';
import type { GameState, Visit } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { PixelArt } from '@/pixel/PixelArt';
import { drawFace, type Expression, FACE_SIZE } from '@/pixel/people';
import { Button } from '@/ui/Button';
import { Body, Card } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';
import { LotHeader, stallItem } from './LotInfo';
import { type CustomerMove, StallScene } from './StallScene';

/** Repliğe göre yüz ifadesi */
function expression(v: Visit): Expression {
  if (v.line.mood === 'mad' || v.line.mood === 'replica') return 'angry';
  if (v.line.mood === 'gem' || v.line.shout) return 'shocked';
  return 'happy';
}

/** Gün içi: müşteri gelir, teklif verir, pazarlık edilir. */
export function SellPhase({ g }: { g: GameState }) {
  const { t, money, who, line } = useGameText();
  const v = g.visit!;
  const lotIndex = g.stock.findIndex((l) => l.uid === v.lot);
  const lot = g.stock[lotIndex];
  const revenue = g.sales.reduce((a, s) => a + s.price, 0);
  const face = useMemo(() => drawFace(v.who.type, expression(v)), [v]);
  // her müşteri günün sırasıyla tanınır (queue her gelişte azalır)
  const customerKey = `${g.day}:${g.queue}`;
  const move: CustomerMove = !v.end ? 'arrive' : v.end.kind === 'sold' ? 'happy' : 'leave';
  // satılan mal stoktan düştüğü için sahnede de kaybolur; müşteri sevinçle zıplar

  return (
    <>
      <View>
        <Text style={styles.title}>{t('sell.title')}</Text>
        <Body>{t('sell.queue', { count: g.queue })}</Body>
      </View>
      <StallScene
        items={g.stock.map(stallItem)}
        customer={v.who.type}
        customerKey={customerKey}
        move={move}
        focus={lotIndex}
        rain={g.today.weather === 'rain'}
        festive={g.today.holiday}
        venue={g.tier}
      />
      <Card>
        <View style={styles.talk}>
          <View style={styles.face}>
            <PixelArt rects={face} w={FACE_SIZE.w} h={FACE_SIZE.h} scale={4} label={who(v.who)} />
          </View>
          <View style={styles.bubble}>
            <View style={styles.tail} />
            <Text style={styles.bubbleText}>{line(v.who, v.line, v.offer)}</Text>
          </View>
        </View>
        <View style={styles.who}>
          <View style={styles.grow}>
            <Text style={styles.name}>{who(v.who)}</Text>
            {!v.end && (
              <Text style={styles.hearts} accessibilityLabel={`${t('sell.patience')}: ${v.hearts}/${v.heartsMax}`}>
                {t('sell.patience')}{' '}
                <Text style={{ color: colors.accent }}>{'♥'.repeat(Math.max(0, v.hearts))}</Text>
                <Text style={{ color: colors.line }}>{'♥'.repeat(Math.max(0, v.heartsMax - Math.max(0, v.hearts)))}</Text>
              </Text>
            )}
          </View>
        </View>
        {lot && <LotHeader lot={lot} sub={t('buy.paid', { price: money(lot.cost) })} />}
        {v.end ? <Result g={g} v={v} /> : lot && <Haggle g={g} v={v} />}
      </Card>
      {g.sales.length > 0 && <Body>{t('sell.today', { count: g.sales.length, revenue: money(revenue) })}</Body>}
    </>
  );
}

/** Tek dokunuşla söylenen fiyatlar: teklifin katları */
const QUICK = [1.2, 1.5, 2];

function Haggle({ g, v }: { g: GameState; v: Visit }) {
  const { t, money } = useGameText();
  const { accept, counter, sendAway, tellReplica } = useGame.getState();
  const lot = g.stock.find((l) => l.uid === v.lot)!;
  const lo = v.offer;
  const hi = Math.max(r5(v.offer * 3), v.offer + 50);
  const start = Math.min(hi, v.last ? Math.max(lo, r5(v.last * 0.92)) : r5(v.offer * 1.6));
  // teklif değişince fiyat yeniden önerilir
  const [state, setState] = useState({ key: `${v.lot}:${v.offer}:${v.hearts}`, price: start });
  const key = `${v.lot}:${v.offer}:${v.hearts}`;
  const price = state.key === key ? state.price : start;
  const stepSize = Math.max(5, r5(v.offer * 0.05));
  const setPrice = (p: number) => setState({ key, price: Math.max(lo, Math.min(hi, p)) });
  const [mlo, mhi] = marketRange(itemDef(lot.item).value * lot.mul);

  return (
    <>
      <View style={styles.info}>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>{t('sell.yourCost')}</Text>
          <Text style={styles.infoValue}>{money(lot.cost)}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>{lot.seen ? t('sell.realValue') : t('sell.marketRange')}</Text>
          <Text style={styles.infoValue} numberOfLines={1} adjustsFontSizeToFit>
            {lot.seen ? money(lot.value) : `${money(mlo)}–${money(mhi)}`}
          </Text>
        </View>
      </View>
      <View style={styles.offer}>
        <Text style={styles.offerValue}>{money(v.offer)}</Text>
        <Text style={styles.offerLabel}>{t('sell.offer')}</Text>
      </View>
      <Text style={styles.infoLabel}>{t('sell.quick')}</Text>
      <View style={styles.btns}>
        {QUICK.map((k) => {
          const p = Math.max(v.offer + 5, r5(v.offer * k));
          return (
            <Button key={k} kind="blue" label={money(p)} onPress={() => counter(p)} style={styles.grow} />
          );
        })}
      </View>
      <View style={styles.priceRow}>
        <Button label="−−" onPress={() => setPrice(price - stepSize * 5)} disabled={price <= lo} />
        <Button label="−" onPress={() => setPrice(price - stepSize)} disabled={price <= lo} />
        <View style={styles.priceBox}>
          <Text style={styles.infoLabel}>{t('sell.yourPrice')}</Text>
          <Text style={styles.price}>{money(price)}</Text>
        </View>
        <Button label="+" onPress={() => setPrice(price + stepSize)} disabled={price >= hi} />
        <Button label="++" onPress={() => setPrice(price + stepSize * 5)} disabled={price >= hi} />
      </View>
      <View style={styles.btns}>
        <Button kind="go" label={t('sell.accept', { price: money(v.offer) })} onPress={accept} style={styles.grow} />
        <Button label={t('sell.say')} onPress={() => counter(price)} style={styles.grow} />
      </View>
      <View style={styles.btns}>
        {canTellReplica(g) && <Button kind="gold" label={t('sell.tell')} onPress={tellReplica} style={styles.grow} />}
        <Button kind="stop" label={t('sell.send')} onPress={sendAway} style={styles.grow} />
      </View>
    </>
  );
}

function Result({ g, v }: { g: GameState; v: Visit }) {
  const { t, money } = useGameText();
  const { next, close } = useGame.getState();
  const end = v.end!;
  const more = g.queue > 0 && g.stock.length > 0;
  return (
    <>
      <View style={styles.result}>
        {end.kind === 'sold' ? (
          <Text style={styles.resultText}>
            {t('sell.sold', { price: money(end.price) })}{' '}
            <Text style={{ color: end.profit >= 0 ? colors.teal : colors.accent }}>
              ({end.profit >= 0 ? '+' : ''}
              {money(end.profit)})
            </Text>
          </Text>
        ) : (
          <Text style={styles.resultText}>{end.angry ? t('sell.leftAngry') : t('sell.leftCalm')}</Text>
        )}
      </View>
      <Button big kind="blue" label={`${more ? t('sell.next') : t('sell.endDay')} →`} onPress={next} />
      {more && <Button label={t('sell.close')} onPress={close} />}
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.pixel, fontSize: 22, color: colors.ink },
  // büyük portre + çizgi roman balonu
  talk: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  face: { borderWidth: 2, borderColor: colors.ink, borderRadius: 2, backgroundColor: '#a9daef' },
  bubble: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  // balonun portreye bakan ucu: kenarlıklı küçük kare, 45° döndürülmüş
  tail: {
    position: 'absolute',
    left: -7,
    top: 18,
    width: 12,
    height: 12,
    backgroundColor: '#ffffff',
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.ink,
    transform: [{ rotate: '45deg' }],
  },
  bubbleText: { fontFamily: fonts.black, fontSize: 15, lineHeight: 20, color: colors.ink },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1 },
  name: { fontFamily: fonts.black, fontSize: 17, color: colors.ink },
  hearts: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted, letterSpacing: 1 },
  info: { flexDirection: 'row', gap: 6 },
  infoBox: { flex: 1, backgroundColor: '#f3ead8', borderRadius: 2, paddingHorizontal: 8, paddingVertical: 6 },
  infoLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  infoValue: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  offer: { alignItems: 'center' },
  offerValue: { fontFamily: fonts.black, fontSize: 30, color: colors.ink },
  offerLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted, marginTop: -4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  priceBox: { flex: 1, alignItems: 'center' },
  price: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  btns: { flexDirection: 'row', gap: 6 },
  result: { paddingVertical: 4 },
  resultText: { fontFamily: fonts.black, fontSize: 16, color: colors.ink, textAlign: 'center' },
});
