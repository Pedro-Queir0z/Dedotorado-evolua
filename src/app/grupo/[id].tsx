import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GroupIconBadge } from '@/components/Badges';
import { Sparkline } from '@/components/charts/Sparkline';
import { DetailHeader, Screen, SectionHeader } from '@/components/Screen';
import { ExerciseFormSheet } from '@/components/sheets/ExerciseFormSheet';
import { LogWorkoutSheet } from '@/components/sheets/LogWorkoutSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { formatRelativeDate } from '@/domain/dates';
import { formatInteger, formatSetCount, formatTopSet, formatWeight } from '@/domain/format';
import { getExerciseStats, getExerciseSessions, type ExerciseStats } from '@/domain/metrics';
import type { Exercise, MuscleGroup } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, radius, shadows } from '@/theme';

interface ExerciseCardModel {
  exercise: Exercise;
  stats: ExerciseStats;
}

export default function GroupScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const rawId = params.id;
  const groupId = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data } = useGym();

  const [formOpen, setFormOpen] = useState(false);
  const [logExercise, setLogExercise] = useState<Exercise | null>(null);

  const group = useMemo(() => data.groups.find((item) => item.id === groupId), [data.groups, groupId]);

  const models = useMemo<ExerciseCardModel[]>(() => {
    if (!group) return [];
    return data.exercises
      .filter((exercise) => exercise.groupId === group.id)
      .map((exercise) => ({ exercise, stats: getExerciseStats(data.strengthSessions, exercise.id) }))
      .sort((a, b) => a.exercise.name.localeCompare(b.exercise.name, 'pt-BR'));
  }, [data.exercises, data.strengthSessions, group]);

  const summary = useMemo(() => {
    let sessions = 0;
    let sets = 0;
    let lastDate: string | null = null;
    let volume = 0;
    for (const model of models) {
      sessions += model.stats.totalSessions;
      const ordered = getExerciseSessions(data.strengthSessions, model.exercise.id);
      const last = ordered[ordered.length - 1];
      if (last) {
        sets += last.sets.length;
        if (!lastDate || last.date > lastDate) lastDate = last.date;
      }
      volume += model.stats.totalVolume;
    }
    return { sessions, sets, lastDate, volume };
  }, [data.strengthSessions, models]);

  if (!group) {
    return (
      <Screen glow={null}>
        <DetailHeader title="Grupo muscular" />
        <EmptyState
          icon="alert-circle-outline"
          title="Grupo não encontrado"
          description="O grupo muscular que você tentou abrir não existe mais."
          actionLabel="Voltar para treinos"
          onAction={() => router.replace('/treinos')}
        />
      </Screen>
    );
  }

  return (
    <Screen glow={group.color} glowOpacity={0.1}>
      <DetailHeader
        title={group.name}
        eyebrow="Grupo muscular"
        accent={group.color}
        right={
          <IconButton
            icon="plus"
            variant="lime"
            size={42}
            iconSize={22}
            onPress={() => setFormOpen(true)}
            accessibilityLabel={`Adicionar exercício em ${group.name}`}
            testID="group-add-exercise"
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        testID="group-scroll"
      >
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={[alpha(group.color, 0.24), '#141C17', colors.surface]}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={[styles.heroGlow, { backgroundColor: alpha(group.color, 0.12) }]} />
            <View style={styles.heroTop}>
              <GroupIconBadge group={group} size={58} iconSize={29} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="h2">{group.name}</AppText>
                <AppText variant="body" color={colors.textSecondary} style={styles.heroDescription}>
                  {group.description}
                </AppText>
              </View>
            </View>

            <View style={styles.heroStats}>
              <HeroStat label="Exercícios" value={String(models.length)} />
              <View style={styles.heroDivider} />
              <HeroStat label="Treinos" value={String(summary.sessions)} />
              <View style={styles.heroDivider} />
              <HeroStat
                label="Último treino"
                value={summary.lastDate ? formatRelativeDate(summary.lastDate) : '—'}
              />
            </View>
          </LinearGradient>
        </View>

        <SectionHeader
          title="Exercícios"
          subtitle={
            models.length === 0
              ? 'Nenhum exercício cadastrado neste grupo'
              : `${models.length} ${models.length === 1 ? 'exercício disponível' : 'exercícios disponíveis'}`
          }
          actionLabel="Novo"
          onAction={() => setFormOpen(true)}
          style={{ marginTop: 26 }}
        />

        {models.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon={group.icon as never}
              accent={group.color}
              title="Monte seu treino aqui"
              description={`Adicione o primeiro exercício de ${group.name} para começar a registrar suas cargas e acompanhar sua evolução.`}
              actionLabel="Adicionar exercício"
              onAction={() => setFormOpen(true)}
            />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {models.map(({ exercise, stats }) => (
              <ExerciseCard
                key={exercise.id}
                group={group}
                exercise={exercise}
                stats={stats}
                onOpen={() => router.push({ pathname: '/exercicio/[id]', params: { id: exercise.id } })}
                onLog={() => setLogExercise(exercise)}
              />
            ))}
          </View>
        )}

        {models.length > 0 ? (
          <View style={styles.tipRow}>
            <Mci name="information-outline" size={15} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11.5 }}>
              Toque em um exercício para ver o histórico completo, gráficos e recordes. Use “Registrar” para anotar
              um treino rapidinho.
            </AppText>
          </View>
        ) : null}
      </ScrollView>

      <LogWorkoutSheet
        visible={Boolean(logExercise)}
        onClose={() => setLogExercise(null)}
        exercise={logExercise}
        group={group}
      />

      <ExerciseFormSheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        mode="create"
        initialGroupId={group.id}
      />
    </Screen>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.heroStat}>
      <AppText variant="numberSmall" style={{ fontSize: 17 }} numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
        {label}
      </AppText>
    </View>
  );
}

function ExerciseCard({
  group,
  exercise,
  stats,
  onOpen,
  onLog,
}: {
  group: MuscleGroup;
  exercise: Exercise;
  stats: ExerciseStats;
  onOpen: () => void;
  onLog: () => void;
}) {
  const last = stats.lastSession;
  const sparkValues = stats.points.slice(-8).map((point) => (stats.bestWeight > 0 ? point.topWeight : point.volume));
  const hasHistory = stats.totalSessions > 0;

  return (
    <View style={styles.exerciseCard} testID={`exercise-card-${exercise.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir detalhes de ${exercise.name}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.exerciseMain, pressed ? { opacity: 0.78 } : null]}
      >
        <View style={styles.exerciseTop}>
          <GroupIconBadge group={group} size={44} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="title" numberOfLines={2} style={{ fontSize: 15.5, lineHeight: 20 }}>
              {exercise.name}
            </AppText>
            <View style={styles.metaRow}>
              <Mci name="dumbbell" size={12} color={colors.textMuted} />
              <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11.5 }}>
                {exercise.equipment}
              </AppText>
              {exercise.isCustom ? (
                <View style={styles.customTag}>
                  <AppText variant="captionMedium" color={colors.blue} style={{ fontSize: 9.5, lineHeight: 13 }}>
                    PERSONALIZADO
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
          <Mci name="chevron-right" size={20} color={colors.textMuted} />
        </View>

        <View style={styles.exerciseStats}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="label" color={colors.textMuted} style={styles.miniLabel}>
              Último treino
            </AppText>
            {last ? (
              <>
                <AppText variant="numberMedium" numberOfLines={1} style={{ marginTop: 3, fontSize: 15 }}>
                  {formatTopSet(last.sets)}
                </AppText>
                <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                  {formatRelativeDate(last.date)} · {formatSetCount(last.sets.length)}
                </AppText>
              </>
            ) : (
              <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 4 }}>
                Sem registros ainda
              </AppText>
            )}
          </View>

          {stats.bestWeight > 0 ? (
            <View style={styles.prBox}>
              <AppText variant="label" color={colors.textMuted} style={styles.miniLabel}>
                Recorde
              </AppText>
              <View style={styles.prValueRow}>
                <Mci name="trophy" size={13} color={colors.lime} />
                <AppText variant="numberMedium" color={colors.lime} style={{ fontSize: 15 }}>
                  {formatWeight(stats.bestWeight)}
                </AppText>
              </View>
              {stats.bestWeightDate ? (
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                  {formatRelativeDate(stats.bestWeightDate)}
                </AppText>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>

      <View style={styles.exerciseFooter}>
        {hasHistory ? (
          <View style={styles.sparkWrap}>
            <Sparkline values={sparkValues} color={group.color} width={72} height={28} />
            <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
              {stats.totalSessions === 1 ? '1 treino' : `${stats.totalSessions} treinos`}
              {stats.totalVolume > 0 ? ` · ${formatInteger(stats.totalVolume)} kg` : ''}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11.5 }}>
            Registre para começar seu histórico.
          </AppText>
        )}

        <AppButton
          title="Registrar"
          icon="plus"
          size="sm"
          onPress={onLog}
          testID={`log-exercise-${exercise.id}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  heroShadow: {
    borderRadius: 26,
    ...shadows.soft,
  },
  hero: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 18,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    right: -50,
    top: -70,
    width: 190,
    height: 190,
    borderRadius: 999,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroDescription: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginHorizontal: 10,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  exerciseCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  exerciseMain: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  exerciseTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  customTag: {
    marginLeft: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(107, 184, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(107, 184, 255, 0.28)',
  },
  exerciseStats: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  miniLabel: {
    fontSize: 9,
    letterSpacing: 0.8,
  },
  prBox: {
    alignItems: 'flex-end',
    paddingLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  prValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  exerciseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: 'rgba(9, 13, 11, 0.45)',
  },
  sparkWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 16,
    paddingHorizontal: 2,
  },
});
