import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { GroupIconBadge } from '@/components/Badges';
import { Screen, useTabBarSpace } from '@/components/Screen';
import { HowToSheet } from '@/components/sheets/HowToSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { Mci } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { todayKey } from '@/domain/dates';
import {
  createDefaultPlan,
  createEmptyPlan,
  getDayPlan,
  WEEKDAYS,
  weekdayFromDateKey,
} from '@/domain/plan';
import type { Exercise, MuscleGroup } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, radius } from '@/theme';

export default function PlanScreen() {
  const { data, updateWeeklyPlan } = useGym();
  const router = useRouter();
  const tabSpace = useTabBarSpace();
  const today = todayKey();
  const todayDay = weekdayFromDateKey(today);

  const [expandedDay, setExpandedDay] = useState<number>(todayDay);
  const [howToExercise, setHowToExercise] = useState<Exercise | null>(null);
  const [pickerDay, setPickerDay] = useState<number | null>(null);

  const groups = useMemo(() => [...data.groups].sort((a, b) => a.order - b.order), [data.groups]);
  const groupMap = useMemo(() => new Map(groups.map((group) => [group.id, group])), [groups]);
  const exerciseMap = useMemo(() => new Map(data.exercises.map((exercise) => [exercise.id, exercise])), [data.exercises]);
  const plan = data.weeklyPlan ?? createDefaultPlan();

  const exercisesForDay = (day: number): Exercise[] => {
    const entry = getDayPlan(plan, day);
    const groupSet = new Set(entry.groupIds);
    const byGroup = data.exercises.filter((exercise) => groupSet.has(exercise.groupId));
    const pinned = entry.exerciseIds
      .map((id) => exerciseMap.get(id))
      .filter((exercise): exercise is Exercise => Boolean(exercise));
    const map = new Map<string, Exercise>();
    for (const exercise of [...byGroup, ...pinned]) map.set(exercise.id, exercise);
    return Array.from(map.values());
  };

  const toggleGroup = (day: number, groupId: string) => {
    updateWeeklyPlan((current) => ({
      ...current,
      days: current.days.map((entry) =>
        entry.day === day
          ? {
              ...entry,
              groupIds: entry.groupIds.includes(groupId)
                ? entry.groupIds.filter((id) => id !== groupId)
                : [...entry.groupIds, groupId],
            }
          : entry,
      ),
    }));
  };

  const togglePinnedExercise = (day: number, exerciseId: string) => {
    updateWeeklyPlan((current) => ({
      ...current,
      days: current.days.map((entry) =>
        entry.day === day
          ? {
              ...entry,
              exerciseIds: entry.exerciseIds.includes(exerciseId)
                ? entry.exerciseIds.filter((id) => id !== exerciseId)
                : [...entry.exerciseIds, exerciseId],
            }
          : entry,
      ),
    }));
  };

  const todayPlan = getDayPlan(plan, todayDay);
  const todayExercises = exercisesForDay(todayDay);
  const pickerExercises = pickerDay ? exercisesForDay(pickerDay) : [];

  return (
    <Screen glow={colors.lime} glowOpacity={0.08}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        testID="plan-scroll"
      >
        <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
          Divisão semanal
        </AppText>
        <AppText variant="h1" style={{ marginTop: 4 }}>
          Meu plano.
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 5, fontSize: 13.5 }}>
          Defina o que treina em cada dia da semana e veja a animação de cada exercício.
        </AppText>

        <View style={styles.todayCard} testID="plan-today">
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
              HOJE · {WEEKDAYS[todayDay - 1].label.toUpperCase()}
            </AppText>
            <AppText variant="h3" style={{ marginTop: 5 }} numberOfLines={1}>
              {todayPlan.groupIds.length + todayPlan.exerciseIds.length === 0
                ? 'Dia de descanso'
                : `${todayExercises.length} ${todayExercises.length === 1 ? 'exercício' : 'exercícios'} planejados`}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
              {todayPlan.groupIds.length
                ? todayPlan.groupIds.map((id) => groupMap.get(id)?.name ?? id).join(' · ')
                : 'Toque em um dia abaixo para montar seu treino'}
            </AppText>
          </View>
          {todayExercises.length > 0 ? (
            <AppButton
              title="Treinar"
              size="sm"
              icon="play"
              onPress={() =>
                router.push({ pathname: '/exercicio/[id]', params: { id: todayExercises[0].id } })
              }
              testID="plan-train-today"
            />
          ) : null}
        </View>

        <View style={styles.quickActions}>
          <AppButton
            title="Divisão sugerida"
            variant="secondary"
            size="sm"
            icon="auto-fix"
            onPress={() => updateWeeklyPlan(() => createDefaultPlan())}
            testID="plan-suggest"
          />
          <AppButton
            title="Limpar plano"
            variant="outline"
            size="sm"
            icon="trash-can-outline"
            onPress={() => updateWeeklyPlan(() => createEmptyPlan())}
            testID="plan-clear"
          />
        </View>

        <View style={styles.days}>
          {WEEKDAYS.map((weekday) => {
            const entry = getDayPlan(plan, weekday.day);
            const exercises = exercisesForDay(weekday.day);
            const isToday = weekday.day === todayDay;
            const isOpen = expandedDay === weekday.day;
            const selectedGroups = entry.groupIds
              .map((id) => groupMap.get(id))
              .filter((group): group is MuscleGroup => Boolean(group));

            return (
              <View
                key={weekday.day}
                style={[styles.dayCard, isToday ? styles.dayCardToday : null, isOpen ? styles.dayCardOpen : null]}
                testID={`plan-day-${weekday.day}`}
              >
                <Pressable
                  onPress={() => setExpandedDay(isOpen ? 0 : weekday.day)}
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${weekday.label}`}
                  style={styles.dayHeader}
                >
                  <View style={[styles.dayBadge, isToday ? styles.dayBadgeToday : null]}>
                    <AppText variant="bodySemibold" color={isToday ? colors.onAccent : colors.textSecondary}>
                      {weekday.short}
                    </AppText>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText variant="h3" style={{ fontSize: 15 }}>
                      {weekday.label}{isToday ? ' · hoje' : ''}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                      {selectedGroups.length
                        ? selectedGroups.map((group) => group.name).join(' · ')
                        : entry.exerciseIds.length
                          ? `${entry.exerciseIds.length} exercício(s) avulso(s)`
                          : 'Descanso / sem treino definido'}
                    </AppText>
                  </View>
                  <AppText variant="captionMedium" color={colors.lime} style={{ fontSize: 11.5 }}>
                    {exercises.length > 0 ? `${exercises.length} ex.` : ''}
                  </AppText>
                  <Mci
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={colors.textMuted}
                  />
                </Pressable>

                {isOpen ? (
                  <View style={styles.dayBody}>
                    <AppText variant="label" color={colors.textMuted} style={{ fontSize: 10 }}>
                      GRUPOS MUSCULARES
                    </AppText>
                    <View style={styles.chips}>
                      {groups.map((group) => (
                        <Chip
                          key={group.id}
                          label={group.name}
                          selected={entry.groupIds.includes(group.id)}
                          accent={group.color}
                          compact
                          onPress={() => toggleGroup(weekday.day, group.id)}
                          testID={`plan-group-${weekday.day}-${group.id}`}
                        />
                      ))}
                    </View>

                    <View style={styles.exerciseHeader}>
                      <AppText variant="label" color={colors.textMuted} style={{ fontSize: 10 }}>
                        {`EXERCÍCIOS DO DIA (${exercises.length})`}
                      </AppText>
                      <AppButton
                        title="Ajustar"
                        variant="ghost"
                        size="sm"
                        icon="pencil-outline"
                        onPress={() => setPickerDay(weekday.day)}
                        testID={`plan-adjust-${weekday.day}`}
                      />
                    </View>

                    {exercises.length === 0 ? (
                      <AppText variant="caption" color={colors.textMuted} style={{ paddingVertical: 8, fontSize: 11.5 }}>
                        Selecione grupos acima ou toque em Ajustar para escolher exercícios específicos.
                      </AppText>
                    ) : (
                      <View style={styles.exerciseList}>
                        {exercises.map((exercise) => {
                          const group = groupMap.get(exercise.groupId);
                          return (
                            <View key={exercise.id} style={styles.exerciseRow} testID={`plan-exercise-${exercise.id}`}>
                              {group ? (
                                <GroupIconBadge group={group} size={34} />
                              ) : (
                                <View style={styles.exerciseFallback}>
                                  <Mci name="dumbbell" size={16} color={colors.lime} />
                                </View>
                              )}
                              <Pressable
                                style={{ flex: 1, minWidth: 0 }}
                                onPress={() =>
                                  router.push({ pathname: '/exercicio/[id]', params: { id: exercise.id } })
                                }
                              >
                                <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 13 }}>
                                  {exercise.name}
                                </AppText>
                                <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 10.5 }}>
                                  {group?.name ?? 'Sem grupo'} · {exercise.equipment}
                                </AppText>
                              </Pressable>
                              <IconButton
                                icon="play-circle-outline"
                                variant="lime"
                                size={34}
                                iconSize={17}
                                accessibilityLabel={`Ver animação de ${exercise.name}`}
                                onPress={() => setHowToExercise(exercise)}
                                testID={`plan-howto-${exercise.id}`}
                              />
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 10, fontSize: 11.5, lineHeight: 17 }}>
          O plano é sincronizado com sua conta. Toque no ícone de play ao lado de um exercício para ver a animação do
          movimento.
        </AppText>
      </ScrollView>

      <HowToSheet
        visible={Boolean(howToExercise)}
        exercise={howToExercise}
        onClose={() => setHowToExercise(null)}
      />

      <Sheet
        visible={pickerDay !== null}
        onClose={() => setPickerDay(null)}
        title="Exercícios do dia"
        subtitle={pickerDay ? WEEKDAYS[pickerDay - 1].label : undefined}
        testID="plan-picker"
      >
        {pickerDay !== null ? (
          <>
            <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: 10, fontSize: 12 }}>
              Exercícios marcados aqui entram no dia mesmo sem selecionar o grupo. Já aparecem automaticamente os
              exercícios dos grupos escolhidos.
            </AppText>
            {data.exercises.map((exercise) => {
              const group = groupMap.get(exercise.groupId);
              const pinned = getDayPlan(plan, pickerDay).exerciseIds.includes(exercise.id);
              const included = pickerExercises.some((item) => item.id === exercise.id);
              return (
                <Pressable
                  key={exercise.id}
                  onPress={() => togglePinnedExercise(pickerDay, exercise.id)}
                  style={[styles.pickerRow, pinned ? styles.pickerRowPinned : null]}
                  testID={`plan-picker-${exercise.id}`}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 13.5 }}>
                      {exercise.name}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                      {group?.name ?? 'Sem grupo'} · {included ? 'no dia' : 'fora do dia'}
                    </AppText>
                  </View>
                  <Mci
                    name={pinned ? 'check-circle' : included ? 'circle' : 'plus-circle-outline'}
                    size={20}
                    color={pinned ? colors.lime : colors.textMuted}
                  />
                </Pressable>
              );
            })}
            <View style={styles.pickerFooter}>
              <AppButton title="Concluir" fullWidth onPress={() => setPickerDay(null)} />
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  todayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
    padding: 15,
    borderRadius: radius.xl,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  quickActions: { flexDirection: 'row', gap: 8 },
  days: { gap: 10, marginTop: 4 },
  dayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  dayCardToday: { borderColor: colors.limeBorder },
  dayCardOpen: { backgroundColor: '#141C17' },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
  },
  dayBadge: {
    minWidth: 42,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  dayBadgeToday: {
    backgroundColor: colors.lime,
    borderColor: colors.lime,
  },
  dayBody: {
    paddingHorizontal: 13,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 9,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  exerciseList: { gap: 7 },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 8,
    borderRadius: 14,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exerciseFallback: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerRowPinned: { backgroundColor: alpha(colors.lime, 0.06) },
  pickerFooter: { marginTop: 14 },
});
