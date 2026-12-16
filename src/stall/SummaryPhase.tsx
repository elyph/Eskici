import { StyleSheet, Text, View } from 'react-native';

import { dayTotals } from '@/game/engine';
import { GOAL, NERMIN_GIFT_REP, VENUES } from '@/game/balance';
import { useGame } from '@/game/store';
import type { DayEvent, GameState } from '@/game/types';
import { useGameText } from '@/i18n/text';
import { Button } from '@/ui/Button';
import { ItemSprite } from '@/ui/ItemSprite';
import { Body, Card } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';

/** Akşam: satışlar, ciro, kâr ve günün olayları. */
export function SummaryPhase({ g }: { g: GameState }) {
  const { t, money, who } = useGameText();
  const { nextDay } = useGame.getState();
  const { revenue, profit } = dayTotals(g);
  const eventText = (e: DayEvent): string => {
    switch (e.kind) {
      case 'rent':
      case 'fine':
        return t(`events.${e.kind}`, { amount: money(e.amount) });
      case 'recover':
        return t('events.recover', { rep: e.rep });
      case 'refund':
        return t('events.refund', { who: who(e.who), item: t(`items.${e.item}`), amount: money(e.amount), rep: e.rep });
      case 'viral':
      case 'shamed':
        return t(`events.${e.kind}`, { who: who(e.who), rep: e.rep });
      case 'goal':
        return t('events.goal', { amount: money(GOAL) });
      case 'friend':
        return t('events.friend', { who: t(`regulars.${e.regular}.name`), level: e.level });
      case 'gift':
        return t(`events.gift.${e.regular}`, { rep: NERMIN_GIFT_REP });
      case 'lead':
        return t('events.lead');
      case 'ready':
        return t('events.ready', { venue: t(`venues.${VENUES[e.tier].id}.name`) });
      case 'word':
        return t('events.word', { count: e.extra });
      case 'greedy':
        return t('events.greedy', { count: e.count, rep: e.rep });
      case 'debt':
        return e.left > 0
          ? t('events.debt', { amount: money(e.amount), left: money(e.left) })
          : t('events.debtDone', { amount: money(e.amount) });
    }
  };
  return (
    <>
      <View>
        <Text style={styles.title}>{t('summary.title', { day: g.day })}</Text>
        <Body>{t('summary.sub')}</Body>
      </View>
      <Card>
        {!g.sales.length && <Body>{t('summary.none')}</Body>}
        {g.sales.map((s, i) => (
          <View key={i} style={styles.line}>
            <View style={styles.icon}>
              <ItemSprite id={s.item} scale={2} />
            </View>
            <View style={styles.grow}>
              <Text style={styles.text}>{t(`items.${s.item}`)}</Text>
              <Text style={styles.small}>→ {who(s.who)}</Text>
            </View>
            <Text style={[styles.amount, { color: s.price >= s.cost ? colors.teal : colors.accent }]}>{money(s.price)}</Text>
          </View>
        ))}
        <View style={styles.line}>
          <Text style={[styles.text, styles.grow]}>{t('summary.revenue')}</Text>
          <Text style={styles.amount}>{money(revenue)}</Text>
        </View>
        <View style={[styles.line, styles.last]}>
          <Text style={[styles.text, styles.grow]}>{t('summary.profit')}</Text>
          <Text style={[styles.amount, { color: profit >= 0 ? colors.teal : colors.accent }]}>
            {profit >= 0 ? '+' : ''}
            {money(profit)}
          </Text>
        </View>
      </Card>
      {g.events.length > 0 && (
        <Card>
          {g.events.map((e, i) => (
            <Text key={i} style={[styles.event, (e.kind === 'goal' || e.kind === 'gift' || e.kind === 'ready' || e.kind === 'word') && styles.goal,
                e.kind === 'greedy' && styles.bad]}>
              {eventText(e)}
            </Text>
          ))}
        </Card>
      )}
      <Button big kind="go" label={t('summary.nextDay')} onPress={nextDay} />
    </>
  );
}

const styles = StyleSheet.create({
  // başlıkta gün numarası var: piksel fontta 5 ile 8 karışıyor, Nunito
  title: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  icon: { width: 36, alignItems: 'center' },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    borderStyle: 'dashed',
  },
  last: { borderBottomWidth: 0 },
  grow: { flex: 1 },
  text: { fontFamily: fonts.black, fontSize: 14, color: colors.ink },
  small: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  amount: { fontFamily: fonts.black, fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] },
  event: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  goal: { fontFamily: fonts.black, color: colors.gold },
  bad: { fontFamily: fonts.black, color: colors.accent },
});
