import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { getExerciseGuide } from '@/domain/exerciseGuides';
import type { Exercise } from '@/domain/types';
import { colors } from '@/theme';

interface HowToSheetProps {
  visible: boolean;
  exercise: Exercise | null;
  onClose: () => void;
}

/** Passo a passo textual de execução de um exercício (sem animações). */
export function HowToSheet({ visible, exercise, onClose }: HowToSheetProps) {
  if (!exercise) return null;
  const guide = getExerciseGuide(exercise.id, exercise.name, exercise.groupId, exercise.animationKind);

  return (
    <Sheet visible={visible} onClose={onClose} title="Como fazer" testID="howto-sheet">
      <AppText variant="h3" style={{ fontSize: 17 }}>
        {exercise.name}
      </AppText>
      <AppText variant="label" color={colors.lime} style={{ marginTop: 12, fontSize: 10 }}>
        {guide.title.toUpperCase()}
      </AppText>
      <View style={styles.steps}>
        {guide.steps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <AppText variant="captionMedium" color={colors.onAccent} style={{ fontSize: 12 }}>
                {index + 1}
              </AppText>
            </View>
            <AppText variant="body" color={colors.textSecondary} style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
              {step}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.breathing}>
        <AppText variant="captionMedium" color={colors.lime} style={{ fontSize: 12.5 }}>
          {guide.breathing}
        </AppText>
      </View>

      <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 14, fontSize: 11.5, lineHeight: 17 }}>
        Execute no seu ritmo e com carga controlada. Se sentir dor, interrompa e revise a postura ou reduza o peso.
      </AppText>
      <AppButton title="Entendi" fullWidth onPress={onClose} style={{ marginTop: 16 }} testID="howto-close" />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  steps: { marginTop: 12, gap: 13 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathing: {
    marginTop: 18,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
});
