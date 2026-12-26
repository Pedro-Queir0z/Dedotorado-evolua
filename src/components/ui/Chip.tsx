import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { alpha, colors, fonts } from '@/theme';
import { hapticLight } from '@/utils/haptics';
import { Mci, type IconName } from './Icon';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  accent?: string;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Pill selecionável (filtros, grupos musculares, modalidades). */
export function Chip({ label, selected = false, onPress, icon, accent = colors.lime, disabled, compact = false, style, testID }: ChipProps) {
  const fg = selected ? accent : colors.textSecondary;
  const content = (
    <>
      {icon ? <Mci name={icon} size={compact ? 14 : 16} color={fg} /> : null}
      <Text
        numberOfLines={1}
        style={{
          color: selected ? accent : colors.textSecondary,
          fontFamily: fonts.semibold,
          fontSize: compact ? 11.5 : 12.5,
          letterSpacing: 0.05,
        }}
      >
        {label}
      </Text>
    </>
  );

  const baseStyle = [
    styles.base,
    compact ? styles.compact : styles.regular,
    {
      backgroundColor: selected ? alpha(accent, 0.14) : colors.surfaceHigh,
      borderColor: selected ? alpha(accent, 0.45) : colors.borderLight,
    },
    style,
  ];

  if (!onPress) {
    return (
      <View testID={testID} style={baseStyle}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={() => {
        hapticLight();
        onPress();
      }}
      style={({ pressed }) => [baseStyle, pressed ? styles.pressed : null, disabled ? styles.disabled : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
  },
  regular: {
    height: 38,
    paddingHorizontal: 14,
    gap: 6,
  },
  compact: {
    height: 30,
    paddingHorizontal: 10,
    gap: 5,
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.4,
  },
});
