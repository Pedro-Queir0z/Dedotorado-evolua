import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDemoData } from '../src/data/seed';
import {
  buildUpsertPayloads,
  computeTombstones,
  createSyncState,
  mergeRemoteIntoAppData,
  parseRemotePull,
  type RemotePull,
} from '../src/domain/sync';
import type { AppData, Exercise, StrengthSession } from '../src/domain/types';

const USER = 'user_test_123';

function baseData(): AppData {
  return {
    version: 1,
    profile: { name: 'Atleta', weeklyGoal: 5, updatedAt: '2026-12-20T10:00:00.000Z' },
    groups: createDemoData().groups,
    exercises: [
      {
        id: 'supino-reto-barra',
        groupId: 'peito',
        name: 'Supino reto com barra',
        equipment: 'Barra',
        isCustom: false,
        createdAt: '2025-01-01T12:00:00.000Z',
        updatedAt: '2026-12-20T10:00:00.000Z',
      },
      {
        id: 'ex_custom_1',
        groupId: 'biceps',
        name: 'Rosca na polia',
        equipment: 'Polia',
        isCustom: true,
        createdAt: '2026-12-21T10:00:00.000Z',
        updatedAt: '2026-12-21T10:00:00.000Z',
      },
    ],
    strengthSessions: [
      {
        id: 'strength_1',
        exerciseId: 'supino-reto-barra',
        date: '2026-12-20',
        sets: [{ weightKg: 60, reps: 10 }],
        createdAt: '2026-12-20T10:00:00.000Z',
        updatedAt: '2026-12-20T10:00:00.000Z',
      },
    ],
    cardioSessions: [],
    isDemo: false,
  };
}

function emptyPull(): RemotePull {
  return { profiles: [], exercises: [], strengthSessions: [], cardioSessions: [], weeklyPlans: [] };
}

test('computeTombstones registra exclusões e limpa ao readicionar', () => {
  const prev = baseData();
  const next: AppData = {
    ...prev,
    exercises: prev.exercises.filter((e) => e.id !== 'ex_custom_1'),
    strengthSessions: [],
  };
  const at = '2026-12-22T12:00:00.000Z';
  const result = computeTombstones(prev, next, createSyncState().tombstones, at);

  assert.equal(result.exercises.ex_custom_1, at);
  assert.equal(result.strengthSessions.strength_1, at);
  assert.deepEqual(result.cardioSessions, {});

  const restored = computeTombstones(next, prev, result, '2026-12-23T12:00:00.000Z');
  assert.equal(restored.exercises.ex_custom_1, undefined);
  assert.equal(restored.strengthSessions.strength_1, undefined);
});

test('parseRemotePull separa registros ativos, excluídos e cursor', () => {
  const pull: RemotePull = {
    profiles: [
      {
        user_id: USER,
        name: 'Marina',
        weekly_goal: 4,
        is_demo: false,
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-22T10:00:00.000Z',
        server_updated_at: '2026-12-22T10:00:01.000Z',
      },
    ],
    exercises: [
      {
        user_id: USER,
        id: 'ex_custom_1',
        group_id: 'biceps',
        name: 'Rosca na polia',
        equipment: 'Polia',
        is_custom: true,
        created_at: '2026-12-21T10:00:00.000Z',
        updated_at: '2026-12-21T10:00:00.000Z',
        deleted_at: '2026-12-22T09:00:00.000Z',
        server_updated_at: '2026-12-22T09:00:01.000Z',
      },
      {
        user_id: USER,
        id: 'ex_custom_2',
        group_id: 'costas',
        name: 'Puxada aberta',
        equipment: 'Polia',
        is_custom: true,
        created_at: '2026-12-22T11:00:00.000Z',
        updated_at: '2026-12-22T11:00:00.000Z',
        server_updated_at: '2026-12-22T11:00:01.000Z',
      },
    ],
    strengthSessions: [],
    cardioSessions: [
      {
        user_id: USER,
        id: 'cardio_1',
        modality_id: 'bicicleta',
        session_date: '2026-12-22',
        duration_min: 35,
        distance_km: '12.50',
        calories: 310,
        notes: 'ritmo forte',
        created_at: '2026-12-22T11:00:00.000Z',
        updated_at: '2026-12-22T11:00:00.000Z',
        server_updated_at: '2026-12-22T11:00:02.000Z',
      },
    ],
    weeklyPlans: [],
  };

  const parsed = parseRemotePull(pull);
  assert.equal(parsed.profile?.name, 'Marina');
  assert.equal(parsed.exercises.length, 1);
  assert.equal(parsed.exercises[0].id, 'ex_custom_2');
  assert.equal(parsed.deletedExercises.ex_custom_1, '2026-12-22T09:00:00.000Z');
  assert.equal(parsed.cardioSessions[0].distanceKm, 12.5);
  assert.equal(parsed.cardioSessions[0].durationMin, 35);
  assert.equal(parsed.maxServerUpdatedAt, '2026-12-22T11:00:02.000Z');
});

test('merge vence registro remoto mais recente e propaga exclusões', () => {
  const local = baseData();
  const pull: RemotePull = {
    ...emptyPull(),
    profiles: [
      {
        user_id: USER,
        name: 'Atleta Atualizado',
        weekly_goal: 4,
        is_demo: true,
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-23T10:00:00.000Z',
        server_updated_at: '2026-12-23T10:00:01.000Z',
      },
    ],
    exercises: [
      {
        user_id: USER,
        id: 'supino-reto-barra',
        group_id: 'peito',
        name: 'Supino reto atualizado',
        equipment: 'Barra',
        is_custom: false,
        created_at: '2025-01-01T12:00:00.000Z',
        updated_at: '2026-12-24T10:00:00.000Z',
        server_updated_at: '2026-12-24T10:00:01.000Z',
      },
      {
        user_id: USER,
        id: 'ex_custom_1',
        group_id: 'biceps',
        name: 'Rosca na polia',
        equipment: 'Polia',
        is_custom: true,
        created_at: '2026-12-21T10:00:00.000Z',
        updated_at: '2026-12-21T10:00:00.000Z',
        deleted_at: '2026-12-24T09:00:00.000Z',
        server_updated_at: '2026-12-24T09:00:01.000Z',
      },
    ],
    strengthSessions: [
      {
        user_id: USER,
        id: 'strength_1',
        exercise_id: 'supino-reto-barra',
        session_date: '2026-12-20',
        sets: [{ weightKg: 62.5, reps: 10 }],
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-24T08:00:00.000Z',
        server_updated_at: '2026-12-24T08:00:01.000Z',
      },
      {
        user_id: USER,
        id: 'strength_2',
        exercise_id: 'supino-reto-barra',
        session_date: '2026-12-24',
        sets: [{ weightKg: 65, reps: 8 }],
        created_at: '2026-12-24T09:00:00.000Z',
        updated_at: '2026-12-24T09:00:00.000Z',
        server_updated_at: '2026-12-24T09:00:01.000Z',
      },
    ],
  };

  const merged = mergeRemoteIntoAppData(
    local,
    parseRemotePull(pull),
    createSyncState().tombstones,
    '2026-12-24T12:00:00.000Z',
  );

  assert.equal(merged.data.profile.name, 'Atleta Atualizado');
  assert.equal(merged.data.profile.weeklyGoal, 4);
  assert.equal(merged.data.isDemo, true);
  assert.equal(merged.data.exercises.length, 1);
  assert.equal(merged.data.exercises[0].name, 'Supino reto atualizado');
  assert.equal(merged.data.strengthSessions.length, 2);
  assert.equal(
    merged.data.strengthSessions.find((s) => s.id === 'strength_1')?.sets[0]?.weightKg,
    62.5,
  );
  assert.deepEqual(merged.tombstones, {
    exercises: {},
    strengthSessions: {},
    cardioSessions: {},
  });
});

test('merge preserva edição local mais recente e tombstones locais pendentes', () => {
  const local = baseData();
  const localEdited: AppData = {
    ...local,
    exercises: local.exercises.map((exercise) =>
      exercise.id === 'supino-reto-barra'
        ? {
            ...exercise,
            name: 'Supino inclinado (local)',
            updatedAt: '2026-12-25T10:00:00.000Z',
          }
        : exercise,
    ),
    strengthSessions: [],
  };
  const tombstoneAt = '2026-12-25T09:00:00.000Z';
  const tombstones = computeTombstones(local, localEdited, createSyncState().tombstones, tombstoneAt);

  const pull: RemotePull = {
    ...emptyPull(),
    exercises: [
      {
        user_id: USER,
        id: 'supino-reto-barra',
        group_id: 'peito',
        name: 'Nome antigo do servidor',
        equipment: 'Barra',
        is_custom: false,
        created_at: '2025-01-01T12:00:00.000Z',
        updated_at: '2026-12-20T10:00:00.000Z',
        server_updated_at: '2026-12-25T09:30:00.000Z',
      },
    ],
  };

  const merged = mergeRemoteIntoAppData(
    localEdited,
    parseRemotePull(pull),
    tombstones,
    '2026-12-25T10:30:00.000Z',
  );

  assert.equal(merged.data.exercises.find((e) => e.id === 'supino-reto-barra')?.name, 'Supino inclinado (local)');
  assert.equal(merged.tombstones.strengthSessions.strength_1, tombstoneAt);
});

test('tombstone local não é ressuscitado por registro antigo do servidor', () => {
  const local = baseData();
  const deletedAt = '2026-12-25T10:00:00.000Z';
  const withoutSession: AppData = { ...local, strengthSessions: [] };
  const tombstones = computeTombstones(local, withoutSession, createSyncState().tombstones, deletedAt);

  const staleRemote: RemotePull = {
    ...emptyPull(),
    strengthSessions: [
      {
        user_id: USER,
        id: 'strength_1',
        exercise_id: 'supino-reto-barra',
        session_date: '2026-12-20',
        sets: [{ weightKg: 60, reps: 10 }],
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-20T10:00:00.000Z',
        server_updated_at: '2026-12-25T10:30:00.000Z',
      },
    ],
  };

  const merged = mergeRemoteIntoAppData(
    withoutSession,
    parseRemotePull(staleRemote),
    tombstones,
    '2026-12-25T11:00:00.000Z',
  );
  assert.equal(merged.data.strengthSessions.length, 0);
  assert.equal(merged.tombstones.strengthSessions.strength_1, deletedAt);

  const newerRemote: RemotePull = {
    ...staleRemote,
    strengthSessions: staleRemote.strengthSessions.map((row) => ({
      ...row,
      sets: [{ weightKg: 65, reps: 10 }],
      updated_at: '2026-12-26T10:00:00.000Z',
    })),
  };
  const resurrected = mergeRemoteIntoAppData(
    withoutSession,
    parseRemotePull(newerRemote),
    tombstones,
    '2026-12-26T11:00:00.000Z',
  );
  assert.equal(resurrected.data.strengthSessions.length, 1);
  assert.equal(resurrected.data.strengthSessions[0].sets[0].weightKg, 65);
  assert.equal(resurrected.tombstones.strengthSessions.strength_1, undefined);
});

test('parseRemotePull ignora perfis de outros usuários quando ownerId é informado', () => {
  const pull: RemotePull = {
    ...emptyPull(),
    profiles: [
      {
        user_id: 'outro-usuario',
        name: 'Nome de Outra Pessoa',
        weekly_goal: 6,
        is_demo: false,
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-26T10:00:00.000Z',
        server_updated_at: '2026-12-26T10:00:01.000Z',
      },
      {
        user_id: USER,
        name: 'Meu Nome',
        weekly_goal: 5,
        is_demo: false,
        created_at: '2026-12-20T10:00:00.000Z',
        updated_at: '2026-12-20T10:00:00.000Z',
        server_updated_at: '2026-12-20T10:00:01.000Z',
      },
    ],
  };

  assert.equal(parseRemotePull(pull, USER).profile?.name, 'Meu Nome');
  assert.equal(parseRemotePull(pull, 'terceiro').profile, null);
});

test('buildUpsertPayloads envia dados ativos e exclusões com user_id', () => {
  const data = baseData();
  const tombstones = computeTombstones(
    data,
    { ...data, strengthSessions: [] },
    createSyncState().tombstones,
    '2026-12-25T10:00:00.000Z',
  );
  const payloads = buildUpsertPayloads(USER, data, tombstones, '2026-12-25T10:00:00.000Z');

  assert.equal(payloads.profiles.length, 1);
  assert.equal(payloads.profiles[0].name, 'Atleta');
  assert.equal(payloads.exercises.length, 2);
  assert.equal(payloads.exercises[0].user_id, USER);
  assert.equal(payloads.strengthSessions.length, 2); // 1 ativa + 1 tombstone
  assert.equal(payloads.strengthSessions[1].deleted_at, '2026-12-25T10:00:00.000Z');
  assert.deepEqual(payloads.cardioSessions, []);
});

test('sessões órfãs são descartadas quando o exercício é excluído no servidor', () => {
  const local = baseData();
  const exerciseId = 'supino-reto-barra';
  const pull: RemotePull = {
    ...emptyPull(),
    exercises: [
      {
        user_id: USER,
        id: exerciseId,
        group_id: 'peito',
        name: 'Supino',
        equipment: 'Barra',
        is_custom: false,
        created_at: '2025-01-01T12:00:00.000Z',
        updated_at: '2026-12-20T10:00:00.000Z',
        deleted_at: '2026-12-25T08:00:00.000Z',
        server_updated_at: '2026-12-25T08:00:01.000Z',
      },
    ],
  };
  const merged = mergeRemoteIntoAppData(
    local,
    parseRemotePull(pull),
    createSyncState().tombstones,
    '2026-12-25T10:00:00.000Z',
  );
  assert.deepEqual(merged.data.strengthSessions, []);
});

test('createDemoData continua gerando catálogo estável para merge', () => {
  const demo = createDemoData();
  const exercises: Exercise[] = demo.exercises;
  const sessions: StrengthSession[] = demo.strengthSessions;
  assert.ok(exercises.length >= 35);
  assert.ok(sessions.length > 0);
  assert.ok(exercises.every((exercise) => exercise.id.length > 0));
});
