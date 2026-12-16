import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { moveReserve, VENUES, type Venue } from '@/game/balance';
import { canMove } from '@/game/engine';
import { GOALS } from '@/game/goals';
import { useGame, useGameHydrated } from '@/game/store';
import type { GameState } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { PixelArt } from '@/pixel/PixelArt';
import { drawStall, SCENE_SIZE } from '@/pixel/scene';
import { Button } from '@/ui/Button';
import { NoticeToast } from '@/ui/NoticeToast';
import { Body, Card, Screen, Section } from '@/ui/Screen';
import { block, colors, fonts } from '@/ui/theme';

/** İlerleme: mekan basamakları (taşınma) ve kısa vadeli hedefler. */
export default function ProgressScreen() {
  const { t, money } = useGameText();
  const hydrated = useGameHydrated();
  const g = useGame((s) => s.game);
  if (!hydrated) return <Screen title={t('tabs.progress')} />;
  const done = g.goals.length;
  return (
    <Screen title={t('tabs.progress')} overlay={<NoticeToast />}>
      <Section text={t('progress.venues')} />
      {VENUES.map((v, i) => (
        <VenueCard key={v.id} v={v} tier={i} g={g} />
      ))}
      <Section text={t('progress.stats')} />
      <Card>
        {(
          [
            ['statDays', String(g.day)],
            ['statSold', String(g.totalSold)],
            ['statGems', String(g.stats.gemsFound)],
            ['statBest', money(g.stats.bestDay)],
            ['statAuctions', String(g.stats.auctionsWon)],
          ] as const
        ).map(([key, value]) => (
          <View key={key} style={styles.stat}>
            <Text style={styles.goalText}>{t(`progress.${key}`)}</Text>
            <Text style={styles.statValue}>{value}</Text>
          </View>
        ))}
      </Card>
      <Section text={t('progress.goals')} />
      <Body>{t('progress.goalsHint', { count: done, total: GOALS.length })}</Body>
      <Card>
        {GOALS.map((goal) => {
          const ok = g.goals.includes(goal.id);
          return (
            <View key={goal.id} style={styles.goal}>
              <View style={[styles.check, ok && styles.checkOn]}>
                <Text style={styles.checkMark}>{ok ? '✓' : ''}</Text>
              </View>
              <Text style={[styles.goalText, ok && styles.goalDone]}>{t(`goals.${goal.id}`)}</Text>
              <Reward money={goal.reward.money} rep={goal.reward.rep} />
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

function Reward({ money: m, rep }: { money?: number; rep?: number }) {
  const { t, money } = useGameText();
  return (
    <Text style={styles.reward}>
      {m ? t('progress.rewardMoney', { money: money(m) }) : t('progress.rewardRep', { rep })}
    </Text>
  );
}

/** Bir mekan: küçük sahne önizlemesi, açıklama, şartlar ve (sıradakiyse) taşın butonu. */
function VenueCard({ v, tier, g }: { v: Venue; tier: number; g: GameState }) {
  const { t, money } = useGameText();
  const moveVenue = useGame((s) => s.moveVenue);
  const here = tier === g.tier;
  const past = tier < g.tier;
  const next = tier === g.tier + 1;
  const rects = useMemo(() => drawStall({ items: ['saat', 'vazo', 'gramofon', 'kamera'], venue: tier }), [tier]);
  const why = next ? canMove(g) : null;
  const reqs: [string, boolean][] = [
    [t('progress.needMoney', { cost: money(v.cost) }), g.money >= v.cost],
    [t('progress.needReserve', { reserve: money(moveReserve(v)), total: money(v.cost + moveReserve(v)) }), g.money >= v.cost + moveReserve(v)],
    [t('progress.needRep', { rep: v.rep }), g.rep >= v.rep],
  ];
  if (v.gems) reqs.push([t('progress.needGems', { gems: v.gems }), g.gems >= v.gems]);
  return (
    <View style={[styles.venue, here && styles.venueHere, tier > g.tier + 1 && styles.venueFar]}>
      <View style={styles.preview}>
        <PixelArt rects={rects} w={SCENE_SIZE.w} h={SCENE_SIZE.h} fill label={t(`venues.${v.id}.name`)} />
      </View>
      <View style={styles.venueInfo}>
        <Text style={styles.venueName}>{t(`venues.${v.id}.name`)}</Text>
        {here && <Text style={styles.here}>{t('progress.current')}</Text>}
        <Text style={styles.small}>{t(`venues.${v.id}.desc`)}</Text>
        <Text style={styles.small}>{t('progress.rent', { rent: money(v.rent) })}</Text>
        {!past && !here && (
          <View style={styles.reqs}>
            {reqs.map(([label, met]) => (
              <Text key={label} style={[styles.req, { color: met ? colors.teal : colors.muted }]}>
                {met ? '✓' : '·'} {label}
              </Text>
            ))}
          </View>
        )}
        {next && (
          <Button
            kind="go"
            label={t('progress.move', { cost: money(v.cost) })}
            onPress={moveVenue}
            disabled={why !== null || g.phase !== 'buy'}
          />
        )}
        {next && why === null && g.phase !== 'buy' && <Text style={styles.small}>{t('progress.moveOnlyMorning')}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  venue: { flexDirection: 'row', gap: 10, backgroundColor: colors.surface, padding: 10, ...block },
  venueHere: { backgroundColor: colors.tintGold },
  venueFar: { opacity: 0.6 },
  preview: { width: 110, borderWidth: 2, borderColor: colors.ink, borderRadius: 2, overflow: 'hidden', alignSelf: 'flex-start' },
  venueInfo: { flex: 1, gap: 3 },
  venueName: { fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  here: { fontFamily: fonts.black, fontSize: 12, color: colors.accent },
  small: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  reqs: { gap: 1, marginVertical: 2 },
  req: { fontFamily: fonts.black, fontSize: 12 },
  stat: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statValue: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { width: 22, height: 22, borderWidth: 2, borderColor: colors.ink, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.teal },
  checkMark: { fontFamily: fonts.black, fontSize: 14, color: '#fff', lineHeight: 16 },
  goalText: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  goalDone: { color: colors.muted, textDecorationLine: 'line-through' },
  reward: { fontFamily: fonts.black, fontSize: 12, color: colors.gold },
});
