import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from './theme';

export type TagKind = 'bad' | 'mid' | 'good' | 'gold' | 'fake';

const STYLE: Record<TagKind, { bg: string; fg: string }> = {
  bad: { bg: colors.tintRed, fg: '#8a2520' },
  mid: { bg: '#f3e3bd', fg: '#7a5208' },
  good: { bg: colors.tintTeal, fg: '#1f5d55' },
  gold: { bg: '#ffd966', fg: '#5e3e00' },
  fake: { bg: '#e4dcf5', fg: '#4f3a8f' },
};

export function Tag({ text, kind }: { text: string; kind: TagKind }) {
  const s = STYLE[kind];
  return <Text style={[styles.tag, { backgroundColor: s.bg, color: s.fg }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  tag: {
    fontFamily: fonts.black,
    fontSize: 11,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 2,
    overflow: 'hidden',
  },
});
