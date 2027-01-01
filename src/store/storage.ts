import AsyncStorage from '@react-native-async-storage/async-storage';

import { CARDIO_MODALITIES, DEFAULT_EXERCISES, DEFAULT_GROUPS } from '@/data/catalog';
import { DEFAULT_PROFILE } from '@/data/seed';
import { isValidDateKey } from '@/domain/dates';
import { normalizeWeeklyPlan } from '@/domain/plan';
import {
  APP_DATA_VERSION,
  type AppData,
  type CardioSession,
  type Exercise,
  type MuscleGroup,
  type Profile,
  type StrengthSession,
  type WorkoutSet,
} from '@/domain/types';

export const STORAGE_KEY = '@evolua/app-data/v1';

/** Chaves isoladas por usuário quando a conta online está ativa. */
export function userDataKey(userId: string): string {
  return `@evolua/app-data/u/${userId}/v1`;
}

export function userSyncKey(userId: string): string {
  return `@evolua/sync/u/${userId}/v1`;
}

/** Marca que o usuário escolheu manualmente um nome de exibição próprio. */
export function profileNameCustomizedKey(userId: string): string {
  return `@evolua/profile-custom/u/${userId}/v1`;
}

/** Estado base vazio, usado antes de baixar os dados de uma conta nova. */
export function emptyAppData(): AppData {
  return {
    version: APP_DATA_VERSION,
    profile: { name: DEFAULT_PROFILE.name, weeklyGoal: DEFAULT_PROFILE.weeklyGoal },
    groups: DEFAULT_GROUPS.map((group) => ({ ...group })),
    exercises: DEFAULT_EXERCISES.map((exercise) => ({ ...exercise })),
    strengthSessions: [],
    cardioSessions: [],
    isDemo: false,
  };
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function cleanNotes(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 500) : undefined;
}

function normalizeSets(raw: unknown): WorkoutSet[] {
  if (!Array.isArray(raw)) return [];
  const sets: WorkoutSet[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const weightKg = asNumber(candidate.weightKg, -1);
    const reps = Math.round(asNumber(candidate.reps, -1));
    if (weightKg < 0 || !Number.isFinite(weightKg) || reps < 1) continue;
    sets.push({ weightKg: Math.round(weightKg * 100) / 100, reps });
  }
  return sets;
}

function normalizeGroups(raw: unknown): MuscleGroup[] {
  if (!Array.isArray(raw)) return DEFAULT_GROUPS.map((group) => ({ ...group }));
  const groups: MuscleGroup[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const id = asString(candidate.id);
    const name = asString(candidate.name);
    if (!id || !name) continue;
    const fallback = DEFAULT_GROUPS.find((group) => group.id === id);
    groups.push({
      id,
      name,
      description: asString(candidate.description, fallback?.description ?? ''),
      icon: asString(candidate.icon, fallback?.icon ?? 'dumbbell'),
      color: asString(candidate.color, fallback?.color ?? '#D4F56A'),
      order: asNumber(candidate.order, fallback?.order ?? groups.length + 1),
    });
  }
  if (groups.length === 0) return DEFAULT_GROUPS.map((group) => ({ ...group }));
  return groups.sort((a, b) => a.order - b.order);
}

function normalizeExercises(raw: unknown, groups: MuscleGroup[]): Exercise[] {
  if (!Array.isArray(raw)) return DEFAULT_EXERCISES.map((exercise) => ({ ...exercise }));
  const groupIds = new Set(groups.map((group) => group.id));
  const fallbackGroup = groups[0]?.id ?? 'peito';
  const exercises: Exercise[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const id = asString(candidate.id);
    const name = asString(candidate.name);
    if (!id || !name) continue;
    const groupId = asString(candidate.groupId, fallbackGroup);
    exercises.push({
      id,
      groupId: groupIds.has(groupId) ? groupId : fallbackGroup,
      name,
      equipment: asString(candidate.equipment, 'Livre') || 'Livre',
      isCustom: candidate.isCustom === true,
      createdAt: asString(candidate.createdAt, new Date().toISOString()),
      updatedAt: asString(candidate.updatedAt) || undefined,
      animationKind: asString(candidate.animationKind) || undefined,
    });
  }
  return exercises;
}

function normalizeStrengthSessions(raw: unknown, exerciseIds: Set<string>): StrengthSession[] {
  if (!Array.isArray(raw)) return [];
  const sessions: StrengthSession[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const id = asString(candidate.id);
    const exerciseId = asString(candidate.exerciseId);
    const date = asString(candidate.date);
    if (!id || !exerciseId || !exerciseIds.has(exerciseId) || !isValidDateKey(date)) continue;
    const sets = normalizeSets(candidate.sets);
    if (sets.length === 0) continue;
    sessions.push({
      id,
      exerciseId,
      date,
      sets,
      notes: cleanNotes(candidate.notes),
      createdAt: asString(candidate.createdAt, new Date().toISOString()),
      updatedAt: asString(candidate.updatedAt) || undefined,
    });
  }
  return sessions;
}

function normalizeCardioSessions(raw: unknown): CardioSession[] {
  if (!Array.isArray(raw)) return [];
  const knownModalities = new Set(CARDIO_MODALITIES.map((modality) => modality.id));
  const sessions: CardioSession[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const id = asString(candidate.id);
    const modalityId = asString(candidate.modalityId);
    const date = asString(candidate.date);
    const durationMin = Math.round(asNumber(candidate.durationMin, 0));
    const distanceKm = Math.round(asNumber(candidate.distanceKm, -1) * 100) / 100;
    if (!id || !modalityId || !knownModalities.has(modalityId) || !isValidDateKey(date)) continue;
    if (durationMin <= 0 || distanceKm < 0) continue;
    const caloriesRaw = candidate.calories;
    const calories = typeof caloriesRaw === 'number' && Number.isFinite(caloriesRaw) && caloriesRaw > 0 ? Math.round(caloriesRaw) : undefined;
    sessions.push({
      id,
      modalityId,
      date,
      durationMin,
      distanceKm,
      calories,
      notes: cleanNotes(candidate.notes),
      createdAt: asString(candidate.createdAt, new Date().toISOString()),
      updatedAt: asString(candidate.updatedAt) || undefined,
    });
  }
  return sessions;
}

/** Valida e completa dados carregados do armazenamento local. */
export function normalizeAppData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (!Array.isArray(candidate.groups) || !Array.isArray(candidate.exercises)) return null;
  if (!Array.isArray(candidate.strengthSessions) && !Array.isArray(candidate.cardioSessions)) return null;

  const groups = normalizeGroups(candidate.groups);
  const exercises = normalizeExercises(candidate.exercises, groups);
  const exerciseIds = new Set(exercises.map((exercise) => exercise.id));
  const rawProfile = candidate.profile && typeof candidate.profile === 'object' ? (candidate.profile as Record<string, unknown>) : {};
  const rawGoal = Math.round(asNumber(rawProfile.weeklyGoal, DEFAULT_PROFILE.weeklyGoal));
  const rawUpdatedAt = asString(rawProfile.updatedAt);
  const profile: Profile = {
    name: asString(rawProfile.name, DEFAULT_PROFILE.name).trim().slice(0, 30) || DEFAULT_PROFILE.name,
    weeklyGoal: Math.min(7, Math.max(1, rawGoal || DEFAULT_PROFILE.weeklyGoal)),
  };
  if (rawUpdatedAt) profile.updatedAt = rawUpdatedAt;

  return {
    version: APP_DATA_VERSION,
    profile,
    groups,
    exercises,
    strengthSessions: normalizeStrengthSessions(candidate.strengthSessions, exerciseIds),
    cardioSessions: normalizeCardioSessions(candidate.cardioSessions),
    isDemo: candidate.isDemo === true,
    weeklyPlan: candidate.weeklyPlan === undefined ? undefined : normalizeWeeklyPlan(candidate.weeklyPlan),
  };
}

export async function loadAppData(key: string = STORAGE_KEY): Promise<AppData | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return normalizeAppData(JSON.parse(raw));
  } catch (error) {
    console.warn('[Evolua] Não foi possível carregar os dados locais.', error);
    return null;
  }
}

export async function saveAppData(data: AppData, key: string = STORAGE_KEY): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.warn('[Evolua] Não foi possível salvar os dados locais.', error);
  }
}

export async function removeAppData(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Ignora falha de remoção.
  }
}
