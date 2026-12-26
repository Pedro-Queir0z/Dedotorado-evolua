import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { ModalityIconBadge } from '@/components/Badges';
import { CardioSessionCard } from '@/components/CardioSessionCard';
import { Screen, SectionHeader, useTabBarSpace } from '@/components/Screen';
import { LogCardioSheet } from '@/components/sheets/LogCardioSheet';
import { IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Mci } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { CARDIO_MODALITIES } from '@/data/catalog';
import { endOfWeekKey, formatShortDate, startOfWeekKey, todayKey } from '@/domain/dates';
import {
  formatDecimal,
  formatDistance,
  formatDuration,
  formatDurationCompact,
} from '@/domain/format';
import {
  getCardioPRInfo,
  getCardioStats,
  getWeeklySeries,
  summarizePeriod,
} from '@/domain/metrics';
import type { CardioSession } from '@/domain/types';
import { useGym } from '@/store/GymProvider';
import { alpha, colors, shadows } from '@/theme';

type LogTarget =
  | { mode: 'create'; modalityId?: string }
  | { mode: 'edit'; session: CardioSession };

export default function CardioScreen() {
  const { data, deleteCardioSession } = useGym();
  const { showToast } = useToast();
  const router = useRouter();
  const tabSpace = useTabBarSpace();

  const [filter, setFilter] = useState<string>('all');
  const [logTarget, setLogTarget] = useState<LogTarget | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CardioSession | null>(null);

  const modalities = useMemo(() => [...CARDIO_MODALITIES].sort((a, b) => a.order - b.order), []);
  const modalityMap = useMemo(() => new Map(modalities.map((modality) => [modality.id, modality])), [modalities]);
  const today = todayKey();

  const weekSummary = useMemo(
    () => summarizePeriod(data, startOfWeekKey(today), today),
    [data, today],
  );
  const weeklySeries = useMemo(() => getWeeklySeries(data, today, 'cardio', 6), [data, today]);
  const prInfo = useMemo(() => getCardioPRInfo(data.cardioSessions), [data.cardioSessions]);

  const modalityStats = useMemo(
    () => new Map(modalities.map((modality) => [modality.id, getCardioStats(data.cardioSessions, modality.id)])),
    [data.cardioSessions, modalities],
  );

  const sortedSessions = useMemo(
    () =>
      [...data.cardioSessions].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [data.cardioSessions],
  );

  const filteredSessions = useMemo(
    () => (filter === 'all' ? sortedSessions : sortedSessions.filter((session) => session.modalityId === filter)),
    [filter, sortedSessions],
  );

  const weekRange = `${formatShortDate(startOfWeekKey(today))} – ${formatShortDate(endOfWeekKey(today))}`;

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteCardioSession(pendingDelete.id);
    setPendingDelete(null);
    showToast('Cardio excluído do histórico.', 'info');
  };

  const editingSession = logTarget?.mode === 'edit' ? logTarget.session : null;
  const createModalityId = logTarget?.mode === 'create' ? logTarget.modalityId : undefined;

  return (
    <Screen glow={colors.coral} glowOpacity={0.09}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabSpace + 12 }]}
        showsVerticalScrollIndicator={false}
        testID="cardio-scroll"
      >
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <AppText variant="label" color={colors.coral} style={{ fontSize: 10 }}>
              Movimento
            </AppText>
            <AppText variant="h1" style={{ marginTop: 4 }}>
              Cardio
            </AppText>
            <AppText variant="body" color={colors.textSecondary} style={{ marginTop: 5, fontSize: 13.5 }}>
              Bicicleta, esteira, elíptico ou remo: registre tempo e distância e veja sua resistência crescer.
            </AppText>
          </View>
          <IconButton
            icon="plus"
            variant="coral"
            size={46}
            iconSize={24}
            onPress={() => setLogTarget({ mode: 'create' })}
            accessibilityLabel="Registrar cardio"
            testID="open-log-cardio"
          />
        </View>

        {/* Resumo da semana */}
        <View style={styles.heroShadow}>
          <LinearGradient
            colors={[alpha(colors.coral, 0.22), '#1A1715', colors.surface]}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroGlow} />
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Mci name="heart-pulse" size={22} color={colors.coral} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="h3">Cardio da semana</AppText>
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11.5 }}>
                  Semana atual · {weekRange}
                </AppText>
              </View>
              <View style={styles.heroPill}>
                <AppText variant="captionMedium" color={colors.coral} style={{ fontSize: 11 }}>
                  {weekSummary.cardioSessions} {weekSummary.cardioSessions === 1 ? 'sessão' : 'sessões'}
                </AppText>
              </View>
            </View>

            <View style={styles.heroStats}>
              <View style={{ flex: 1.15, minWidth: 0 }}>
                <AppText variant="label" color={colors.textMuted} style={styles.heroStatLabel}>
                  Tempo
                </AppText>
                <AppText variant="number" style={{ fontSize: 23 }} numberOfLines={1}>
                  {weekSummary.cardioMinutes > 0 ? formatDuration(weekSummary.cardioMinutes) : '0 min'}
                </AppText>
              </View>
              <View style={styles.heroDivider} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="label" color={colors.textMuted} style={styles.heroStatLabel}>
                  Distância
                </AppText>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
                  <AppText variant="number" style={{ fontSize: 23 }} numberOfLines={1}>
                    {formatDecimal(weekSummary.cardioDistanceKm, 1)}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    km
                  </AppText>
                </View>
              </View>
              <View style={styles.heroDivider} />
              <View style={{ flex: 0.9, minWidth: 0 }}>
                <AppText variant="label" color={colors.textMuted} style={styles.heroStatLabel}>
                  Média/sessão
                </AppText>
                <AppText variant="number" style={{ fontSize: 23 }} numberOfLines={1}>
                  {weekSummary.cardioSessions > 0
                    ? formatDurationCompact(Math.round(weekSummary.cardioMinutes / weekSummary.cardioSessions))
                    : '—'}
                </AppText>
              </View>
            </View>

            <View style={styles.heroChartWrap}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 11.5 }}>
                  Minutos por semana
                </AppText>
                <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
                  últimas 6 semanas
                </AppText>
              </View>
              <MiniWeekBars
                data={weeklySeries.map((point) => ({ label: point.label, value: point.value }))}
                color={colors.coral}
              />
            </View>
          </LinearGradient>
        </View>

        {/* Modalidades */}
        <SectionHeader
          title="Modalidades"
          subtitle="Toque para abrir o histórico ou use o + para registrar"
          style={{ marginTop: 26 }}
        />
        <View style={styles.grid}>
          {modalities.map((modality) => {
            const stats = modalityStats.get(modality.id);
            return (
              <View key={modality.id} style={styles.modalityCard} testID={`modality-card-${modality.id}`}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir histórico de ${modality.name}`}
                  onPress={() => router.push({ pathname: '/cardio/[modality]', params: { modality: modality.id } })}
                  style={({ pressed }) => [styles.modalityMain, pressed ? { opacity: 0.78 } : null]}
                >
                  <ModalityIconBadge modality={modality} size={42} />
                  <AppText variant="h3" numberOfLines={1} style={{ marginTop: 11, fontSize: 16.5 }}>
                    {modality.name}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={colors.textMuted}
                    numberOfLines={2}
                    style={{ marginTop: 2, fontSize: 11.5, lineHeight: 16, minHeight: 32 }}
                  >
                    {modality.description}
                  </AppText>
                  <View style={styles.modalityStats}>
                    <Mci name="history" size={13} color={alpha(modality.color, 0.9)} />
                    <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ fontSize: 11.5 }}>
                      {stats && stats.totalSessions > 0
                        ? `${stats.totalSessions} ${stats.totalSessions === 1 ? 'treino' : 'treinos'} · ${formatDecimal(stats.totalDistanceKm, 1)} km`
                        : 'Sem registros'}
                    </AppText>
                  </View>
                </Pressable>
                <IconButton
                  icon="plus"
                  variant="coral"
                  size={32}
                  iconSize={18}
                  onPress={() => setLogTarget({ mode: 'create', modalityId: modality.id })}
                  accessibilityLabel={`Registrar ${modality.name}`}
                  testID={`quick-cardio-${modality.id}`}
                  style={styles.modalityAdd}
                />
              </View>
            );
          })}
        </View>

        {/* Histórico */}
        <SectionHeader
          title="Histórico"
          subtitle={
            sortedSessions.length === 0
              ? 'Nenhum cardio registrado ainda'
              : `${sortedSessions.length} ${sortedSessions.length === 1 ? 'registro' : 'registros'} no total`
          }
          style={{ marginTop: 26 }}
        />

        {sortedSessions.length > 0 ? (
          <View style={styles.filters}>
            <Chip label="Todas" selected={filter === 'all'} accent={colors.coral} compact onPress={() => setFilter('all')} testID="cardio-filter-all" />
            {modalities.map((modality) => (
              <Chip
                key={modality.id}
                label={modality.name}
                icon={modality.icon as never}
                selected={filter === modality.id}
                accent={modality.color}
                compact
                onPress={() => setFilter(modality.id)}
                testID={`cardio-filter-${modality.id}`}
              />
            ))}
          </View>
        ) : null}

        {sortedSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              icon="heart-pulse"
              accent={colors.coral}
              title="Bora colocar o corpo em movimento?"
              description="Registre seu primeiro treino de cardio com tempo e distância para acompanhar sua evolução."
              actionLabel="Registrar cardio"
              onAction={() => setLogTarget({ mode: 'create' })}
            />
          </View>
        ) : filteredSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              compact
              icon="heart-pulse"
              accent={colors.coral}
              title="Nada por aqui ainda"
              description="Você ainda não registrou treinos nesta modalidade."
              actionLabel="Registrar agora"
              onAction={() =>
                setLogTarget({ mode: 'create', modalityId: filter === 'all' ? undefined : filter })
              }
            />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filteredSessions.map((session) => {
              const modality = modalityMap.get(session.modalityId) ?? modalities[0];
              const info = prInfo[session.id];
              return (
                <CardioSessionCard
                  key={session.id}
                  session={session}
                  modality={modality}
                  isPR={info?.isPR ?? false}
                  previousDistanceKm={info?.previousDistanceKm ?? null}
                  showModality
                  onEdit={() => setLogTarget({ mode: 'edit', session })}
                  onDelete={() => setPendingDelete(session)}
                />
              );
            })}
          </View>
        )}
      </ScrollView>

      <LogCardioSheet
        visible={logTarget !== null}
        onClose={() => setLogTarget(null)}
        modalityId={createModalityId}
        editingSession={editingSession}
      />

      <ConfirmDialog
        visible={Boolean(pendingDelete)}
        title="Excluir este cardio?"
        message={
          pendingDelete
            ? `${modalityMap.get(pendingDelete.modalityId)?.name ?? 'Cardio'} · ${formatDistance(pendingDelete.distanceKm)} · ${formatDuration(pendingDelete.durationMin)} em ${formatShortDate(pendingDelete.date)}. Essa ação não pode ser desfeita.`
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

function MiniWeekBars({ data, color }: { data: { label: string; value: number }[]; color: string }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <View style={styles.miniBars}>
      {data.map((item, index) => {
        const current = index === data.length - 1;
        const height = item.value > 0 ? Math.max(8, Math.round((item.value / max) * 48)) : 4;
        return (
          <View key={`${item.label}-${index}`} style={styles.miniBarCol}>
            <View style={styles.miniBarTrack}>
              <View
                style={{
                  width: '100%',
                  maxWidth: 28,
                  height,
                  borderRadius: 8,
                  backgroundColor: current ? color : alpha(color, 0.32),
                }}
              />
            </View>
            <AppText
              variant="caption"
              color={current ? colors.text : colors.textMuted}
              style={{ fontSize: 10, lineHeight: 13 }}
            >
              {item.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroShadow: {
    borderRadius: 26,
    marginTop: 18,
    ...shadows.soft,
  },
  hero: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 138, 91, 0.2)',
    padding: 17,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    right: -70,
    top: -90,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: alpha(colors.coral, 0.1),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.coralSoft,
    borderWidth: 1,
    borderColor: colors.coralBorder,
  },
  heroPill: {
    height: 27,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 138, 91, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 138, 91, 0.26)',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  heroStatLabel: {
    fontSize: 9,
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  heroDivider: {
    width: 1,
    height: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroChartWrap: {
    marginTop: 16,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
  },
  miniBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  miniBarCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  miniBarTrack: {
    width: '100%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },
  modalityCard: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 150,
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalityMain: {
    padding: 14,
  },
  modalityAdd: {
    position: 'absolute',
    top: 11,
    right: 11,
  },
  modalityStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 11,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 13,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
});
