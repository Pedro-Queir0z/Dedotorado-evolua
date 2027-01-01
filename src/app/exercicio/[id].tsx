import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimationBoundary } from '@/components/AnimationBoundary';
import { ExerciseAnimation } from '@/components/ExerciseAnimation';
import { GroupIconBadge } from '@/components/Badges';
import { LineChart } from '@/components/charts/LineChart';
import { DetailHeader, Screen, SectionHeader } from '@/components/Screen';
import { ExerciseFormSheet } from '@/components/sheets/ExerciseFormSheet';
import { HowToSheet } from '@/components/sheets/HowToSheet';
import { LogWorkoutSheet } from '@/components/sheets/LogWorkoutSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getExerciseGuide } from '@/domain/exerciseGuides';
import { useToast } from '@/components/ui/Toast';
import {
  formatDateBadge,
  formatLongDateWithWeekday,
  formatRelativeDate,
  formatShortDate,
} from '@/domain/dates';
import {
  formatCompact,
  formatInteger,
  formatLoadDelta,
  formatSetCount,
  formatSetShort,
  formatTopSet,
  formatWeight,
} from '@/domain/format';
import {
  getBestSet,
  getExerciseSessions,
  getExerciseStats,
  getSessionMetrics,
  getStrengthPRInfo,
} from '@/domain/metrics';
import type { StrengthSession } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, radius, shadows } from '@/theme';

type ChartMetric = 'weight' | 'volume';

export default function ExerciseScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const rawId = params.id;
  const exerciseId = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, deleteExercise, deleteStrengthSession } = useGym();
  const { showToast } = useToast();

  const [metric, setMetric] = useState<ChartMetric>('weight');
  const [logOpen, setLogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StrengthSession | null>(null);
  const [pendingDelete, setPendingDelete] = useState<StrengthSession | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDeleteExercise, setPendingDeleteExercise] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);

  const exercise = useMemo(() => data.exercises.find((item) => item.id === exerciseId), [data.exercises, exerciseId]);
  const guide = useMemo(
    () => (exercise ? getExerciseGuide(exercise.id, exercise.name, exercise.groupId, exercise.animationKind) : null),
    [exercise],
  );
  const group = useMemo(
    () => data.groups.find((item) => item.id === exercise?.groupId),
    [data.groups, exercise?.groupId],
  );
  const stats = useMemo(
    () => (exercise ? getExerciseStats(data.strengthSessions, exercise.id) : null),
    [data.strengthSessions, exercise],
  );
  const orderedSessions = useMemo(() => {
    if (!exercise) return [];
    return [...getExerciseSessions(data.strengthSessions, exercise.id)].reverse();
  }, [data.strengthSessions, exercise]);
  const prInfo = useMemo(() => getStrengthPRInfo(data.strengthSessions), [data.strengthSessions]);

  const chartPoints = useMemo(() => (stats ? stats.points.slice(-14) : []), [stats]);
  const chartData = useMemo(
    () =>
      chartPoints.map((point) => ({
        value: metric === 'weight' ? point.topWeight : point.volume,
        label: formatShortDate(point.date),
      })),
    [chartPoints, metric],
  );

  if (!exercise || !stats) {
    return (
      <Screen glow={null}>
        <DetailHeader title="Exercício" />
        <EmptyState
          icon="alert-circle-outline"
          title="Exercício não encontrado"
          description="O exercício que você tentou abrir não existe mais ou foi removido."
          actionLabel="Ver meus treinos"
          onAction={() => router.replace('/treinos')}
        />
      </Screen>
    );
  }

  const accent = group?.color ?? colors.lime;
  const hasSessions = stats.totalSessions > 0;
  const chartColor = accent;
  const lastSession = stats.lastSession;

  const confirmDeleteSession = () => {
    if (!pendingDelete) return;
    deleteStrengthSession(pendingDelete.id);
    setPendingDelete(null);
    showToast('Treino excluído do histórico.', 'info');
  };

  const handleDeleteExercise = () => {
    const targetId = exercise.id;
    setPendingDeleteExercise(false);
    if (router.canGoBack()) router.back();
    else router.replace('/treinos');
    setTimeout(() => {
      deleteExercise(targetId);
      showToast('Exercício excluído.', 'info');
    }, 80);
  };

  const firstPoint = chartPoints[0];
  const lastPoint = chartPoints[chartPoints.length - 1];

  return (
    <Screen glow={accent} glowOpacity={0.1}>
      <DetailHeader
        title={exercise.name}
        eyebrow={group?.name ?? 'Exercício'}
        accent={accent}
        right={
          <IconButton
            icon="pencil-outline"
            onPress={() => setFormOpen(true)}
            accessibilityLabel="Editar exercício"
            size={42}
            testID="edit-exercise"
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        testID="exercise-scroll"
      >
        {/* Resumo principal */}
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={[alpha(accent, 0.24), '#141C17', colors.surface]}
            locations={[0, 0.5, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={[styles.heroGlow, { backgroundColor: alpha(accent, 0.12) }]} />

            <View style={styles.heroTop}>
              {group ? (
                <GroupIconBadge group={group} size={52} iconSize={26} />
              ) : (
                <View style={styles.fallbackIcon}>
                  <Mci name="dumbbell" size={24} color={accent} />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="h2" numberOfLines={2} style={{ fontSize: 21, lineHeight: 25 }}>
                  {exercise.name}
                </AppText>
                <View style={styles.heroMeta}>
                  <Mci name="dumbbell" size={13} color={colors.textSecondary} />
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {exercise.equipment}
                    {group ? ` · ${group.name}` : ''}
                  </AppText>
                </View>
              </View>
            </View>

            {hasSessions ? (
              <>
                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                      Último treino
                    </AppText>
                    <AppText variant="numberMedium" numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>
                      {lastSession ? formatTopSet(lastSession.sets) : '—'}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                      {lastSession ? `${formatRelativeDate(lastSession.date)} · ${formatSetCount(lastSession.sets.length)}` : '—'}
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                      Recorde de carga
                    </AppText>
                    <View style={styles.statValueRow}>
                      <Mci name="trophy" size={15} color={colors.lime} />
                      <AppText variant="numberMedium" color={colors.lime} numberOfLines={1} style={styles.statValue}>
                        {stats.bestWeight > 0 ? formatWeight(stats.bestWeight) : 'Corpo'}
                      </AppText>
                    </View>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                      {stats.bestWeightDate ? formatRelativeDate(stats.bestWeightDate) : 'Sem carga externa'}
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                      1RM estimado
                    </AppText>
                    <AppText variant="numberMedium" numberOfLines={1} style={styles.statValue}>
                      {stats.best1RM > 0 ? formatWeight(stats.best1RM) : '—'}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                      Fórmula de Epley
                    </AppText>
                  </View>

                  <View style={styles.statBox}>
                    <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                      Treinos registrados
                    </AppText>
                    <AppText variant="numberMedium" numberOfLines={1} style={styles.statValue}>
                      {stats.totalSessions}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                      {stats.totalVolume > 0 ? `${formatInteger(stats.totalVolume)} kg de volume` : 'Peso corporal'}
                    </AppText>
                  </View>
                </View>
              </>
            ) : (
              <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 12, fontSize: 13 }}>
                Você ainda não registrou treinos neste exercício. Anote suas séries para acompanhar cargas, volume e
                recordes ao longo do tempo.
              </AppText>
            )}

            <AppButton
              title={hasSessions ? 'Registrar treino' : 'Registrar primeiro treino'}
              icon="plus"
              fullWidth
              onPress={() => setLogOpen(true)}
              style={{ marginTop: 16 }}
              testID="open-log-workout"
            />
          </LinearGradient>
        </View>

        {guide ? (
          <View style={styles.howToCard} testID="exercise-howto">
            <View style={styles.howToHeader}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
                  COMO FAZER
                </AppText>
                <AppText variant="h3" style={{ fontSize: 16, marginTop: 3 }}>
                  {guide.title}
                </AppText>
              </View>
              <AppButton
                title="Ver passo a passo"
                variant="secondary"
                size="sm"
                icon="play"
                onPress={() => setHowToOpen(true)}
                testID="open-howto"
              />
            </View>
            <AnimationBoundary>
              <ExerciseAnimation exerciseId={exercise.id} kind={guide.kind} playing size={260} />
            </AnimationBoundary>
            <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11, textAlign: 'center' }}>
              {guide.breathing}
            </AppText>
          </View>
        ) : null}

        {!hasSessions ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon="chart-timeline-variant"
              accent={accent}
              title="Seu histórico começa aqui"
              description="Assim que você salvar o primeiro treino, mostramos aqui o gráfico de evolução e o histórico completo de séries."
            />
          </View>
        ) : (
          <>
            {/* Gráfico de evolução */}
            <SectionHeader
              title="Progresso"
              subtitle="Evolução treino a treino"
              style={{ marginTop: 26 }}
            />
            <View style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="title">
                    {metric === 'weight' ? 'Carga máxima' : 'Volume por treino'}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
                    {metric === 'weight'
                      ? 'Maior carga levantada em cada treino (kg)'
                      : 'Peso × repetições somados em cada treino (kg)'}
                  </AppText>
                </View>
                <View style={[styles.countPill, { backgroundColor: alpha(accent, 0.12), borderColor: alpha(accent, 0.28) }]}>
                  <AppText variant="captionMedium" color={accent} style={{ fontSize: 11 }}>
                    {stats.totalSessions} {stats.totalSessions === 1 ? 'treino' : 'treinos'}
                  </AppText>
                </View>
              </View>

              <SegmentedControl
                options={[
                  { label: 'Carga', value: 'weight' },
                  { label: 'Volume', value: 'volume' },
                ]}
                value={metric}
                onChange={(value) => setMetric(value as ChartMetric)}
                accent={accent}
                style={{ marginTop: 14 }}
                testID="exercise-metric"
              />

              <View style={{ marginTop: 14, marginLeft: -6 }}>
                <LineChart
                  data={chartData}
                  color={chartColor}
                  height={224}
                  formatY={(value) => (metric === 'weight' ? formatCompact(value) : `${formatCompact(value)}`)}
                  formatPointValue={(value) => (metric === 'weight' ? formatWeight(value) : `${formatInteger(value)} kg`)}
                />
              </View>

              {firstPoint && lastPoint && chartPoints.length >= 2 ? (
                <View style={styles.chartFooter}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                      Primeiro treino
                    </AppText>
                    <AppText variant="numberMedium" numberOfLines={1}>
                      {metric === 'weight' ? formatWeight(firstPoint.topWeight) : `${formatInteger(firstPoint.volume)} kg`}
                    </AppText>
                  </View>
                  <View style={styles.chartFooterDivider} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                      Treino atual
                    </AppText>
                    <AppText variant="numberMedium" color={accent} numberOfLines={1}>
                      {metric === 'weight' ? formatWeight(lastPoint.topWeight) : `${formatInteger(lastPoint.volume)} kg`}
                    </AppText>
                  </View>
                  {metric === 'weight' && lastPoint.topWeight > 0 && firstPoint.topWeight > 0 ? (
                    <View style={styles.chartDelta}>
                      <Mci
                        name={lastPoint.topWeight >= firstPoint.topWeight ? 'trending-up' : 'trending-down'}
                        size={13}
                        color={lastPoint.topWeight >= firstPoint.topWeight ? colors.lime : colors.coral}
                      />
                      <AppText
                        variant="captionMedium"
                        color={lastPoint.topWeight >= firstPoint.topWeight ? colors.lime : colors.coral}
                        style={{ fontSize: 11.5 }}
                      >
                        {formatLoadDelta(lastPoint.topWeight - firstPoint.topWeight)}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.chartFooter}>
                  <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5 }}>
                    Registre mais treinos para ver a linha de tendência completa.
                  </AppText>
                </View>
              )}
            </View>

            {/* Histórico */}
            <SectionHeader
              title="Histórico de treinos"
              subtitle={
                orderedSessions.length === 1
                  ? '1 registro'
                  : `${orderedSessions.length} registros · do mais recente para o mais antigo`
              }
              style={{ marginTop: 26 }}
            />

            <View style={{ gap: 12 }}>
              {orderedSessions.map((session, index) => (
                <SessionHistoryCard
                  key={session.id}
                  session={session}
                  accent={accent}
                  isLatest={index === 0}
                  isPR={prInfo[session.id]?.isPR ?? false}
                  previousSession={orderedSessions[index + 1] ?? null}
                  onEdit={() => setEditingSession(session)}
                  onDelete={() => setPendingDelete(session)}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Registrar novo treino */}
      <LogWorkoutSheet
        visible={logOpen}
        onClose={() => setLogOpen(false)}
        exercise={exercise}
        group={group}
      />

      {/* Editar treino existente */}
      <LogWorkoutSheet
        visible={Boolean(editingSession)}
        onClose={() => setEditingSession(null)}
        exercise={exercise}
        group={group}
        editingSession={editingSession}
      />

      {/* Editar / excluir exercício */}
      <ExerciseFormSheet
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        mode="edit"
        exercise={exercise}
        onRequestDelete={() => {
          setFormOpen(false);
          setTimeout(() => setPendingDeleteExercise(true), 280);
        }}
      />

      <HowToSheet visible={howToOpen} exercise={exercise ?? null} onClose={() => setHowToOpen(false)} />

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title="Excluir este treino?"
        message={
          pendingDelete
            ? `${exercise.name} · ${formatLongDateWithWeekday(pendingDelete.date)} · ${formatSetCount(pendingDelete.sets.length)}. O registro será removido do histórico e essa ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir treino"
        destructive
        onConfirm={confirmDeleteSession}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmDialog
        visible={pendingDeleteExercise}
        title="Excluir exercício?"
        message={`"${exercise.name}" e ${stats.totalSessions === 0 ? 'seus dados' : stats.totalSessions === 1 ? 'o treino registrado nele' : `os ${stats.totalSessions} treinos registrados nele`} serão removidos permanentemente. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir exercício"
        destructive
        onConfirm={handleDeleteExercise}
        onCancel={() => setPendingDeleteExercise(false)}
      />
    </Screen>
  );
}

function SessionHistoryCard({
  session,
  accent,
  isLatest,
  isPR,
  previousSession,
  onEdit,
  onDelete,
}: {
  session: StrengthSession;
  accent: string;
  isLatest: boolean;
  isPR: boolean;
  previousSession: StrengthSession | null;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const metrics = getSessionMetrics(session);
  const bestSet = getBestSet(session.sets);
  const badge = formatDateBadge(session.date);
  const previousMetrics = previousSession ? getSessionMetrics(previousSession) : null;
  const deltaWeight =
    previousMetrics && metrics.topWeight > 0 && previousMetrics.topWeight > 0
      ? metrics.topWeight - previousMetrics.topWeight
      : null;
  const deltaVolume =
    previousMetrics && metrics.volume > 0 && previousMetrics.volume > 0
      ? metrics.volume - previousMetrics.volume
      : null;

  return (
    <View style={styles.historyCard} testID={`session-${session.id}`}>
      <View style={styles.historyHeader}>
        <View style={[styles.dateBadge, { backgroundColor: alpha(accent, 0.12), borderColor: alpha(accent, 0.26) }]}>
          <AppText variant="numberSmall" color={accent} style={{ fontSize: 17, lineHeight: 19 }}>
            {badge.day}
          </AppText>
          <AppText variant="label" color={accent} style={{ fontSize: 8.5, letterSpacing: 0.7, marginTop: 1 }}>
            {badge.month}
          </AppText>
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <AppText variant="bodySemibold" style={{ fontSize: 14 }}>
              {formatRelativeDate(session.date)}
            </AppText>
            {isPR ? (
              <View style={[styles.tag, { backgroundColor: colors.limeSoft, borderColor: colors.limeBorder }]}>
                <Mci name="trophy" size={11} color={colors.lime} />
                <AppText variant="captionMedium" color={colors.lime} style={styles.tagText}>
                  Recorde
                </AppText>
              </View>
            ) : null}
            {isLatest && !isPR ? (
              <View style={[styles.tag, { backgroundColor: colors.surfaceHigh, borderColor: colors.borderLight }]}>
                <AppText variant="captionMedium" color={colors.textSecondary} style={styles.tagText}>
                  Mais recente
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ marginTop: 2, fontSize: 11.5 }}>
            {formatLongDateWithWeekday(session.date)}
          </AppText>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="numberMedium" color={accent} style={{ fontSize: 15 }}>
            {formatInteger(metrics.volume)} kg
          </AppText>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
            volume
          </AppText>
        </View>
      </View>

      <View style={styles.setsWrap}>
        {session.sets.map((set, index) => {
          const isTop = bestSet === set || (bestSet !== null && set.weightKg === bestSet.weightKg && set.reps === bestSet.reps && index === session.sets.indexOf(bestSet));
          return (
            <View
              key={`${session.id}-set-${index}`}
              style={[
                styles.setPill,
                isTop ? { backgroundColor: alpha(accent, 0.14), borderColor: alpha(accent, 0.34) } : null,
              ]}
            >
              <AppText variant="caption" color={colors.textMuted} style={styles.setIndexText}>
                {index + 1}ª
              </AppText>
              <AppText
                variant="captionMedium"
                color={isTop ? accent : colors.text}
                style={{ fontSize: 12.5, lineHeight: 17 }}
              >
                {formatSetShort(set)}
              </AppText>
            </View>
          );
        })}
      </View>

      <View style={styles.historyMetrics}>
        <View style={styles.historyMetric}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
            Topo
          </AppText>
          <AppText variant="numberMedium" style={{ fontSize: 13.5 }}>
            {metrics.topWeight > 0 ? formatWeight(metrics.topWeight) : 'Corpo'}
          </AppText>
        </View>
        <View style={styles.historyMetric}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
            Repetições
          </AppText>
          <AppText variant="numberMedium" style={{ fontSize: 13.5 }}>
            {metrics.totalReps}
          </AppText>
        </View>
        <View style={styles.historyMetric}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
            1RM est.
          </AppText>
          <AppText variant="numberMedium" style={{ fontSize: 13.5 }}>
            {metrics.best1RM > 0 ? formatWeight(metrics.best1RM) : '—'}
          </AppText>
        </View>
      </View>

      {deltaWeight !== null || deltaVolume !== null ? (
        <View style={styles.deltaRow}>
          {deltaWeight !== null && Math.abs(deltaWeight) > 0.0001 ? (
            <View style={styles.deltaChip}>
              <Mci
                name={deltaWeight > 0 ? 'trending-up' : 'trending-down'}
                size={13}
                color={deltaWeight > 0 ? colors.lime : colors.coral}
              />
              <AppText variant="captionMedium" color={deltaWeight > 0 ? colors.lime : colors.coral} style={{ fontSize: 11.5 }}>
                {formatLoadDelta(deltaWeight)} de carga
              </AppText>
            </View>
          ) : null}
          {deltaVolume !== null && Math.abs(deltaVolume) > 0.5 ? (
            <View style={styles.deltaChip}>
              <Mci
                name={deltaVolume > 0 ? 'trending-up' : 'trending-down'}
                size={13}
                color={deltaVolume > 0 ? colors.lime : colors.coral}
              />
              <AppText
                variant="captionMedium"
                color={deltaVolume > 0 ? colors.lime : colors.coral}
                style={{ fontSize: 11.5 }}
              >
                {deltaVolume > 0 ? '+' : '−'}
                {formatInteger(Math.abs(deltaVolume))} kg de volume
              </AppText>
            </View>
          ) : null}
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
            vs. treino anterior
          </AppText>
        </View>
      ) : null}

      {session.notes ? (
        <View style={styles.notesBox}>
          <Mci name="note-text-outline" size={15} color={colors.textMuted} style={{ marginTop: 1 }} />
          <AppText variant="caption" color={colors.textSecondary} style={{ flex: 1, fontSize: 12.5, lineHeight: 18 }}>
            {session.notes}
          </AppText>
        </View>
      ) : null}

      <View style={styles.historyFooter}>
        <AppButton
          title="Editar"
          icon="pencil-outline"
          variant="secondary"
          size="sm"
          onPress={onEdit}
          testID={`edit-session-${session.id}`}
        />
        <IconButton
          icon="trash-can-outline"
          onPress={onDelete}
          variant="danger"
          size={38}
          iconSize={18}
          accessibilityLabel="Excluir treino"
          testID={`delete-session-${session.id}`}
        />
        <View style={{ flex: 1 }} />
        <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
          {formatSetCount(session.sets.length)}
        </AppText>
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
    right: -60,
    top: -80,
    width: 210,
    height: 210,
    borderRadius: 999,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  fallbackIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginTop: 16,
  },
  statBox: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 130,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(6, 10, 8, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 3,
  },
  statLabel: {
    fontSize: 9,
    letterSpacing: 0.8,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statValue: {
    fontSize: 16.5,
    lineHeight: 22,
  },
  statHint: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  howToCard: {
    marginTop: 16,
    padding: 14,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  howToHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginTop: 18,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    paddingBottom: 14,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  countPill: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  chartFooterDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  chartDelta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  dateBadge: {
    width: 46,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 21,
    paddingHorizontal: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 10,
    lineHeight: 13,
  },
  setsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 13,
  },
  setPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  setIndexText: {
    fontSize: 10,
    lineHeight: 13,
  },
  historyMetrics: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  historyMetric: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 11,
  },
  deltaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 11,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: 'rgba(9, 13, 11, 0.5)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
