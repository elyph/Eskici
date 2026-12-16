// Ses efektleri, müzik ve titreşim. Ayarlardan kapatılabilir; hata olursa sessizce geçer
// (oyun asla bunun yüzünden çökmesin). 1. oyundaki yapının aynısı.
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { useSettings } from '@/i18n/settings';

// scripts/make-sounds.mjs ile üretildi
const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  buy: require('../../assets/sounds/buy.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  dust: require('../../assets/sounds/dust.wav'),
  gem: require('../../assets/sounds/gem.wav'),
  bad: require('../../assets/sounds/bad.wav'),
  gavel: require('../../assets/sounds/gavel.wav'),
  goal: require('../../assets/sounds/goal.wav'),
};
const MUSIC = require('../../assets/sounds/music.wav');
const MUSIC_VOLUME = 0.2;
export type Sfx = keyof typeof SOURCES;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
let modeSet = false;

/** Telefon sessizdeyken oyun sesi ve müzik çalmasın (bir kez ayarlanır). */
function ensureAudioMode(): void {
  if (modeSet) return;
  modeSet = true;
  setAudioModeAsync({ playsInSilentMode: false }).catch(() => {});
}

export function playSfx(name: Sfx): void {
  // tarayıcılar ilk dokunuştan önce sese izin vermez: müzik bekliyorsa şimdi başlat
  resumeMusicIfNeeded();
  if (!useSettings.getState().sound) return;
  try {
    ensureAudioMode();
    const p = (players[name] ??= createAudioPlayer(SOURCES[name]));
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // ses çalınamadıysa önemli değil
  }
}

export function haptic(kind: 'light' | 'success' | 'warning'): void {
  if (!useSettings.getState().haptics || Platform.OS === 'web') return;
  const run =
    kind === 'light'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(
          kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
        );
  run.catch(() => {});
}

let music: AudioPlayer | null = null;

function resumeMusicIfNeeded(): void {
  try {
    if (music && useSettings.getState().music && !music.playing && AppState.currentState !== 'background') music.play();
  } catch {
    // önemli değil
  }
}

/** Arka plan müziği: ayar açıkken ve uygulama öndeyken döngüde çalar. Kök düzende bir kez kullanılır. */
export function useMusic(): void {
  const on = useSettings((s) => s.music);
  useEffect(() => {
    const sync = (active: boolean) => {
      try {
        if (on && active) {
          ensureAudioMode();
          if (!music) {
            music = createAudioPlayer(MUSIC);
            music.loop = true;
            music.volume = MUSIC_VOLUME;
          }
          music.play();
        } else music?.pause();
      } catch {
        // müzik çalınamazsa oyun devam eder
      }
    };
    sync(AppState.currentState === 'active' || Platform.OS === 'web');
    const sub = AppState.addEventListener('change', (st) => sync(st === 'active'));
    return () => sub.remove();
  }, [on]);
}
