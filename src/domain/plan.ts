/** Planejamento semanal de treinos (divisão por dia da semana). */

export interface DayPlan {
  /** 1 = segunda ... 7 = domingo. */
  day: number;
  groupIds: string[];
  exerciseIds: string[];
}

export interface WeeklyPlan {
  days: DayPlan[];
  updatedAt?: string;
}

export const WEEKDAYS: Array<{ day: number; label: string; short: string }> = [
  { day: 1, label: 'Segunda', short: 'Seg' },
  { day: 2, label: 'Terça', short: 'Ter' },
  { day: 3, label: 'Quarta', short: 'Qua' },
  { day: 4, label: 'Quinta', short: 'Qui' },
  { day: 5, label: 'Sexta', short: 'Sex' },
  { day: 6, label: 'Sábado', short: 'Sáb' },
  { day: 7, label: 'Domingo', short: 'Dom' },
];

export function createEmptyPlan(): WeeklyPlan {
  return {
    days: WEEKDAYS.map((item) => ({ day: item.day, groupIds: [], exerciseIds: [] })),
  };
}

/** Divisão inicial sugerida (editável livremente pelo usuário). */
export function createDefaultPlan(): WeeklyPlan {
  return {
    days: [
      { day: 1, groupIds: ['peito', 'triceps', 'ombros'], exerciseIds: [] },
      { day: 2, groupIds: ['costas', 'biceps'], exerciseIds: [] },
      { day: 3, groupIds: ['pernas', 'gluteos'], exerciseIds: [] },
      { day: 4, groupIds: ['ombros', 'abdomen'], exerciseIds: [] },
      { day: 5, groupIds: ['peito', 'biceps', 'triceps'], exerciseIds: [] },
      { day: 6, groupIds: [], exerciseIds: [] },
      { day: 7, groupIds: [], exerciseIds: [] },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function getDayPlan(plan: WeeklyPlan | undefined, day: number): DayPlan {
  return (
    plan?.days.find((item) => item.day === day) ?? {
      day,
      groupIds: [],
      exerciseIds: [],
    }
  );
}

export function normalizeWeeklyPlan(raw: unknown): WeeklyPlan {
  const base = createEmptyPlan();
  if (!raw || typeof raw !== 'object') return base;
  const candidate = raw as Record<string, unknown>;
  const rows = Array.isArray(candidate.days) ? candidate.days : [];
  const byDay = new Map<number, DayPlan>();

  for (const item of rows) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const day = Number(row.day);
    if (!Number.isInteger(day) || day < 1 || day > 7) continue;
    byDay.set(day, {
      day,
      groupIds: Array.isArray(row.groupIds)
        ? Array.from(new Set(row.groupIds.filter((value): value is string => typeof value === 'string' && value.length > 0)))
        : [],
      exerciseIds: Array.isArray(row.exerciseIds)
        ? Array.from(new Set(row.exerciseIds.filter((value): value is string => typeof value === 'string' && value.length > 0)))
        : [],
    });
  }

  return {
    days: base.days.map((item) => byDay.get(item.day) ?? item),
    updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : undefined,
  };
}

/** Dia da semana (1..7) a partir de uma chave local YYYY-MM-DD. */
export function weekdayFromDateKey(key: string): number {
  const [year, month, day] = key.split('-').map(Number);
  if (!year || !month || !day) return 1;
  const jsDay = new Date(year, month - 1, day).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

/** Mescla plano local e remoto por updatedAt (vence o mais recente). */
export function mergeWeeklyPlan(
  local: WeeklyPlan | undefined,
  remoteUpdatedAt: string | undefined,
  remotePlan: unknown,
): WeeklyPlan {
  const cleanLocal = normalizeWeeklyPlan(local);
  const cleanRemote = normalizeWeeklyPlan(remotePlan);
  const localMs = Date.parse(cleanLocal.updatedAt || '') || 0;
  const remoteMs = Date.parse(remoteUpdatedAt || '') || 0;
  if (!remoteUpdatedAt || remoteMs < localMs) return cleanLocal;
  return { ...cleanRemote, updatedAt: remoteUpdatedAt };
}
