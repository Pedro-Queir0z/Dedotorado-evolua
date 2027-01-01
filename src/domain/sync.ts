/**
 * Regras puras de sincronização offline-first do Evolua.
 *
 * O estado local (AppData) continua sendo a fonte imediata de verdade no
 * aparelho. A sincronização reconcilia registros por id com "last-write-wins"
 * (vence o `updatedAt` mais recente) e usa marcas de exclusão (tombstones)
 * para propagar remoções entre dispositivos.
 */

import { mergeWeeklyPlan, type WeeklyPlan } from './plan';
import type {
  AppData,
  CardioSession,
  Exercise,
  Profile,
  StrengthSession,
  WorkoutSet,
} from './types';

export type TombstoneMap = Record<string, string>;

export interface Tombstones {
  exercises: TombstoneMap;
  strengthSessions: TombstoneMap;
  cardioSessions: TombstoneMap;
}

export interface SyncState {
  /** Maior `server_updated_at` recebido do Data API na última busca. */
  cursor: string | null;
  /** Exclusões locais ainda não confirmadas no servidor. */
  tombstones: Tombstones;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export interface RemoteProfileRow {
  user_id: string;
  name: string;
  weekly_goal: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  server_updated_at: string;
  deleted_at?: string | null;
}

export interface RemoteExerciseRow {
  user_id: string;
  id: string;
  group_id: string;
  name: string;
  equipment: string;
  is_custom: boolean;
  created_at: string;
  updated_at: string;
  animation_kind?: string | null;
  deleted_at?: string | null;
  server_updated_at: string;
}

export interface RemoteStrengthSessionRow {
  user_id: string;
  id: string;
  exercise_id: string;
  session_date: string;
  sets: WorkoutSet[];
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  server_updated_at: string;
}

export interface RemoteCardioSessionRow {
  user_id: string;
  id: string;
  modality_id: string;
  session_date: string;
  duration_min: number;
  distance_km: number | string;
  calories?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  server_updated_at: string;
}

export interface RemoteWeeklyPlanRow {
  user_id: string;
  plan: unknown;
  updated_at: string;
  server_updated_at: string;
}

export interface RemotePull {
  profiles: RemoteProfileRow[];
  exercises: RemoteExerciseRow[];
  strengthSessions: RemoteStrengthSessionRow[];
  cardioSessions: RemoteCardioSessionRow[];
  weeklyPlans: RemoteWeeklyPlanRow[];
}

export interface ParsedRemote {
  profile: RemoteProfileRow | null;
  weeklyPlan: RemoteWeeklyPlanRow | null;
  exercises: Exercise[];
  deletedExercises: TombstoneMap;
  strengthSessions: StrengthSession[];
  deletedStrengthSessions: TombstoneMap;
  cardioSessions: CardioSession[];
  deletedCardioSessions: TombstoneMap;
  maxServerUpdatedAt: string | null;
}

export interface MergeResult {
  data: AppData;
  tombstones: Tombstones;
}

function emptyTombstones(): Tombstones {
  return { exercises: {}, strengthSessions: {}, cardioSessions: {} };
}

export function createSyncState(): SyncState {
  return {
    cursor: null,
    tombstones: emptyTombstones(),
    lastSyncedAt: null,
    lastError: null,
  };
}

export function cloneTombstones(tombstones: Tombstones): Tombstones {
  return {
    exercises: { ...tombstones.exercises },
    strengthSessions: { ...tombstones.strengthSessions },
    cardioSessions: { ...tombstones.cardioSessions },
  };
}

/** Compara timestamps ISO de forma tolerante a fusos e campos ausentes. */
export function stampMs(stamp?: string | null): number {
  if (!stamp) return 0;
  const parsed = Date.parse(stamp);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function entityStamp(entity: { updatedAt?: string; createdAt?: string }): string {
  return entity.updatedAt || entity.createdAt || '';
}

/** Detecta ids removidos entre dois snapshots e registra tombstones. */
export function computeTombstones(
  previous: AppData,
  next: AppData,
  current: Tombstones,
  deletedAt: string,
): Tombstones {
  const result = cloneTombstones(current);

  const track = <T extends { id: string }>(
    prevItems: T[],
    nextItems: T[],
    map: TombstoneMap,
  ) => {
    const nextIds = new Set(nextItems.map((item) => item.id));
    for (const item of prevItems) {
      if (!nextIds.has(item.id)) map[item.id] = deletedAt;
    }
    for (const id of Object.keys(map)) {
      if (nextIds.has(id)) delete map[id];
    }
  };

  track(previous.exercises, next.exercises, result.exercises);
  track(previous.strengthSessions, next.strengthSessions, result.strengthSessions);
  track(previous.cardioSessions, next.cardioSessions, result.cardioSessions);

  return result;
}

/** Converte linhas do Data API (snake_case) para entidades do app (camelCase). */
export function parseRemotePull(pull: RemotePull, ownerId?: string | null): ParsedRemote {
  const ownProfiles = ownerId
    ? pull.profiles.filter((row) => row.user_id === ownerId)
    : pull.profiles;
  const maxServerUpdatedAt = maxStamp([
    ...ownProfiles.map((row) => row.server_updated_at),
    ...pull.exercises.map((row) => row.server_updated_at),
    ...pull.strengthSessions.map((row) => row.server_updated_at),
    ...pull.cardioSessions.map((row) => row.server_updated_at),
    ...pull.weeklyPlans.map((row) => row.server_updated_at),
  ]);

  const profile =
    ownProfiles
      .filter((row) => !row.deleted_at)
      .sort((a, b) => stampMs(b.updated_at) - stampMs(a.updated_at))[0] ?? null;

  const weeklyPlan =
    pull.weeklyPlans
      .slice()
      .sort((a, b) => stampMs(b.updated_at) - stampMs(a.updated_at))[0] ?? null;

  const split = <T>(rows: Array<T & { deleted_at?: string | null }>) => {
    const active: T[] = [];
    const deleted: TombstoneMap = {};
    for (const row of rows) {
      if (row.deleted_at) {
        deleted[(row as unknown as { id: string }).id] = row.deleted_at;
      } else {
        active.push(row);
      }
    }
    return { active, deleted };
  };

  const ex = split(pull.exercises);
  const strength = split(pull.strengthSessions);
  const cardio = split(pull.cardioSessions);

  return {
    profile,
    weeklyPlan,
    exercises: ex.active.map((row) => ({
      id: row.id,
      groupId: row.group_id,
      name: row.name,
      equipment: row.equipment,
      isCustom: row.is_custom === true,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      animationKind: row.animation_kind ?? undefined,
    })),
    deletedExercises: ex.deleted,
    strengthSessions: strength.active.map((row) => ({
      id: row.id,
      exerciseId: row.exercise_id,
      date: row.session_date,
      sets: normalizeRemoteSets(row.sets),
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    deletedStrengthSessions: strength.deleted,
    cardioSessions: cardio.active.map((row) => ({
      id: row.id,
      modalityId: row.modality_id,
      date: row.session_date,
      durationMin: Math.round(Number(row.duration_min)),
      distanceKm: Math.round(Number(row.distance_km) * 100) / 100,
      calories: row.calories != null ? Math.round(Number(row.calories)) : undefined,
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    deletedCardioSessions: cardio.deleted,
    maxServerUpdatedAt,
  };
}

function normalizeRemoteSets(raw: unknown): WorkoutSet[] {
  if (!Array.isArray(raw)) return [];
  const sets: WorkoutSet[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const weightKg = Number(candidate.weightKg);
    const reps = Number(candidate.reps);
    if (!Number.isFinite(weightKg) || weightKg < 0 || !Number.isFinite(reps) || reps < 1) continue;
    sets.push({ weightKg: Math.round(weightKg * 100) / 100, reps: Math.round(reps) });
  }
  return sets;
}

function maxStamp(values: string[]): string | null {
  let best: string | null = null;
  let bestMs = -1;
  for (const value of values) {
    const ms = stampMs(value);
    if (ms > bestMs) {
      bestMs = ms;
      best = value;
    }
  }
  return best;
}

/** Reconcilia uma coleção local com os registros ativos/excluídos vindos do servidor. */
function reconcileCollection<T extends { id: string; updatedAt?: string; createdAt?: string }>(
  local: T[],
  remoteActive: T[],
  remoteDeleted: TombstoneMap,
  localDeleted: TombstoneMap,
): { items: T[]; pendingDeleted: TombstoneMap } {
  const byId = new Map<string, T>(local.map((item) => [item.id, item]));
  const pendingDeleted: TombstoneMap = {};

  // 1. Exclusões locais (ainda não enviadas): só removem se não houver edição local mais nova.
  for (const [id, deletedAt] of Object.entries(localDeleted)) {
    const item = byId.get(id);
    if (!item) continue;
    if (stampMs(entityStamp(item)) <= stampMs(deletedAt)) byId.delete(id);
    else delete localDeleted[id]; // edição local posterior "ressuscita" o registro
  }

  // 2. Exclusões do servidor: vencem se não houver edição local mais nova.
  for (const [id, deletedAt] of Object.entries(remoteDeleted)) {
    const item = byId.get(id);
    if (!item) continue;
    if (stampMs(entityStamp(item)) <= stampMs(deletedAt)) byId.delete(id);
  }

  // 3. Registros ativos do servidor: vence o updatedAt mais recente (empate → servidor).
  //    Tombstones locais pendentes impedem que uma versão antiga do servidor "ressuscite" o registro.
  for (const remote of remoteActive) {
    const localDeletedAt = localDeleted[remote.id];
    if (localDeletedAt && stampMs(entityStamp(remote)) <= stampMs(localDeletedAt)) continue;
    const current = byId.get(remote.id);
    if (!current || stampMs(entityStamp(remote)) >= stampMs(entityStamp(current))) {
      byId.set(remote.id, remote);
      delete localDeleted[remote.id];
    }
  }

  // Tombstones locais que precisam ser enviados (não existem localmente e o servidor ainda não os tem).
  for (const [id, deletedAt] of Object.entries(localDeleted)) {
    if (!byId.has(id) && !remoteDeleted[id]) pendingDeleted[id] = deletedAt;
  }

  return { items: Array.from(byId.values()), pendingDeleted };
}

export function mergeProfile(local: Profile, remote: RemoteProfileRow | null): Profile {
  if (!remote) return local;
  if (stampMs(remote.updated_at) < stampMs(local.updatedAt)) return local;
  return {
    name: remote.name,
    weeklyGoal: remote.weekly_goal,
    updatedAt: remote.updated_at,
  };
}

/** Mescla dados locais com o pull remoto; retorna o novo AppData e tombstones pendentes. */
export function mergeRemoteIntoAppData(
  local: AppData,
  remote: ParsedRemote,
  tombstones: Tombstones,
  nowIso: string,
): MergeResult {
  const exercises = reconcileCollection(
    local.exercises,
    remote.exercises,
    remote.deletedExercises,
    { ...tombstones.exercises },
  );
  const strength = reconcileCollection(
    local.strengthSessions,
    remote.strengthSessions,
    remote.deletedStrengthSessions,
    { ...tombstones.strengthSessions },
  );
  const cardio = reconcileCollection(
    local.cardioSessions,
    remote.cardioSessions,
    remote.deletedCardioSessions,
    { ...tombstones.cardioSessions },
  );

  const profile = mergeProfile(local.profile, remote.profile);
  // Se o servidor já tem um perfil, ele é a referência do estado de demonstração.
  const isDemo = remote.profile && stampMs(remote.profile.updated_at) >= stampMs(local.profile.updatedAt)
    ? remote.profile.is_demo === true
    : local.isDemo;

  // Remove sessões órfãs (exercício excluído) para manter o mesmo comportamento local.
  const validExerciseIds = new Set(exercises.items.map((item) => item.id));
  const strengthSessions = strength.items.filter((session) => validExerciseIds.has(session.exerciseId));

  return {
    data: {
      ...local,
      version: local.version,
      profile,
      isDemo,
      weeklyPlan: mergeWeeklyPlan(local.weeklyPlan, remote.weeklyPlan?.updated_at, remote.weeklyPlan?.plan),
      exercises: exercises.items,
      strengthSessions,
      cardioSessions: cardio.items,
    },
    tombstones: {
      exercises: exercises.pendingDeleted,
      strengthSessions: strength.pendingDeleted,
      cardioSessions: cardio.pendingDeleted,
    },
  };
}

/** Constrói as linhas a enviar por upsert no Data API. */
export function buildUpsertPayloads(
  userId: string,
  data: AppData,
  tombstones: Tombstones,
  nowIso: string,
): {
  profiles: Record<string, unknown>[];
  exercises: Record<string, unknown>[];
  strengthSessions: Record<string, unknown>[];
  cardioSessions: Record<string, unknown>[];
  weeklyPlans: Record<string, unknown>[];
} {
  const stampFor = (entity: { updatedAt?: string; createdAt?: string }) =>
    entity.updatedAt || entity.createdAt || nowIso;

  const profileRow = {
    user_id: userId,
    name: data.profile.name,
    weekly_goal: data.profile.weeklyGoal,
    is_demo: data.isDemo === true,
    created_at: nowIso,
    updated_at: data.profile.updatedAt || nowIso,
  };

  const exerciseRows: Record<string, unknown>[] = data.exercises.map((item) => ({
    user_id: userId,
    id: item.id,
    group_id: item.groupId,
    name: item.name,
    equipment: item.equipment,
    is_custom: item.isCustom === true,
    created_at: item.createdAt || nowIso,
    updated_at: stampFor(item),
    animation_kind: item.animationKind ?? null,
    deleted_at: null,
  }));
  for (const [id, deletedAt] of Object.entries(tombstones.exercises)) {
    exerciseRows.push({
      user_id: userId,
      id,
      group_id: 'peito',
      name: 'Excluído',
      equipment: 'Livre',
      is_custom: false,
      animation_kind: null,
      created_at: deletedAt,
      updated_at: deletedAt,
      deleted_at: deletedAt,
    });
  }

  const strengthRows: Record<string, unknown>[] = data.strengthSessions.map((item) => ({
    user_id: userId,
    id: item.id,
    exercise_id: item.exerciseId,
    session_date: item.date,
    sets: item.sets,
    notes: item.notes ?? null,
    created_at: item.createdAt || nowIso,
    updated_at: stampFor(item),
    deleted_at: null,
  }));
  for (const [id, deletedAt] of Object.entries(tombstones.strengthSessions)) {
    strengthRows.push({
      user_id: userId,
      id,
      exercise_id: '',
      session_date: '2000-01-01',
      sets: [],
      notes: null,
      created_at: deletedAt,
      updated_at: deletedAt,
      deleted_at: deletedAt,
    });
  }

  const cardioRows: Record<string, unknown>[] = data.cardioSessions.map((item) => ({
    user_id: userId,
    id: item.id,
    modality_id: item.modalityId,
    session_date: item.date,
    duration_min: item.durationMin,
    distance_km: item.distanceKm,
    calories: item.calories ?? null,
    notes: item.notes ?? null,
    created_at: item.createdAt || nowIso,
    updated_at: stampFor(item),
    deleted_at: null,
  }));
  for (const [id, deletedAt] of Object.entries(tombstones.cardioSessions)) {
    cardioRows.push({
      user_id: userId,
      id,
      modality_id: 'bicicleta',
      session_date: '2000-01-01',
      duration_min: 1,
      distance_km: 0,
      calories: null,
      notes: null,
      created_at: deletedAt,
      updated_at: deletedAt,
      deleted_at: deletedAt,
    });
  }

  return {
    profiles: [profileRow],
    exercises: exerciseRows,
    strengthSessions: strengthRows,
    cardioSessions: cardioRows,
    weeklyPlans: [
      {
        user_id: userId,
        plan: data.weeklyPlan ?? null,
        updated_at: data.weeklyPlan?.updatedAt || nowIso,
      },
    ],
  };
}
