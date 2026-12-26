/**
 * Regras de negócio e métricas do Evolua.
 * Funções puras — recebem dados e devolvem números prontos para a interface.
 */

import { CARDIO_MODALITIES } from '@/data/catalog';
import { addDaysKey, startOfWeekKey, todayKey } from './dates';
import type {
  AppData,
  CardioModality,
  CardioSession,
  Exercise,
  MuscleGroup,
  Profile,
  StrengthSession,
  WorkoutSet,
} from './types';

export type AnalyticsData = Pick<AppData, 'strengthSessions' | 'cardioSessions'>;

/* -------------------------------------------------------------------------- */
/*                                 Séries / PR                                 */
/* -------------------------------------------------------------------------- */

export function getTopWeight(sets: WorkoutSet[]): number {
  let best = 0;
  for (const set of sets) if (set.weightKg > best) best = set.weightKg;
  return best;
}

export function getVolume(sets: WorkoutSet[]): number {
  return sets.reduce((total, set) => total + set.weightKg * set.reps, 0);
}

export function getTotalReps(sets: WorkoutSet[]): number {
  return sets.reduce((total, set) => total + set.reps, 0);
}

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function getBest1RM(sets: WorkoutSet[]): number {
  let best = 0;
  for (const set of sets) {
    const value = estimateOneRepMax(set.weightKg, set.reps);
    if (value > best) best = value;
  }
  return best;
}

export function getBestSet(sets: WorkoutSet[]): WorkoutSet | null {
  let best: WorkoutSet | null = null;
  for (const set of sets) {
    if (!best || set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.reps > best.reps)) {
      best = set;
    }
  }
  return best;
}

export interface SessionMetrics {
  topWeight: number;
  volume: number;
  totalReps: number;
  best1RM: number;
}

export function getSessionMetrics(session: StrengthSession): SessionMetrics {
  return {
    topWeight: getTopWeight(session.sets),
    volume: getVolume(session.sets),
    totalReps: getTotalReps(session.sets),
    best1RM: getBest1RM(session.sets),
  };
}

/* -------------------------------------------------------------------------- */
/*                          Sessões de musculação                              */
/* -------------------------------------------------------------------------- */

export function sortStrengthSessionsAsc(sessions: StrengthSession[]): StrengthSession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getExerciseSessions(sessions: StrengthSession[], exerciseId: string): StrengthSession[] {
  return sortStrengthSessionsAsc(sessions.filter((session) => session.exerciseId === exerciseId));
}

export type StrengthPRInfo = Record<string, { isPR: boolean; previousTopWeight: number | null }>;

/** Para cada sessão (em ordem cronológica), informa a carga anterior e se bateu recorde. */
export function getStrengthPRInfo(sessions: StrengthSession[]): StrengthPRInfo {
  const byExercise = new Map<string, StrengthSession[]>();
  for (const session of sessions) {
    const list = byExercise.get(session.exerciseId) ?? [];
    list.push(session);
    byExercise.set(session.exerciseId, list);
  }
  const info: StrengthPRInfo = {};
  for (const list of byExercise.values()) {
    const ordered = sortStrengthSessionsAsc(list);
    let best = 0;
    let previousTop: number | null = null;
    for (const session of ordered) {
      const top = getTopWeight(session.sets);
      const isPR = previousTop !== null && top > 0 && top > best && best > 0;
      info[session.id] = { isPR, previousTopWeight: previousTop };
      if (top > best) best = top;
      previousTop = top;
    }
  }
  return info;
}

export interface ExerciseChartPoint {
  sessionId: string;
  date: string;
  createdAt: string;
  topWeight: number;
  volume: number;
  best1RM: number;
  totalReps: number;
}

export interface ExerciseStats {
  totalSessions: number;
  lastSession: StrengthSession | null;
  previousSession: StrengthSession | null;
  latestTopWeight: number;
  latestVolume: number;
  latestReps: number;
  previousTopWeight: number;
  previousVolume: number;
  topWeightDeltaLast: number;
  volumeDeltaLast: number;
  bestWeight: number;
  bestWeightDate: string | null;
  bestWeightSessionId: string | null;
  best1RM: number;
  totalVolume: number;
  firstTopWeight: number;
  weightGain: number;
  repsGain: number;
  prSessionIds: string[];
  points: ExerciseChartPoint[];
}

export function getExerciseStats(sessions: StrengthSession[], exerciseId: string): ExerciseStats {
  const ordered = getExerciseSessions(sessions, exerciseId);
  const points: ExerciseChartPoint[] = [];
  let bestWeight = 0;
  let bestWeightDate: string | null = null;
  let bestWeightSessionId: string | null = null;
  let best1RM = 0;
  let totalVolume = 0;
  const prSessionIds: string[] = [];

  for (const session of ordered) {
    const metrics = getSessionMetrics(session);
    if (metrics.topWeight > 0 && metrics.topWeight > bestWeight) {
      if (bestWeight > 0) prSessionIds.push(session.id);
      bestWeight = metrics.topWeight;
      bestWeightDate = session.date;
      bestWeightSessionId = session.id;
    }
    if (metrics.best1RM > best1RM) best1RM = metrics.best1RM;
    totalVolume += metrics.volume;
    points.push({
      sessionId: session.id,
      date: session.date,
      createdAt: session.createdAt,
      topWeight: metrics.topWeight,
      volume: metrics.volume,
      best1RM: metrics.best1RM,
      totalReps: metrics.totalReps,
    });
  }

  const last = points[points.length - 1] ?? null;
  const previous = points[points.length - 2] ?? null;
  const first = points[0] ?? null;

  return {
    totalSessions: ordered.length,
    lastSession: ordered[ordered.length - 1] ?? null,
    previousSession: ordered[ordered.length - 2] ?? null,
    latestTopWeight: last?.topWeight ?? 0,
    latestVolume: last?.volume ?? 0,
    latestReps: last?.totalReps ?? 0,
    previousTopWeight: previous?.topWeight ?? 0,
    previousVolume: previous?.volume ?? 0,
    topWeightDeltaLast: last && previous ? last.topWeight - previous.topWeight : 0,
    volumeDeltaLast: last && previous ? last.volume - previous.volume : 0,
    bestWeight,
    bestWeightDate,
    bestWeightSessionId,
    best1RM,
    totalVolume,
    firstTopWeight: first?.topWeight ?? 0,
    weightGain: last && first ? last.topWeight - first.topWeight : 0,
    repsGain: last && first ? last.totalReps - first.totalReps : 0,
    prSessionIds,
    points,
  };
}

/* -------------------------------------------------------------------------- */
/*                            Períodos e tendências                            */
/* -------------------------------------------------------------------------- */

export interface PeriodSummary {
  strengthVolume: number;
  strengthSets: number;
  strengthSessions: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  cardioCalories: number;
  cardioSessions: number;
  activeDays: number;
  totalSessions: number;
}

export function summarizePeriod(data: AnalyticsData, startKey: string, endKey: string): PeriodSummary {
  const activeDates = new Set<string>();
  let strengthVolume = 0;
  let strengthSets = 0;
  let strengthSessions = 0;
  let cardioMinutes = 0;
  let cardioDistanceKm = 0;
  let cardioCalories = 0;
  let cardioSessions = 0;

  for (const session of data.strengthSessions) {
    if (session.date < startKey || session.date > endKey) continue;
    strengthSessions += 1;
    strengthSets += session.sets.length;
    strengthVolume += getVolume(session.sets);
    activeDates.add(session.date);
  }
  for (const session of data.cardioSessions) {
    if (session.date < startKey || session.date > endKey) continue;
    cardioSessions += 1;
    cardioMinutes += session.durationMin;
    cardioDistanceKm += session.distanceKm;
    cardioCalories += session.calories ?? 0;
    activeDates.add(session.date);
  }

  return {
    strengthVolume,
    strengthSets,
    strengthSessions,
    cardioMinutes,
    cardioDistanceKm,
    cardioCalories,
    cardioSessions,
    activeDays: activeDates.size,
    totalSessions: strengthSessions + cardioSessions,
  };
}

/** Variação percentual; null quando não há base de comparação. */
export function getTrendPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export interface DateWindow {
  startKey: string;
  endKey: string;
}

export function getRollingWeekWindows(today: string = todayKey(), count = 6): DateWindow[] {
  const windows: DateWindow[] = [];
  for (let weeksBack = count - 1; weeksBack >= 0; weeksBack -= 1) {
    const endKey = addDaysKey(today, -7 * weeksBack);
    const startKey = addDaysKey(endKey, -6);
    windows.push({ startKey, endKey });
  }
  return windows;
}

export interface WeeklyComparison {
  currentWindow: DateWindow;
  previousWindow: DateWindow;
  current: PeriodSummary;
  previous: PeriodSummary;
  volumeTrend: number | null;
  cardioMinutesTrend: number | null;
  cardioDistanceTrend: number | null;
}

/** Compara os últimos 7 dias com os 7 dias imediatamente anteriores. */
export function getWeeklyComparison(data: AnalyticsData, today: string = todayKey()): WeeklyComparison {
  const currentWindow: DateWindow = { startKey: addDaysKey(today, -6), endKey: today };
  const previousWindow: DateWindow = { startKey: addDaysKey(today, -13), endKey: addDaysKey(today, -7) };
  const current = summarizePeriod(data, currentWindow.startKey, currentWindow.endKey);
  const previous = summarizePeriod(data, previousWindow.startKey, previousWindow.endKey);
  return {
    currentWindow,
    previousWindow,
    current,
    previous,
    volumeTrend: getTrendPercent(current.strengthVolume, previous.strengthVolume),
    cardioMinutesTrend: getTrendPercent(current.cardioMinutes, previous.cardioMinutes),
    cardioDistanceTrend: getTrendPercent(current.cardioDistanceKm, previous.cardioDistanceKm),
  };
}

export interface CalendarWeekProgress {
  weekStartKey: string;
  weekEndKey: string;
  activeDays: number;
  goal: number;
  remaining: number;
  ratio: number;
  activeDateKeys: string[];
}

/** Progresso da meta semanal (semana civil, de segunda a domingo). */
export function getCalendarWeekProgress(
  data: Pick<AppData, 'strengthSessions' | 'cardioSessions' | 'profile'>,
  today: string = todayKey(),
): CalendarWeekProgress {
  const weekStartKey = startOfWeekKey(today);
  const weekEndKey = addDaysKey(weekStartKey, 6);
  const active = new Set<string>();
  for (const session of data.strengthSessions) {
    if (session.date >= weekStartKey && session.date <= today) active.add(session.date);
  }
  for (const session of data.cardioSessions) {
    if (session.date >= weekStartKey && session.date <= today) active.add(session.date);
  }
  const goal = Math.max(1, data.profile.weeklyGoal);
  const activeDays = active.size;
  return {
    weekStartKey,
    weekEndKey,
    activeDays,
    goal,
    remaining: Math.max(0, goal - activeDays),
    ratio: Math.min(1, activeDays / goal),
    activeDateKeys: [...active].sort(),
  };
}

export interface WeeklySeriesPoint {
  label: string;
  value: number;
  startKey: string;
  endKey: string;
  weeksBack: number;
}

export type WeeklySeriesMode = 'strength' | 'cardio';

/** Série das últimas N semanas móveis (7 dias cada), da mais antiga para a atual. */
export function getWeeklySeries(
  data: AnalyticsData,
  today: string = todayKey(),
  mode: WeeklySeriesMode = 'strength',
  count = 6,
): WeeklySeriesPoint[] {
  return getRollingWeekWindows(today, count).map((window, index) => {
    const summary = summarizePeriod(data, window.startKey, window.endKey);
    const weeksBack = count - 1 - index;
    return {
      label: weeksBack === 0 ? 'Atual' : `S-${weeksBack}`,
      value: mode === 'strength' ? summary.strengthVolume : summary.cardioMinutes,
      startKey: window.startKey,
      endKey: window.endKey,
      weeksBack,
    };
  });
}

/* -------------------------------------------------------------------------- */
/*                                   Cardio                                   */
/* -------------------------------------------------------------------------- */

export function sortCardioSessionsAsc(sessions: CardioSession[]): CardioSession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getCardioPRInfo(sessions: CardioSession[]): Record<string, { isPR: boolean; previousDistanceKm: number | null }> {
  const byModality = new Map<string, CardioSession[]>();
  for (const session of sessions) {
    const list = byModality.get(session.modalityId) ?? [];
    list.push(session);
    byModality.set(session.modalityId, list);
  }
  const info: Record<string, { isPR: boolean; previousDistanceKm: number | null }> = {};
  for (const list of byModality.values()) {
    const ordered = sortCardioSessionsAsc(list);
    let best = 0;
    let previous: number | null = null;
    for (const session of ordered) {
      const isPR = previous !== null && session.distanceKm > best && best > 0;
      info[session.id] = { isPR, previousDistanceKm: previous };
      if (session.distanceKm > best) best = session.distanceKm;
      previous = session.distanceKm;
    }
  }
  return info;
}

export interface CardioChartPoint {
  sessionId: string;
  date: string;
  createdAt: string;
  distanceKm: number;
  durationMin: number;
}

export interface CardioStats {
  totalSessions: number;
  totalMinutes: number;
  totalDistanceKm: number;
  totalCalories: number;
  bestDistanceKm: number;
  bestDistanceDate: string | null;
  bestDistanceSessionId: string | null;
  longestDurationMin: number;
  avgSpeedKmh: number;
  lastSession: CardioSession | null;
  previousSession: CardioSession | null;
  distanceDeltaLast: number;
  durationDeltaLast: number;
  prSessionIds: string[];
  points: CardioChartPoint[];
}

export function getCardioStats(sessions: CardioSession[], modalityId?: string): CardioStats {
  const filtered = modalityId ? sessions.filter((session) => session.modalityId === modalityId) : sessions;
  const ordered = sortCardioSessionsAsc(filtered);
  const points: CardioChartPoint[] = [];
  const prSessionIds: string[] = [];
  let totalMinutes = 0;
  let totalDistanceKm = 0;
  let totalCalories = 0;
  let bestDistanceKm = 0;
  let bestDistanceDate: string | null = null;
  let bestDistanceSessionId: string | null = null;
  let longestDurationMin = 0;

  for (const session of ordered) {
    totalMinutes += session.durationMin;
    totalDistanceKm += session.distanceKm;
    totalCalories += session.calories ?? 0;
    if (session.durationMin > longestDurationMin) longestDurationMin = session.durationMin;
    if (session.distanceKm > bestDistanceKm) {
      bestDistanceKm = session.distanceKm;
      bestDistanceDate = session.date;
      bestDistanceSessionId = session.id;
    }
    points.push({
      sessionId: session.id,
      date: session.date,
      createdAt: session.createdAt,
      distanceKm: session.distanceKm,
      durationMin: session.durationMin,
    });
  }

  // Recordes de distância são calculados por modalidade, com ou sem filtro.
  for (const list of groupCardioByModality(ordered).values()) {
    for (const [id, value] of Object.entries(getCardioPRInfo(list))) {
      if (value.isPR) prSessionIds.push(id);
    }
  }

  const last = ordered[ordered.length - 1] ?? null;
  const previous = ordered[ordered.length - 2] ?? null;

  return {
    totalSessions: ordered.length,
    totalMinutes,
    totalDistanceKm,
    totalCalories,
    bestDistanceKm,
    bestDistanceDate,
    bestDistanceSessionId,
    longestDurationMin,
    avgSpeedKmh: totalMinutes > 0 ? totalDistanceKm / (totalMinutes / 60) : 0,
    lastSession: last,
    previousSession: previous,
    distanceDeltaLast: last && previous ? last.distanceKm - previous.distanceKm : 0,
    durationDeltaLast: last && previous ? last.durationMin - previous.durationMin : 0,
    prSessionIds,
    points,
  };
}

function groupCardioByModality(sessions: CardioSession[]): Map<string, CardioSession[]> {
  const map = new Map<string, CardioSession[]>();
  for (const session of sessions) {
    const list = map.get(session.modalityId) ?? [];
    list.push(session);
    map.set(session.modalityId, list);
  }
  return map;
}

/* -------------------------------------------------------------------------- */
/*                             Feed de atividades                             */
/* -------------------------------------------------------------------------- */

export interface StrengthActivityItem {
  kind: 'strength';
  id: string;
  date: string;
  createdAt: string;
  session: StrengthSession;
  exercise: Exercise;
  group?: MuscleGroup;
  topWeight: number;
  volume: number;
  setCount: number;
  deltaWeight: number | null;
  isPR: boolean;
}

export interface CardioActivityItem {
  kind: 'cardio';
  id: string;
  date: string;
  createdAt: string;
  session: CardioSession;
  modality: CardioModality;
  distanceKm: number;
  durationMin: number;
  deltaDistanceKm: number | null;
  isPR: boolean;
}

export type ActivityItem = StrengthActivityItem | CardioActivityItem;

export function getRecentActivity(
  data: Pick<AppData, 'strengthSessions' | 'cardioSessions' | 'exercises' | 'groups'>,
  limit = 5,
  modalities: CardioModality[] = CARDIO_MODALITIES,
): ActivityItem[] {
  const exerciseMap = new Map(data.exercises.map((exercise) => [exercise.id, exercise]));
  const groupMap = new Map(data.groups.map((group) => [group.id, group]));
  const modalityMap = new Map(modalities.map((modality) => [modality.id, modality]));
  const prInfo = getStrengthPRInfo(data.strengthSessions);
  const cardioPRInfo = getCardioPRInfo(data.cardioSessions);

  const items: ActivityItem[] = [];

  for (const session of data.strengthSessions) {
    const exercise = exerciseMap.get(session.exerciseId);
    if (!exercise) continue;
    const metrics = getSessionMetrics(session);
    const info = prInfo[session.id];
    items.push({
      kind: 'strength',
      id: session.id,
      date: session.date,
      createdAt: session.createdAt,
      session,
      exercise,
      group: groupMap.get(exercise.groupId),
      topWeight: metrics.topWeight,
      volume: metrics.volume,
      setCount: session.sets.length,
      deltaWeight: info?.previousTopWeight !== null && info?.previousTopWeight !== undefined
        ? metrics.topWeight - info.previousTopWeight
        : null,
      isPR: info?.isPR ?? false,
    });
  }

  for (const session of data.cardioSessions) {
    const modality = modalityMap.get(session.modalityId) ?? {
      id: session.modalityId,
      name: session.modalityId,
      description: '',
      icon: 'heart-pulse',
      color: '#FF8A5B',
      order: 999,
    };
    const info = cardioPRInfo[session.id];
    items.push({
      kind: 'cardio',
      id: session.id,
      date: session.date,
      createdAt: session.createdAt,
      session,
      modality,
      distanceKm: session.distanceKm,
      durationMin: session.durationMin,
      deltaDistanceKm: info?.previousDistanceKm !== null && info?.previousDistanceKm !== undefined
        ? session.distanceKm - info.previousDistanceKm
        : null,
      isPR: info?.isPR ?? false,
    });
  }

  items.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    if (a.createdAt !== b.createdAt) return b.createdAt.localeCompare(a.createdAt);
    return b.id.localeCompare(a.id);
  });

  return items.slice(0, limit);
}

/* -------------------------------------------------------------------------- */
/*                        Listas para a tela Evolução                         */
/* -------------------------------------------------------------------------- */

export interface ExerciseProgressItem {
  exercise: Exercise;
  group?: MuscleGroup;
  stats: ExerciseStats;
}

export function getExerciseProgressList(
  data: Pick<AppData, 'exercises' | 'groups' | 'strengthSessions'>,
): ExerciseProgressItem[] {
  const groupMap = new Map(data.groups.map((group) => [group.id, group]));
  return data.exercises
    .map((exercise) => ({
      exercise,
      group: groupMap.get(exercise.groupId),
      stats: getExerciseStats(data.strengthSessions, exercise.id),
    }))
    .filter((item) => item.stats.totalSessions > 0)
    .sort((a, b) => {
      const aDate = a.stats.lastSession?.date ?? '';
      const bDate = b.stats.lastSession?.date ?? '';
      if (aDate !== bDate) return bDate.localeCompare(aDate);
      const aCreated = a.stats.lastSession?.createdAt ?? '';
      const bCreated = b.stats.lastSession?.createdAt ?? '';
      return bCreated.localeCompare(aCreated);
    });
}

export interface PersonalRecordItem {
  exercise: Exercise;
  group?: MuscleGroup;
  weightKg: number;
  date: string;
  sessionId: string;
  estimated1RM: number;
}

export function getPersonalRecords(
  data: Pick<AppData, 'exercises' | 'groups' | 'strengthSessions'>,
): PersonalRecordItem[] {
  const groupMap = new Map(data.groups.map((group) => [group.id, group]));
  const records: PersonalRecordItem[] = [];
  for (const exercise of data.exercises) {
    const stats = getExerciseStats(data.strengthSessions, exercise.id);
    if (!stats.bestWeightDate || !stats.bestWeightSessionId || stats.bestWeight <= 0) continue;
    records.push({
      exercise,
      group: groupMap.get(exercise.groupId),
      weightKg: stats.bestWeight,
      date: stats.bestWeightDate,
      sessionId: stats.bestWeightSessionId,
      estimated1RM: stats.best1RM,
    });
  }
  return records.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.weightKg - a.weightKg;
  });
}

/* -------------------------------------------------------------------------- */
/*                              Totais gerais                                 */
/* -------------------------------------------------------------------------- */

export interface AllTimeSummary {
  strengthVolume: number;
  strengthSessions: number;
  strengthSets: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  cardioSessions: number;
  activeDays: number;
}

export function getAllTimeSummary(data: AnalyticsData): AllTimeSummary {
  const active = new Set<string>();
  let strengthVolume = 0;
  let strengthSets = 0;
  for (const session of data.strengthSessions) {
    strengthVolume += getVolume(session.sets);
    strengthSets += session.sets.length;
    active.add(session.date);
  }
  let cardioMinutes = 0;
  let cardioDistanceKm = 0;
  for (const session of data.cardioSessions) {
    cardioMinutes += session.durationMin;
    cardioDistanceKm += session.distanceKm;
    active.add(session.date);
  }
  return {
    strengthVolume,
    strengthSessions: data.strengthSessions.length,
    strengthSets,
    cardioMinutes,
    cardioDistanceKm,
    cardioSessions: data.cardioSessions.length,
    activeDays: active.size,
  };
}

/** Atalho para a tela de configurações: monta um resumo do perfil. */
export function describeProfile(profile: Profile): string {
  return profile.name.trim() || 'Atleta';
}
