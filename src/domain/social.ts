import { addDaysKey, endOfWeekKey, startOfWeekKey, todayKey } from './dates';
import { summarizePeriod, type PeriodSummary } from './metrics';
import type { AppData } from './types';

export type RankingPeriod = 'day' | 'week' | 'month' | 'year';

export interface PeriodStats {
  points: number;
  volumeKg: number;
  cardioMinutes: number;
  activeDays: number;
  strengthSessions: number;
  cardioSessions: number;
}

export interface StreakInfo {
  /** Dias consecutivos terminando hoje (ou ontem, se ainda não treinou hoje). */
  current: number;
  longest: number;
  trainedToday: boolean;
}

export interface UserStatsRow {
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_color: string;
  day_points: number;
  week_points: number;
  month_points: number;
  year_points: number;
  day_volume_kg: number;
  week_volume_kg: number;
  month_volume_kg: number;
  year_volume_kg: number;
  day_cardio_min: number;
  week_cardio_min: number;
  month_cardio_min: number;
  year_cardio_min: number;
  day_active_days: number;
  week_active_days: number;
  month_active_days: number;
  year_active_days: number;
  current_streak: number;
  longest_streak: number;
  last_trained_date: string | null;
  updated_at: string;
}

export interface RankEntry {
  userId: string;
  username: string;
  displayName: string;
  avatarColor: string;
  points: number;
  volumeKg: number;
  cardioMinutes: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  lastTrainedDate: string | null;
  position: number;
}

/** Datas locais (YYYY-MM-DD) em que houve musculação ou cardio. */
export function activeDateKeys(data: AppData): string[] {
  const dates = new Set<string>();
  for (const session of data.strengthSessions) dates.add(session.date);
  for (const session of data.cardioSessions) dates.add(session.date);
  return Array.from(dates).sort();
}

/** Foguinho: sequência de dias consecutivos com treino, no estilo Duolingo. */
export function computeStreak(data: AppData, today: string = todayKey()): StreakInfo {
  const keys = activeDateKeys(data);
  const dates = new Set(keys);
  const trainedToday = dates.has(today);

  // Sequência atual pode terminar hoje ou ontem (hoje ainda não acabou).
  let anchor = trainedToday ? today : addDaysKey(today, -1);
  let current = 0;
  if (dates.has(anchor)) {
    while (dates.has(anchor)) {
      current += 1;
      anchor = addDaysKey(anchor, -1);
    }
  }

  // Maior sequência já registrada (considera intervalos entre treinos).
  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of keys) {
    run = previous && addDaysKey(previous, 1) === key ? run + 1 : 1;
    if (run > longest) longest = run;
    previous = key;
  }

  return { current, longest: Math.max(longest, current), trainedToday };
}

export function periodBounds(period: RankingPeriod, today: string = todayKey()): [string, string] {
  switch (period) {
    case 'day':
      return [today, today];
    case 'week':
      return [startOfWeekKey(today), endOfWeekKey(today)];
    case 'month':
      return [`${today.slice(0, 7)}-01`, `${today.slice(0, 7)}-31`];
    case 'year':
      return [`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`];
  }
}

/** Pontos = 20 por dia ativo + 1 a cada 100 kg de volume + 1 por minuto de cardio. */
export function computePoints(summary: Pick<PeriodSummary, 'activeDays' | 'strengthVolume' | 'cardioMinutes'>): number {
  return summary.activeDays * 20 + Math.round(summary.strengthVolume / 100) + summary.cardioMinutes;
}

export function computePeriodStats(
  data: AppData,
  period: RankingPeriod,
  today: string = todayKey(),
): PeriodStats {
  const [start, end] = periodBounds(period, today);
  const summary = summarizePeriod(data, start, end);
  return {
    points: computePoints(summary),
    volumeKg: Math.round(summary.strengthVolume),
    cardioMinutes: Math.round(summary.cardioMinutes),
    activeDays: summary.activeDays,
    strengthSessions: summary.strengthSessions,
    cardioSessions: summary.cardioSessions,
  };
}

export function periodField(period: RankingPeriod, kind: 'points' | 'volume' | 'cardio' | 'days'): string {
  const map = {
    day: { points: 'day_points', volume: 'day_volume_kg', cardio: 'day_cardio_min', days: 'day_active_days' },
    week: { points: 'week_points', volume: 'week_volume_kg', cardio: 'week_cardio_min', days: 'week_active_days' },
    month: { points: 'month_points', volume: 'month_volume_kg', cardio: 'month_cardio_min', days: 'month_active_days' },
    year: { points: 'year_points', volume: 'year_volume_kg', cardio: 'year_cardio_min', days: 'year_active_days' },
  } as const;
  return map[period][kind];
}

/** Constrói a linha agregada para publicar no Neon (somente números + nome público). */
export function buildUserStatsRow(
  userId: string,
  data: AppData,
  profile: { username?: string | null; displayName?: string | null; avatarColor?: string },
  today: string = todayKey(),
): UserStatsRow {
  const day = computePeriodStats(data, 'day', today);
  const week = computePeriodStats(data, 'week', today);
  const month = computePeriodStats(data, 'month', today);
  const year = computePeriodStats(data, 'year', today);
  const streak = computeStreak(data, today);
  const dates = activeDateKeys(data);

  return {
    user_id: userId,
    username: profile.username ?? null,
    display_name: profile.displayName ?? data.profile.name,
    avatar_color: profile.avatarColor ?? '#D4F56A',
    day_points: day.points,
    week_points: week.points,
    month_points: month.points,
    year_points: year.points,
    day_volume_kg: day.volumeKg,
    week_volume_kg: week.volumeKg,
    month_volume_kg: month.volumeKg,
    year_volume_kg: year.volumeKg,
    day_cardio_min: day.cardioMinutes,
    week_cardio_min: week.cardioMinutes,
    month_cardio_min: month.cardioMinutes,
    year_cardio_min: year.cardioMinutes,
    day_active_days: day.activeDays,
    week_active_days: week.activeDays,
    month_active_days: month.activeDays,
    year_active_days: year.activeDays,
    current_streak: streak.current,
    longest_streak: streak.longest,
    last_trained_date: dates.length ? dates[dates.length - 1] : null,
    updated_at: new Date().toISOString(),
  };
}

const AVATAR_COLORS = ['#D4F56A', '#FF8A5B', '#6BB8FF', '#B69CFF', '#4FD1C5', '#FFD166', '#FF8FBF'];

export function avatarColorForId(userId: string): string {
  let hash = 0;
  for (let index = 0; index < userId.length; index++) hash = (hash * 31 + userId.charCodeAt(index)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Converte linhas do Data API em entradas ordenadas do ranking. */
export function buildRanking(rows: unknown[], period: RankingPeriod): RankEntry[] {
  const pField = periodField(period, 'points');
  const vField = periodField(period, 'volume');
  const cField = periodField(period, 'cardio');
  const dField = periodField(period, 'days');

  const entries = rows
    .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object'))
    .map((row) => {
      const userId = text(row.user_id);
      const username = text(row.username) || text(row.display_name) || userId.slice(0, 8);
      return {
        userId,
        username,
        displayName: text(row.display_name) || username,
        avatarColor: text(row.avatar_color) || avatarColorForId(userId),
        points: num(row[pField]),
        volumeKg: num(row[vField]),
        cardioMinutes: num(row[cField]),
        activeDays: num(row[dField]),
        currentStreak: num(row.current_streak),
        longestStreak: num(row.longest_streak),
        lastTrainedDate: text(row.last_trained_date) || null,
        position: 0,
      };
    })
    .filter((entry) => entry.userId.length > 0)
    .sort((a, b) => b.points - a.points || b.activeDays - a.activeDays || a.username.localeCompare(b.username, 'pt-BR'));

  return entries.map((entry, index) => ({ ...entry, position: index + 1 }));
}
