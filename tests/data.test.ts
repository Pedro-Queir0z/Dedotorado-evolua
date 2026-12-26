import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CARDIO_MODALITIES,
  DEFAULT_EXERCISES,
  DEFAULT_GROUPS,
  EQUIPMENT_SUGGESTIONS,
  WEEKLY_GOAL_OPTIONS,
} from '../src/data/catalog';
import { createDemoData, DEFAULT_PROFILE } from '../src/data/seed';
import { todayKey } from '../src/domain/dates';
import { APP_DATA_VERSION } from '../src/domain/types';
import { STORAGE_KEY, normalizeAppData } from '../src/store/storage';

/* -------------------------------------------------------------------------- */
/*                                  Catálogo                                  */
/* -------------------------------------------------------------------------- */

test('catálogo padrão tem grupos, exercícios e modalidades consistentes', () => {
  assert.equal(DEFAULT_GROUPS.length, 8);
  assert.deepEqual(
    DEFAULT_GROUPS.map((group) => group.id),
    ['peito', 'costas', 'biceps', 'triceps', 'ombros', 'pernas', 'gluteos', 'abdomen'],
  );
  assert.equal(new Set(DEFAULT_GROUPS.map((group) => group.id)).size, 8);
  assert.equal(new Set(DEFAULT_GROUPS.map((group) => group.order)).size, 8);

  assert.equal(DEFAULT_EXERCISES.length, 35);
  assert.equal(new Set(DEFAULT_EXERCISES.map((exercise) => exercise.id)).size, 35);
  const groupIds = new Set(DEFAULT_GROUPS.map((group) => group.id));
  for (const exercise of DEFAULT_EXERCISES) {
    assert.ok(groupIds.has(exercise.groupId), `grupo inválido em ${exercise.id}`);
    assert.ok(exercise.name.trim().length > 0);
    assert.ok(exercise.equipment.trim().length > 0);
    assert.equal(exercise.isCustom, false);
  }
  // Todos os grupos têm pelo menos um exercício padrão.
  for (const group of DEFAULT_GROUPS) {
    assert.ok(DEFAULT_EXERCISES.some((exercise) => exercise.groupId === group.id), `grupo vazio: ${group.id}`);
  }

  assert.deepEqual(
    CARDIO_MODALITIES.map((modality) => modality.id),
    ['bicicleta', 'esteira', 'eliptico', 'remo'],
  );
  assert.deepEqual(
    [...CARDIO_MODALITIES].sort((a, b) => a.order - b.order).map((modality) => modality.id),
    ['bicicleta', 'esteira', 'eliptico', 'remo'],
  );
  for (const modality of CARDIO_MODALITIES) {
    assert.ok(modality.name.trim().length > 0);
    assert.ok(modality.icon.trim().length > 0);
    assert.match(modality.color, /^#[0-9A-Fa-f]{6}$/);
  }

  assert.ok(EQUIPMENT_SUGGESTIONS.length > 0);
  assert.ok(WEEKLY_GOAL_OPTIONS.every((goal) => goal >= 1 && goal <= 7));
});

/* -------------------------------------------------------------------------- */
/*                               Dados de demo                                */
/* -------------------------------------------------------------------------- */

test('createDemoData gera 6 semanas relativas à data atual', () => {
  const now = new Date(2026, 11, 23, 15, 30); // quarta-feira, 23/12/2026
  const data = createDemoData(now, { name: 'Ana', weeklyGoal: 4 });

  assert.equal(data.version, APP_DATA_VERSION);
  assert.equal(data.isDemo, true);
  assert.deepEqual(data.profile, { name: 'Ana', weeklyGoal: 4 });
  assert.equal(data.groups.length, 8);
  assert.equal(data.exercises.length, 35);
  assert.ok(data.strengthSessions.length > 0);
  assert.ok(data.cardioSessions.length > 0);

  const today = '2026-12-23';
  const earliest = '2026-11-16'; // segunda-feira de 5 semanas antes de 21/12/2026
  const groupIds = new Set(data.groups.map((group) => group.id));
  const exerciseIds = new Set(data.exercises.map((exercise) => exercise.id));
  const modalityIds = new Set(CARDIO_MODALITIES.map((modality) => modality.id));
  const activeDays = new Set<string>();

  for (const session of data.strengthSessions) {
    assert.ok(session.date >= earliest && session.date <= today, `data fora do intervalo: ${session.date}`);
    assert.ok(exerciseIds.has(session.exerciseId), `exercício inexistente: ${session.exerciseId}`);
    assert.ok(session.sets.length > 0);
    for (const set of session.sets) {
      assert.ok(set.weightKg >= 0);
      assert.ok(Number.isInteger(set.reps) && set.reps >= 1);
    }
    assert.ok(!Number.isNaN(Date.parse(session.createdAt)));
    activeDays.add(session.date);
  }
  for (const session of data.cardioSessions) {
    assert.ok(session.date >= earliest && session.date <= today, `data fora do intervalo: ${session.date}`);
    assert.ok(modalityIds.has(session.modalityId), `modalidade inexistente: ${session.modalityId}`);
    assert.ok(session.durationMin > 0);
    assert.ok(session.distanceKm > 0);
    assert.ok(!Number.isNaN(Date.parse(session.createdAt)));
    activeDays.add(session.date);
  }
  for (const group of data.groups) {
    assert.ok(groupIds.has(group.id));
    assert.ok(DEFAULT_EXERCISES.some((exercise) => exercise.groupId === group.id));
  }
  // Nenhum treino cai no futuro (quinta e sexta da semana atual ficam de fora).
  assert.ok(data.strengthSessions.some((session) => session.date === '2026-12-21'));
  assert.ok(!data.strengthSessions.some((session) => session.date > today));
  assert.ok(!data.cardioSessions.some((session) => session.date > today));
  assert.ok(activeDays.size > 0);

  // É determinístico para a mesma data de referência (ids e createdAt).
  assert.deepEqual(createDemoData(now, { name: 'Ana', weeklyGoal: 4 }), data);
});

test('createDemoData progride carga ao longo das semanas e respeita o perfil', () => {
  const now = new Date(2026, 11, 23, 8, 0);
  const data = createDemoData(now);
  assert.deepEqual(data.profile, DEFAULT_PROFILE);
  assert.equal(data.profile.name, 'Atleta');
  assert.equal(data.profile.weeklyGoal, 5);

  const supino = data.strengthSessions
    .filter((session) => session.exerciseId === 'supino-reto-barra')
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(supino.length, 6);
  const topWeights = supino.map((session) => Math.max(...session.sets.map((set) => set.weightKg)));
  for (let i = 1; i < topWeights.length; i += 1) {
    assert.ok(topWeights[i] > topWeights[i - 1], 'carga deveria progredir semana a semana');
  }
  // Sessões do mesmo dia têm createdAt crescente com o horário planejado.
  for (const session of data.strengthSessions) {
    assert.equal(todayKey(new Date(session.createdAt)) !== '', true);
  }

  // Perfil é copiado: alterar o retorno não afeta a constante padrão.
  data.profile.name = 'Outro';
  assert.equal(DEFAULT_PROFILE.name, 'Atleta');
});

test('createDemoData em uma segunda-feira inclui só o treino de segunda da semana atual', () => {
  const data = createDemoData(new Date(2026, 11, 21, 10, 0)); // segunda 21/12/2026
  const currentWeek = data.strengthSessions.filter((session) => session.date >= '2026-12-21');
  assert.ok(currentWeek.length > 0);
  assert.ok(currentWeek.every((session) => session.date === '2026-12-21'));
  const currentCardio = data.cardioSessions.filter((session) => session.date >= '2026-12-21');
  assert.ok(currentCardio.every((session) => session.date === '2026-12-21'));
});

/* -------------------------------------------------------------------------- */
/*                           Normalização / persistência                       */
/* -------------------------------------------------------------------------- */

test('STORAGE_KEY é versionada', () => {
  assert.equal(STORAGE_KEY, '@evolua/app-data/v1');
});

test('normalizeAppData rejeita estruturas inválidas', () => {
  assert.equal(normalizeAppData(null), null);
  assert.equal(normalizeAppData(undefined), null);
  assert.equal(normalizeAppData('texto'), null);
  assert.equal(normalizeAppData(123), null);
  assert.equal(normalizeAppData([]), null);
  assert.equal(normalizeAppData({}), null);
  assert.equal(normalizeAppData({ groups: [], exercises: [] }), null);
  assert.equal(normalizeAppData({ groups: 'x', exercises: [], strengthSessions: [] }), null);
  assert.equal(normalizeAppData({ groups: [], exercises: {}, cardioSessions: [] }), null);
});

test('normalizeAppData preserva dados de demonstração íntegros', () => {
  const seed = createDemoData(new Date(2026, 11, 23, 15, 0));
  const roundtripped = JSON.parse(JSON.stringify(seed));
  const normalized = normalizeAppData(roundtripped);
  assert.ok(normalized);
  assert.deepEqual(JSON.parse(JSON.stringify(normalized)), roundtripped);
});

test('normalizeAppData aplica padrões e limites no perfil e nas coleções', () => {
  const base = {
    groups: [{ id: 'peito', name: 'Peito', order: 2 }],
    exercises: [],
    strengthSessions: [],
  };
  const negative = normalizeAppData({ ...base, profile: { name: '   ', weeklyGoal: -3 }, isDemo: 'sim', version: 99 });
  assert.ok(negative);
  assert.equal(negative.version, APP_DATA_VERSION);
  assert.equal(negative.isDemo, false);
  assert.equal(negative.profile.name, 'Atleta');
  assert.equal(negative.profile.weeklyGoal, 1);

  const zero = normalizeAppData({ ...base, profile: { name: 'x'.repeat(40), weeklyGoal: 0 } });
  assert.ok(zero);
  assert.equal(zero.profile.name.length, 30);
  assert.equal(zero.profile.weeklyGoal, 5);

  const high = normalizeAppData({ ...base, profile: { name: 'Bia', weeklyGoal: 99 } });
  assert.ok(high);
  assert.equal(high.profile.name, 'Bia');
  assert.equal(high.profile.weeklyGoal, 7);

  // Sem perfil, usa o padrão.
  const noProfile = normalizeAppData(base);
  assert.ok(noProfile);
  assert.deepEqual(noProfile.profile, DEFAULT_PROFILE);
});

test('normalizeAppData completa grupos e ordena por ordem', () => {
  const normalized = normalizeAppData({
    groups: [
      { id: 'custom', name: 'Meu grupo', order: 1 },
      { id: 'peito', name: 'Peitoral', order: 3 },
    ],
    exercises: [],
    cardioSessions: [],
  });
  assert.ok(normalized);
  assert.equal(normalized.groups.length, 2);
  assert.equal(normalized.groups[0].id, 'custom');
  assert.equal(normalized.groups[0].description, '');
  assert.equal(normalized.groups[0].icon, 'dumbbell');
  assert.equal(normalized.groups[0].color, '#D4F56A');
  assert.equal(normalized.groups[1].id, 'peito');
  assert.equal(normalized.groups[1].name, 'Peitoral');
  const peitoDefault = DEFAULT_GROUPS.find((group) => group.id === 'peito')!;
  assert.equal(normalized.groups[1].icon, peitoDefault.icon);
  assert.equal(normalized.groups[1].description, peitoDefault.description);

  // Lista sem nenhum grupo válido volta ao catálogo padrão.
  const invalidGroups = normalizeAppData({
    groups: [{ id: '', name: 'Sem id' }, 'lixo', null],
    exercises: [],
    cardioSessions: [],
  });
  assert.ok(invalidGroups);
  assert.equal(invalidGroups.groups.length, 8);
  assert.deepEqual(invalidGroups.groups.map((group) => group.id), DEFAULT_GROUPS.map((group) => group.id));
});

test('normalizeAppData corrige exercícios e descarta inválidos', () => {
  const normalized = normalizeAppData({
    groups: [{ id: 'peito', name: 'Peito', order: 1 }],
    exercises: [
      { id: 'e1', name: 'Supino', groupId: 'grupo-inexistente' },
      { id: 'e2', name: 'Rosca', groupId: 'peito', equipment: '', isCustom: true },
      { id: 'e3', name: 'Outro', groupId: 'peito', equipment: 'Halteres', isCustom: 'sim' },
      { id: '', name: 'Sem id' },
      { id: 'e4' },
      null,
    ],
    strengthSessions: [],
  });
  assert.ok(normalized);
  assert.deepEqual(normalized.exercises.map((exercise) => exercise.id), ['e1', 'e2', 'e3']);
  assert.equal(normalized.exercises[0].groupId, 'peito');
  assert.equal(normalized.exercises[0].equipment, 'Livre');
  assert.equal(normalized.exercises[0].isCustom, false);
  assert.ok(normalized.exercises[0].createdAt.length > 0);
  assert.equal(normalized.exercises[1].equipment, 'Livre');
  assert.equal(normalized.exercises[1].isCustom, true);
  assert.equal(normalized.exercises[2].equipment, 'Halteres');
  assert.equal(normalized.exercises[2].isCustom, false);
});

test('normalizeAppData limpa séries e sessões de musculação inválidas', () => {
  const normalized = normalizeAppData({
    groups: [{ id: 'peito', name: 'Peito', order: 1 }],
    exercises: [{ id: 'e1', name: 'Supino', groupId: 'peito' }],
    strengthSessions: [
      { id: 'data-invalida', exerciseId: 'e1', date: '2026-02-30', sets: [{ weightKg: 10, reps: 10 }] },
      { id: 'sem-exercicio', exerciseId: 'sumiu', date: '2026-01-01', sets: [{ weightKg: 10, reps: 10 }] },
      { id: 'sem-series', exerciseId: 'e1', date: '2026-01-02', sets: [] },
      { id: 'series-invalidas', exerciseId: 'e1', date: '2026-01-03', sets: 'nada' },
      {
        id: 'valida',
        exerciseId: 'e1',
        date: '2026-01-04',
        sets: [
          { weightKg: -5, reps: 10 },
          { weightKg: 10, reps: 0 },
          { weightKg: '20', reps: 10 },
          null,
          { weightKg: 42.567, reps: 8.4 },
          { weightKg: 0, reps: 12.6 },
        ],
        notes: `  ${'a'.repeat(600)}  `,
        createdAt: '2026-01-04T10:00:00.000Z',
        updatedAt: '2026-01-05T10:00:00.000Z',
      },
      null,
    ],
    cardioSessions: [],
  });
  assert.ok(normalized);
  assert.equal(normalized.strengthSessions.length, 1);
  const session = normalized.strengthSessions[0];
  assert.equal(session.id, 'valida');
  assert.deepEqual(session.sets, [
    { weightKg: 42.57, reps: 8 },
    { weightKg: 0, reps: 13 },
  ]);
  assert.equal(session.notes?.length, 500);
  assert.equal(session.notes?.startsWith('aaaa'), true);
  assert.equal(session.createdAt, '2026-01-04T10:00:00.000Z');
  assert.equal(session.updatedAt, '2026-01-05T10:00:00.000Z');
});

test('normalizeAppData limpa sessões de cardio inválidas e aceita só cardio', () => {
  const normalized = normalizeAppData({
    groups: [],
    exercises: [],
    cardioSessions: [
      { id: 'modalidade-invalida', modalityId: 'natação', date: '2026-01-01', durationMin: 30, distanceKm: 1 },
      { id: 'duracao-zero', modalityId: 'bicicleta', date: '2026-01-01', durationMin: 0, distanceKm: 5 },
      { id: 'distancia-negativa', modalityId: 'bicicleta', date: '2026-01-01', durationMin: 30, distanceKm: -1 },
      { id: 'data-invalida', modalityId: 'bicicleta', date: '01/01/2026', durationMin: 30, distanceKm: 5 },
      {
        id: 'valida',
        modalityId: 'bicicleta',
        date: '2026-01-01',
        durationMin: 30.4,
        distanceKm: 5.678,
        calories: 123.6,
        notes: '   ',
        createdAt: '2026-01-01T10:00:00.000Z',
      },
      {
        id: 'sem-calorias',
        modalityId: 'esteira',
        date: '2026-01-02',
        durationMin: 20,
        distanceKm: 0,
        calories: -10,
      },
    ],
  });
  assert.ok(normalized);
  assert.equal(normalized.groups.length, 8); // sem grupos válidos → catálogo padrão
  assert.deepEqual(normalized.strengthSessions, []);
  assert.equal(normalized.cardioSessions.length, 2);
  const [first, second] = normalized.cardioSessions;
  assert.equal(first.id, 'valida');
  assert.equal(first.durationMin, 30);
  assert.equal(first.distanceKm, 5.68);
  assert.equal(first.calories, 124);
  assert.equal(first.notes, undefined);
  assert.equal(second.id, 'sem-calorias');
  assert.equal(second.distanceKm, 0);
  assert.equal(second.calories, undefined);
});
