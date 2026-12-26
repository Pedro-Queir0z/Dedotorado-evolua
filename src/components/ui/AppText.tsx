import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { colors, fonts } from '@/theme';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'body'
  | 'bodyMedium'
  | 'bodySemibold'
  | 'caption'
  | 'captionMedium'
  | 'label'
  | 'numberLarge'
  | 'number'
  | 'numberSmall'
  | 'numberMedium';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

export function AppText({ variant = 'body', color, align, style, children, ...rest }: AppTextProps) {
  return (
    <Text {...rest} style={[styles[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  display: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 39,
    letterSpacing: -1.1,
  },
  h1: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.8,
  },
  h2: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.5,
  },
  h3: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
  },
  body: {
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  bodyMedium: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 21,
  },
  bodySemibold: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    color: colors.textSecondary,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  captionMedium: {
    color: colors.textSecondary,
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 17,
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.05,
    textTransform: 'uppercase',
  },
  numberLarge: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  number: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  numberSmall: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  numberMedium: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
});
