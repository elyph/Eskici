import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import en from './en.json';
import tr from './tr.json';

export type Language = 'tr' | 'en';
/** Kullanıcının ayarlardaki seçimi. 'system' cihaz dilini izler. */
export type LanguagePref = Language | 'system';

export const LANGUAGES: Language[] = ['tr', 'en'];

/** Cihaz dili Türkçe ise 'tr', değilse 'en'. */
export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return code === 'tr' ? 'tr' : 'en';
}

export function resolveLanguage(pref: LanguagePref): Language {
  return pref === 'system' ? deviceLanguage() : pref;
}

i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
