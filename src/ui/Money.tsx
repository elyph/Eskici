import { Text, type TextStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/game/format';
import type { Language } from '@/i18n';
import { fonts } from './theme';

/**
 * Para tutarı, her zaman Nunito ile basılır: piksel yazı tipinde ₺ yok ve 5 rakamı 8'e benziyor.
 * Para oyununda yanlış okunan rakam olmamalı.
 */
export function Money({ value, style }: { value: number; style?: TextStyle }) {
  const { i18n } = useTranslation();
  return <Text style={[style, { fontFamily: fonts.black }]}>{formatNumber(value, i18n.language as Language)}₺</Text>;
}
