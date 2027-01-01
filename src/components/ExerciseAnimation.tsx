import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';

import {
  EXERCISE_SCENES,
  interpolatePose,
  type ExerciseScene,
  type Pt,
  type ScenePose,
} from '@/domain/exerciseScenes';
import type { AnimationKind } from '@/domain/exerciseAnimation';
import { getAnimationGuide } from '@/domain/exerciseAnimation';
import { colors } from '@/theme';

const W = 300;
const H = 210;
const FRAME_MS = 36;

const SKIN = '#E5B58E';
const SKIN_SHADE = '#C9926C';
const SHIRT = '#26352C';
const SHIRT_LIGHT = '#34483B';
const PANTS = '#1B2520';
const SHOE = '#D4F56A';
const GEAR = '#E6ECE4';
const METAL = '#4A5D50';
const PLATE = colors.coral;
const MUTED = 'rgba(244, 247, 241, 0.16)';

function seg(a: Pt, b: Pt): string {
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function line(a: [number, number], b: [number, number]) {
  return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
}

/** Cena padrão usada quando o exercício não está no catálogo (personalizado). */
function fallbackScene(kind: AnimationKind): ExerciseScene {
  return EXERCISE_SCENES[DEFAULT_BY_KIND[kind]] ?? EXERCISE_SCENES['supino-reto-barra'];
}

const DEFAULT_BY_KIND: Record<AnimationKind, string> = {
  press: 'supino-reto-barra',
  pull: 'puxada-frontal',
  curl: 'rosca-direta-barra',
  triceps: 'triceps-corda',
  squat: 'agachamento-livre',
  hip: 'hip-thrust',
  raise: 'elevacao-lateral',
  core: 'abdominal-supra',
};

interface ExerciseAnimationProps {
  exerciseId?: string;
  kind: AnimationKind;
  playing?: boolean;
  size?: number;
}

/**
 * Animação anatômica por quadros (sem Animated em props SVG), compatível com
 * Android/iOS/Web. Cada exercício do catálogo tem postura e equipamento próprios.
 */
export function ExerciseAnimation({ exerciseId, kind, playing = true, size = W }: ExerciseAnimationProps) {
  const [phase, setPhase] = useState(0);
  const scene = useMemo(() => {
    if (exerciseId && EXERCISE_SCENES[exerciseId]) return EXERCISE_SCENES[exerciseId];
    return fallbackScene(kind);
  }, [exerciseId, kind]);

  useEffect(() => {
    if (!playing) return;
    let direction = 1;
    const timer = setInterval(() => {
      setPhase((current) => {
        let next = current + direction * 0.055;
        if (next >= 1) {
          next = 1;
          direction = -1;
        } else if (next <= 0) {
          next = 0;
          direction = 1;
        }
        return next;
      });
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [playing]);

  // Suaviza o movimento (ease-in-out) e faz ida e volta.
  const eased = 0.5 - Math.cos(phase * Math.PI) / 2;
  const s = interpolatePose(scene.start, scene.peak, eased);
  const bilateral = Boolean(scene.start.wrist2 && scene.start.elbow2);

  const torsoPath = (() => {
    const dx = s.shoulder.x - s.hip.x;
    const dy = s.shoulder.y - s.hip.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 13;
    const ny = (dx / len) * 13;
    return `M ${(s.shoulder.x + nx).toFixed(1)} ${(s.shoulder.y + ny).toFixed(1)} L ${(s.hip.x + nx * 0.8).toFixed(1)} ${(s.hip.y + ny * 0.8).toFixed(1)} L ${(s.hip.x - nx * 0.8).toFixed(1)} ${(s.hip.y - ny * 0.8).toFixed(1)} L ${(s.shoulder.x - nx).toFixed(1)} ${(s.shoulder.y - ny).toFixed(1)} Z`;
  })();

  const scale = size / W;
  const guide = getAnimationGuide(exerciseId ?? '', scene.guideKind);

  return (
    <View
      style={[styles.wrap, { width: size, height: H * scale }]}
      testID={`animation-${scene.guideKind}`}
      accessibilityLabel={`Animação de ${guide.title}`}
    >
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <defs>
            <linearGradient id="stageBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#131D17" />
              <stop offset="100%" stopColor="#0B110E" />
            </linearGradient>
          </defs>
          <Rect x="0" y="0" width={W} height={H} rx="18" fill="url(#stageBg)" />
          <Line x1="20" y1="192" x2="280" y2="192" stroke={MUTED} strokeWidth="2" strokeLinecap="round" />
          <Ellipse cx="150" cy="194" rx="82" ry="5" fill="rgba(0,0,0,0.30)" />

          {/* Banco / esteira / apoio */}
          <Bench bench={scene.bench} />

          {/* Torre de polia */}
          {scene.tower ? (
            <>
              <Line x1="216" y1="22" x2="216" y2="190" stroke={METAL} strokeWidth="6" strokeLinecap="round" />
              <Line x1="216" y1="28" x2="184" y2="28" stroke={METAL} strokeWidth="5" strokeLinecap="round" />
              <Circle cx="184" cy="28" r="7" fill={METAL} stroke={GEAR} strokeWidth="2" />
              {scene.tower === 'low' ? (
                <Circle cx="216" cy="176" r="6" fill={METAL} stroke={GEAR} strokeWidth="2" />
              ) : null}
              <Line x1="216" y1="190" x2="248" y2="190" stroke={METAL} strokeWidth="5" strokeLinecap="round" />
            </>
          ) : null}

          {scene.step ? <Rect x="100" y="176" width="120" height="16" rx="4" fill="#2C3A31" /> : null}
          {scene.mat ? <Rect x="40" y="174" width="220" height="8" rx="4" fill="#2C3A31" /> : null}

          {/* Máquinas fixas (encosto / assento / trilho) */}
          {scene.equipment === 'pec-deck' || scene.equipment === 'abduction' ? (
            <>
              <Rect x="130" y="92" width="40" height="62" rx="10" fill="#26352C" stroke="#3A4C40" strokeWidth="1.5" />
              <Rect x="116" y="150" width="68" height="10" rx="5" fill="#2C3A31" />
            </>
          ) : null}
          {scene.equipment === 'leg-press' ? (
            <>
              <Line x1="62" y1="190" x2="124" y2="96" stroke={METAL} strokeWidth="7" strokeLinecap="round" />
              <Line x1="228" y1="190" x2="222" y2="56" stroke={METAL} strokeWidth="6" strokeLinecap="round" />
              <Line x1="204" y1="60" x2="244" y2="60" stroke="#2C3A31" strokeWidth="12" strokeLinecap="round" />
            </>
          ) : null}
          {scene.equipment === 'extension' || scene.equipment === 'curl-machine' ? (
            <>
              <Rect x="116" y="130" width="44" height="42" rx="8" fill="#26352C" stroke="#3A4C40" strokeWidth="1.5" />
              <Circle cx="184" cy="156" r="11" fill={METAL} stroke={GEAR} strokeWidth="2" />
            </>
          ) : null}
          {scene.equipment === 'bodyweight' && scene.bench === 'dip' ? (
            <Line x1="78" y1="168" x2="176" y2="168" stroke={METAL} strokeWidth="8" strokeLinecap="round" />
          ) : null}

          {/* Pernas */}
          <Legs pose={s} bilateral={bilateral} />

          {/* Tronco */}
          <Path d={torsoPath} fill={SHIRT} stroke={SHIRT_LIGHT} strokeWidth="1.5" />

          {/* Cabeça */}
          <Circle cx={s.head.x} cy={s.head.y} r="13" fill={SKIN} stroke={SKIN_SHADE} strokeWidth="1.5" />
          <Path
            d={`M ${(s.head.x - 12).toFixed(1)} ${(s.head.y - 3).toFixed(1)} Q ${s.head.x.toFixed(1)} ${(s.head.y - 18).toFixed(1)} ${(s.head.x + 12).toFixed(1)} ${(s.head.y - 4).toFixed(1)}`}
            stroke="#202722"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />

          {/* Braços */}
          <Arm shoulder={s.shoulder} elbow={s.elbow} wrist={s.wrist} />
          {bilateral && s.shoulder2 && s.elbow2 && s.wrist2 ? (
            <Arm shoulder={s.shoulder2} elbow={s.elbow2} wrist={s.wrist2} />
          ) : null}

          {/* Equipamento / carga em movimento */}
          <Equipment scene={scene} pose={s} bilateral={bilateral} />
        </Svg>
      </View>
    </View>
  );
}

function Bench({ bench }: { bench?: ExerciseScene['bench'] }) {
  if (!bench || bench === 'dip') return null;
  if (bench === 'incline' || bench === 'decline') {
    const points = bench === 'incline' ? '48,156 170,126 170,136 48,166' : '48,126 170,156 170,166 48,136';
    return (
      <>
        <Polygon points={points} fill="#2C3A31" stroke="#3A4C40" strokeWidth="1" />
        <Line x1="62" y1={(bench === 'incline' ? 162 : 132)} x2="62" y2="190" stroke={METAL} strokeWidth="5" />
        <Line x1="158" y1={(bench === 'incline' ? 132 : 162)} x2="158" y2="190" stroke={METAL} strokeWidth="5" />
      </>
    );
  }
  if (bench === 'scott') {
    return (
      <>
        <Polygon points="104,126 152,110 158,120 110,136" fill="#2C3A31" stroke="#3A4C40" strokeWidth="1" />
        <Line x1="144" y1="118" x2="144" y2="190" stroke={METAL} strokeWidth="5" />
        <Rect x="60" y="148" width="92" height="8" rx="4" fill="#2C3A31" />
      </>
    );
  }
  return (
    <>
      <Rect x="46" y="144" width="132" height="8" rx="4" fill="#2C3A31" />
      <Line x1="62" y1="152" x2="62" y2="190" stroke={METAL} strokeWidth="5" strokeLinecap="round" />
      <Line x1="164" y1="152" x2="164" y2="190" stroke={METAL} strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

function Legs({ pose: s, bilateral }: { pose: ScenePose; bilateral: boolean }) {
  return (
    <>
      <Path d={seg(s.hip, s.knee)} stroke={PANTS} strokeWidth="15" strokeLinecap="round" />
      <Path d={seg(s.knee, s.ankle)} stroke={PANTS} strokeWidth="13" strokeLinecap="round" />
      <Path
        d={`M ${(s.ankle.x - 7).toFixed(1)} ${s.ankle.y.toFixed(1)} L ${(s.ankle.x + 13).toFixed(1)} ${s.ankle.y.toFixed(1)}`}
        stroke={SHOE}
        strokeWidth="8"
        strokeLinecap="round"
      />
      {bilateral && s.knee2 && s.ankle2 ? (
        <>
          <Path d={seg(s.hip, s.knee2)} stroke={PANTS} strokeWidth="14" strokeLinecap="round" />
          <Path d={seg(s.knee2, s.ankle2)} stroke={PANTS} strokeWidth="12" strokeLinecap="round" />
          <Path
            d={`M ${(s.ankle2.x - 5).toFixed(1)} ${s.ankle2.y.toFixed(1)} L ${(s.ankle2.x + 13).toFixed(1)} ${s.ankle2.y.toFixed(1)}`}
            stroke={SHOE}
            strokeWidth="8"
            strokeLinecap="round"
          />
        </>
      ) : null}
    </>
  );
}

function Arm({ shoulder, elbow, wrist }: { shoulder: Pt; elbow: Pt; wrist: Pt }) {
  return (
    <>
      <Path d={seg(shoulder, elbow)} stroke={SHIRT_LIGHT} strokeWidth="13" strokeLinecap="round" />
      <Path d={seg(elbow, wrist)} stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
      <Circle cx={elbow.x} cy={elbow.y} r="5.5" fill={SKIN_SHADE} />
      <Circle cx={wrist.x} cy={wrist.y} r="6" fill={SKIN} />
    </>
  );
}

function Dumbbell({ at }: { at: Pt }) {
  return (
    <>
      <Rect x={at.x - 10} y={at.y - 6} width="20" height="12" rx="5" fill={PLATE} />
      <Rect x={at.x - 16} y={at.y - 11} width="6" height="22" rx="3" fill={GEAR} />
      <Rect x={at.x + 10} y={at.y - 11} width="6" height="22" rx="3" fill={GEAR} />
    </>
  );
}

function Barbell({ a, b, wavy = false }: { a: Pt; b: Pt; wavy?: boolean }) {
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const span = Math.max(36, Math.abs(b.x - a.x) + 8);
  const left = cx - span / 2;
  const right = cx + span / 2;
  return (
    <>
      <Line
        {...(wavy
          ? line([left, cy], [cx - 8, cy + 4])
          : line([left, cy], [right, cy]))}
        stroke={GEAR}
        strokeWidth="6"
        strokeLinecap="round"
      />
      {wavy ? (
        <>
          <Line {...line([cx - 8, cy + 4], [cx + 8, cy - 4])} stroke={GEAR} strokeWidth="6" strokeLinecap="round" />
          <Line {...line([cx + 8, cy - 4], [right, cy])} stroke={GEAR} strokeWidth="6" strokeLinecap="round" />
        </>
      ) : null}
      <Rect x={left - 8} y={cy - 14} width="9" height="28" rx="4" fill={PLATE} />
      <Rect x={right - 1} y={cy - 14} width="9" height="28" rx="4" fill={PLATE} />
    </>
  );
}

function Equipment({
  scene,
  pose: s,
  bilateral,
}: {
  scene: ExerciseScene;
  pose: ScenePose;
  bilateral: boolean;
}) {
  const e = scene.equipment;
  const second = bilateral && s.wrist2 ? s.wrist2 : s.wrist;

  if (e === 'barbell' || e === 'wbar') {
    const horizontal =
      scene.bench === 'flat' || scene.bench === 'incline' || scene.bench === 'decline' || scene.bench === 'scott'
        ? s.wrist
        : { x: (s.wrist.x + second.x) / 2, y: (s.wrist.y + second.y) / 2 };
    return <Barbell a={{ x: horizontal.x - 46, y: horizontal.y }} b={{ x: horizontal.x + 46, y: horizontal.y }} wavy={e === 'wbar'} />;
  }

  if (e === 'dumbbell') {
    return (
      <>
        <Dumbbell at={s.wrist} />
        {bilateral && s.wrist2 ? <Dumbbell at={s.wrist2} /> : null}
      </>
    );
  }

  if (e === 'cable-high' || e === 'cable-low' || e === 'cable-rope') {
    const origin: Pt =
      e === 'cable-low' ? { x: 216, y: 176 } : { x: 184, y: 28 };
    return (
      <>
        <Line {...line([origin.x, origin.y], [s.wrist.x, s.wrist.y])} stroke={GEAR} strokeWidth="2.5" />
        {bilateral && s.wrist2 ? (
          <Line {...line([origin.x, origin.y], [s.wrist2.x, s.wrist2.y])} stroke={GEAR} strokeWidth="2.5" />
        ) : null}
        {e === 'cable-rope' ? (
          <>
            <Line {...line([s.wrist.x, s.wrist.y], [s.wrist.x + 7, s.wrist.y + 20])} stroke={PLATE} strokeWidth="5" strokeLinecap="round" />
            <Line {...line([s.wrist.x, s.wrist.y], [s.wrist.x - 7, s.wrist.y + 20])} stroke={PLATE} strokeWidth="5" strokeLinecap="round" />
          </>
        ) : (
          <Barbell a={s.wrist} b={bilateral && s.wrist2 ? s.wrist2 : s.wrist} />
        )}
      </>
    );
  }

  if (e === 'pec-deck') {
    return (
      <>
        <Line {...line([130, 120], [s.wrist.x, s.wrist.y])} stroke={METAL} strokeWidth="6" strokeLinecap="round" />
        <Line {...line([170, 120], [second.x, second.y])} stroke={METAL} strokeWidth="6" strokeLinecap="round" />
      </>
    );
  }

  if (e === 'leg-press') {
    return (
      <>
        <Line {...line([s.knee.x, s.knee.y], [236, 60])} stroke={GEAR} strokeWidth="4" strokeLinecap="round" />
        {s.knee2 ? <Line {...line([s.knee2.x, s.knee2.y], [236, 60])} stroke={GEAR} strokeWidth="4" strokeLinecap="round" /> : null}
        <Line {...line([212, 66], [244, 66])} stroke={PLATE} strokeWidth="12" strokeLinecap="round" />
      </>
    );
  }

  if (e === 'extension' || e === 'curl-machine') {
    return (
      <>
        <Line {...line([184, 156], [s.ankle.x, s.ankle.y])} stroke={GEAR} strokeWidth="5" strokeLinecap="round" />
        <Circle cx={s.ankle.x} cy={s.ankle.y} r="8" fill={PLATE} stroke={GEAR} strokeWidth="2" />
      </>
    );
  }

  if (e === 'abduction') {
    return (
      <>
        <Line {...line([150, 150], [s.knee.x, s.knee.y])} stroke={GEAR} strokeWidth="5" strokeLinecap="round" />
        {s.knee2 ? <Line {...line([150, 150], [s.knee2.x, s.knee2.y])} stroke={GEAR} strokeWidth="5" strokeLinecap="round" /> : null}
      </>
    );
  }

  if (e === 'ankle-strap') {
    return (
      <>
        <Line {...line([216, 176], [s.ankle2!.x, s.ankle2!.y])} stroke={GEAR} strokeWidth="2.5" />
        <Rect x={s.ankle2!.x - 8} y={s.ankle2!.y - 5} width="16" height="10" rx="4" fill={PLATE} />
      </>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', overflow: 'hidden', borderRadius: 18 },
  stage: { width: W, height: H, transformOrigin: 'top left' },
});
