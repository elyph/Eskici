import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { block, colors, fonts } from './theme';

export type ButtonKind = 'go' | 'stop' | 'gold' | 'plain' | 'blue';

const BG: Record<ButtonKind, string> = {
  go: '#4f9a52',
  stop: colors.accent,
  gold: '#e7b43a',
  plain: colors.surface,
  blue: '#4f78b8',
};
const FG: Record<ButtonKind, string> = { go: '#fff', stop: '#fff', gold: colors.ink, plain: colors.ink, blue: '#fff' };

/** Piksel blok buton. Yazı Nunito: etiketlerde para var, piksel fontta ₺ yok. */
export function Button({
  label,
  onPress,
  kind = 'plain',
  disabled,
  big,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  big?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: BG[kind] },
        big && styles.big,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={[styles.text, big && styles.bigText, { color: FG[kind] }]} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { paddingVertical: 9, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', ...block },
  big: { paddingVertical: 14 },
  pressed: { borderBottomWidth: 2, marginTop: 2 },
  disabled: { opacity: 0.4 },
  text: { fontFamily: fonts.black, fontSize: 14 },
  bigText: { fontSize: 17 },
});
