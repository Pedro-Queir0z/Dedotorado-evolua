import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { DateStepper } from '@/components/ui/DateStepper';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { CARDIO_MODALITIES } from '@/data/catalog';
import { todayKey } from '@/domain/dates';
import {
  formatDistance,
  formatDuration,
  parseNumberInput,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from '@/domain/format';
import type { CardioSession } from '@/domain/types';
import { useGym, type SaveCardioResult } from '@/store/GymProvider';
import { colors } from '@/theme';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export interface LogCardioSheetProps {
  visible: boolean;
  onClose: () => void;
  modalityId?: string | null;
  editingSession?: CardioSession | null;
  initialDate?: string;
  onSaved?: (result: SaveCardioResult, mode: 'create' | 'edit') => void;
}

interface FormErrors {
  duration?: string;
  distance?: string;
}

const DURATION_PRESETS = [20, 30, 45, 60];

export function LogCardioSheet({
  visible,
  onClose,
  modalityId,
  editingSession = null,
  initialDate,
  onSaved,
}: LogCardioSheetProps) {
  const { saveCardioSession } = useGym();
  const { showToast } = useToast();

  const [selectedModality, setSelectedModality] = useState(modalityId ?? CARDIO_MODALITIES[0].id);
  const [date, setDate] = useState(todayKey());
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const editingId = editingSession?.id;

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    if (editingSession) {
      const total = editingSession.durationMin;
      setSelectedModality(editingSession.modalityId);
      setDate(editingSession.date);
      setHours(total >= 60 ? String(Math.floor(total / 60)) : '');
      setMinutes(String(total % 60));
      setDistance(String(editingSession.distanceKm).replace('.', ','));
      setCalories(editingSession.calories ? String(editingSession.calories) : '');
      setNotes(editingSession.notes ?? '');
    } else {
      setSelectedModality(modalityId ?? CARDIO_MODALITIES[0].id);
      setDate(initialDate ?? todayKey());
      setHours('');
      setMinutes('');
      setDistance('');
      setCalories('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editingId, modalityId, initialDate]);

  const modality = CARDIO_MODALITIES.find((item) => item.id === selectedModality) ?? CARDIO_MODALITIES[0];
  const accent = modality.color;
  const isEditing = Boolean(editingSession);

  const durationMin = useMemo(() => {
    const h = parseNumberInput(hours) ?? 0;
    const m = parseNumberInput(minutes) ?? 0;
    return { h, m, total: h * 60 + m };
  }, [hours, minutes]);

  const parsedDistance = parseNumberInput(distance) ?? 0;
  const summaryValid = durationMin.total > 0 && durationMin.m < 60 && parsedDistance > 0;

  const applyPreset = (preset: number) => {
    hapticLight();
    setErrors((prev) => ({ ...prev, duration: undefined }));
    setHours(preset >= 60 ? String(Math.floor(preset / 60)) : '');
    setMinutes(String(preset % 60));
  };

  const handleSave = () => {
    const nextErrors: FormErrors = {};
    if (durationMin.h < 0 || durationMin.m > 59) {
      nextErrors.duration = 'Os minutos devem ficar entre 0 e 59.';
    } else if (durationMin.total <= 0) {
      nextErrors.duration = 'Informe quanto tempo durou o treino.';
    } else if (durationMin.total > 24 * 60) {
      nextErrors.duration = 'O treino pode ter no máximo 24 horas.';
    }

    if (distance.trim() === '' || parsedDistance <= 0) {
      nextErrors.distance = 'Informe uma distância maior que zero.';
    } else if (parsedDistance > 1000) {
      nextErrors.distance = 'Confira a distância: o limite é 1000 km.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const parsedCalories = parseNumberInput(calories);
    const result = saveCardioSession(
      {
        modalityId: modality.id,
        date,
        durationMin: Math.round(durationMin.total),
        distanceKm: parsedDistance,
        calories: parsedCalories && parsedCalories > 0 ? parsedCalories : undefined,
        notes: notes.trim() || undefined,
      },
      editingSession?.id,
    );

    hapticSuccess();
    if (editingSession) {
      showToast('Cardio atualizado com sucesso.');
    } else if (result.isPR && result.newPRDistanceKm) {
      showToast(`Novo recorde no ${modality.name.toLowerCase()}: ${formatDistance(result.newPRDistanceKm)}!`);
    } else {
      showToast(`Cardio registrado · ${formatDuration(Math.round(durationMin.total))} · ${formatDistance(parsedDistance)}`);
    }
    onSaved?.(result, editingSession ? 'edit' : 'create');
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={isEditing ? 'Editar cardio' : 'Registrar cardio'}
      subtitle="Anote tempo e distância para acompanhar sua evolução."
      testID="cardio-sheet"
      footer={
        <View style={styles.footer}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="label" style={{ fontSize: 9.5 }}>
              Resumo
            </AppText>
            <AppText variant="numberMedium" color={summaryValid ? accent : colors.textMuted} numberOfLines={1}>
              {summaryValid
                ? `${formatDuration(durationMin.total)} · ${formatDistance(parsedDistance)}`
                : 'Preencha os dados'}
            </AppText>
          </View>
          <AppButton
            title={isEditing ? 'Salvar alterações' : 'Salvar cardio'}
            icon="check"
            variant="coral"
            onPress={handleSave}
            style={{ flexShrink: 0 }}
            testID="save-cardio"
          />
        </View>
      }
    >
      <View style={{ gap: 8 }}>
        <AppText variant="label" style={{ fontSize: 10.5 }}>
          Modalidade
        </AppText>
        <View style={styles.chipsWrap}>
          {CARDIO_MODALITIES.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              icon={item.icon as never}
              accent={item.color}
              selected={item.id === selectedModality}
              onPress={() => setSelectedModality(item.id)}
              testID={`cardio-modality-${item.id}`}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <View style={styles.durationRow}>
          <TextField
            label="Horas"
            value={hours}
            onChangeText={(value) => {
              setHours(sanitizeIntegerInput(value).slice(0, 2));
              setErrors((prev) => ({ ...prev, duration: undefined }));
            }}
            placeholder="0"
            suffix="h"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            containerStyle={{ flex: 1 }}
            testID="cardio-hours"
          />
          <TextField
            label="Minutos"
            value={minutes}
            onChangeText={(value) => {
              setMinutes(sanitizeIntegerInput(value).slice(0, 2));
              setErrors((prev) => ({ ...prev, duration: undefined }));
            }}
            placeholder="30"
            suffix="min"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            containerStyle={{ flex: 1 }}
            testID="cardio-minutes"
          />
        </View>
        {errors.duration ? (
          <AppText variant="caption" color={colors.danger}>
            {errors.duration}
          </AppText>
        ) : null}
        <View style={styles.chipsWrap}>
          {DURATION_PRESETS.map((preset) => (
            <Chip
              key={preset}
              label={`${preset} min`}
              selected={durationMin.total === preset}
              accent={accent}
              onPress={() => applyPreset(preset)}
              compact
              testID={`duration-preset-${preset}`}
            />
          ))}
        </View>
      </View>

      <TextField
        label="Distância percorrida"
        value={distance}
        onChangeText={(value) => {
          setDistance(sanitizeDecimalInput(value));
          setErrors((prev) => ({ ...prev, distance: undefined }));
        }}
        placeholder="Ex.: 5,2"
        suffix="km"
        keyboardType="decimal-pad"
        inputMode="decimal"
        maxLength={7}
        error={errors.distance}
        testID="cardio-distance"
      />

      <TextField
        label="Calorias (opcional)"
        value={calories}
        onChangeText={(value) => setCalories(sanitizeIntegerInput(value).slice(0, 4))}
        placeholder="Ex.: 320"
        suffix="kcal"
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={4}
        testID="cardio-calories"
      />

      <DateStepper value={date} onChange={setDate} maxDate={todayKey()} label="Data do cardio" />

      <TextField
        label="Observações (opcional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Ex.: Aumentei o ritmo nos últimos 10 minutos..."
        multiline
        maxLength={400}
        testID="cardio-notes"
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
