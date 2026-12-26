import { addDaysKey, parseDateKey, startOfWeekKey, todayKey } from '@/domain/dates';
import {
  APP_DATA_VERSION,
  type AppData,
  type CardioSession,
  type Profile,
  type StrengthSession,
  type WorkoutSet,
} from '@/domain/types';
import { DEFAULT_EXERCISES, DEFAULT_GROUPS } from './catalog';

/**
 * Dados de demonstração: 6 semanas de treinos com progressão de carga,
 * geradas relativas à data atual para que os gráficos já façam sentido
 * no primeiro contato com o app. O usuário pode limpar tudo em Configurações.
 */

export const DEFAULT_PROFILE: Profile = { name: 'Atleta', weeklyGoal: 5 };

const WEEKS_OF_HISTORY = 6;

interface StrengthSeedConfig {
  exerciseId: string;
  /** 0 = segunda ... 5 = sábado */
  weekday: number;
  time: [hour: number, minute: number];
  baseWeight: number;
  step: number;
  baseReps: number;
  sets: number;
}

const STRENGTH_PLAN: StrengthSeedConfig[] = [
  // Segunda — Peito
  { exerciseId: 'supino-reto-barra', weekday: 0, time: [18, 10], baseWeight: 30, step: 2.5, baseReps: 10, sets: 3 },
  { exerciseId: 'supino-inclinado-halteres', weekday: 0, time: [18, 28], baseWeight: 16, step: 2, baseReps: 10, sets: 3 },
  { exerciseId: 'crucifixo-maquina', weekday: 0, time: [18, 45], baseWeight: 25, step: 2.5, baseReps: 12, sets: 3 },

  // Terça — Costas e Bíceps
  { exerciseId: 'puxada-frontal', weekday: 1, time: [18, 15], baseWeight: 35, step: 2.5, baseReps: 10, sets: 3 },
  { exerciseId: 'remada-curvada-barra', weekday: 1, time: [18, 32], baseWeight: 30, step: 2.5, baseReps: 10, sets: 3 },
  { exerciseId: 'rosca-direta-barra', weekday: 1, time: [18, 50], baseWeight: 18, step: 1, baseReps: 10, sets: 3 },

  // Quarta — Pernas e Glúteos
  { exerciseId: 'agachamento-livre', weekday: 2, time: [18, 10], baseWeight: 40, step: 5, baseReps: 8, sets: 3 },
  { exerciseId: 'leg-press', weekday: 2, time: [18, 30], baseWeight: 100, step: 10, baseReps: 12, sets: 3 },
  { exerciseId: 'cadeira-extensora', weekday: 2, time: [18, 48], baseWeight: 35, step: 2.5, baseReps: 12, sets: 3 },
  { exerciseId: 'hip-thrust', weekday: 2, time: [19, 5], baseWeight: 50, step: 5, baseReps: 10, sets: 3 },

  // Quinta — Ombros e Tríceps
  { exerciseId: 'desenvolvimento-halteres', weekday: 3, time: [18, 12], baseWeight: 12, step: 2, baseReps: 10, sets: 3 },
  { exerciseId: 'elevacao-lateral', weekday: 3, time: [18, 30], baseWeight: 6, step: 1, baseReps: 12, sets: 3 },
  { exerciseId: 'triceps-corda', weekday: 3, time: [18, 48], baseWeight: 20, step: 2.5, baseReps: 12, sets: 3 },

  // Sexta — Bíceps e Abdômen
  { exerciseId: 'rosca-alternada', weekday: 4, time: [18, 20], baseWeight: 12, step: 1, baseReps: 10, sets: 3 },
  { exerciseId: 'abdominal-polia', weekday: 4, time: [18, 42], baseWeight: 20, step: 2.5, baseReps: 15, sets: 3 },
];

interface CardioSeedConfig {
  modalityId: string;
  weekday: number;
  time: [hour: number, minute: number];
  baseDuration: number;
  durationStep: number;
  baseSpeed: number;
  speedStep: number;
  caloriesPerMin: number;
}

const CARDIO_PLAN: CardioSeedConfig[] = [
  { modalityId: 'esteira', weekday: 0, time: [19, 5], baseDuration: 25, durationStep: 2, baseSpeed: 7.2, speedStep: 0.25, caloriesPerMin: 9.5 },
  { modalityId: 'bicicleta', weekday: 1, time: [19, 10], baseDuration: 30, durationStep: 3, baseSpeed: 20, speedStep: 0.7, caloriesPerMin: 8 },
  { modalityId: 'eliptico', weekday: 3, time: [19, 0], baseDuration: 20, durationStep: 2, baseSpeed: 6.3, speedStep: 0.25, caloriesPerMin: 7.5 },
  { modalityId: 'remo', weekday: 5, time: [9, 30], baseDuration: 15, durationStep: 2, baseSpeed: 8, speedStep: 0.3, caloriesPerMin: 9 },
];

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isoAt(dateKey: string, hour: number, minute: number): string {
  const date = parseDateKey(dateKey);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

export function createDemoData(now: Date = new Date(), profile: Profile = DEFAULT_PROFILE): AppData {
  const today = todayKey(now);
  const currentWeekStart = startOfWeekKey(today);
  const strengthSessions: StrengthSession[] = [];
  const cardioSessions: CardioSession[] = [];

  for (let weeksAgo = WEEKS_OF_HISTORY - 1; weeksAgo >= 0; weeksAgo -= 1) {
    const weekStart = addDaysKey(currentWeekStart, -7 * weeksAgo);
    const progressWeek = WEEKS_OF_HISTORY - 1 - weeksAgo; // 0 = mais antiga, 5 = atual

    for (const config of STRENGTH_PLAN) {
      const dateKey = addDaysKey(weekStart, config.weekday);
      if (dateKey > today) continue;

      const topWeight = round2(config.baseWeight + config.step * progressWeek);
      const sets: WorkoutSet[] = Array.from({ length: config.sets }, (_, index) => ({
        weightKg: topWeight,
        reps: Math.max(4, config.baseReps - index),
      }));

      strengthSessions.push({
        id: `seed-strength-${config.exerciseId}-${dateKey}`,
        exerciseId: config.exerciseId,
        date: dateKey,
        sets,
        createdAt: isoAt(dateKey, config.time[0], config.time[1]),
      });
    }

    for (const config of CARDIO_PLAN) {
      const dateKey = addDaysKey(weekStart, config.weekday);
      if (dateKey > today) continue;

      const durationMin = config.baseDuration + config.durationStep * progressWeek;
      const speed = config.baseSpeed + config.speedStep * progressWeek;
      const distanceKm = Math.max(0.1, round2((durationMin / 60) * speed));

      cardioSessions.push({
        id: `seed-cardio-${config.modalityId}-${dateKey}`,
        modalityId: config.modalityId,
        date: dateKey,
        durationMin,
        distanceKm,
        calories: Math.round(durationMin * config.caloriesPerMin),
        createdAt: isoAt(dateKey, config.time[0], config.time[1]),
      });
    }
  }

  return {
    version: APP_DATA_VERSION,
    profile: { ...profile },
    groups: DEFAULT_GROUPS.map((group) => ({ ...group })),
    exercises: DEFAULT_EXERCISES.map((exercise) => ({ ...exercise })),
    strengthSessions,
    cardioSessions,
    isDemo: true,
  };
}
