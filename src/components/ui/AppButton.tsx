import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/theme';
import { hapticLight } from '@/utils/haptics';
import { Mci, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'coral' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

const palette: Record<ButtonVariant, { bg: string; border: string; text: string; icon: string }> = {
  primary: { bg: colors.lime, border: colors.lime, text: colors.onAccent, icon: colors.onAccent },
  coral: { bg: colors.coral, border: colors.coral, text: colors.onCoral, icon: colors.onCoral },
  secondary: { bg: colors.surfaceHigh, border: colors.borderLight, text: colors.text, icon: colors.text },
  outline: { bg: 'transparent', border: colors.borderLight, text: colors.text, icon: colors.text },
  ghost: { bg: 'transparent', border: 'transparent', text: colors.lime, icon: colors.lime },
  danger: { bg: colors.dangerSoft, border: colors.dangerBorder, text: '#FF9D9D', icon: '#FF9D9D' },
};

const sizes: Record<ButtonSize, { height: number; padding: number; fontSize: number; iconSize: number; gap: number; radius: number }> = {
  sm: { height: 38, padding: 14, fontSize: 13, iconSize: 16, gap: 6, radius: radius.md },
  md: { height: 48, padding: 18, fontSize: 14, iconSize: 18, gap: 8, radius: radius.lg },
  lg: { height: 54, padding: 20, fontSize: 15, iconSize: 20, gap: 8, radius: radius.lg },
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  disabled = false,
  fullWidth = false,
  style,
  testID,
  accessibilityLabel,
}: AppButtonProps) {
  const tone = palette[variant];
  const dims = sizes[size];
  const handlePress = () => {
    if (disabled) return;
    hapticLight();
    onPress?.();
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        {
          height: dims.height,
          paddingHorizontal: dims.padding,
          gap: dims.gap,
          borderRadius: dims.radius,
          backgroundColor: tone.bg,
          borderColor: tone.border,
        },
        fullWidth ? styles.fullWidth : null,
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
    >
      {icon ? <Mci name={icon} size={dims.iconSize} color={tone.icon} /> : null}
      <Text style={{ color: tone.text, fontFamily: fonts.semibold, fontSize: dims.fontSize, letterSpacing: -0.1 }} numberOfLines={1}>
        {title}
      </Text>
      {iconRight ? <Mci name={iconRight} size={dims.iconSize} color={tone.icon} /> : null}
    </Pressable>
  );
}

/** Versão somente ícone; usada em cabeçalhos e ações compactas. */
export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'surface' | 'ghost' | 'lime' | 'coral' | 'danger' | 'dark';
  size?: number;
  iconSize?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const iconPalette: Record<NonNullable<IconButtonProps['variant']>, { bg: string; border: string; color: string }> = {
  surface: { bg: colors.surfaceHigh, border: colors.borderLight, color: colors.text },
  ghost: { bg: 'transparent', border: 'transparent', color: colors.textSecondary },
  lime: { bg: colors.limeSoft, border: colors.limeBorder, color: colors.lime },
  coral: { bg: colors.coralSoft, border: colors.coralBorder, color: colors.coral },
  danger: { bg: colors.dangerSoft, border: colors.dangerBorder, color: colors.danger },
  dark: { bg: 'rgba(6, 10, 8, 0.55)', border: 'rgba(255, 255, 255, 0.10)', color: colors.text },
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size = 42,
  iconSize,
  disabled = false,
  style,
  testID,
}: IconButtonProps) {
  const tone = iconPalette[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        if (disabled) return;
        hapticLight();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tone.bg,
          borderColor: tone.border,
        },
        disabled ? styles.disabled : null,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
    >
      <Mci name={icon} size={iconSize ?? Math.round(size * 0.48)} color={tone.color} />
    </Pressable>
  );
}

export function ButtonSpacer({ height = 8 }: { height?: number }) {
  return <View style={{ height }} />;
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  disabled: {
    opacity: 0.42,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
