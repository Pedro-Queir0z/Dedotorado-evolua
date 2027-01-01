import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import type { IconName } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { EQUIPMENT_SUGGESTIONS } from '@/data/catalog';
import { ANIMATION_GUIDES, type AnimationKind } from '@/domain/exerciseAnimation';
import type { Exercise } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { colors, radius } from '@/theme';
import { hapticSuccess } from '@/utils/haptics';

export interface ExerciseFormSheetProps {
  visible: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  exercise?: Exercise | null;
  initialGroupId?: string;
  onSaved?: (exercise: Exercise, mode: 'create' | 'edit') => void;
  onRequestDelete?: (exercise: Exercise) => void;
}

export function ExerciseFormSheet({
  visible,
  onClose,
  mode,
  exercise = null,
  initialGroupId,
  onSaved,
  onRequestDelete,
}: ExerciseFormSheetProps) {
  const { data, addExercise, updateExercise } = useGym();
  const { showToast } = useToast();
  const groups = [...data.groups].sort((a, b) => a.order - b.order);

  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState(groups[0]?.id ?? 'peito');
  const [equipment, setEquipment] = useState('');
  const [animationKind, setAnimationKind] = useState<AnimationKind | undefined>();
  const [error, setError] = useState<string | null>(null);

  const exerciseId = exercise?.id;

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (mode === 'edit' && exercise) {
      setName(exercise.name);
      setGroupId(exercise.groupId);
      setEquipment(exercise.equipment === 'Livre' ? '' : exercise.equipment);
      setAnimationKind(exercise.animationKind as AnimationKind | undefined);
    } else {
      setName('');
      setGroupId(initialGroupId ?? groups[0]?.id ?? 'peito');
      setEquipment('');
      setAnimationKind(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, mode, exerciseId, initialGroupId]);

  const isEditing = mode === 'edit' && Boolean(exercise);

  const handleSave = () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Dê um nome com pelo menos 2 letras para o exercício.');
      return;
    }
    if (!groups.some((group) => group.id === groupId)) {
      setError('Escolha um grupo muscular.');
      return;
    }
    const input = { name: trimmedName, groupId, equipment: equipment.trim(), animationKind };
    hapticSuccess();
    if (isEditing && exercise) {
      updateExercise(exercise.id, input);
      showToast('Exercício atualizado.');
      onSaved?.({ ...exercise, ...input, equipment: input.equipment || 'Livre' }, 'edit');
    } else {
      const created = addExercise(input);
      showToast('Exercício adicionado ao seu treino.');
      onSaved?.(created, 'create');
    }
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={isEditing ? 'Editar exercício' : 'Novo exercício'}
      subtitle={isEditing ? 'Atualize as informações ou exclua o exercício.' : 'Adicione um exercício personalizado ao grupo que quiser.'}
      testID="exercise-sheet"
      footer={
        <View style={styles.footer}>
          {isEditing && exercise && onRequestDelete ? (
            <IconButton
              icon="trash-can-outline"
              onPress={() => onRequestDelete(exercise)}
              accessibilityLabel="Excluir exercício"
              variant="danger"
              size={48}
              testID="delete-exercise"
            />
          ) : null}
          <AppButton
            title={isEditing ? 'Salvar alterações' : 'Adicionar exercício'}
            icon="check"
            onPress={handleSave}
            style={{ flex: 1 }}
            testID="save-exercise"
          />
        </View>
      }
    >
      <TextField
        label="Nome do exercício"
        value={name}
        onChangeText={(value) => {
          setName(value);
          if (error) setError(null);
        }}
        placeholder="Ex.: Supino inclinado na máquina"
        autoCapitalize="sentences"
        maxLength={60}
        error={error ?? undefined}
        testID="exercise-name"
      />

      <View style={{ gap: 8 }}>
        <AppText variant="label" style={{ fontSize: 10.5 }}>
          Grupo muscular
        </AppText>
        <View style={styles.chipsWrap}>
          {groups.map((group) => (
            <Chip
              key={group.id}
              label={group.name}
              icon={group.icon as IconName}
              accent={group.color}
              selected={groupId === group.id}
              onPress={() => setGroupId(group.id)}
              compact
              testID={`group-option-${group.id}`}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <AppText variant="label" style={{ fontSize: 10.5 }}>
          Equipamento (opcional)
        </AppText>
        <View style={styles.chipsWrap}>
          {EQUIPMENT_SUGGESTIONS.map((item) => {
            const selected = equipment.trim().toLowerCase() === item.toLowerCase();
            return (
              <Chip
                key={item}
                label={item}
                selected={selected}
                onPress={() => setEquipment(selected ? '' : item)}
                compact
                testID={`equipment-option-${item}`}
              />
            );
          })}
        </View>
        <TextField
          value={equipment}
          onChangeText={setEquipment}
          placeholder="Ou digite outro equipamento"
          maxLength={30}
          testID="exercise-equipment"
        />
      </View>

      <View style={{ gap: 8 }}>
        <AppText variant="label" style={{ fontSize: 10.5 }}>
          Animação do movimento (opcional)
        </AppText>
        <View style={styles.chipsWrap}>
          {(Object.keys(ANIMATION_GUIDES) as AnimationKind[]).map((kind) => (
            <Chip
              key={kind}
              label={ANIMATION_GUIDES[kind].title}
              selected={animationKind === kind}
              compact
              onPress={() => setAnimationKind(animationKind === kind ? undefined : kind)}
              testID={`animation-option-${kind}`}
            />
          ))}
        </View>
        <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
          Se não escolher, inferimos automaticamente pelo nome do exercício.
        </AppText>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hint: {
    borderRadius: radius.md,
    padding: 12,
    backgroundColor: colors.surfaceHigh,
  },
});
