import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { colors, fonts, layout, shadows } from '@/theme';
import { hapticLight } from '@/utils/haptics';
import { Mci, type IconName } from './ui/Icon';

const TAB_META: Record<string, { label: string; icon: IconName; activeIcon: IconName }> = {
  index: { label: 'Início', icon: 'home-variant-outline', activeIcon: 'home-variant' },
  treinos: { label: 'Treinos', icon: 'dumbbell', activeIcon: 'dumbbell' },
  cardio: { label: 'Cardio', icon: 'heart-pulse', activeIcon: 'heart-pulse' },
  evolucao: { label: 'Evolução', icon: 'chart-line', activeIcon: 'chart-line' },
  rank: { label: 'Rank', icon: 'trophy-outline', activeIcon: 'trophy' },
};

/** Barra de abas flutuante, com identidade própria do Evolua. */
export function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = TAB_META[route.name] ?? { label: route.name, icon: 'circle' as IconName, activeIcon: 'circle' as IconName };
          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              hapticLight();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="button"
              accessibilityLabel={meta.label}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              style={({ pressed }) => [styles.item, pressed && !focused ? { opacity: 0.72 } : null]}
            >
              <View style={[styles.iconWrap, focused ? styles.iconWrapActive : null]}>
                <Mci name={focused ? meta.activeIcon : meta.icon} size={21} color={focused ? colors.lime : colors.textMuted} />
              </View>
              <Text style={[styles.label, focused ? styles.labelActive : null]} numberOfLines={1}>
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  bar: {
    width: '100%',
    maxWidth: layout.maxWidth - 28,
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRadius: 26,
    backgroundColor: '#121916',
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.floating,
  },
  item: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 44,
    height: 29,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.limeSoft,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: colors.text,
  },
});
