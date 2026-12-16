import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { type LanguagePref, resolveLanguage } from './index';

type SettingsState = {
  language: LanguagePref;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  /** İlk açılış rehberi görüldü mü */
  introSeen: boolean;
  setLanguage: (language: LanguagePref) => void;
  setSound: (on: boolean) => void;
  setMusic: (on: boolean) => void;
  setHaptics: (on: boolean) => void;
  setIntroSeen: (seen: boolean) => void;
};

/** Uygulama ayarları. Oyun kaydından ayrı tutulur, kayıt sıfırlansa da kalır. */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'system',
      sound: true,
      music: true,
      haptics: true,
      introSeen: false,
      setLanguage: (language) => {
        set({ language });
        i18n.changeLanguage(resolveLanguage(language));
      },
      setSound: (sound) => set({ sound }),
      setMusic: (music) => set({ music }),
      setHaptics: (haptics) => set({ haptics }),
      setIntroSeen: (introSeen) => set({ introSeen }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state) i18n.changeLanguage(resolveLanguage(state.language));
      },
    },
  ),
);
