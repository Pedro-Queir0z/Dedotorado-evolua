/**
 * Modelo de dados do Evolua.
 *
 * Tudo é serializável em JSON e versionado para permitir migrações futuras
 * sem perder o histórico do usuário.
 */

export interface MuscleGroup {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

import type { WeeklyPlan } from './plan';

export interface Exercise {
  id: string;
  groupId: string;
  name: string;
  equipment: string;
  isCustom: boolean;
  createdAt: string;
  updatedAt?: string;
  /** Padrão de movimento para a animação ilustrativa. */
  animationKind?: string;
}

export interface WorkoutSet {
  weightKg: number;
  reps: number;
}

export interface StrengthSession {
  id: string;
  exerciseId: string;
  /** Data local no formato YYYY-MM-DD. */
  date: string;
  sets: WorkoutSet[];
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CardioModality {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

export interface CardioSession {
  id: string;
  modalityId: string;
  /** Data local no formato YYYY-MM-DD. */
  date: string;
  durationMin: number;
  distanceKm: number;
  calories?: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Profile {
  name: string;
  weeklyGoal: number;
  updatedAt?: string;
}

export interface AppData {
  version: number;
  profile: Profile;
  groups: MuscleGroup[];
  exercises: Exercise[];
  strengthSessions: StrengthSession[];
  cardioSessions: CardioSession[];
  isDemo: boolean;
  weeklyPlan?: WeeklyPlan;
}

export interface ExerciseInput {
  name: string;
  groupId: string;
  equipment: string;
  animationKind?: string;
}

export interface StrengthSessionInput {
  exerciseId: string;
  date: string;
  sets: WorkoutSet[];
  notes?: string;
}

export interface CardioSessionInput {
  modalityId: string;
  date: string;
  durationMin: number;
  distanceKm: number;
  calories?: number;
  notes?: string;
}

export const APP_DATA_VERSION = 1;
