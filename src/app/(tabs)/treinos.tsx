import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { GroupIconBadge } from '@/components/Badges';
import { Screen, useTabBarSpace } from '@/components/Screen';
import { ExerciseFormSheet } from '@/components/sheets/ExerciseFormSheet';
import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/AppButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { TextField } from '@/components/ui/TextField';
import { todayKey } from '@/domain/dates';
import { getWeeklySeries } from '@/domain/metrics';
import type { Exercise, MuscleGroup } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors } from '@/theme';

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface GroupCardData {
  group: MuscleGroup;
  count: number;
  bars: { value: number; isCurrent: boolean }[];
}

export default function TreinosScreen() {
  const { data } = useGym();
  const router = useRouter();
  const tabSpace = useTabBarSpace();
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const groups = useMemo(() => [...data.groups].sort((a, b) => a.order - b.order), [data.groups]);
  const groupMap = useMemo(() => new Map(groups.map((group) => [group.id, group])), [groups]);

  const groupCards = useMemo<GroupCardData[]>(() => {
    const today = todayKey();
    return groups.map((group) => {
      const exercises = data.exercises.filter((exercise) => exercise.groupId === group.id);
      const ids = new Set(exercises.map((exercise) => exercise.id));
      const sessions = data.strengthSessions.filter((session) => ids.has(session.exerciseId));
      const series = getWeeklySeries({ strengthSessions: sessions, cardioSessions: [] }, today, 'strength', 4);
      return {
        group,
        count: exercises.length,
        bars: series.map((point, index) => ({ value: point.value, isCurrent: index === series.length - 1 })),
      };
    });
  }, [data.exercises, data.strengthSessions, groups]);

  const query = normalizeSearch(search);
  const results = useMemo(() => {
    if (!query) return [];
    return data.exercises.filter((exercise) => {
      const groupName = groupMap.get(exercise.groupId)?.name ?? '';
      return (
        normalizeSearch(exercise.name).includes(query) ||
        normalizeSearch(exercise.equipment).includes(query) ||
        normalizeSearch(groupName).includes(query)
      );
    });
  }, [data.exercises, groupMap, query]);

  const totalExercises = data.exercises.length;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        testID="treinos-scroll"
      >
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
              Musculação
            </AppText>
            <AppText variant="h1" style={{ marginTop: 4 }}>
              Treinos
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 5, fontSize: 13.5 }}>
              Escolha um grupo muscular, registre suas cargas e acompanhe a evolução.
            </AppText>
          </View>
          <IconButton
            icon="plus"
            variant="lime"
            size={46}
            iconSize={24}
            onPress={() => setSheetOpen(true)}
            accessibilityLabel="Adicionar exercício"
            testID="open-add-exercise"
          />
        </View>

        <Pressable
          testID="open-weekly-plan"
          accessibilityRole="button"
          accessibilityLabel="Abrir plano semanal"
          onPress={() => router.push('/plano')}
          style={({ pressed }) => [styles.planCard, pressed ? styles.pressed : null]}
        >
          <View style={styles.planIcon}>
            <Mci name="calendar-week" size={20} color={colors.lime} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="bodySemibold">Meu plano semanal</AppText>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11.5 }}>
              {`Monte sua divisão por dia e consulte o passo a passo de cada exercício`}
            </AppText>
          </View>
          <Mci name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>

        <TextField
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar exercício ou grupo"
          leftIcon="magnify"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          containerStyle={{ marginTop: 18 }}
          testID="exercise-search"
        />

        {query ? (
          <View style={{ marginTop: 20 }}>
            <View style={styles.resultsHeader}>
              <View>
                <AppText variant="h3">Resultados da busca</AppText>
                <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
                  {results.length === 0
                    ? 'Nenhum exercício encontrado'
                    : `${results.length} ${results.length === 1 ? 'exercício encontrado' : 'exercícios encontrados'}`}
                </AppText>
              </View>
              <Pressable
                onPress={() => setSearch('')}
                accessibilityRole="button"
                accessibilityLabel="Limpar busca"
                style={({ pressed }) => [styles.clearSearch, pressed ? { opacity: 0.7 } : null]}
              >
                <AppText variant="captionMedium" color={colors.lime}>
                  Limpar
                </AppText>
              </Pressable>
            </View>

            {results.length === 0 ? (
              <View style={styles.emptyCard}>
                <EmptyState
                  compact
                  icon="magnify"
                  title="Nada encontrado por aqui"
                  description={`Não achamos nenhum exercício para "${search.trim()}". Tente outro termo ou cadastre um novo exercício.`}
                  actionLabel="Adicionar exercício"
                  onAction={() => setSheetOpen(true)}
                />
              </View>
            ) : (
              <View style={{ gap: 9 }}>
                {results.map((exercise) => {
                  const group = groupMap.get(exercise.groupId);
                  return (
                    <ExerciseSearchRow
                      key={exercise.id}
                      exercise={exercise}
                      group={group}
                      onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: exercise.id } })}
                    />
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <>
            <View style={styles.grid} testID="groups-grid">
              {groupCards.map(({ group, count, bars }) => (
                <GroupCard
                  key={group.id}
                  group={group}
                  count={count}
                  bars={bars}
                  onPress={() => router.push({ pathname: '/grupo/[id]', params: { id: group.id } })}
                />
              ))}

              <Pressable
                testID="add-exercise-card"
                accessibilityRole="button"
                accessibilityLabel="Adicionar exercício personalizado"
                onPress={() => setSheetOpen(true)}
                style={({ pressed }) => [styles.addCard, pressed ? { opacity: 0.8 } : null]}
              >
                <View style={styles.addIcon}>
                  <Mci name="plus" size={20} color={colors.lime} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodySemibold">Adicionar exercício</AppText>
                  <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5 }}>
                    Monte seu treino com exercícios personalizados
                  </AppText>
                </View>
                <Mci name="chevron-right" size={20} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.footerInfo}>
              <Mci name="information-outline" size={15} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11.5 }}>
                {totalExercises} exercícios disponíveis em {groups.length} grupos musculares. Toque em um grupo para registrar suas séries.
              </AppText>
            </View>
          </>
        )}
      </ScrollView>

      <ExerciseFormSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        mode="create"
        onSaved={(exercise, mode) => {
          if (mode === 'create') {
            router.push({ pathname: '/exercicio/[id]', params: { id: exercise.id } });
          }
        }}
      />
    </Screen>
  );
}

function GroupCard({
  group,
  count,
  bars,
  onPress,
}: {
  group: MuscleGroup;
  count: number;
  bars: { value: number; isCurrent: boolean }[];
  onPress: () => void;
}) {
  const max = Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <Pressable
      testID={`group-card-${group.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${group.name}, ${count} exercícios`}
      onPress={onPress}
      style={({ pressed }) => [styles.groupCard, pressed ? styles.pressed : null]}
    >
      <View style={styles.groupTop}>
        <GroupIconBadge group={group} size={44} />
        <View style={styles.groupArrow}>
          <Mci name="arrow-top-right" size={16} color={colors.textMuted} />
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        <AppText variant="h3" numberOfLines={1} style={{ fontSize: 18 }}>
          {group.name}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ marginTop: 1 }}>
          {count === 0 ? 'Sem exercícios' : count === 1 ? '1 exercício' : `${count} exercícios`}
        </AppText>
      </View>

      <View style={styles.barsRow}>
        {bars.map((bar, index) => {
          const ratio = max > 0 ? bar.value / max : 0;
          return (
            <View
              key={index}
              style={[
                styles.bar,
                {
                  height: bar.value > 0 ? Math.max(5, Math.round(ratio * 20)) : 4,
                  backgroundColor: bar.isCurrent
                    ? bar.value > 0
                      ? group.color
                      : alpha(group.color, 0.25)
                    : alpha(group.color, bar.value > 0 ? 0.3 : 0.12),
                },
              ]}
            />
          );
        })}
      </View>
    </Pressable>
  );
}

function ExerciseSearchRow({
  exercise,
  group,
  onPress,
}: {
  exercise: Exercise;
  group?: MuscleGroup;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID={`search-result-${exercise.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${exercise.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.searchRow, pressed ? styles.pressed : null]}
    >
      {group ? (
        <GroupIconBadge group={group} size={42} />
      ) : (
        <View style={styles.fallbackIcon}>
          <Mci name="dumbbell" size={19} color={colors.lime} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 14.5 }}>
          {exercise.name}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ marginTop: 2 }}>
          {group?.name ?? 'Sem grupo'} · {exercise.equipment}
        </AppText>
      </View>
      <Mci name="chevron-right" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    padding: 13,
    borderRadius: 18,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  planIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 20,
  },
  groupCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 150,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
  },
  groupTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  groupArrow: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
    height: 22,
    marginTop: 13,
  },
  bar: {
    flex: 1,
    borderRadius: 5,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  addCard: {
    flexGrow: 1,
    flexBasis: '100%',
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    backgroundColor: 'rgba(18, 24, 21, 0.55)',
  },
  addIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 16,
    paddingHorizontal: 2,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  clearSearch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingRight: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
});
