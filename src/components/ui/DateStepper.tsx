import { Pressable, StyleSheet, View } from 'react-native';

import { addDaysKey, getDateStepperLabel, todayKey } from '@/domain/dates';
import { colors, radius } from '@/theme';
import { hapticLight } from '@/utils/haptics';
import { AppText } from './AppText';
import { Mci } from './Icon';

export interface DateStepperProps {
  value: string;
  onChange: (dateKey: string) => void;
  maxDate?: string;
  label?: string;
}

/** Seletor de data simples e cross-platform: recua/avança um dia por vez. */
export function DateStepper({ value, onChange, maxDate, label = 'Data do treino' }: DateStepperProps) {
  const today = todayKey();
  const limit = maxDate ?? today;
  const { primary, secondary } = getDateStepperLabel(value, today);
  const canGoForward = value < limit;

  const step = (amount: number) => {
    const next = addDaysKey(value, amount);
    if (next > limit) return;
    hapticLight();
    onChange(next);
  };

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <View style={styles.row}>
        <Pressable
          testID="date-prev"
          accessibilityRole="button"
          accessibilityLabel="Dia anterior"
          onPress={() => step(-1)}
          style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null]}
        >
          <Mci name="chevron-left" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.center}>
          <Mci name="calendar-month" size={18} color={colors.lime} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 14.5 }}>
              {primary}
            </AppText>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11.5 }}>
              {secondary}
            </AppText>
          </View>
        </View>

        <Pressable
          testID="date-next"
          accessibilityRole="button"
          accessibilityLabel="Próximo dia"
          accessibilityState={{ disabled: !canGoForward }}
          disabled={!canGoForward}
          onPress={() => step(1)}
          style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null, !canGoForward ? styles.disabled : null]}
        >
          <Mci name="chevron-right" size={22} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 7,
  },
  label: {
    fontSize: 10.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  arrow: {
    width: 46,
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  center: {
    flex: 1,
    height: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
  },
  pressed: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.3,
  },
});
