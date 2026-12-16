import { type ReactNode, useEffect, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { block, colors, fonts } from './theme';

/** Sekme ekranlarının ortak iskeleti: başlık + kaydırılabilir içerik. overlay kaydırmadan bağımsız üstte durur. */
export function Screen({
  title,
  children,
  overlay,
  resetKey,
}: {
  title: string;
  children?: ReactNode;
  overlay?: ReactNode;
  /** Değişince sayfa en üste kayar (ör. sahne değişince) */
  resetKey?: string;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [resetKey]);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView ref={ref} contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {children}
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

/** Bölüm başlığı */
export function Section({ text, color = colors.accent }: { text: string; color?: string }) {
  return (
    <Text style={[styles.section, { color }]} accessibilityRole="header">
      {text}
    </Text>
  );
}

export function Card({ children, tint, style }: { children: ReactNode; tint?: string; style?: ViewStyle }) {
  return <View style={[styles.card, tint ? { backgroundColor: tint } : null, style]}>{children}</View>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  title: { fontFamily: fonts.pixel, fontSize: 32, color: colors.ink, marginTop: 4 },
  section: { fontFamily: fonts.pixel, fontSize: 20, marginTop: 8, marginBottom: -4 },
  card: { backgroundColor: colors.surface, padding: 14, gap: 10, ...block },
  body: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: colors.muted },
});
