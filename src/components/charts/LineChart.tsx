import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

import { alpha, colors, fonts } from '@/theme';
import { AppText } from '@/components/ui/AppText';

export interface LineChartPoint {
  value: number;
  label?: string;
}

export interface LineChartProps {
  data: LineChartPoint[];
  color: string;
  height?: number;
  formatY?: (value: number) => string;
  formatPointValue?: (value: number) => string;
  emptyLabel?: string;
}

export interface NiceScale {
  min: number;
  max: number;
  ticks: number[];
}

/** Escala "bonita" para o eixo Y, com passo 1, 2, 2,5, 5 ou 10. */
export function buildNiceScale(values: number[], targetTicks = 5): NiceScale {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) return { min: 0, max: 1, ticks: [0, 0.5, 1] };

  const dataMin = Math.min(...finite);
  const dataMax = Math.max(...finite);
  let rawMin = dataMin;
  let rawMax = dataMax;

  if (rawMin === rawMax) {
    if (rawMin === 0) {
      rawMin = 0;
      rawMax = 1;
    } else {
      const pad = Math.abs(rawMin) * 0.12;
      rawMin -= pad;
      rawMax += pad;
    }
  } else {
    const pad = (rawMax - rawMin) * 0.1;
    rawMin -= pad;
    rawMax += pad;
  }
  if (dataMin >= 0 && rawMin < 0) rawMin = 0;

  const range = rawMax - rawMin;
  const rough = range / Math.max(1, targetTicks - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  let step: number;
  if (residual <= 1) step = 1;
  else if (residual <= 2) step = 2;
  else if (residual <= 2.5) step = 2.5;
  else if (residual <= 5) step = 5;
  else step = 10;
  step *= magnitude;

  const min = Math.floor(rawMin / step + 1e-9) * step;
  const max = Math.ceil(rawMax / step - 1e-9) * step;
  const safeMax = max <= min ? min + step : max;
  const count = Math.max(1, Math.round((safeMax - min) / step));
  const ticks: number[] = [];
  for (let index = 0; index <= count; index += 1) {
    const value = min + step * index;
    ticks.push(Math.round(value * 1e6) / 1e6);
  }
  return { min, max: safeMax, ticks };
}

function buildLinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midX = (current.x + next.x) / 2;
    path += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return path;
}

export function LineChart({
  data,
  color,
  height = 216,
  formatY = (value) => String(value),
  formatPointValue,
  emptyLabel = 'Sem dados para exibir ainda.',
}: LineChartProps) {
  const [width, setWidth] = useState(0);
  const gradientId = useRef(`line-grad-${Math.random().toString(36).slice(2, 9)}`).current;

  const onLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== width) setWidth(nextWidth);
  };

  const chart = useMemo(() => {
    if (width <= 0) return null;
    const left = 42;
    const right = 10;
    const top = 20;
    const bottom = height - 28;
    const chartWidth = Math.max(1, width - left - right);
    const chartHeight = Math.max(1, bottom - top);
    const values = data.map((point) => point.value);
    const scale = buildNiceScale(values, 5);
    const range = scale.max - scale.min || 1;
    const yFor = (value: number) => top + chartHeight - ((value - scale.min) / range) * chartHeight;
    const xFor = (index: number) => {
      if (data.length <= 1) return left + chartWidth / 2;
      return left + (index / (data.length - 1)) * chartWidth;
    };
    const points = data.map((point, index) => ({ x: xFor(index), y: yFor(point.value) }));
    const linePath = buildLinePath(points);
    const lastPoint = points[points.length - 1];
    const areaPath = points.length >= 2 && lastPoint
      ? `${linePath} L ${lastPoint.x} ${top + chartHeight} L ${points[0].x} ${top + chartHeight} Z`
      : '';

    const maxLabelSlots = Math.max(2, Math.floor(chartWidth / 44));
    const labelIndices: number[] = [];
    if (data.length <= maxLabelSlots) {
      for (let index = 0; index < data.length; index += 1) labelIndices.push(index);
    } else {
      for (let slot = 0; slot < maxLabelSlots; slot += 1) {
        const index = Math.round((slot * (data.length - 1)) / (maxLabelSlots - 1));
        if (!labelIndices.includes(index)) labelIndices.push(index);
      }
    }

    return { left, right, top, bottom, chartWidth, chartHeight, scale, points, linePath, areaPath, lastPoint, labelIndices };
  }, [data, height, width]);

  if (data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <AppText variant="body" color={colors.textMuted}>
          {emptyLabel}
        </AppText>
      </View>
    );
  }

  const lastValue = data[data.length - 1]?.value ?? 0;
  const lastLabel = (formatPointValue ?? formatY)(lastValue);

  return (
    <View style={{ height, width: '100%' }} onLayout={onLayout}>
      {width > 0 && chart ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.26} />
              <Stop offset="1" stopColor={color} stopOpacity={0.01} />
            </LinearGradient>
          </Defs>

          {chart.scale.ticks.map((tick) => {
            const y = chart.top + chart.chartHeight - ((tick - chart.scale.min) / (chart.scale.max - chart.scale.min || 1)) * chart.chartHeight;
            const isBase = tick === chart.scale.min;
            return (
              <Line
                key={`grid-${tick}`}
                x1={chart.left}
                x2={width - chart.right}
                y1={y}
                y2={y}
                stroke={isBase ? colors.borderLight : colors.border}
                strokeWidth={1}
                strokeDasharray={isBase ? undefined : '3 5'}
              />
            );
          })}

          {chart.scale.ticks.map((tick) => {
            const y = chart.top + chart.chartHeight - ((tick - chart.scale.min) / (chart.scale.max - chart.scale.min || 1)) * chart.chartHeight;
            return (
              <SvgText
                key={`ytick-${tick}`}
                x={chart.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize={10}
                fontFamily={fonts.medium}
                fill={colors.textMuted}
              >
                {formatY(tick)}
              </SvgText>
            );
          })}

          {chart.areaPath ? <Path d={chart.areaPath} fill={`url(#${gradientId})`} /> : null}
          {data.length >= 2 ? (
            <Path d={chart.linePath} stroke={color} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}

          {chart.lastPoint ? (
            <Circle cx={chart.lastPoint.x} cy={chart.lastPoint.y} r={11} fill={alpha(color, 0.16)} />
          ) : null}

          {chart.points.map((point, index) => {
            const isLast = index === chart.points.length - 1;
            return (
              <Circle
                key={`point-${index}`}
                cx={point.x}
                cy={point.y}
                r={isLast ? 5 : 3.3}
                fill={isLast ? color : colors.surface}
                stroke={isLast ? colors.surface : color}
                strokeWidth={isLast ? 2.5 : 2}
              />
            );
          })}

          {chart.lastPoint ? (
            <SvgText
              x={Math.min(Math.max(chart.lastPoint.x, chart.left + 26), width - chart.right - 2)}
              y={chart.lastPoint.y - 14 < chart.top + 4 ? chart.lastPoint.y + 22 : chart.lastPoint.y - 14}
              textAnchor={chart.lastPoint.x > width - chart.right - 46 ? 'end' : 'middle'}
              fontSize={12}
              fontFamily={fonts.displaySemi}
              fill={color}
            >
              {lastLabel}
            </SvgText>
          ) : null}

          {chart.labelIndices.map((index) => {
            const label = data[index]?.label;
            const point = chart.points[index];
            if (!label || !point) return null;
            let anchor: 'start' | 'middle' | 'end' = 'middle';
            if (index === 0 && data.length > 1) anchor = 'start';
            if (index === data.length - 1 && data.length > 1) anchor = 'end';
            return (
              <SvgText
                key={`xlabel-${index}`}
                x={point.x}
                y={height - 7}
                textAnchor={anchor}
                fontSize={10}
                fontFamily={fonts.medium}
                fill={colors.textMuted}
              >
                {label}
              </SvgText>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
