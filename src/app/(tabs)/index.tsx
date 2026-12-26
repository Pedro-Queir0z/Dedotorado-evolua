import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { GroupIconBadge, ModalityIconBadge, TrendBadge } from '@/components/Badges';
import { BrandLockup } from '@/components/BrandMark';
import { Screen, SectionHeader, useTabBarSpace } from '@/components/Screen';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { ProgressRing } from '@/components/ui/ProgressRing';
import {
  getCalendarWeekProgress,
  getRecentActivity,
  getWeeklyComparison,
  type ActivityItem,
} from '@/domain/metrics';
import {
  formatCompact,
  formatDecimal,
  formatDuration,
  formatDurationCompact,
  formatInteger,
  formatKmDelta,
  formatLoadDelta,
  formatSetCount,
  formatTopSet,
} from '@/domain/format';
import { formatRelativeDate, getGreeting, todayKey, todayLongLabel } from '@/domain/dates';
import { useGym } from '@/store/GymProvider';
import { useSocial } from '@/store/SocialProvider';
import { useSync } from '@/store/SyncProvider';
import { useAppUpdate } from '@/store/useAppUpdate';
import { alpha, colors, radius, shadows } from '@/theme';

export default function HomeScreen() {
  const { data } = useGym();
  const { enabled: syncEnabled, phase, pendingCount } = useSync();
  const update = useAppUpdate({ autoCheck: true });
  const { streak } = useSocial();
  const router = useRouter();
  const tabSpace = useTabBarSpace();
  const today = todayKey();
  const now = new Date();

  const weekProgress = useMemo(() => getCalendarWeekProgress(data, today), [data, today]);
  const comparison = useMemo(() => getWeeklyComparison(data, today), [data, today]);
  const recent = useMemo(() => getRecentActivity(data, 4), [data]);
  const groups = useMemo(() => [...data.groups].sort((a, b) => a.order - b.order), [data.groups]);
  const exerciseCountByGroup = useMemo(() => {
    const map = new Map<string, number>();
    for (const exercise of data.exercises) {
      map.set(exercise.groupId, (map.get(exercise.groupId) ?? 0) + 1);
    }
    return map;
  }, [data.exercises]);

  const name = data.profile.name.trim() || 'Atleta';
  const greeting = getGreeting(now);

  const weekTitle =
    weekProgress.remaining === 0
      ? 'Meta da semana batida!'
      : weekProgress.activeDays === 0
        ? 'Sua semana começa agora.'
        : weekProgress.remaining === 1
          ? 'Falta só 1 treino.'
          : `Faltam ${weekProgress.remaining} treinos.`;

  const weekSubtitle =
    weekProgress.activeDays === 0
      ? 'Registre seu primeiro treino da semana para colocar o plano em ação.'
      : weekProgress.remaining === 0
        ? `Você já somou ${weekProgress.activeDays} ${weekProgress.activeDays === 1 ? 'treino' : 'treinos'} nesta semana. Excelente ritmo!`
        : `Você já treinou em ${weekProgress.activeDays} ${weekProgress.activeDays === 1 ? 'dia' : 'dias'} nesta semana. Continue no ritmo!`;

  const hasStrengthVolume = comparison.current.strengthVolume > 0;
  const hasCardio = comparison.current.cardioMinutes > 0;
  const insightTrend = hasStrengthVolume ? comparison.volumeTrend : hasCardio ? comparison.cardioMinutesTrend : null;
  const insightText = hasStrengthVolume
    ? 'de volume vs. 7 dias anteriores'
    : hasCardio
      ? 'de cardio vs. 7 dias anteriores'
      : 'Registre um treino para ver sua tendência.';

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        testID="home-scroll"
      >
        <View style={styles.topBar}>
          <BrandLockup size={34} />
          <View style={styles.topActions}>
            {data.isDemo ? (
              <Pressable
                testID="demo-chip"
                onPress={() => router.push('/configuracoes')}
                style={({ pressed }) => [styles.demoPill, pressed ? { opacity: 0.75 } : null]}
                accessibilityRole="button"
                accessibilityLabel="Dados de demonstração. Abrir configurações."
              >
                <View style={styles.demoDot} />
                <AppText variant="label" color={colors.lime} style={{ fontSize: 9.5, letterSpacing: 0.8 }}>
                  Demo
                </AppText>
              </Pressable>
            ) : null}
            {syncEnabled ? (
              <Pressable
                testID="home-sync-chip"
                onPress={() => router.push('/configuracoes')}
                accessibilityRole="button"
                accessibilityLabel={
                  phase === 'syncing'
                    ? 'Sincronizando dados'
                    : pendingCount > 0 || phase === 'offline' || phase === 'error'
                      ? 'Alterações pendentes de sincronização'
                      : 'Dados sincronizados'
                }
                style={[styles.syncPill, { borderColor: phase === 'synced' ? colors.limeBorder : colors.borderLight }]}
              >
                <Mci
                  name={phase === 'offline' ? 'wifi-off' : phase === 'error' ? 'cloud-alert-outline' : phase === 'syncing' ? 'sync' : 'cloud-check-outline'}
                  size={15}
                  color={phase === 'synced' ? colors.lime : phase === 'error' ? colors.danger : phase === 'offline' ? colors.amber : colors.blue}
                />
              </Pressable>
            ) : null}
            <IconButton
              icon="cog-outline"
              onPress={() => router.push('/configuracoes')}
              accessibilityLabel="Abrir configurações"
              variant="surface"
              size={42}
              testID="open-settings"
            />
          </View>
        </View>

        {update.info && update.info.version !== update.dismissedVersion ? (
          <View style={styles.updateBanner} testID="update-banner">
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="captionMedium" color={colors.lime} style={{ fontSize: 12.5 }}>
                {`Nova versão ${update.info.version} disponível`}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ fontSize: 11, marginTop: 2 }}>
                {update.info.sizeMb ? `APK de ${update.info.sizeMb} MB · seus dados são mantidos` : 'Seus dados são mantidos ao atualizar'}
              </AppText>
            </View>
            <AppButton
              title={update.installing ? `${update.progress}%` : 'Atualizar'}
              size="sm"
              disabled={update.installing}
              onPress={update.install}
              testID="update-install"
            />
            <IconButton
              icon="close"
              size={30}
              iconSize={14}
              variant="ghost"
              accessibilityLabel="Agora não"
              onPress={() => update.dismiss(update.info!.version)}
              testID="update-dismiss"
            />
          </View>
        ) : null}

        <View style={styles.greetingBlock}>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 12.5 }}>
            {todayLongLabel(now)}
          </AppText>
          <AppText variant="h1" style={{ marginTop: 4 }}>
            {greeting}, {name}.
          </AppText>
          {streak.current > 0 ? (
            <Pressable
              testID="home-streak"
              onPress={() => router.push('/rank')}
              style={({ pressed }) => [styles.streakPill, pressed ? { opacity: 0.75 } : null]}
              accessibilityRole="button"
              accessibilityLabel={`${streak.current} dias seguidos. Abrir Rank.`}
            >
              <Mci name="fire" size={14} color={colors.coral} />
              <AppText variant="captionMedium" color={colors.coral} style={{ fontSize: 11.5 }}>
                {`${streak.current} ${streak.current === 1 ? 'dia' : 'dias'} seguidos`}
              </AppText>
              {!streak.trainedToday ? (
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
                  · treine hoje
                </AppText>
              ) : null}
            </Pressable>
          ) : null}
        </View>

        {/* Cartão principal da semana */}
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={['#1D2C1F', '#141E18', '#101612']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View pointerEvents="none" style={styles.heroGlowLarge} />
            <View pointerEvents="none" style={styles.heroGlowSmall} />

            <View style={styles.heroTop}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={styles.heroEyebrowRow}>
                  <View style={styles.liveDot} />
                  <AppText variant="label" color={colors.lime} style={{ fontSize: 10 }}>
                    Meta da semana
                  </AppText>
                </View>
                <AppText variant="h2" style={{ marginTop: 8 }}>
                  {weekTitle}
                </AppText>
                <AppText variant="body" color={colors.textSecondary} style={styles.heroSubtitle}>
                  {weekSubtitle}
                </AppText>
              </View>

              <ProgressRing
                size={94}
                strokeWidth={9}
                progress={weekProgress.ratio}
                color={colors.lime}
                trackColor="rgba(255, 255, 255, 0.10)"
              >
                <AppText variant="number" style={{ fontSize: 23 }}>
                  {weekProgress.activeDays}/{weekProgress.goal}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 10, lineHeight: 13 }}>
                  treinos
                </AppText>
              </ProgressRing>
            </View>

            <View style={styles.insightRow}>
              {insightTrend !== null ? (
                <TrendBadge value={insightTrend} />
              ) : (
                <Mci name={hasStrengthVolume || hasCardio ? 'chart-line' : 'information-outline'} size={15} color={colors.textSecondary} />
              )}
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1, fontSize: 11.5 }}>
                {insightText}
              </AppText>
            </View>
          </LinearGradient>
        </View>

        {/* Atalhos */}
        <View style={styles.quickRow}>
          <Pressable
            testID="quick-musculacao"
            accessibilityRole="button"
            accessibilityLabel="Ir para treinos de musculação"
            onPress={() => router.push('/treinos')}
            style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.limeSoft, borderColor: colors.limeBorder }]}>
              <Mci name="dumbbell" size={21} color={colors.lime} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="bodySemibold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                Musculação
              </AppText>
              <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                Escolher grupo
              </AppText>
            </View>
          </Pressable>

          <Pressable
            testID="quick-cardio"
            accessibilityRole="button"
            accessibilityLabel="Ir para treinos de cardio"
            onPress={() => router.push('/cardio')}
            style={({ pressed }) => [styles.quickCard, pressed ? styles.pressed : null]}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.coralSoft, borderColor: colors.coralBorder }]}>
              <Mci name="heart-pulse" size={21} color={colors.coral} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="bodySemibold" numberOfLines={1}>
                Cardio
              </AppText>
              <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11 }}>
                Tempo e distância
              </AppText>
            </View>
          </Pressable>
        </View>

        {/* Indicadores dos últimos 7 dias */}
        <SectionHeader
          title="Últimos 7 dias"
          subtitle="Comparado aos 7 dias anteriores"
          style={{ marginTop: 26 }}
        />
        <View style={styles.statsRow}>
          <View style={styles.statCard} testID="stat-volume">
            <AppText variant="label" color={colors.textMuted} style={styles.statLabel} numberOfLines={1}>
              Volume
            </AppText>
            <View style={styles.statValueRow}>
              <AppText variant="number" style={styles.statValue} numberOfLines={1}>
                {comparison.current.strengthVolume >= 100000
                  ? formatCompact(comparison.current.strengthVolume)
                  : comparison.current.strengthVolume >= 10000
                    ? `${formatDecimal(comparison.current.strengthVolume / 1000, 1)}k`
                    : formatInteger(comparison.current.strengthVolume)}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: 2 }}>
                kg
              </AppText>
            </View>
            <View style={styles.statTrend}>
              {comparison.volumeTrend !== null ? (
                <TrendBadge value={comparison.volumeTrend} />
              ) : hasStrengthVolume ? (
                <TrendBadge value={null} showNew />
              ) : (
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
                  Sem registros
                </AppText>
              )}
            </View>
          </View>

          <View style={styles.statCard} testID="stat-cardio">
            <AppText variant="label" color={colors.textMuted} style={styles.statLabel} numberOfLines={1}>
              Cardio
            </AppText>
            <View style={styles.statValueRow}>
              <AppText variant="number" style={styles.statValue} numberOfLines={1}>
                {comparison.current.cardioMinutes > 0 ? formatDurationCompact(comparison.current.cardioMinutes) : '0m'}
              </AppText>
            </View>
            <View style={styles.statTrend}>
              {comparison.cardioMinutesTrend !== null ? (
                <TrendBadge value={comparison.cardioMinutesTrend} />
              ) : hasCardio ? (
                <TrendBadge value={null} showNew />
              ) : (
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
                  Sem registros
                </AppText>
              )}
            </View>
          </View>

          <View style={styles.statCard} testID="stat-distance">
            <AppText variant="label" color={colors.textMuted} style={styles.statLabel} numberOfLines={1}>
              Distância
            </AppText>
            <View style={styles.statValueRow}>
              <AppText variant="number" style={styles.statValue} numberOfLines={1}>
                {formatDecimal(comparison.current.cardioDistanceKm, 1)}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} style={{ marginBottom: 2 }}>
                km
              </AppText>
            </View>
            <View style={styles.statTrend}>
              {comparison.cardioDistanceTrend !== null ? (
                <TrendBadge value={comparison.cardioDistanceTrend} />
              ) : comparison.current.cardioDistanceKm > 0 ? (
                <TrendBadge value={null} showNew />
              ) : (
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 10.5 }}>
                  Sem registros
                </AppText>
              )}
            </View>
          </View>
        </View>

        {/* Grupos musculares */}
        <SectionHeader
          title="Grupos musculares"
          actionLabel="Ver todos"
          onAction={() => router.push('/treinos')}
          style={{ marginTop: 26 }}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20 }}
          contentContainerStyle={styles.groupsScroll}
        >
          {groups.map((group) => {
            const count = exerciseCountByGroup.get(group.id) ?? 0;
            return (
              <Pressable
                key={group.id}
                testID={`home-group-${group.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Abrir treinos de ${group.name}`}
                onPress={() => router.push({ pathname: '/grupo/[id]', params: { id: group.id } })}
                style={({ pressed }) => [styles.groupCard, pressed ? styles.pressed : null]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <GroupIconBadge group={group} size={40} />
                  <View style={[styles.groupCountBadge, { backgroundColor: alpha(group.color, 0.1) }]}>
                    <AppText variant="numberMedium" color={group.color} style={{ fontSize: 13 }}>
                      {count}
                    </AppText>
                  </View>
                </View>
                <View>
                  <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 14.5 }}>
                    {group.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 11.5 }}>
                    {count === 1 ? '1 exercício' : `${count} exercícios`}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Últimos registros */}
        <SectionHeader
          title="Últimos registros"
          subtitle="Seus avanços mais recentes"
          actionLabel="Ver evolução"
          onAction={() => router.push('/evolucao')}
          style={{ marginTop: 26 }}
        />

        {recent.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              compact
              icon="history"
              title="Nada por aqui ainda"
              description="Registre um treino de musculação ou cardio para começar a acompanhar sua evolução."
              actionLabel="Registrar treino"
              onAction={() => router.push('/treinos')}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {recent.map((item) => (
              <RecentActivityCard key={item.id} item={item} onPress={() => openActivity(item)} />
            ))}
          </View>
        )}

        <View style={{ height: 8 }} />
      </ScrollView>
    </Screen>
  );

  function openActivity(item: ActivityItem) {
    if (item.kind === 'strength') {
      router.push({ pathname: '/exercicio/[id]', params: { id: item.exercise.id } });
    } else {
      router.push({ pathname: '/cardio/[modality]', params: { modality: item.modality.id } });
    }
  }
}

function RecentActivityCard({ item, onPress }: { item: ActivityItem; onPress: () => void }) {
  const isStrength = item.kind === 'strength';
  const title = isStrength ? item.exercise.name : item.modality.name;
  const summary = isStrength
    ? `${formatSetCount(item.setCount)} · ${formatTopSet(item.session.sets)}`
    : `${formatDuration(item.durationMin)} · ${formatDistanceLabel(item.distanceKm)}`;

  let chip: { label: string; tone: string; icon: 'trophy' | 'trending-up' | 'trending-down' } | null = null;
  if (item.isPR) {
    chip = { label: 'Recorde', tone: isStrength ? colors.lime : colors.coral, icon: 'trophy' };
  } else if (isStrength && item.deltaWeight !== null && Math.abs(item.deltaWeight) > 0.0001 && item.topWeight > 0) {
    chip = {
      label: formatLoadDelta(item.deltaWeight),
      tone: item.deltaWeight > 0 ? colors.lime : colors.coral,
      icon: item.deltaWeight > 0 ? 'trending-up' : 'trending-down',
    };
  } else if (!isStrength && item.deltaDistanceKm !== null && Math.abs(item.deltaDistanceKm) > 0.0001) {
    chip = {
      label: formatKmDelta(item.deltaDistanceKm),
      tone: colors.coral,
      icon: item.deltaDistanceKm > 0 ? 'trending-up' : 'trending-down',
    };
  }

  return (
    <Pressable
      testID={`recent-${item.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${summary}`}
      onPress={onPress}
      style={({ pressed }) => [styles.activityCard, pressed ? styles.pressed : null]}
    >
      {isStrength ? (
        item.group ? (
          <GroupIconBadge group={item.group} size={44} />
        ) : (
          <View style={styles.fallbackBadge}>
            <Mci name="dumbbell" size={20} color={colors.lime} />
          </View>
        )
      ) : (
        <ModalityIconBadge modality={item.modality} size={44} />
      )}

      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 14.5 }}>
          {title}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 3, fontSize: 12 }}>
          {summary}
        </AppText>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 5 }}>
        {chip ? (
          <View style={[styles.deltaChip, { backgroundColor: alpha(chip.tone, 0.12), borderColor: alpha(chip.tone, 0.26) }]}>
            <Mci name={chip.icon} size={12} color={chip.tone} />
            <AppText variant="captionMedium" color={chip.tone} style={{ fontSize: 11, lineHeight: 14 }}>
              {chip.label}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11, lineHeight: 14 }}>
          {formatRelativeDate(item.date)}
        </AppText>
      </View>
    </Pressable>
  );
}

function formatDistanceLabel(km: number): string {
  return `${formatDecimal(km, 2, 0)} km`;
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  demoDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.lime,
  },
  syncPill: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
  },
  updateBanner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  greetingBlock: {
    marginTop: 16,
    marginBottom: 16,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 9,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: colors.coralSoft,
    borderWidth: 1,
    borderColor: colors.coralBorder,
  },
  heroShadow: {
    borderRadius: 26,
    ...shadows.soft,
  },
  hero: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(212, 245, 106, 0.18)',
    padding: 18,
    overflow: 'hidden',
  },
  heroGlowLarge: {
    position: 'absolute',
    right: -70,
    top: -90,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(212, 245, 106, 0.10)',
  },
  heroGlowSmall: {
    position: 'absolute',
    left: -40,
    bottom: -70,
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: 'rgba(212, 245, 106, 0.04)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.lime,
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 12.5,
    lineHeight: 18,
    maxWidth: 215,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 14,
    backgroundColor: 'rgba(3, 8, 5, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  quickCard: {
    flex: 1,
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  statsRow: {
    flexDirection: 'row',
    gap: 9,
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingTop: 12,
    paddingBottom: 11,
    minHeight: 112,
  },
  statLabel: {
    fontSize: 9.5,
    letterSpacing: 0.8,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    marginTop: 6,
    minHeight: 29,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.6,
  },
  statTrend: {
    marginTop: 8,
    minHeight: 24,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  groupsScroll: {
    paddingHorizontal: 20,
    gap: 10,
    paddingBottom: 2,
  },
  groupCard: {
    width: 122,
    height: 118,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    justifyContent: 'space-between',
  },
  groupCountBadge: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingRight: 13,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeSoft,
    borderWidth: 1,
    borderColor: colors.limeBorder,
  },
  deltaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
});
