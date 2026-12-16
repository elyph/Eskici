// Piksel pazar teması: tasarim/piksel.html'deki renklerle aynı tutulur.
// Köşeler sert (piksel hissi), kontur koyu kahve, gölgeler blok halinde.
export const colors = {
  bg: '#efeadf',
  surface: '#fbf8f1',
  ink: '#2b1d16',
  text: '#2b1d16',
  muted: '#6a5a4c',
  line: '#dcd2c0',
  accent: '#a8322c',
  gold: '#c99a2e',
  teal: '#2e7d73',
  tabInactive: '#9a8a7a',
  tintGold: '#fff1c4',
  tintRed: '#f8d9d4',
  tintTeal: '#d4ece6',
} as const;

export const fonts = {
  /** Başlıklar ve sayılar: piksel yazı */
  pixel: 'PixelifySans_700Bold',
  pixelMedium: 'PixelifySans_500Medium',
  /** Okunması gereken metinler */
  bold: 'Nunito_700Bold',
  black: 'Nunito_900Black',
} as const;

export const radius = { sm: 2, md: 4 } as const;

/** Koyu kontur + sert alt gölge: kart ve butonların ortak dili. */
export const block = {
  borderWidth: 2,
  borderColor: colors.ink,
  borderBottomWidth: 4,
  borderRadius: radius.md,
} as const;
