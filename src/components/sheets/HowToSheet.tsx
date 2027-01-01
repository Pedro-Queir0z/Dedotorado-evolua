import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimationBoundary } from '@/components/AnimationBoundary';
import { ExerciseAnimation } from '@/components/ExerciseAnimation';
import { Sheet } from '@/components/ui/Sheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { getExerciseGuide } from '@/domain/exerciseGuides';
import type { Exercise } from '@/domain/types';
import { colors } from '@/theme';

interface HowToSheetProps {
  visible: boolean;
  exercise: Exercise | null;
  onClose: () => void;
}

/** Mostra a animação ilustrativa e o passo a passo de execução de um exercício. */
export function HowToSheet({ visible, exercise, onClose }: HowToSheetProps) {
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (visible) setPlaying(true);
  }, [visible, exercise?.id]);

  if (!exercise) return null;
  const guide = getExerciseGuide(exercise.id, exercise.name, exercise.groupId, exercise.animationKind);

  return (
    <Sheet visible={visible} onClose={onClose} title="Como fazer" testID="howto-sheet">
      <View style={styles.stage}>
        <AnimationBoundary>
          <ExerciseAnimation exerciseId={exercise.id} kind={guide.kind} playing={playing} size={280} />
        </AnimationBoundary>
      </View>

      <View style={styles.captionRow}>
        <AppText variant="h3" style={{ flex: 1 }} numberOfLines={2}>
          {exercise.name}
        </AppText>
        <AppButton
          title={playing ? 'Pausar' : 'Reproduzir'}
          variant="secondary"
          size="sm"
          icon={playing ? 'pause' : 'play'}
          onPress={() => setPlaying((value) => !value)}
          testID="howto-toggle"
        />
      </View>

      <AppText variant="label" color={colors.lime} style={styles.section}>
        {`Movimento: ${guide.title}`}
      </AppText>
      <View style={styles.steps}>
        {guide.steps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <AppText variant="captionMedium" color={colors.onAccent} style={{ fontSize: 12 }}>
                {index + 1}
              </AppText>
            </View>
            <AppText variant="body" color={colors.textSecondary} style={{ flex: 1, fontSize: 13.5, lineHeight: 19 }}>
              {step}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.breathing}>
        <AppText variant="captionMedium" color={colors.lime} style={{ fontSize: 12 }}>
          {guide.breathing}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 10, fontSize: 11, lineHeight: 16 }}>
        Animação anatômica do padrão de movimento. Execute no seu ritmo e, se sentir dor, interrompa e revise a
        postura ou reduza a carga.
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: '#0D1410',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    alignItems: 'center',
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  section: { marginTop: 16, fontSize: 10 },
  steps: { marginTop: 10, gap: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathing: {
    marginTop: 16,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
});
