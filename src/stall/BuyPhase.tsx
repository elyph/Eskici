import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { maxRepairs, nextVenue, rent, UPGRADE_COSTS, UPGRADES, venue } from '@/game/balance';
import { bailoutAmount, bailoutKind, isStuck, lotInspectFee, upgradeCost, workFee, workKind } from '@/game/engine';
import { useGame } from '@/game/store';
import type { GameState, UpgradeId } from '@/game/types';
import { useGameText } from '@/i18n/text';
import type { SpriteId } from '@/pixel/sprites';
import { Button } from '@/ui/Button';
import { ItemSprite } from '@/ui/ItemSprite';
import { Body, Card } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';
import { LotHeader, stallItem, useValueText } from './LotInfo';
import { AuctionPanel } from './AuctionPanel';
import { StallScene } from './StallScene';
import { TodayCard } from './TodayCard';

type Tab = 'offers' | 'stock' | 'upgrades' | 'auction';

const UPGRADE_ICON: Record<UpgradeId, SpriteId> = { stall: 'sepet', lupa: 'durbun', workshop: 'utu', permit: 'kitap' };

/** Sabah: teklifler, stok ve geliştirmeler; altta "Tezgahı aç". */
export function BuyPhase({ g }: { g: GameState }) {
  const { t, money } = useGameText();
  const [tab, setTab] = useState<Tab>('offers');
  const open = useGame((s) => s.open);
  const bailout = useGame((s) => s.bailout);
  const stuck = isStuck(g);
  const help = bailoutKind(g);
  const next = nextVenue(g);
  const tabs: [Tab, string][] = [
    ['offers', t('buy.offers', { count: g.offers.length })],
    ['stock', t('buy.stock', { count: g.stock.length })],
    ['upgrades', t('buy.upgrades')],
  ];
  // müzayede sadece çıktığı gün görünür
  if (g.auction) tabs.splice(2, 0, ['auction', t('auction.tab')]);
  const current: Tab = tab === 'auction' && !g.auction ? 'offers' : tab;
  return (
    <>
      <View>
        <Text style={styles.title}>{t('buy.title')}</Text>
        <Body>
          {t('buy.sub')} {next && t('stall.goal', { venue: t(`venues.${next.id}.name`), cost: money(next.cost) })}
        </Body>
      </View>
      <TodayCard g={g} />
      {stuck && (
        <Card tint={colors.tintRed}>
          <Text style={styles.won}>
            {t(help === 'loan' ? 'buy.broke' : 'buy.brokeShop', {
              venue: t(`venues.${venue(g).id}.name`),
            })}
          </Text>
          {g.bailouts > 0 && <Text style={styles.warn}>{t('buy.brokeRep')}</Text>}
          <Button
            big
            kind="go"
            label={t(help === 'loan' ? 'buy.borrow' : 'buy.handOver', { price: money(bailoutAmount(g)) })}
            onPress={bailout}
          />
        </Card>
      )}
      {!next && (
        <Card tint={colors.tintGold}>
          <Text style={styles.won}>{t('stall.finished')}</Text>
        </Card>
      )}
      <View style={styles.tabs} accessibilityRole="tablist">
        {tabs.map(([id, label]) => (
          <Pressable
            key={id}
            onPress={() => setTab(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: current === id }}
            style={[styles.tab, current === id && styles.tabOn, id === 'auction' && !g.auction?.result && styles.tabHot]}
          >
            <Text style={styles.tabText} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      {current === 'offers' && <Offers g={g} />}
      {current === 'stock' && <Stock g={g} />}
      {current === 'auction' && <AuctionPanel g={g} />}
      {current === 'upgrades' && <Upgrades g={g} />}
      {!stuck && <Button big kind="stop" label={t('buy.open', { count: g.stock.length })} onPress={open} />}
    </>
  );
}

function Offers({ g }: { g: GameState }) {
  const { t, money, quote } = useGameText();
  const valueText = useValueText();
  const { inspect, haggle, buy } = useGame.getState();
  if (!g.offers.length) return <Body>{t('buy.noOffers')}</Body>;
  return g.offers.map((lot) => (
    <Card key={lot.uid}>
      <LotHeader lot={lot} sub={`${t(`sources.${lot.source}.name`)} · ${valueText(lot)}`} />
      <Text style={[styles.quote, lot.quote === 'offended' && styles.offended]}>“{quote(lot)}”</Text>
      {lot.quote === 'intro' && (
        <View style={styles.btns}>
          <Button kind="gold" label={t('buy.haggleSoft')} onPress={() => haggle(lot.uid, 'soft')} style={styles.grow} />
          <Button kind="gold" label={t('buy.haggleHard')} onPress={() => haggle(lot.uid, 'hard')} style={styles.grow} />
        </View>
      )}
      {lot.quote !== 'offended' && (
        <View style={styles.btns}>
          <Button
            label={lot.seen ? t('buy.inspected') : t('buy.inspectFor', { price: money(lotInspectFee(lot)) })}
            onPress={() => inspect(lot.uid)}
            disabled={lot.seen || g.lupa <= 0}
          />
          <Button kind="go" label={t('buy.buyFor', { price: money(lot.ask) })} onPress={() => buy(lot.uid)} style={styles.grow} />
        </View>
      )}
    </Card>
  ));
}

function Stock({ g }: { g: GameState }) {
  const { t, money } = useGameText();
  const valueText = useValueText();
  const inspect = useGame((s) => s.inspect);
  const workshop = useGame((s) => s.workshop);
  return (
    <>
      <StallScene items={g.stock.map(stallItem)} rain={g.today.weather === 'rain'} festive={g.today.holiday} venue={g.tier} />
      {!g.stock.length && <Body>{t('buy.noStock')}</Body>}
      {g.stock.length > 0 && <Body>{t('buy.workshopLeft', { count: g.repairs, max: maxRepairs(g) })}</Body>}
      {g.stock.map((lot) => {
        const work = workKind(lot);
        return (
          <Card key={lot.uid}>
            <LotHeader lot={lot} sub={`${t('buy.paid', { price: money(lot.cost) })} · ${valueText(lot)}`} />
            {(!lot.seen || work) && (
              <View style={styles.btns}>
                {!lot.seen && (
                  <Button
                    label={t('buy.inspectFor', { price: money(lotInspectFee(lot)) })}
                    onPress={() => inspect(lot.uid)}
                    disabled={g.lupa <= 0}
                    style={styles.grow}
                  />
                )}
                {work && (
                  <Button
                    kind="blue"
                    label={t(work === 'repair' ? 'buy.repairFor' : 'buy.cleanFor', { price: money(workFee(lot)) })}
                    onPress={() => workshop(lot.uid)}
                    disabled={g.repairs <= 0}
                    style={styles.grow}
                  />
                )}
              </View>
            )}
            {lot.seen && lot.cond === 0 && work === 'repair' && <Text style={styles.hint}>{t('buy.repairRisk')}</Text>}
          </Card>
        );
      })}
    </>
  );
}

function Upgrades({ g }: { g: GameState }) {
  const { t, money } = useGameText();
  const upgrade = useGame((s) => s.upgrade);
  return (
    <>
      {UPGRADES.map((id) => {
        const cost = upgradeCost(g, id);
        return (
          <Card key={id}>
            <View style={styles.upRow}>
              <View style={styles.upIcon}>
                <ItemSprite id={UPGRADE_ICON[id]} scale={3} />
              </View>
              <View style={styles.grow}>
                <Text style={styles.upName}>
                  {t(`upgrades.${id}.name`)}{' '}
                  <Text style={styles.upLevel}>{t('buy.level', { lv: g.upg[id], max: UPGRADE_COSTS[id].length })}</Text>
                </Text>
                <Text style={styles.upDesc}>{t(`upgrades.${id}.desc`)}</Text>
              </View>
              <Button
                kind="go"
                label={cost === null ? t('buy.maxed') : money(cost)}
                onPress={() => upgrade(id)}
                disabled={cost === null}
              />
            </View>
          </Card>
        );
      })}
      <Body>{t('buy.rent', { price: money(rent(g)) })}</Body>
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.pixel, fontSize: 22, color: colors.ink },
  won: { fontFamily: fonts.black, fontSize: 15, color: colors.ink, textAlign: 'center' },
  warn: { fontFamily: fonts.bold, fontSize: 13, color: colors.accent, textAlign: 'center' },
  offended: { color: colors.accent, fontStyle: 'normal' },
  hint: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.ink,
    borderRadius: 4,
  },
  tabOn: { backgroundColor: colors.tintGold, borderBottomWidth: 4 },
  tabHot: { borderColor: colors.accent },
  tabText: { fontFamily: fonts.black, fontSize: 13, color: colors.ink },
  quote: { fontFamily: fonts.bold, fontStyle: 'italic', fontSize: 13, color: colors.muted },
  btns: { flexDirection: 'row', gap: 6 },
  grow: { flex: 1 },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  upIcon: { width: 54, height: 58, alignItems: 'center', justifyContent: 'center' },
  upName: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  upLevel: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  upDesc: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
});
