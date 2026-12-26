import { StyleSheet, View } from 'react-native';

import type { CardioModality, MuscleGroup } from '@/domain/types';
import { formatTrendPercent } from '@/domain/format';
import { alpha, colors } from '@/theme';
import { AppText } from './ui/AppText';
import { Mci, type IconName } from './ui/Icon';

export interface IconBadgeProps {
  icon: string;
  color: string;
  size?: number;
  iconSize?: number;
  radius?: number;
  filled?: boolean;
}

/** Bloco de ícone com cor do grupo/modalidade. */
export function IconBadge({ icon, color, size = 40, iconSize, radius, filled = false }: IconBadgeProps) {
  return (
    <View
      style={[
        styles.iconBadge,
        {
          width: size,
          height: size,
          borderRadius: radius ?? size * 0.31,
          backgroundColor: filled ? color : alpha(color, 0.14),
          borderColor: filled ? color : alpha(color, 0.22),
        },
      ]}
    >
      <Mci
        name={icon as IconName}
        size={iconSize ?? Math.round(size * 0.5)}
        color={filled ? colors.onAccent : color}
      />
    </View>
  );
}

export function GroupIconBadge({
  group,
  size = 44,
  iconSize,
}: {
  group: Pick<MuscleGroup, 'icon' | 'color'>;
  size?: number;
  iconSize?: number;
}) {
  return <IconBadge icon={group.icon} color={group.color} size={size} iconSize={iconSize} />;
}

export function ModalityIconBadge({
  modality,
  size = 44,
  iconSize,
}: {
  modality: Pick<CardioModality, 'icon' | 'color'>;
  size?: number;
  iconSize?: number;
}) {
  return <IconBadge icon={modality.icon} color={modality.color} size={size} iconSize={iconSize} />;
}

export interface TrendBadgeProps {
  value: number | null | undefined;
  positiveIsGood?: boolean;
  /** Quando não há base de comparação, mostra "Novo" em vez de sumir. */
  showNew?: boolean;
}

export function TrendBadge({ value, positiveIsGood = true, showNew = false }: TrendBadgeProps) {
  if (value === null || value === undefined) {
    if (!showNew) return null;
    return (
      <View style={[styles.trend, { backgroundColor: colors.surfaceHigh, borderColor: colors.borderLight }]}>
        <Mci name="plus" size={12} color={colors.textSecondary} />
        <AppText variant="captionMedium" color={colors.textSecondary} style={styles.trendText}>
          Novo
        </AppText>
      </View>
    );
  }

  const rounded = Math.round(value);
  const isNeutral = rounded === 0;
  const isGood = positiveIsGood ? rounded > 0 : rounded < 0;
  const tone = isNeutral ? colors.textSecondary : isGood ? colors.lime : colors.coral;
  const icon: IconName = isNeutral ? 'minus' : rounded > 0 ? 'trending-up' : 'trending-down';

  return (
    <View style={[styles.trend, { backgroundColor: alpha(tone, 0.12), borderColor: alpha(tone, 0.26) }]}>
      <Mci name={icon} size={12} color={tone} />
      <AppText variant="captionMedium" color={tone} style={styles.trendText}>
        {formatTrendPercent(value)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    alignSelf: 'flex-start',
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  trendText: {
    fontSize: 11,
    lineHeight: 14,
  },
});
