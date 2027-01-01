import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { AnimationKind } from '@/domain/exerciseAnimation';
import { colors } from '@/theme';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const FRAME = { width: 260, height: 160 };
const SKIN = '#D4F56A';
const MUTED = 'rgba(244, 247, 241, 0.22)';
const BODY = '#F4F7F1';

interface ExerciseAnimationProps {
  kind: AnimationKind;
  playing?: boolean;
  size?: number;
}

/** Animação vetorial ilustrativa do movimento (funciona 100% offline). */
export function ExerciseAnimation({ kind, playing = true, size = FRAME.width }: ExerciseAnimationProps) {
  const cycle = useRef(new Animated.Value(0)).current;
  const [active, setActive] = useState(playing);

  useEffect(() => setActive(playing), [playing]);

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cycle, { toValue: 1, duration: 1150, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(cycle, { toValue: 0, duration: 1150, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, cycle]);

  const translateY = cycle.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const scale = FRAME.width > 0 ? size / FRAME.width : 1;

  const move = (from: number, to: number) =>
    translateY.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const rotate = (from: number, to: number) =>
    translateY.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${to}deg`] });

  return (
    <View style={[styles.wrap, { width: size, height: FRAME.height * scale }]} testID={`animation-${kind}`}>
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Svg width={FRAME.width} height={FRAME.height} viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}>
          {/* chão e referência */}
          <Line x1="18" y1="140" x2="242" y2="140" stroke={MUTED} strokeWidth="2" strokeLinecap="round" />
          <Circle cx="130" cy="80" r="58" stroke="rgba(212, 245, 106, 0.10)" strokeWidth="1" strokeDasharray="4 6" fill="none" />

          {/* figura estática por tipo de movimento */}
          {kind === 'press' ? (
            <>
              <Line x1="44" y1="118" x2="200" y2="118" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
              <Line x1="60" y1="118" x2="60" y2="138" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Line x1="192" y1="118" x2="192" y2="138" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Circle cx="72" cy="112" r="9" fill={BODY} />
              <Line x1="82" y1="116" x2="122" y2="116" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
            </>
          ) : kind === 'squat' || kind === 'hip' || kind === 'core' ? (
            <>
              <Line x1="96" y1="138" x2="96" y2="116" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Line x1="166" y1="138" x2="166" y2="116" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Line x1="96" y1="116" x2="130" y2="90" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Line x1="166" y1="116" x2="130" y2="90" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <Line x1="130" y1="84" x2="130" y2="136" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
              <Line x1="130" y1="136" x2="106" y2="138" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
              <Line x1="130" y1="136" x2="154" y2="138" stroke={BODY} strokeWidth="4" strokeLinecap="round" />
            </>
          )}
        </Svg>

        {/* partes móveis */}
        <Animated.View
          style={[
            styles.overlay,
            {
              transform: [
                {
                  translateY:
                    kind === 'press'
                      ? move(-24, 8)
                      : kind === 'pull'
                        ? move(-34, 18)
                        : kind === 'squat'
                          ? move(-10, 26)
                          : kind === 'hip'
                            ? move(14, -14)
                            : kind === 'core'
                              ? move(8, -16)
                              : move(0, 0),
                },
                {
                  rotate:
                    kind === 'curl'
                      ? rotate(0, -68)
                      : kind === 'triceps'
                        ? rotate(-75, 0)
                        : kind === 'raise'
                          ? rotate(0, -58)
                          : rotate(0, 0),
                },
              ],
            },
          ]}
        >
          <Svg width={FRAME.width} height={FRAME.height} viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}>
            {kind === 'press' ? (
              <>
                <Line x1="122" y1="90" x2="122" y2="62" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Line x1="176" y1="86" x2="176" y2="62" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Rect x="100" y="52" width="98" height="9" rx="4.5" fill={SKIN} />
                <Rect x="96" y="46" width="10" height="21" rx="4" fill={colors.coral} />
                <Rect x="192" y="46" width="10" height="21" rx="4" fill={colors.coral} />
              </>
            ) : kind === 'pull' ? (
              <>
                <Line x1="130" y1="42" x2="130" y2="18" stroke={MUTED} strokeWidth="2" />
                <Line x1="104" y1="72" x2="130" y2="48" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Line x1="156" y1="72" x2="130" y2="48" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Line x1="88" y1="72" x2="172" y2="72" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
              </>
            ) : kind === 'curl' ? (
              <>
                <Circle cx="130" cy="76" r="9" fill={BODY} />
                <Line x1="112" y1="96" x2="112" y2="120" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Circle cx="112" cy="122" r="9" fill={colors.coral} />
                <Line x1="148" y1="96" x2="148" y2="120" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Circle cx="148" cy="122" r="9" fill={colors.coral} />
              </>
            ) : kind === 'triceps' ? (
              <>
                <Circle cx="130" cy="76" r="9" fill={BODY} />
                <Line x1="130" y1="96" x2="130" y2="122" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Rect x="118" y="120" width="24" height="12" rx="5" fill={colors.coral} />
              </>
            ) : kind === 'squat' ? (
              <>
                <Circle cx="130" cy="60" r="10" fill={BODY} />
                <Line x1="130" y1="70" x2="130" y2="96" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
                <Line x1="108" y1="80" x2="130" y2="76" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Line x1="152" y1="80" x2="130" y2="76" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Rect x="96" y="70" width="68" height="8" rx="4" fill={SKIN} />
              </>
            ) : kind === 'hip' ? (
              <>
                <Circle cx="130" cy="56" r="9" fill={BODY} />
                <Line x1="130" y1="66" x2="130" y2="96" stroke={BODY} strokeWidth="5" strokeLinecap="round" />
                <Rect x="104" y="94" width="52" height="9" rx="4.5" fill={SKIN} />
              </>
            ) : kind === 'raise' ? (
              <>
                <Circle cx="130" cy="62" r="9" fill={BODY} />
                <Line x1="90" y1="84" x2="130" y2="78" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Line x1="170" y1="84" x2="130" y2="78" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
                <Circle cx="86" cy="86" r="8" fill={colors.coral} />
                <Circle cx="174" cy="86" r="8" fill={colors.coral} />
              </>
            ) : (
              <>
                <Circle cx="130" cy="62" r="9" fill={BODY} />
                <Path d="M 104 84 Q 130 72 156 84" stroke={SKIN} strokeWidth="5" fill="none" strokeLinecap="round" />
                <Line x1="112" y1="84" x2="148" y2="84" stroke={colors.coral} strokeWidth="7" strokeLinecap="round" />
              </>
            )}
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    overflow: 'hidden',
  },
  stage: {
    width: FRAME.width,
    height: FRAME.height,
    transformOrigin: 'top left',
  },
  overlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: FRAME.width,
    height: FRAME.height,
  },
});
