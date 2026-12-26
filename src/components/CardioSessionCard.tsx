import { StyleSheet, View } from 'react-native';

import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Mci } from '@/components/ui/Icon';
import { formatLongDateWithWeekday, formatRelativeDate, formatShortDate } from '@/domain/dates';
import {
  formatDistance,
  formatDuration,
  formatKmDelta,
  formatSpeed,
} from '@/domain/format';
import type { CardioModality, CardioSession } from '@/domain/types';
import { alpha, colors, radius } from '@/theme';
import { ModalityIconBadge } from './Badges';

export interface CardioSessionCardProps {
  session: CardioSession;
  modality: CardioModality;
  isPR: boolean;
  previousDistanceKm?: number | null;
  showModality?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export function CardioSessionCard({
  session,
  modality,
  isPR,
  previousDistanceKm = null,
  showModality = false,
  onEdit,
  onDelete,
}: CardioSessionCardProps) {
  const accent = modality.color;
  const deltaDistance = previousDistanceKm !== null ? session.distanceKm - previousDistanceKm : null;
  const speed = session.durationMin > 0 ? session.distanceKm / (session.durationMin / 60) : 0;
  const relative = formatRelativeDate(session.date);
  const isRelativeWord = relative === 'Hoje' || relative === 'Ontem' || relative === 'Amanhã';
  const title = showModality ? modality.name : relative;
  const subtitle = showModality && isRelativeWord
    ? `${relative} · ${formatShortDate(session.date)}`
    : formatLongDateWithWeekday(session.date);

  return (
    <View
      style={[styles.card, isPR ? { borderColor: alpha(accent, 0.34) } : null]}
      testID={`cardio-session-${session.id}`}
    >
      <View style={styles.header}>
        <ModalityIconBadge modality={modality} size={44} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <AppText variant="bodySemibold" numberOfLines={1} style={{ fontSize: 14.5, flexShrink: 1 }}>
              {title}
            </AppText>
            {isPR ? (
              <View style={[styles.tag, { backgroundColor: alpha(accent, 0.14), borderColor: alpha(accent, 0.34) }]}>
                <Mci name="trophy" size={11} color={accent} />
                <AppText variant="captionMedium" color={accent} style={styles.tagText}>
                  Recorde
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ marginTop: 2, fontSize: 11.5 }}>
            {subtitle}
          </AppText>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
            <AppText variant="numberSmall" color={accent} style={{ fontSize: 18 }}>
              {formatDistance(session.distanceKm).replace(' km', '')}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} style={{ fontSize: 11 }}>
              km
            </AppText>
          </View>
          <AppText variant="caption" color={colors.textMuted} style={{ fontSize: 11 }}>
            {formatDuration(session.durationMin)}
          </AppText>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <Metric label="Tempo" value={formatDuration(session.durationMin)} />
        <View style={styles.metricDivider} />
        <Metric label="Distância" value={formatDistance(session.distanceKm)} />
        <View style={styles.metricDivider} />
        <Metric label="Ritmo médio" value={formatSpeed(speed)} />
        {session.calories ? (
          <>
            <View style={styles.metricDivider} />
            <Metric label="Calorias" value={`${session.calories} kcal`} />
          </>
        ) : null}
      </View>

      {deltaDistance !== null && Math.abs(deltaDistance) > 0.0001 ? (
        <View style={styles.deltaRow}>
          <View
            style={[
              styles.deltaChip,
              {
                backgroundColor: alpha(deltaDistance > 0 ? accent : colors.coral, 0.12),
                borderColor: alpha(deltaDistance > 0 ? accent : colors.coral, 0.26),
              },
            ]}
          >
            <Mci
              name={deltaDistance > 0 ? 'trending-up' : 'trending-down'}
              size={13}
              color={deltaDistance > 0 ? accent : colors.coral}
            />
            <AppText
              variant="captionMedium"
              color={deltaDistance > 0 ? accent : colors.coral}
              style={{ fontSize: 11.5 }}
            >
              {formatKmDelta(deltaDistance)}
            </AppText>
          </View>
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

      <View style={styles.footer}>
        <AppButton
          title="Editar"
          icon="pencil-outline"
          variant="secondary"
          size="sm"
          onPress={onEdit}
          testID={`edit-cardio-${session.id}`}
        />
        <IconButton
          icon="trash-can-outline"
          onPress={onDelete}
          variant="danger"
          size={38}
          iconSize={18}
          accessibilityLabel="Excluir cardio"
          testID={`delete-cardio-${session.id}`}
        />
        <View style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={{ fontSize: 10.5 }}>
        {label}
      </AppText>
      <AppText variant="numberMedium" numberOfLines={1} style={{ fontSize: 13.5 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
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
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.border,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 11,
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
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
