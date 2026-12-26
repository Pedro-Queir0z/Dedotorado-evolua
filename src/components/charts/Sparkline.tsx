import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { colors } from '@/theme';

export interface SparklineProps {
  values: number[];
  color: string;
  width?: number;
  height?: number;
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midX = (current.x + next.x) / 2;
    d += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

/** Mini gráfico de linha para cartões e listas. */
export function Sparkline({ values, color, width = 68, height = 28 }: SparklineProps) {
  const clean = values.filter((value) => Number.isFinite(value));

  if (clean.length === 0) {
    return (
      <View style={{ width, height, justifyContent: 'center' }}>
        <Svg width={width} height={height}>
          <Line x1={2} y1={height / 2} x2={width - 2} y2={height / 2} stroke={colors.borderLight} strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" />
        </Svg>
      </View>
    );
  }

  if (clean.length === 1) {
    return (
      <View style={{ width, height, justifyContent: 'center' }}>
        <Svg width={width} height={height}>
          <Line x1={3} y1={height / 2} x2={width - 8} y2={height / 2} stroke={color} strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
          <Circle cx={width - 5} cy={height / 2} r={3.2} fill={color} />
        </Svg>
      </View>
    );
  }

  const paddingX = 4;
  const paddingY = 4;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min;
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;
  const points = clean.map((value, index) => ({
    x: paddingX + (index / (clean.length - 1)) * usableWidth,
    y: min === max ? height / 2 : paddingY + (1 - (value - min) / span) * usableHeight,
  }));
  const path = smoothPath(points);
  const last = points[points.length - 1];

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Path d={path} stroke={color} strokeWidth={2.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={last.x} cy={last.y} r={2.8} fill={color} />
      </Svg>
    </View>
  );
}
