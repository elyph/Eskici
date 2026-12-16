import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { haptic, playSfx, type Sfx } from '@/ui/feedback';

import * as E from './engine';
import type { Fail, GameState, GoalId, HaggleLevel, Outcome, UpgradeId } from './types';

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/** Ekranın altında kısa süre görünen uyarı (kaydedilmez). seq her uyarıda artar. */
export type Notice = {
  seq: number;
  key: Fail | 'gem' | 'replica' | 'goal' | 'moved' | 'repaired' | 'repairFail' | 'cleaned' | 'offended' | 'loan' | 'downgrade';
  goal?: GoalId;
  tier?: number;
};

/** Hazine anı: lupayla hazine çıkınca tam ekran kutlama (kaydedilmez) */
export type Reveal = { item: GameState['stock'][number]['item']; from: number; to: number; cost: number };

type GameStore = {
  game: GameState;
  notice: Notice | null;
  reveal: Reveal | null;
  closeReveal: () => void;
  inspect: (uid: number) => void;
  haggle: (uid: number, level: HaggleLevel) => void;
  workshop: (uid: number) => void;
  buy: (uid: number) => void;
  upgrade: (id: UpgradeId) => void;
  open: () => void;
  accept: () => void;
  counter: (price: number) => void;
  sendAway: () => void;
  tellReplica: () => void;
  next: () => void;
  close: () => void;
  nextDay: () => void;
  auctionRaise: () => void;
  auctionPass: () => void;
  moveVenue: () => void;
  bailout: () => void;
  reset: () => void;
};

/** Oyun durumu. Her değişiklik cihaza otomatik kaydedilir. */
export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      const notify = (key: Notice['key'], extra: Partial<Notice> = {}) =>
        set({ notice: { seq: (get().notice?.seq ?? 0) + 1, key, ...extra } });
      /**
       * Motor fonksiyonunu çalıştırır. Başarılıysa sfx sesi çalar; başarısızsa uyarı ve titreşim.
       * Yeni hedef tamamlandıysa kutlama (sesi ve bildirimi diğerlerinin önüne geçer).
       */
      const run = (o: Outcome, sfx?: Sfx) => {
        if (o.ok) {
          const before = get().game.goals.length;
          set({ game: o.state });
          const fresh = o.state.goals.slice(before);
          if (fresh.length) {
            notify('goal', { goal: fresh[fresh.length - 1] });
            playSfx('goal');
            haptic('success');
          } else if (sfx) playSfx(sfx);
        } else if (o.reason !== 'invalid') {
          notify(o.reason);
          haptic('warning');
        }
        return o;
      };
      /** Pazarlık hamlesinden sonra: satıldıysa kasa sesi, kızıp gittiyse vızıltı. */
      const haggleStep = (o: Outcome) => {
        const end = o.ok ? o.state.visit?.end : null;
        const sfx: Sfx = !end ? 'tap' : end.kind === 'sold' ? 'coin' : end.angry ? 'bad' : 'tap';
        run(o, sfx);
        if (end?.kind === 'sold') haptic('success');
        else if (end?.kind === 'left' && end.angry) haptic('warning');
      };
      return {
        game: E.createGame(newSeed()),
        notice: null,
        reveal: null,
        closeReveal: () => set({ reveal: null }),
        inspect: (uid) => {
          const o = E.inspect(get().game, uid);
          const lot = o.ok ? [...o.state.offers, ...o.state.stock].find((l) => l.uid === uid) : undefined;
          run(o, lot?.gem ? 'gem' : lot?.fake ? 'bad' : 'dust');
          if (lot?.gem) {
            // teklifteyse satıcının istediği, stoktaysa ödediğin fiyat
            set({ reveal: { item: lot.item, from: lot.perceived, to: lot.value, cost: lot.cost || lot.ask } });
            haptic('success');
          } else if (lot?.fake) notify('replica');
        },
        haggle: (uid, level) => {
          const o = run(E.haggleSeller(get().game, uid, level), 'tap');
          const lot = o.ok ? o.state.offers.find((l) => l.uid === uid) : undefined;
          if (lot?.quote === 'offended') {
            notify('offended');
            haptic('warning');
          }
        },
        workshop: (uid) => {
          const before = get().game.stock.find((l) => l.uid === uid);
          const kind = before ? E.workKind(before) : null;
          const o = run(E.workshop(get().game, uid), 'buy');
          if (!o.ok || !before) return;
          const after = o.state.stock.find((l) => l.uid === uid);
          if (kind === 'clean') notify('cleaned');
          else if (after && after.cond > before.cond) {
            notify('repaired');
            haptic('success');
          } else {
            notify('repairFail');
            haptic('warning');
          }
        },
        buy: (uid) => run(E.buy(get().game, uid), 'buy'),
        upgrade: (id) => run(E.buyUpgrade(get().game, id), 'buy'),
        open: () => run(E.openStall(get().game), 'tap'),
        accept: () => haggleStep(E.accept(get().game)),
        counter: (price) => haggleStep(E.counter(get().game, price)),
        sendAway: () => haggleStep(E.sendAway(get().game)),
        tellReplica: () => run(E.tellReplica(get().game), 'tap'),
        next: () => run(E.nextCustomer(get().game), 'tap'),
        close: () => run(E.closeStall(get().game), 'tap'),
        nextDay: () => run(E.nextDay(get().game), 'tap'),
        auctionRaise: () => {
          const o = E.auctionRaise(get().game);
          run(o, o.ok && o.state.auction?.result === 'won' ? 'goal' : 'gavel');
        },
        auctionPass: () => run(E.auctionPass(get().game), 'gavel'),
        moveVenue: () => {
          const o = run(E.moveVenue(get().game), 'goal');
          if (o.ok) {
            notify('moved', { tier: o.state.tier });
            haptic('success');
          }
        },
        bailout: () => {
          const kind = E.bailoutKind(get().game);
          if (run(E.bailout(get().game), 'goal').ok) notify(kind);
        },
        reset: () => set({ game: E.createGame(newSeed()), notice: null, reveal: null }),
      };
    },
    {
      name: 'game',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ game: s.game }),
      migrate: (persisted) => {
        const p = persisted as { game?: unknown } | undefined;
        return { game: E.migrateGame(p?.game, newSeed()) } as Partial<GameStore>;
      },
      merge: (persisted, current) => {
        const p = persisted as { game?: unknown } | undefined;
        return { ...current, game: E.migrateGame(p?.game, newSeed()) };
      },
    },
  ),
);

/** Kayıt cihazdan yüklenene kadar false. Yüklenmeden ekran çizilirse bir an yeni oyun görünür. */
export function useGameHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useGame.persist.hasHydrated());
  useEffect(() => {
    const unsub = useGame.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useGame.persist.hasHydrated());
    return unsub;
  }, []);
  return hydrated;
}
