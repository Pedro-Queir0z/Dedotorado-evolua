import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import type { AnimationKind } from '@/domain/exerciseAnimation';
import { colors } from '@/theme';

const W = 300;
const H = 210;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const SKIN = '#E5B58E';
const SKIN_SHADE = '#C9926C';
const SHIRT = '#26352C';
const SHIRT_LIGHT = '#33473A';
const PANTS = '#1B2520';
const SHOE = '#D4F56A';
const GEAR = '#E6ECE4';
const PLATE = colors.coral;
const MUTED = 'rgba(244, 247, 241, 0.16)';

interface Pt {
  x: number;
  y: number;
}

interface Pose {
  head: Pt;
  shoulder: Pt;
  elbow: Pt;
  wrist: Pt;
  hip: Pt;
  knee: Pt;
  ankle: Pt;
  /** Ponto extra para movimentos bilaterais ou equipamento. */
  elbow2?: Pt;
  wrist2?: Pt;
  knee2?: Pt;
  ankle2?: Pt;
  shoulder2?: Pt;
}

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const ALine = Animated.createAnimatedComponent(Line);
const ARect = Animated.createAnimatedComponent(Rect);

function seg(a: Pt, b: Pt): string {
  return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
}

/** Interpola uma string de coordenadas entre 3 poses (início → pico → início). */
function animPath(
  progress: Animated.Value,
  build: (pose: Pose) => string,
  start: Pose,
  peak: Pose,
): Animated.AnimatedInterpolation<string> {
  const s = build(start);
  const p = build(peak);
  return progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [s, p, s] });
}

function animNum(
  progress: Animated.Value,
  get: (pose: Pose) => number,
  start: Pose,
  peak: Pose,
): Animated.AnimatedInterpolation<number> {
  return progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [get(start), get(peak), get(start)] });
}

/** Posições-chave de cada padrão de movimento (perfil anatômico). */
function getPoses(kind: AnimationKind): { start: Pose; peak: Pose } {
  switch (kind) {
    case 'press': // Supino: barra desce ao peito e sobe até braços estendidos
      return {
        start: {
          head: { x: 56, y: 132 }, shoulder: { x: 86, y: 130 }, elbow: { x: 112, y: 152 },
          wrist: { x: 112, y: 126 }, hip: { x: 172, y: 138 }, knee: { x: 196, y: 160 },
          ankle: { x: 196, y: 185 },
        },
        peak: {
          head: { x: 56, y: 132 }, shoulder: { x: 86, y: 130 }, elbow: { x: 112, y: 98 },
          wrist: { x: 112, y: 68 }, hip: { x: 172, y: 138 }, knee: { x: 196, y: 160 },
          ankle: { x: 196, y: 185 },
        },
      };
    case 'pull': // Puxada frontal: barra do alto até o peito
      return {
        start: {
          head: { x: 150, y: 88 }, shoulder: { x: 150, y: 108 }, elbow: { x: 112, y: 82 },
          wrist: { x: 104, y: 50 }, hip: { x: 150, y: 155 }, knee: { x: 130, y: 178 },
          ankle: { x: 130, y: 192 },
          elbow2: { x: 188, y: 82 }, wrist2: { x: 196, y: 50 },
          knee2: { x: 170, y: 178 }, ankle2: { x: 170, y: 192 }, shoulder2: { x: 150, y: 108 },
        },
        peak: {
          head: { x: 150, y: 88 }, shoulder: { x: 150, y: 108 }, elbow: { x: 116, y: 128 },
          wrist: { x: 118, y: 98 }, hip: { x: 150, y: 155 }, knee: { x: 130, y: 178 },
          ankle: { x: 130, y: 192 },
          elbow2: { x: 184, y: 128 }, wrist2: { x: 182, y: 98 },
          knee2: { x: 170, y: 178 }, ankle2: { x: 170, y: 192 }, shoulder2: { x: 150, y: 108 },
        },
      };
    case 'curl': // Rosca: cotovelo fixo, antebraço sobe
      return {
        start: {
          head: { x: 158, y: 55 }, shoulder: { x: 156, y: 80 }, elbow: { x: 148, y: 122 },
          wrist: { x: 148, y: 166 }, hip: { x: 156, y: 134 }, knee: { x: 162, y: 166 },
          ankle: { x: 162, y: 190 },
        },
        peak: {
          head: { x: 158, y: 55 }, shoulder: { x: 156, y: 80 }, elbow: { x: 148, y: 122 },
          wrist: { x: 190, y: 92 }, hip: { x: 156, y: 134 }, knee: { x: 162, y: 166 },
          ankle: { x: 162, y: 190 },
        },
      };
    case 'triceps': // Tríceps na polia: cotovelo fixo, antebraço estende para baixo
      return {
        start: {
          head: { x: 146, y: 55 }, shoulder: { x: 144, y: 80 }, elbow: { x: 140, y: 120 },
          wrist: { x: 172, y: 98 }, hip: { x: 146, y: 134 }, knee: { x: 150, y: 166 },
          ankle: { x: 150, y: 190 },
        },
        peak: {
          head: { x: 146, y: 55 }, shoulder: { x: 144, y: 80 }, elbow: { x: 140, y: 120 },
          wrist: { x: 142, y: 170 }, hip: { x: 146, y: 134 }, knee: { x: 150, y: 166 },
          ankle: { x: 150, y: 190 },
        },
      };
    case 'squat': // Agachamento: quadril desce e joelhos flexionam, pés fixos
      return {
        start: {
          head: { x: 164, y: 48 }, shoulder: { x: 146, y: 72 }, elbow: { x: 120, y: 96 },
          wrist: { x: 118, y: 72 }, hip: { x: 148, y: 118 }, knee: { x: 146, y: 155 },
          ankle: { x: 146, y: 190 },
          knee2: { x: 172, y: 155 }, ankle2: { x: 172, y: 190 },
        },
        peak: {
          head: { x: 172, y: 82 }, shoulder: { x: 154, y: 106 }, elbow: { x: 128, y: 122 },
          wrist: { x: 126, y: 98 }, hip: { x: 170, y: 148 }, knee: { x: 122, y: 158 },
          ankle: { x: 146, y: 190 },
          knee2: { x: 166, y: 160 }, ankle2: { x: 172, y: 190 },
        },
      };
    case 'hip': // Hip thrust: quadril sobe com ombros apoiados no banco
      return {
        start: {
          head: { x: 70, y: 112 }, shoulder: { x: 92, y: 124 }, elbow: { x: 78, y: 136 },
          wrist: { x: 70, y: 142 }, hip: { x: 152, y: 160 }, knee: { x: 186, y: 155 },
          ankle: { x: 186, y: 190 },
        },
        peak: {
          head: { x: 70, y: 112 }, shoulder: { x: 92, y: 124 }, elbow: { x: 78, y: 136 },
          wrist: { x: 70, y: 142 }, hip: { x: 166, y: 112 }, knee: { x: 186, y: 155 },
          ankle: { x: 186, y: 190 },
        },
      };
    case 'raise': // Elevação lateral: braços abrem até a altura dos ombros
      return {
        start: {
          head: { x: 150, y: 50 }, shoulder: { x: 150, y: 74 }, elbow: { x: 124, y: 112 },
          wrist: { x: 118, y: 148 }, hip: { x: 150, y: 134 }, knee: { x: 138, y: 166 },
          ankle: { x: 138, y: 190 },
          shoulder2: { x: 150, y: 74 }, elbow2: { x: 176, y: 112 }, wrist2: { x: 182, y: 148 },
          knee2: { x: 162, y: 166 }, ankle2: { x: 162, y: 190 },
        },
        peak: {
          head: { x: 150, y: 50 }, shoulder: { x: 150, y: 74 }, elbow: { x: 106, y: 86 },
          wrist: { x: 74, y: 78 }, hip: { x: 150, y: 134 }, knee: { x: 138, y: 166 },
          ankle: { x: 138, y: 190 },
          shoulder2: { x: 150, y: 74 }, elbow2: { x: 194, y: 86 }, wrist2: { x: 226, y: 78 },
          knee2: { x: 162, y: 166 }, ankle2: { x: 162, y: 190 },
        },
      };
    case 'core': // Abdominal supra: tronco curla com ombros saindo do chão
      return {
        start: {
          head: { x: 62, y: 162 }, shoulder: { x: 88, y: 166 }, elbow: { x: 66, y: 178 },
          wrist: { x: 58, y: 158 }, hip: { x: 174, y: 168 }, knee: { x: 140, y: 140 },
          ankle: { x: 114, y: 178 },
        },
        peak: {
          head: { x: 94, y: 124 }, shoulder: { x: 114, y: 140 }, elbow: { x: 88, y: 146 },
          wrist: { x: 94, y: 120 }, hip: { x: 174, y: 168 }, knee: { x: 140, y: 140 },
          ankle: { x: 114, y: 178 },
        },
      };
  }
}

interface ExerciseAnimationProps {
  kind: AnimationKind;
  playing?: boolean;
  size?: number;
}

/** Animação anatômica articulada do movimento, 100% offline. */
export function ExerciseAnimation({ kind, playing = true, size = W }: ExerciseAnimationProps) {
  const cycle = useRef(new Animated.Value(0)).current;
  const [active, setActive] = useState(playing);

  useEffect(() => setActive(playing), [playing]);

  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cycle, { toValue: 1, duration: 1400, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(cycle, { toValue: 0, duration: 1400, useNativeDriver: USE_NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, cycle]);

  const { start, peak } = getPoses(kind);
  const p = (build: (pose: Pose) => string) => animPath(cycle, build, start, peak);
  const n = (get: (pose: Pose) => number) => animNum(cycle, get, start, peak);
  const scale = size / W;

  const bilateral = Boolean(start.wrist2 && start.elbow2 && start.knee2 && start.ankle2);

  return (
    <View style={[styles.wrap, { width: size, height: H * scale }]} testID={`animation-${kind}`}>
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#131D17" />
              <stop offset="100%" stopColor="#0B110E" />
            </linearGradient>
          </defs>
          <Rect x="0" y="0" width={W} height={H} rx="18" fill="url(#bg)" />
          <Line x1="20" y1="192" x2="280" y2="192" stroke={MUTED} strokeWidth="2" strokeLinecap="round" />
          <Ellipse cx="150" cy="194" rx="82" ry="5" fill="rgba(0,0,0,0.32)" />

          {/* Equipamentos estáticos */}
          {(kind === 'press' || kind === 'hip') ? (
            <>
              <Rect x="48" y="144" width="132" height="8" rx="4" fill="#2C3A31" />
              <Line x1="62" y1="152" x2="62" y2="190" stroke="#394A3F" strokeWidth="5" strokeLinecap="round" />
              <Line x1="164" y1="152" x2="164" y2="190" stroke="#394A3F" strokeWidth="5" strokeLinecap="round" />
            </>
          ) : null}
          {(kind === 'pull' || kind === 'triceps') ? (
            <>
              <Line x1="216" y1="24" x2="216" y2="190" stroke="#34443A" strokeWidth="6" strokeLinecap="round" />
              <Line x1="216" y1="26" x2="182" y2="26" stroke="#34443A" strokeWidth="5" strokeLinecap="round" />
              <Circle cx="182" cy="26" r="7" fill="#4A5D50" stroke={GEAR} strokeWidth="2" />
              <Line x1="216" y1="190" x2="248" y2="190" stroke="#34443A" strokeWidth="5" strokeLinecap="round" />
              {kind === 'pull' ? (
                <>
                  <Rect x="126" y="176" width="48" height="8" rx="4" fill="#2C3A31" />
                  <Line x1="182" y1="30" x2="150" y2="42" stroke={GEAR} strokeWidth="2" />
                </>
              ) : null}
            </>
          ) : null}

          {/* Pernas (atrás do tronco) */}
          <>
              <APath d={p((s) => seg(s.hip, s.knee))} stroke={PANTS} strokeWidth="15" strokeLinecap="round" />
              <APath d={p((s) => seg(s.knee, s.ankle))} stroke={PANTS} strokeWidth="13" strokeLinecap="round" />
              <APath
                d={p((s) => `M ${s.ankle.x - 7} ${s.ankle.y} L ${s.ankle.x + 13} ${s.ankle.y}`)}
                stroke={SHOE}
                strokeWidth="8"
                strokeLinecap="round"
              />
              {bilateral ? (
                <>
                  <APath d={p((s) => seg(s.hip, s.knee2!))} stroke={PANTS} strokeWidth="14" strokeLinecap="round" />
                  <APath d={p((s) => seg(s.knee2!, s.ankle2!))} stroke={PANTS} strokeWidth="12" strokeLinecap="round" />
                  <APath
                    d={p((s) => `M ${s.ankle2!.x - 5} ${s.ankle2!.y} L ${s.ankle2!.x + 13} ${s.ankle2!.y}`)}
                    stroke={SHOE}
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                </>
              ) : null}
            </>

          {/* Tronco anatômico (preenchido) */}
          <APath
            d={p((s) => {
              const dx = s.shoulder.x - s.hip.x;
              const dy = s.shoulder.y - s.hip.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * 13;
              const ny = (dx / len) * 13;
              return `M ${s.shoulder.x + nx} ${s.shoulder.y + ny} L ${s.hip.x + nx * 0.8} ${s.hip.y + ny * 0.8} L ${s.hip.x - nx * 0.8} ${s.hip.y - ny * 0.8} L ${s.shoulder.x - nx} ${s.shoulder.y - ny} Z`;
            })}
            fill={SHIRT}
            stroke={SHIRT_LIGHT}
            strokeWidth="1.5"
          />
          {/* Cabeça + cabelo */}
          <ACircle cx={n((s) => s.head.x)} cy={n((s) => s.head.y)} r="13" fill={SKIN} stroke={SKIN_SHADE} strokeWidth="1.5" />
          <APath
            d={p((s) => `M ${s.head.x - 12} ${s.head.y - 3} Q ${s.head.x} ${s.head.y - 18} ${s.head.x + 12} ${s.head.y - 4}`)}
            stroke="#202722"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />

          {/* Braço principal: manga + antebraço + mão */}
          <APath d={p((s) => seg(s.shoulder, s.elbow))} stroke={SHIRT_LIGHT} strokeWidth="13" strokeLinecap="round" />
          <APath d={p((s) => seg(s.elbow, s.wrist))} stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
          <ACircle cx={n((s) => s.elbow.x)} cy={n((s) => s.elbow.y)} r="5.5" fill={SKIN_SHADE} />
          <ACircle cx={n((s) => s.wrist.x)} cy={n((s) => s.wrist.y)} r="6" fill={SKIN} />

          {/* Segundo braço (movimentos frontais) */}
          {bilateral ? (
            <>
              <APath d={p((s) => seg(s.shoulder2!, s.elbow2!))} stroke={SHIRT_LIGHT} strokeWidth="13" strokeLinecap="round" />
              <APath d={p((s) => seg(s.elbow2!, s.wrist2!))} stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
              <ACircle cx={n((s) => s.elbow2!.x)} cy={n((s) => s.elbow2!.y)} r="5.5" fill={SKIN_SHADE} />
              <ACircle cx={n((s) => s.wrist2!.x)} cy={n((s) => s.wrist2!.y)} r="6" fill={SKIN} />
            </>
          ) : null}

          {/* Carga / equipamento móvel */}
          {kind === 'press' ? (
            <>
              <ALine
                x1={n((s) => s.wrist.x - 52)}
                y1={n((s) => s.wrist.y)}
                x2={n((s) => s.wrist.x + 52)}
                y2={n((s) => s.wrist.y)}
                stroke={GEAR}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <ARect x={n((s) => s.wrist.x - 58)} y={n((s) => s.wrist.y - 14)} width="10" height="28" rx="4" fill={PLATE} />
              <ARect x={n((s) => s.wrist.x + 48)} y={n((s) => s.wrist.y - 14)} width="10" height="28" rx="4" fill={PLATE} />
            </>
          ) : kind === 'pull' ? (
            <>
              <ALine
                x1={n((s) => s.wrist.x - 8)}
                y1={n((s) => s.wrist.y)}
                x2={n((s) => s.wrist2!.x + 8)}
                y2={n((s) => s.wrist2!.y)}
                stroke={GEAR}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <ARect x={n((s) => s.wrist.x - 14)} y={n((s) => s.wrist.y - 10)} width="8" height="20" rx="3" fill={PLATE} />
              <ARect x={n((s) => s.wrist2!.x + 6)} y={n((s) => s.wrist2!.y - 10)} width="8" height="20" rx="3" fill={PLATE} />
            </>
          ) : kind === 'curl' ? (
            <>
              <ARect x={n((s) => s.wrist.x - 10)} y={n((s) => s.wrist.y - 6)} width="20" height="12" rx="5" fill={PLATE} />
              <ARect x={n((s) => s.wrist.x - 16)} y={n((s) => s.wrist.y - 11)} width="6" height="22" rx="3" fill={GEAR} />
              <ARect x={n((s) => s.wrist.x + 10)} y={n((s) => s.wrist.y - 11)} width="6" height="22" rx="3" fill={GEAR} />
            </>
          ) : kind === 'triceps' ? (
            <>
              <ALine x1="182" y1="30" x2={n((s) => s.wrist.x)} y2={n((s) => s.wrist.y)} stroke={GEAR} strokeWidth="2.5" />
              <ALine
                x1={n((s) => s.wrist.x)}
                y1={n((s) => s.wrist.y)}
                x2={n((s) => s.wrist.x + 7)}
                y2={n((s) => s.wrist.y + 20)}
                stroke={PLATE}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <ALine
                x1={n((s) => s.wrist.x)}
                y1={n((s) => s.wrist.y)}
                x2={n((s) => s.wrist.x - 7)}
                y2={n((s) => s.wrist.y + 20)}
                stroke={PLATE}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          ) : kind === 'squat' ? (
            <>
              <ALine
                x1={n((s) => s.shoulder.x - 34)}
                y1={n((s) => s.shoulder.y + 2)}
                x2={n((s) => s.shoulder.x + 10)}
                y2={n((s) => s.shoulder.y + 2)}
                stroke={GEAR}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <ARect x={n((s) => s.shoulder.x - 40)} y={n((s) => s.shoulder.y - 10)} width="9" height="24" rx="4" fill={PLATE} />
            </>
          ) : kind === 'hip' ? (
            <>
              <ALine
                x1={n((s) => s.hip.x - 32)}
                y1={n((s) => s.hip.y)}
                x2={n((s) => s.hip.x + 32)}
                y2={n((s) => s.hip.y)}
                stroke={GEAR}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <ARect x={n((s) => s.hip.x - 40)} y={n((s) => s.hip.y - 12)} width="9" height="24" rx="4" fill={PLATE} />
              <ARect x={n((s) => s.hip.x + 31)} y={n((s) => s.hip.y - 12)} width="9" height="24" rx="4" fill={PLATE} />
            </>
          ) : kind === 'raise' ? (
            <>
              <ARect x={n((s) => s.wrist.x - 10)} y={n((s) => s.wrist.y - 6)} width="20" height="12" rx="5" fill={PLATE} />
              <ARect x={n((s) => s.wrist2!.x - 10)} y={n((s) => s.wrist2!.y - 6)} width="20" height="12" rx="5" fill={PLATE} />
            </>
          ) : (
            <>
              <Rect x="46" y="176" width="208" height="7" rx="3.5" fill="#2C3A31" />
              <ALine
                x1={n((s) => s.wrist.x)}
                y1={n((s) => s.wrist.y)}
                x2={n((s) => s.wrist.x + 22)}
                y2={n((s) => s.wrist.y)}
                stroke={PLATE}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Linhas de direção do movimento */}
          {kind === 'press' || kind === 'pull' ? (
            <Line x1="252" y1="62" x2="252" y2="128" stroke="rgba(212,245,106,0.35)" strokeWidth="2" strokeDasharray="4 4" />
          ) : kind === 'squat' || kind === 'hip' ? (
            <Line x1="240" y1="105" x2="240" y2="156" stroke="rgba(212,245,106,0.35)" strokeWidth="2" strokeDasharray="4 4" />
          ) : null}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', overflow: 'hidden', borderRadius: 18 },
  stage: { width: W, height: H, transformOrigin: 'top left' },
});
