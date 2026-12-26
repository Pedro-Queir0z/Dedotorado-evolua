import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { GroupIconBadge } from '@/components/Badges';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { DateStepper } from '@/components/ui/DateStepper';
import { Mci } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { todayKey } from '@/domain/dates';
import {
  formatInteger,
  formatSetCount,
  formatWeight,
  numberToInput,
  parseNumberInput,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from '@/domain/format';
import { getExerciseSessions, getTopWeight, getVolume } from '@/domain/metrics';
import type { Exercise, MuscleGroup, StrengthSession, WorkoutSet } from '@/domain/types';
import { useGym, type SaveStrengthResult } from '@/store/GymProvider';
import { colors, fonts, radius } from '@/theme';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

interface RowState {
  key: string;
  weight: string;
  reps: string;
}

export interface LogWorkoutSheetProps {
  visible: boolean;
  onClose: () => void;
  exercise: Exercise | null;
  group?: MuscleGroup;
  editingSession?: StrengthSession | null;
  initialDate?: string;
  onSaved?: (result: SaveStrengthResult, mode: 'create' | 'edit') => void;
}

function rowsFromSets(sets: WorkoutSet[], makeKey: () => string): RowState[] {
  return sets.map((set) => ({
    key: makeKey(),
    weight: numberToInput(set.weightKg),
    reps: String(set.reps),
  }));
}

export function LogWorkoutSheet({
  visible,
  onClose,
  exercise,
  group,
  editingSession = null,
  initialDate,
  onSaved,
}: LogWorkoutSheetProps) {
  const { data, saveStrengthSession } = useGym();
  const { showToast } = useToast();
  const keyCounter = useRef(0);
  const nextKey = () => {
    keyCounter.current += 1;
    return `set-${keyCounter.current}`;
  };

  const [rows, setRows] = useState<RowState[]>([]);
  const [date, setDate] = useState(todayKey());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [prefilledFromLast, setPrefilledFromLast] = useState(false);

  const isEditing = Boolean(editingSession);
  const exerciseId = exercise?.id;
  const editingId = editingSession?.id;

  useEffect(() => {
    if (!visible || !exercise) return;
    setError(null);
    setNotes(editingSession?.notes ?? '');
    setDate(editingSession?.date ?? initialDate ?? todayKey());

    if (editingSession) {
      setRows(rowsFromSets(editingSession.sets, nextKey));
      setPrefilledFromLast(false);
      return;
    }

    const previousSessions = getExerciseSessions(data.strengthSessions, exercise.id);
    const lastSession = previousSessions[previousSessions.length - 1] ?? null;
    if (lastSession) {
      setRows(rowsFromSets(lastSession.sets, nextKey));
      setPrefilledFromLast(true);
    } else {
      const defaultWeight = exercise.equipment === 'Peso corporal' ? '0' : '';
      setRows([
        { key: nextKey(), weight: defaultWeight, reps: '10' },
        { key: nextKey(), weight: defaultWeight, reps: '10' },
        { key: nextKey(), weight: defaultWeight, reps: '10' },
      ]);
      setPrefilledFromLast(false);
    }
    // A inicialização acontece somente quando o formulário abre ou muda de alvo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, exerciseId, editingId, initialDate]);

  const parsedSets = useMemo(() => {
    const parsed: WorkoutSet[] = [];
    for (const row of rows) {
      const weight = parseNumberInput(row.weight);
      const reps = parseNumberInput(row.reps);
      if (weight === null || weight < 0 || reps === null || reps < 1) return null;
      parsed.push({ weightKg: weight, reps: Math.round(reps) });
    }
    return parsed.length > 0 ? parsed : null;
  }, [rows]);

  const projectedVolume = useMemo(() => (parsedSets ? getVolume(parsedSets) : null), [parsedSets]);
  const projectedTop = useMemo(() => (parsedSets ? getTopWeight(parsedSets) : null), [parsedSets]);

  if (!exercise) return null;

  const updateRow = (key: string, field: 'weight' | 'reps', value: string) => {
    setError(null);
    setRows((prev) =>
      prev.map((row) =>
        row.key === key
          ? { ...row, [field]: field === 'weight' ? sanitizeDecimalInput(value) : sanitizeIntegerInput(value) }
          : row,
      ),
    );
  };

  const addSet = () => {
    hapticLight();
    setError(null);
    setRows((prev) => {
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          key: nextKey(),
          weight: last?.weight ?? (exercise.equipment === 'Peso corporal' ? '0' : ''),
          reps: last?.reps || '10',
        },
      ];
    });
  };

  const removeSet = (key: string) => {
    if (rows.length <= 1) return;
    hapticLight();
    setError(null);
    setRows((prev) => prev.filter((row) => row.key !== key));
  };

  const handleSave = () => {
    if (rows.length === 0) {
      setError('Adicione pelo menos uma série para salvar.');
      return;
    }
    const sets: WorkoutSet[] = [];
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const weight = parseNumberInput(row.weight);
      const reps = parseNumberInput(row.reps);
      if (row.weight.trim() === '' || weight === null || weight < 0) {
        setError(`Informe o peso da série ${index + 1}. Use 0 para peso corporal.`);
        return;
      }
      if (reps === null || reps < 1) {
        setError(`Informe pelo menos 1 repetição na série ${index + 1}.`);
        return;
      }
      sets.push({ weightKg: weight, reps: Math.round(reps) });
    }

    const result = saveStrengthSession(
      {
        exerciseId: exercise.id,
        date,
        sets,
        notes: notes.trim() || undefined,
      },
      editingSession?.id,
    );

    hapticSuccess();
    if (editingSession) {
      showToast('Treino atualizado com sucesso.');
    } else if (result.isPR && result.newPRWeight) {
      showToast(`Novo recorde: ${formatWeight(result.newPRWeight)}!`);
    } else {
      showToast(`Treino registrado · ${formatSetCount(sets.length)}`);
    }
    onSaved?.(result, editingSession ? 'edit' : 'create');
    onClose();
  };

  const sheetTitle = isEditing ? 'Editar treino' : 'Registrar treino';
  const subtitle = group ? `${exercise.name} · ${group.name}` : exercise.name;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={sheetTitle}
      subtitle={subtitle}
      testID="workout-sheet"
      footer={
        <View style={styles.footer}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="label" style={{ fontSize: 9.5 }}>
              Volume estimado
            </AppText>
            <AppText variant="numberSmall" color={colors.lime} numberOfLines={1}>
              {projectedVolume && projectedVolume > 0 ? `${formatInteger(projectedVolume)} kg` : '—'}
            </AppText>
            {projectedTop !== null && parsedSets ? (
              <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                {formatSetCount(parsedSets.length)}
                {projectedTop > 0 ? ` · topo ${formatWeight(projectedTop)}` : ' · peso corporal'}
              </AppText>
            ) : null}
          </View>
          <AppButton
            title={isEditing ? 'Salvar alterações' : 'Salvar treino'}
            icon="check"
            onPress={handleSave}
            style={{ flexShrink: 0 }}
            testID="save-workout"
          />
        </View>
      }
    >
      {prefilledFromLast ? (
        <View style={styles.prefillNote}>
          <Mci name="history" size={15} color={colors.textSecondary} />
          <AppText variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
            Cargas do último treino já preenchidas. Ajuste os valores como quiser.
          </AppText>
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <View style={styles.setsHeader}>
          <AppText variant="label">Séries</AppText>
          <View style={styles.setsLegend}>
            <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
              Peso (kg)
            </AppText>
            <View style={{ width: 29 }} />
            <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
              Repetições
            </AppText>
          </View>
        </View>

        {rows.map((row, index) => (
          <View key={row.key} style={styles.setRow}>
            <View style={styles.setIndex}>
              <AppText variant="numberMedium" color={colors.lime} style={{ fontSize: 14 }}>
                {index + 1}
              </AppText>
            </View>

            <View style={styles.inputBox}>
              <TextInput
                testID={`set-weight-${index}`}
                value={row.weight}
                onChangeText={(value) => updateRow(row.key, 'weight', value)}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                inputMode="decimal"
                selectTextOnFocus
                maxLength={6}
                accessibilityLabel={`Peso da série ${index + 1} em quilogramas`}
                selectionColor={colors.lime}
                style={[styles.setInput, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
              />
              <AppText variant="caption" color={colors.textMuted} style={styles.unit}>
                kg
              </AppText>
            </View>

            <AppText variant="captionMedium" color={colors.textMuted} style={styles.times}>
              ×
            </AppText>

            <View style={styles.inputBox}>
              <TextInput
                testID={`set-reps-${index}`}
                value={row.reps}
                onChangeText={(value) => updateRow(row.key, 'reps', value)}
                placeholder="10"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                inputMode="numeric"
                selectTextOnFocus
                maxLength={4}
                accessibilityLabel={`Repetições da série ${index + 1}`}
                selectionColor={colors.lime}
                style={[styles.setInput, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
              />
              <AppText variant="caption" color={colors.textMuted} style={styles.unit}>
                reps
              </AppText>
            </View>

            <Pressable
              testID={`remove-set-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Remover série ${index + 1}`}
              accessibilityState={{ disabled: rows.length <= 1 }}
              disabled={rows.length <= 1}
              onPress={() => removeSet(row.key)}
              hitSlop={6}
              style={({ pressed }) => [styles.removeButton, pressed ? { opacity: 0.65 } : null]}
            >
              <Mci name="close" size={17} color={rows.length <= 1 ? colors.borderLight : colors.textMuted} />
            </Pressable>
          </View>
        ))}

        <Pressable
          testID="add-set"
          accessibilityRole="button"
          accessibilityLabel="Adicionar série"
          onPress={addSet}
          style={({ pressed }) => [styles.addSet, pressed ? { opacity: 0.75 } : null]}
        >
          <Mci name="plus-circle" size={18} color={colors.lime} />
          <AppText variant="bodySemibold" color={colors.lime} style={{ fontSize: 13 }}>
            Adicionar série
          </AppText>
        </Pressable>

        {error ? (
          <View style={styles.errorBanner} testID="workout-error">
            <Mci name="alert-circle-outline" size={16} color={colors.danger} />
            <AppText variant="caption" color="#FFADAD" style={{ flex: 1 }}>
              {error}
            </AppText>
          </View>
        ) : null}
      </View>

      <DateStepper value={date} onChange={setDate} maxDate={todayKey()} label="Data do treino" />

      <TextField
        label="Observações (opcional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Ex.: Aumentei a carga, senti mais força hoje..."
        multiline
        maxLength={400}
        testID="workout-notes"
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  prefillNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
  },
  setsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  setsLegend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  setIndex: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    flex: 1,
    minWidth: 0,
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: 9,
    gap: 3,
  },
  setInput: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    lineHeight: 22,
    paddingVertical: 0,
    paddingHorizontal: 0,
    textAlign: 'center',
  },
  unit: {
    fontSize: 11,
    lineHeight: 15,
    minWidth: 22,
    textAlign: 'right',
  },
  times: {
    width: 12,
    textAlign: 'center',
    fontSize: 14,
  },
  removeButton: {
    width: 26,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSet: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
