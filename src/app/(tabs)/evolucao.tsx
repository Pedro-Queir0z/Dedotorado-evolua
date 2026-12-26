import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { GroupIconBadge, TrendBadge } from '@/components/Badges';
import { BarChart } from '@/components/charts/BarChart';
import { Sparkline } from '@/components/charts/Sparkline';
import { Screen, SectionHeader, useTabBarSpace } from '@/components/Screen';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { formatShortDate, todayKey } from '@/domain/dates';
import {
  formatCompact,
  formatDecimal,
  formatDuration,
  formatDurationCompact,
  formatInteger,
  formatLoadDelta,
  formatRepsDelta,
  formatWeight,
} from '@/domain/format';
import {
  getAllTimeSummary,
  getExerciseProgressList,
  getPersonalRecords,
  getWeeklyComparison,
  getWeeklySeries,
  type ExerciseProgressItem,
  type PersonalRecordItem,
} from '@/domain/metrics';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, radius } from '@/theme';

type ChartMode = 'strength' | 'cardio';

const INITIAL_EXERCISES_SHOWN = 6;

export default function EvolucaoScreen() {
  const { data } = useGym();
  const router = useRouter();
  const tabSpace = useTabBarSpace();
  const [mode, setMode] = useState<ChartMode>('strength');
  const [showAll, setShowAll] = useState(false);

  const today = todayKey();
  const comparison = useMemo(() => getWeeklyComparison(data, today), [data, today]);
  const series = useMemo(() => getWeeklySeries(data, today, mode, 6), [data, today, mode]);
  const allTime = useMemo(() => getAllTimeSummary(data), [data]);
  const records = useMemo(() => getPersonalRecords(data), [data]);
  const progressList = useMemo(() => getExerciseProgressList(data), [data]);

  const isStrength = mode === 'strength';
  const accent = isStrength ? colors.lime : colors.coral;
  const currentTotal = isStrength ? comparison.current.strengthVolume : comparison.current.cardioMinutes;
  const trend = isStrength ? comparison.volumeTrend : comparison.cardioMinutesTrend;
  const totalLabel = isStrength
    ? `${formatInteger(currentTotal)} kg`
    : currentTotal > 0
      ? formatDuration(Math.round(currentTotal))
      : '0 min';

  const barData = series.map((point) => ({ label: point.label, value: point.value }));
  const visibleProgress = showAll ? progressList : progressList.slice(0, INITIAL_EXERCISES_SHOWN);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        testID="evolucao-scroll"
      >
        <View style={styles.header}>
          <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
            Sua jornada
          </AppText>
          <AppText variant="h1" style={{ marginTop: 4 }}>
            Evolução
          </AppText>
          <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 5, fontSize: 13.5 }}>
            Volume, recordes e tendências para você enxergar o quanto já avançou.
          </AppText>
        </View>

        {/* Gráfico semanal */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
              <AppText variant="label" color={colors.textMuted} style={{ fontSize: 9.5 }}>
                Últimos 7 dias
              </AppText>
              <AppText variant="numberLarge" numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 4 }}>
                {totalLabel}
              </AppText>
            </View>
            {trend !== null ? (
              <TrendBadge value={trend} />
            ) : currentTotal > 0 ? (
              <TrendBadge value={null} showNew />
            ) : null}
          </View>
          <AppText variant="caption" color={colors.textSecondary} style={{ marginTop: 3, fontSize: 12 }}>
            {isStrength ? 'Volume de musculação' : 'Tempo de cardio'} comparado aos 7 dias anteriores
          </AppText>

          <SegmentedControl
            options={[
              { label: 'Musculação', value: 'strength' },
              { label: 'Cardio', value: 'cardio' },
            ]}
            value={mode}
            onChange={(value) => setMode(value as ChartMode)}
            accent={accent}
            style={{ marginTop: 16 }}
            testID="evolucao-mode"
          />

          <View style={{ marginTop: 18 }}>
            <BarChart
              data={barData}
              color={accent}
              formatValue={(value) => (isStrength ? formatCompact(value) : formatDurationCompact(value))}
              height={196}
              testID="evolucao-bars"
            />
          </View>

          <View style={styles.chartFooter}>
            <Mci name="information-outline" size={14} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, fontSize: 11 }}>
              {isStrength
                ? 'Cada barra soma o volume (kg) dos 7 dias terminados na data indicada. Atual = últimos 7 dias.'
                : 'Cada barra soma os minutos de cardio dos 7 dias terminados na data indicada. Atual = últimos 7 dias.'}
            </AppText>
          </View>
        </View>

        {/* Totais gerais */}
        <SectionHeader
          title="No total"
          subtitle="Tudo o que você já registrou"
          style={{ marginTop: 26 }}
        />
        <View style={styles.allTimeGrid}>
          <AllTimeCard
            icon="dumbbell"
            color={colors.lime}
            label="Treinos força"
            value={String(allTime.strengthSessions)}
            hint={allTime.strengthSessions === 1 ? `${allTime.strengthSets} série` : `${allTime.strengthSets} séries`}
          />
          <AllTimeCard
            icon="weight-lifter"
            color={colors.amber}
            label="Volume total"
            value={formatInteger(allTime.strengthVolume)}
            unit="kg"
            hint="peso × repetições"
          />
          <AllTimeCard
            icon="heart-pulse"
            color={colors.coral}
            label="Cardio"
            value={allTime.cardioMinutes > 0 ? formatDuration(allTime.cardioMinutes) : '0 min'}
            hint={`${allTime.cardioSessions} ${allTime.cardioSessions === 1 ? 'sessão' : 'sessões'}`}
          />
          <AllTimeCard
            icon="map-marker-distance"
            color={colors.blue}
            label="Distância"
            value={formatDecimal(allTime.cardioDistanceKm, 1)}
            unit="km"
            hint="acumulada no cardio"
          />
        </View>

        <View style={styles.activeStrip}>
          <View style={styles.activeIcon}>
            <Mci name="calendar-check-outline" size={18} color={colors.lime} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="bodySemibold" style={{ fontSize: 13.5 }}>
              {allTime.activeDays === 0
                ? 'Nenhum dia ativo ainda'
                : allTime.activeDays === 1
                  ? '1 dia ativo de treino'
                  : `${allTime.activeDays} dias ativos de treino`}
            </AppText>
            <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5 }}>
              {allTime.activeDays === 0
                ? 'Seu primeiro treino registra o pontapé inicial.'
                : 'Constância é o que transforma treino em resultado.'}
            </AppText>
          </View>
        </View>

        {/* Recordes pessoais */}
        <SectionHeader
          title="Recordes pessoais"
          subtitle={records.length > 0 ? 'Sua melhor carga em cada exercício' : undefined}
          style={{ marginTop: 26 }}
        />
        {records.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              compact
              icon="trophy"
              title="Seus recordes aparecerão aqui"
              description="Registre treinos de musculação com carga para acompanhar suas melhores marcas."
              actionLabel="Ir para treinos"
              onAction={() => router.push('/treinos')}
            />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={styles.recordsScroll}
          >
            {records.map((record) => (
              <RecordCard
                key={record.exercise.id}
                record={record}
                onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: record.exercise.id } })}
              />
            ))}
          </ScrollView>
        )}

        {/* Progresso por exercício */}
        <SectionHeader
          title="Progresso por exercício"
          subtitle={
            progressList.length > 0
              ? `${progressList.length} ${progressList.length === 1 ? 'exercício com histórico' : 'exercícios com histórico'}`
              : undefined
          }
          style={{ marginTop: 26 }}
        />
        {progressList.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              compact
              icon="chart-timeline-variant"
              title="Sem histórico de treinos"
              description="Quando você registrar séries de musculação, cada exercício aparece aqui com sua curva de evolução."
              actionLabel="Registrar treino"
              onAction={() => router.push('/treinos')}
            />
          </View>
        ) : (
          <>
            <View style={{ gap: 9 }}>
              {visibleProgress.map((item) => (
                <ProgressRow
                  key={item.exercise.id}
                  item={item}
                  onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: item.exercise.id } })}
                />
              ))}
            </View>
            {progressList.length > INITIAL_EXERCISES_SHOWN ? (
              <AppButton
                title={showAll ? 'Mostrar menos' : `Ver todos (${progressList.length})`}
                variant="ghost"
                icon={showAll ? 'chevron-up' : 'chevron-down'}
                onPress={() => setShowAll((prev) => !prev)}
                style={{ alignSelf: 'center', marginTop: 10 }}
                testID="toggle-all-exercises"
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function AllTimeCard({
  icon,
  color,
  label,
  value,
  unit,
  hint,
}: {
  icon: 'dumbbell' | 'weight-lifter' | 'heart-pulse' | 'map-marker-distance';
  color: string;
  label: string;
  value: string;
  unit?: string;
  hint: string;
}) {
  return (
    <View style={styles.allTimeCard}>
      <View style={styles.allTimeTop}>
        <View style={[styles.allTimeIcon, { backgroundColor: alpha(color, 0.13), borderColor: alpha(color, 0.24) }]}>
          <Mci name={icon} size={17} color={color} />
        </View>
        <AppText variant="label" color={colors.textMuted} numberOfLines={1} style={styles.allTimeLabel}>
          {label}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 10 }}>
        <AppText variant="number" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 21 }}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="caption" color={colors.textSecondary}>
            {unit}
          </AppText>
        ) : null}
      </View>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11, marginTop: 2 }}>
        {hint}
      </AppText>
    </View>
  );
}

function RecordCard({ record, onPress }: { record: PersonalRecordItem; onPress: () => void }) {
  const color = record.group?.color ?? colors.lime;
  return (
    <Pressable
      testID={`record-${record.exercise.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Recorde de ${record.exercise.name}: ${formatWeight(record.weightKg)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.recordCard, pressed ? styles.pressed : null]}
    >
      <View style={styles.recordTop}>
        {record.group ? (
          <GroupIconBadge group={record.group} size={38} iconSize={19} />
        ) : (
          <View style={styles.fallbackIcon}>
            <Mci name="dumbbell" size={18} color={colors.lime} />
          </View>
        )}
        <View style={[styles.recordTrophy, { backgroundColor: alpha(color, 0.12), borderColor: alpha(color, 0.26) }]}>
          <Mci name="trophy" size={14} color={color} />
        </View>
      </View>

      <AppText variant="bodySemibold" numberOfLines={2} style={styles.recordName}>
        {record.exercise.name}
      </AppText>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
        <AppText variant="number" color={colors.lime} style={{ fontSize: 24 }} numberOfLines={1}>
          {formatDecimal(record.weightKg, 2)}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          kg
        </AppText>
      </View>
      <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11, marginTop: 1 }}>
        {record.group?.name ?? 'Exercício'} · 1RM est. {formatWeight(record.estimated1RM)}
      </AppText>

      <View style={styles.recordFooter}>
        <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 11 }}>
          {formatShortDate(record.date)}
        </AppText>
        <Mci name="arrow-top-right" size={15} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

function ProgressRow({ item, onPress }: { item: ExerciseProgressItem; onPress: () => void }) {
  const { exercise, group, stats } = item;
  const color = group?.color ?? colors.lime;
  const values = stats.points.slice(-8).map((point) => (stats.bestWeight > 0 ? point.topWeight : point.volume));
  const hasWeight = stats.bestWeight > 0;
  const delta = hasWeight ? stats.weightGain : stats.repsGain;
  const deltaLabel = hasWeight ? formatLoadDelta(delta) : formatRepsDelta(delta);
  const isPositive = delta > 0.0001;
  const isNegative = delta < -0.0001;
  const deltaColor = isPositive ? colors.lime : isNegative ? colors.coral : colors.textMuted;

  return (
    <Pressable
      testID={`progress-${exercise.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Progresso de ${exercise.name}`}
      onPress={onPress}
      style={({ pressed }) => [styles.progressRow, pressed ? styles.pressed : null]}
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
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ marginTop: 2, fontSize: 11.5 }}>
          {group?.name ?? 'Sem grupo'} · {stats.totalSessions} {stats.totalSessions === 1 ? 'treino' : 'treinos'}
          {hasWeight ? ` · ${formatWeight(stats.latestTopWeight)}` : ''}
        </AppText>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <Sparkline values={values} color={color} width={62} height={26} />
        {stats.totalSessions > 1 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {isPositive || isNegative ? (
              <Mci name={isPositive ? 'trending-up' : 'trending-down'} size={12} color={deltaColor} />
            ) : null}
            <AppText variant="captionMedium" color={deltaColor} style={{ fontSize: 10.5, lineHeight: 14 }}>
              {deltaLabel}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5, lineHeight: 14 }}>
            1º registro
          </AppText>
        )}
      </View>

      <Mci name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    marginBottom: 18,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chartFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  allTimeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  allTimeCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  allTimeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allTimeIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  allTimeLabel: {
    flex: 1,
    fontSize: 9.5,
    letterSpacing: 0.7,
  },
  activeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  recordsScroll: {
    paddingHorizontal: 20,
    gap: 11,
    paddingBottom: 2,
  },
  recordCard: {
    width: 172,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  recordTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordTrophy: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  recordName: {
    fontSize: 14,
    lineHeight: 19,
    marginTop: 11,
    minHeight: 38,
  },
  recordFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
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
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    paddingRight: 10,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.995 }],
  },
});
