import { StyleSheet, View } from 'react-native';

import { alpha, colors } from '@/theme';
import { AppText } from '@/components/ui/AppText';

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: BarChartDatum[];
  color: string;
  formatValue?: (value: number) => string;
  height?: number;
  testID?: string;
}

/** Gráfico de barras em Views — leve e consistente em todas as plataformas. */
export function BarChart({ data, color, formatValue = (value) => String(Math.round(value)), height = 188, testID }: BarChartProps) {
  const trackHeight = Math.max(70, height - 54);
  const maxValue = Math.max(0, ...data.map((item) => item.value));
  const lastIndex = data.length - 1;

  return (
    <View style={styles.row} testID={testID}>
      {data.map((item, index) => {
        const isCurrent = index === lastIndex;
        const ratio = maxValue > 0 ? Math.max(0, item.value) / maxValue : 0;
        const barHeight = item.value > 0 ? Math.max(8, Math.round(ratio * trackHeight)) : 0;
        return (
          <View key={`${item.label}-${index}`} style={styles.column}>
            <AppText
              variant="captionMedium"
              color={isCurrent ? color : colors.textSecondary}
              numberOfLines={1}
              style={styles.valueLabel}
            >
              {item.value > 0 ? formatValue(item.value) : '—'}
            </AppText>
            <View style={[styles.track, { height: trackHeight, backgroundColor: alpha(color, 0.06) }]}>
              {barHeight > 0 ? (
                <View
                  style={[
                    styles.fill,
                    {
                      height: barHeight,
                      backgroundColor: isCurrent ? color : alpha(color, 0.34),
                    },
                  ]}
                />
              ) : null}
            </View>
            <AppText variant="caption" color={isCurrent ? colors.text : colors.textMuted} style={styles.axisLabel} numberOfLines={1}>
              {item.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  column: {
    flex: 1,
    alignItems: 'center',
  },
  valueLabel: {
    fontSize: 10.5,
    lineHeight: 15,
    marginBottom: 6,
    fontFamily: 'SpaceGrotesk_600SemiBold',
  },
  track: {
    width: '100%',
    maxWidth: 34,
    borderRadius: 12,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    borderRadius: 10,
  },
  axisLabel: {
    marginTop: 8,
    fontSize: 11,
    lineHeight: 15,
  },
});
