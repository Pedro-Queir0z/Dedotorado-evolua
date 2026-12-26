import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalityIconBadge } from '@/components/Badges';
import { CardioSessionCard } from '@/components/CardioSessionCard';
import { LineChart } from '@/components/charts/LineChart';
import { DetailHeader, Screen, SectionHeader } from '@/components/Screen';
import { LogCardioSheet } from '@/components/sheets/LogCardioSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/Toast';
import { CARDIO_MODALITIES } from '@/data/catalog';
import { formatRelativeDate, formatShortDate } from '@/domain/dates';
import {
  formatDecimal,
  formatDistance,
  formatDuration,
  formatDurationCompact,
  formatKmDelta,
  formatSpeed,
} from '@/domain/format';
import { getCardioPRInfo, getCardioStats } from '@/domain/metrics';
import type { CardioSession } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, shadows } from '@/theme';

type ChartMetric = 'distance' | 'duration';
type LogTarget = { mode: 'create' } | { mode: 'edit'; session: CardioSession };

export default function CardioModalityScreen() {
  const params = useLocalSearchParams<{ modality: string | string[] }>();
  const rawId = params.modality;
  const modalityId = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data, deleteCardioSession } = useGym();
  const { showToast } = useToast();

  const [metric, setMetric] = useState<ChartMetric>('distance');
  const [logTarget, setLogTarget] = useState<LogTarget | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CardioSession | null>(null);

  const modality = useMemo(() => CARDIO_MODALITIES.find((item) => item.id === modalityId), [modalityId]);
  const stats = useMemo(() => (modality ? getCardioStats(data.cardioSessions, modality.id) : null), [data.cardioSessions, modality]);
  const prInfo = useMemo(() => getCardioPRInfo(data.cardioSessions), [data.cardioSessions]);

  const sessions = useMemo(() => {
    if (!modality) return [];
    return data.cardioSessions
      .filter((session) => session.modalityId === modality.id)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [data.cardioSessions, modality]);

  const chartPoints = useMemo(() => (stats ? stats.points.slice(-14) : []), [stats]);
  const chartData = useMemo(
    () =>
      chartPoints.map((point) => ({
        value: metric === 'distance' ? point.distanceKm : point.durationMin,
        label: formatShortDate(point.date),
      })),
    [chartPoints, metric],
  );

  if (!modality || !stats) {
    return (
      <Screen glow={null}>
        <DetailHeader title="Cardio" />
        <EmptyState
          icon="alert-circle-outline"
          accent={colors.coral}
          title="Modalidade não encontrada"
          description="A modalidade de cardio que você tentou abrir não está disponível."
          actionLabel="Ir para cardio"
          onAction={() => router.replace('/cardio')}
        />
      </Screen>
    );
  }

  const accent = modality.color;
  const hasSessions = stats.totalSessions > 0;
  const firstPoint = chartPoints[0];
  const lastPoint = chartPoints[chartPoints.length - 1];
  const lastSession = stats.lastSession;
  const editingSession = logTarget?.mode === 'edit' ? logTarget.session : null;

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteCardioSession(pendingDelete.id);
    setPendingDelete(null);
    showToast('Cardio excluído do histórico.', 'info');
  };

  const formatFirst = () => {
    if (!firstPoint) return '—';
    return metric === 'distance' ? formatDistance(firstPoint.distanceKm) : formatDuration(firstPoint.durationMin);
  };
  const formatLast = () => {
    if (!lastPoint) return '—';
    return metric === 'distance' ? formatDistance(lastPoint.distanceKm) : formatDuration(lastPoint.durationMin);
  };

  return (
    <Screen glow={accent} glowOpacity={0.1}>
      <DetailHeader
        title={modality.name}
        eyebrow="Cardio"
        accent={accent}
        right={
          <IconButton
            icon="plus"
            variant="coral"
            size={42}
            iconSize={22}
            onPress={() => setLogTarget({ mode: 'create' })}
            accessibilityLabel={`Registrar ${modality.name}`}
            testID="modality-add"
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        testID="modality-scroll"
      >
        {/* Resumo da modalidade */}
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={[alpha(accent, 0.24), '#151817', colors.surface]}
            locations={[0, 0.52, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={[styles.heroGlow, { backgroundColor: alpha(accent, 0.12) }]} />

            <View style={styles.heroTop}>
              <ModalityIconBadge modality={modality} size={54} iconSize={27} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="h2">{modality.name}</AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 3, fontSize: 12.5 }}>
                  {modality.description}
                </AppText>
              </View>
            </View>

            {hasSessions ? (
              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                    Distância total
                  </AppText>
                  <View style={styles.statValueRow}>
                    <AppText variant="numberMedium" style={styles.statValue}>
                      {formatDecimal(stats.totalDistanceKm, 1)}
                    </AppText>
                    <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 11 }}>
                      km
                    </AppText>
                  </View>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                    em {stats.totalSessions} {stats.totalSessions === 1 ? 'sessão' : 'sessões'}
                  </AppText>
                </View>

                <View style={styles.statBox}>
                  <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                    Tempo total
                  </AppText>
                  <AppText variant="numberMedium" numberOfLines={1} style={styles.statValue}>
                    {formatDuration(stats.totalMinutes)}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                    {stats.totalSessions > 0
                      ? `média de ${formatDuration(Math.round(stats.totalMinutes / stats.totalSessions))}`
                      : '—'}
                  </AppText>
                </View>

                <View style={styles.statBox}>
                  <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                    Recorde de distância
                  </AppText>
                  <View style={styles.statValueRow}>
                    <Mci name="trophy" size={14} color={accent} />
                    <AppText variant="numberMedium" color={accent} numberOfLines={1} style={styles.statValue}>
                      {formatDistance(stats.bestDistanceKm)}
                    </AppText>
                  </View>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                    {stats.bestDistanceDate ? formatRelativeDate(stats.bestDistanceDate) : 'Sem registros'}
                  </AppText>
                </View>

                <View style={styles.statBox}>
                  <AppText variant="label" color={colors.textMuted} style={styles.statLabel}>
                    Ritmo médio
                  </AppText>
                  <AppText variant="numberMedium" numberOfLines={1} style={styles.statValue}>
                    {formatSpeed(stats.avgSpeedKmh)}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.statHint}>
                    {stats.longestDurationMin > 0
                      ? `maior duração: ${formatDuration(stats.longestDurationMin)}`
                      : 'distância ÷ tempo total'}
                  </AppText>
                </View>
              </View>
            ) : (
              <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 12, fontSize: 13 }}>
                Você ainda não registrou treinos de {modality.name.toLowerCase()}. Anote tempo e distância para
                acompanhar sua resistência ao longo das semanas.
              </AppText>
            )}

            <AppButton
              title={hasSessions ? `Registrar ${modality.name.toLowerCase()}` : 'Registrar primeiro treino'}
              icon="plus"
              variant="coral"
              fullWidth
              onPress={() => setLogTarget({ mode: 'create' })}
              style={{ marginTop: 15 }}
              testID="open-log-cardio-modality"
            />
          </LinearGradient>
        </View>

        {!hasSessions ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon={modality.icon as never}
              accent={accent}
              title="Seu histórico começa aqui"
              description="Assim que você salvar o primeiro treino, mostramos aqui o gráfico de evolução e o histórico completo."
            />
          </View>
        ) : (
          <>
            {/* Gráfico de evolução */}
            <SectionHeader title="Progresso" subtitle="Evolução treino a treino" style={{ marginTop: 26 }} />
            <View style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="title">
                    {metric === 'distance' ? 'Distância por treino' : 'Tempo por treino'}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 2 }}>
                    {metric === 'distance'
                      ? 'Quilômetros percorridos em cada sessão'
                      : 'Duração em minutos de cada sessão'}
                  </AppText>
                </View>
                <View style={[styles.countPill, { backgroundColor: alpha(accent, 0.12), borderColor: alpha(accent, 0.28) }]}>
                  <AppText variant="captionMedium" color={accent} style={{ fontSize: 11 }}>
                    {stats.totalSessions} {stats.totalSessions === 1 ? 'sessão' : 'sessões'}
                  </AppText>
                </View>
              </View>

              <SegmentedControl
                options={[
                  { label: 'Distância', value: 'distance' },
                  { label: 'Tempo', value: 'duration' },
                ]}
                value={metric}
                onChange={(value) => setMetric(value as ChartMetric)}
                accent={accent}
                style={{ marginTop: 14 }}
                testID="cardio-metric"
              />

              <View style={{ marginTop: 14, marginLeft: -6 }}>
                <LineChart
                  data={chartData}
                  color={accent}
                  height={224}
                  formatY={(value) => (metric === 'distance' ? formatDecimal(value, 1) : formatDurationCompact(value))}
                  formatPointValue={(value) => (metric === 'distance' ? formatDistance(value) : formatDuration(value))}
                />
              </View>

              {firstPoint && lastPoint && chartPoints.length >= 2 ? (
                <View style={styles.chartFooter}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                      Primeiro treino
                    </AppText>
                    <AppText variant="numberMedium" numberOfLines={1}>
                      {formatFirst()}
                    </AppText>
                  </View>
                  <View style={styles.chartFooterDivider} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                      Treino atual
                    </AppText>
                    <AppText variant="numberMedium" color={accent} numberOfLines={1}>
                      {formatLast()}
                    </AppText>
                  </View>
                  {metric === 'distance' && firstPoint && lastPoint && lastPoint.distanceKm !== firstPoint.distanceKm ? (
                    <View style={styles.chartDelta}>
                      <Mci
                        name={lastPoint.distanceKm > firstPoint.distanceKm ? 'trending-up' : 'trending-down'}
                        size={13}
                        color={lastPoint.distanceKm > firstPoint.distanceKm ? accent : colors.coral}
                      />
                      <AppText
                        variant="captionMedium"
                        color={lastPoint.distanceKm > firstPoint.distanceKm ? accent : colors.coral}
                        style={{ fontSize: 11.5 }}
                      >
                        {formatKmDelta(lastPoint.distanceKm - firstPoint.distanceKm)}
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
              title="Histórico"
              subtitle={
                sessions.length === 1
                  ? '1 registro · mais recente primeiro'
                  : `${sessions.length} registros · do mais recente para o mais antigo`
              }
              style={{ marginTop: 26 }}
            />
            <View style={{ gap: 12 }}>
              {sessions.map((session) => {
                const info = prInfo[session.id];
                return (
                  <CardioSessionCard
                    key={session.id}
                    session={session}
                    modality={modality}
                    isPR={info?.isPR ?? false}
                    previousDistanceKm={info?.previousDistanceKm ?? null}
                    onEdit={() => setLogTarget({ mode: 'edit', session })}
                    onDelete={() => setPendingDelete(session)}
                  />
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <LogCardioSheet
        visible={logTarget !== null}
        onClose={() => setLogTarget(null)}
        modalityId={modality.id}
        editingSession={editingSession}
      />

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title="Excluir este cardio?"
        message={
          pendingDelete
            ? `${modality.name} · ${formatDistance(pendingDelete.distanceKm)} · ${formatDuration(pendingDelete.durationMin)} em ${formatShortDate(pendingDelete.date)}. Essa ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir cardio"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </Screen>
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
    borderRadius: 18,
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
    alignItems: 'baseline',
    gap: 4,
  },
  statValue: {
    fontSize: 16.5,
    lineHeight: 22,
  },
  statHint: {
    fontSize: 10.5,
    lineHeight: 14,
  },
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
});
