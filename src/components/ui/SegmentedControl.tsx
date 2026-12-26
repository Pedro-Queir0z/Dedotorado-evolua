import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '@/theme';
import { hapticLight } from '@/utils/haptics';
import { AppText } from './AppText';

export interface SegmentOption {
  label: string;
  value: string;
  icon?: string;
}

export interface SegmentedControlProps {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  accent?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SegmentedControl({ options, value, onChange, accent = colors.lime, style, testID }: SegmentedControlProps) {
  return (
    <View style={[styles.container, style]} testID={testID}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={`${testID ?? 'segment'}-${option.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (active) return;
              hapticLight();
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.item,
              active ? { backgroundColor: accent } : null,
              pressed && !active ? { opacity: 0.75 } : null,
            ]}
          >
            <AppText
              style={{
                fontFamily: fonts.semibold,
                fontSize: 12.5,
                lineHeight: 17,
                color: active ? colors.onAccent : colors.textSecondary,
              }}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
  },
  item: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 8,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
