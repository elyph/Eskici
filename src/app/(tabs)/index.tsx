import { useGame, useGameHydrated } from '@/game/store';
import { useGameText } from '@/i18n/text';
import { BuyPhase } from '@/stall/BuyPhase';
import { Hud } from '@/stall/Hud';
import { SellPhase } from '@/stall/SellPhase';
import { SummaryPhase } from '@/stall/SummaryPhase';
import { GemReveal } from '@/ui/GemReveal';
import { NoticeToast } from '@/ui/NoticeToast';
import { Screen } from '@/ui/Screen';

/** Tezgah: oyunun ana ekranı. Sabah alım → gün içi satış → akşam özet. */
export default function StallScreen() {
  const { t } = useGameText();
  const hydrated = useGameHydrated();
  const g = useGame((s) => s.game);
  if (!hydrated) return <Screen title={t('appName')} />;
  return (
    <Screen title={t('appName')} overlay={<NoticeToast />} resetKey={`${g.day}:${g.phase}:${g.queue}`}>
      <Hud g={g} />
      {g.phase === 'buy' && <BuyPhase g={g} />}
      {g.phase === 'sell' && g.visit && <SellPhase g={g} />}
      {g.phase === 'summary' && <SummaryPhase g={g} />}
      <GemReveal />
    </Screen>
  );
}
