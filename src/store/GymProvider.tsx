import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { createDemoData } from '@/data/seed';
import { makeId } from '@/domain/ids';
import { createDefaultPlan, type WeeklyPlan } from '@/domain/plan';
import { getTopWeight } from '@/domain/metrics';
import type {
  AppData,
  CardioSession,
  CardioSessionInput,
  Exercise,
  ExerciseInput,
  Profile,
  StrengthSession,
  StrengthSessionInput,
  WorkoutSet,
} from '@/domain/types';
import { loadAppData, saveAppData, STORAGE_KEY } from './storage';

export interface SaveStrengthResult {
  session: StrengthSession;
  isPR: boolean;
  newPRWeight: number | null;
}

export interface SaveCardioResult {
  session: CardioSession;
  isPR: boolean;
  newPRDistanceKm: number | null;
}

interface GymContextValue {
  data: AppData;
  hydrated: boolean;
  /** Incrementa a cada alteração feita pelo usuário (usado pelo motor de sincronização). */
  changeToken: number;
  /** Aplica dados vindos da nuvem sem disparar um novo ciclo de envio. */
  applyRemoteData: (next: AppData) => void;
  addExercise: (input: ExerciseInput) => Exercise;
  updateExercise: (id: string, input: ExerciseInput) => void;
  deleteExercise: (id: string) => void;
  saveStrengthSession: (input: StrengthSessionInput, existingId?: string) => SaveStrengthResult;
  deleteStrengthSession: (id: string) => void;
  saveCardioSession: (input: CardioSessionInput, existingId?: string) => SaveCardioResult;
  deleteCardioSession: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  clearHistory: () => void;
  restoreDemo: () => void;
  /** Atualiza a divisão semanal de treinos. */
  updateWeeklyPlan: (updater: (plan: WeeklyPlan) => WeeklyPlan) => void;
}

const GymContext = createContext<GymContextValue | null>(null);

function cleanText(value: string | undefined, maxLength = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : undefined;
}

function cleanSets(sets: WorkoutSet[]): WorkoutSet[] {
  return sets
    .filter((set) => Number.isFinite(set.weightKg) && Number.isFinite(set.reps) && set.weightKg >= 0 && set.reps >= 1)
    .map((set) => ({
      weightKg: Math.round(set.weightKg * 100) / 100,
      reps: Math.round(set.reps),
    }));
}

export interface GymProviderProps {
  children: ReactNode;
  /** Chave do AsyncStorage; muda conforme o usuário autenticado. */
  storageKey?: string;
}

export function GymProvider({ children, storageKey = STORAGE_KEY }: GymProviderProps) {
  const [data, setData] = useState<AppData>(() => ({
    ...createDemoData(),
    weeklyPlan: createDefaultPlan(),
  }));
  const [hydrated, setHydrated] = useState(false);
  const [changeToken, setChangeToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await loadAppData(storageKey);
      if (cancelled) return;
      if (stored) setData(stored);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    void saveAppData(data, storageKey);
  }, [data, hydrated, storageKey]);

  /** Aplica alteração local e avisa o motor de sincronização. */
  const commit = useCallback((updater: (prev: AppData) => AppData) => {
    setData(updater);
    setChangeToken((token) => token + 1);
  }, []);

  const applyRemoteData = useCallback((next: AppData) => {
    setData(next);
  }, []);

  const addExercise = useCallback((input: ExerciseInput): Exercise => {
    const now = new Date().toISOString();
    const exercise: Exercise = {
      id: makeId('ex'),
      groupId: input.groupId,
      name: input.name.trim().slice(0, 60),
      equipment: input.equipment.trim().slice(0, 30) || 'Livre',
      isCustom: true,
      createdAt: now,
      updatedAt: now,
      animationKind: input.animationKind,
    };
    commit((prev) => ({ ...prev, exercises: [...prev.exercises, exercise] }));
    return exercise;
  }, [commit]);

  const updateExercise = useCallback((id: string, input: ExerciseInput): void => {
    const now = new Date().toISOString();
    commit((prev) => ({
      ...prev,
      exercises: prev.exercises.map((exercise) =>
        exercise.id === id
          ? {
              ...exercise,
              groupId: input.groupId,
              name: input.name.trim().slice(0, 60),
              equipment: input.equipment.trim().slice(0, 30) || 'Livre',
              animationKind: input.animationKind,
              updatedAt: now,
            }
          : exercise,
      ),
    }));
  }, [commit]);

  const deleteExercise = useCallback((id: string): void => {
    commit((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((exercise) => exercise.id !== id),
      strengthSessions: prev.strengthSessions.filter((session) => session.exerciseId !== id),
    }));
  }, [commit]);

  const saveStrengthSession = useCallback(
    (input: StrengthSessionInput, existingId?: string): SaveStrengthResult => {
      const sets = cleanSets(input.sets);
      const notes = cleanText(input.notes);
      const nowIso = new Date().toISOString();

      if (existingId) {
        const existing = data.strengthSessions.find((session) => session.id === existingId);
        const updated: StrengthSession = {
          id: existingId,
          exerciseId: input.exerciseId,
          date: input.date,
          sets,
          notes,
          createdAt: existing?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };
        commit((prev) => ({
          ...prev,
          strengthSessions: prev.strengthSessions.map((session) => (session.id === existingId ? updated : session)),
        }));
        return { session: updated, isPR: false, newPRWeight: null };
      }

      const previousBest = data.strengthSessions
        .filter((session) => session.exerciseId === input.exerciseId)
        .reduce((best, session) => Math.max(best, getTopWeight(session.sets)), 0);
      const top = getTopWeight(sets);
      const isPR = previousBest > 0 && top > previousBest;
      const session: StrengthSession = {
        id: makeId('strength'),
        exerciseId: input.exerciseId,
        date: input.date,
        sets,
        notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      commit((prev) => ({ ...prev, strengthSessions: [...prev.strengthSessions, session] }));
      return { session, isPR, newPRWeight: isPR ? top : null };
    },
    [data.strengthSessions, commit],
  );

  const deleteStrengthSession = useCallback((id: string): void => {
    commit((prev) => ({
      ...prev,
      strengthSessions: prev.strengthSessions.filter((session) => session.id !== id),
    }));
  }, [commit]);

  const saveCardioSession = useCallback(
    (input: CardioSessionInput, existingId?: string): SaveCardioResult => {
      const durationMin = Math.max(1, Math.round(input.durationMin));
      const distanceKm = Math.max(0, Math.round(input.distanceKm * 100) / 100);
      const calories = input.calories && input.calories > 0 ? Math.round(input.calories) : undefined;
      const notes = cleanText(input.notes);
      const nowIso = new Date().toISOString();

      if (existingId) {
        const existing = data.cardioSessions.find((session) => session.id === existingId);
        const updated: CardioSession = {
          id: existingId,
          modalityId: input.modalityId,
          date: input.date,
          durationMin,
          distanceKm,
          calories,
          notes,
          createdAt: existing?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };
        commit((prev) => ({
          ...prev,
          cardioSessions: prev.cardioSessions.map((session) => (session.id === existingId ? updated : session)),
        }));
        return { session: updated, isPR: false, newPRDistanceKm: null };
      }

      const previousBest = data.cardioSessions
        .filter((session) => session.modalityId === input.modalityId)
        .reduce((best, session) => Math.max(best, session.distanceKm), 0);
      const isPR = previousBest > 0 && distanceKm > previousBest;
      const session: CardioSession = {
        id: makeId('cardio'),
        modalityId: input.modalityId,
        date: input.date,
        durationMin,
        distanceKm,
        calories,
        notes,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      commit((prev) => ({ ...prev, cardioSessions: [...prev.cardioSessions, session] }));
      return { session, isPR, newPRDistanceKm: isPR ? distanceKm : null };
    },
    [data.cardioSessions, commit],
  );

  const deleteCardioSession = useCallback((id: string): void => {
    commit((prev) => ({
      ...prev,
      cardioSessions: prev.cardioSessions.filter((session) => session.id !== id),
    }));
  }, [commit]);

  const updateProfile = useCallback((patch: Partial<Profile>): void => {
    const now = new Date().toISOString();
    commit((prev) => {
      const nextName =
        patch.name !== undefined
          ? patch.name.trim().slice(0, 30) || prev.profile.name
          : prev.profile.name;
      const nextGoal =
        patch.weeklyGoal !== undefined
          ? Math.min(7, Math.max(1, Math.round(patch.weeklyGoal)))
          : prev.profile.weeklyGoal;
      return { ...prev, profile: { name: nextName, weeklyGoal: nextGoal, updatedAt: now } };
    });
  }, [commit]);

  const clearHistory = useCallback((): void => {
    commit((prev) => ({
      ...prev,
      strengthSessions: [],
      cardioSessions: [],
      isDemo: false,
      profile: { ...prev.profile, updatedAt: new Date().toISOString() },
    }));
  }, [commit]);

  const restoreDemo = useCallback((): void => {
    commit((prev) => ({
      ...createDemoData(new Date(), prev.profile),
      profile: { ...prev.profile, updatedAt: new Date().toISOString() },
    }));
  }, [commit]);

  const updateWeeklyPlan = useCallback(
    (updater: (plan: WeeklyPlan) => WeeklyPlan): void => {
      commit((prev) => {
        const current = prev.weeklyPlan ?? createDefaultPlan();
        const next = updater(current);
        return { ...prev, weeklyPlan: { ...next, updatedAt: new Date().toISOString() } };
      });
    },
    [commit],
  );

  const value = useMemo<GymContextValue>(
    () => ({
      data,
      hydrated,
      changeToken,
      applyRemoteData,
      addExercise,
      updateExercise,
      deleteExercise,
      saveStrengthSession,
      deleteStrengthSession,
      saveCardioSession,
      deleteCardioSession,
      updateProfile,
      clearHistory,
      restoreDemo,
      updateWeeklyPlan,
    }),
    [
      data,
      hydrated,
      changeToken,
      applyRemoteData,
      addExercise,
      updateExercise,
      deleteExercise,
      saveStrengthSession,
      deleteStrengthSession,
      saveCardioSession,
      deleteCardioSession,
      updateProfile,
      clearHistory,
      restoreDemo,
      updateWeeklyPlan,
    ],
  );

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}

export function useGym(): GymContextValue {
  const context = useContext(GymContext);
  if (!context) throw new Error('useGym precisa estar dentro de <GymProvider>.');
  return context;
}
