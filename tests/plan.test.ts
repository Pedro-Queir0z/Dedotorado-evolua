import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createDefaultPlan,
  createEmptyPlan,
  getDayPlan,
  mergeWeeklyPlan,
  normalizeWeeklyPlan,
  weekdayFromDateKey,
  WEEKDAYS,
} from '../src/domain/plan';
import { getAnimationGuide, inferAnimationKind } from '../src/domain/exerciseAnimation';

test('createDefaultPlan segue a divisão sugerida de segunda a domingo', () => {
  const plan = createDefaultPlan();
  assert.equal(plan.days.length, 7);
  assert.deepEqual(getDayPlan(plan, 1).groupIds, ['peito', 'triceps', 'ombros']);
  assert.deepEqual(getDayPlan(plan, 2).groupIds, ['costas', 'biceps']);
  assert.deepEqual(getDayPlan(plan, 6).groupIds, []);
  assert.deepEqual(getDayPlan(plan, 7).groupIds, []);
});

test('normalizeWeeklyPlan ignora dias inválidos e duplicatas', () => {
  const plan = normalizeWeeklyPlan({
    days: [
      { day: 1, groupIds: ['peito', 'peito', 123], exerciseIds: ['a', 'a'] },
      { day: 9, groupIds: ['costas'] },
      { day: 'ter', groupIds: ['biceps'] },
    ],
  });
  assert.deepEqual(getDayPlan(plan, 1).groupIds, ['peito']);
  assert.deepEqual(getDayPlan(plan, 1).exerciseIds, ['a']);
  assert.deepEqual(getDayPlan(plan, 2).groupIds, []);
  assert.equal(plan.days.length, 7);
});

test('mergeWeeklyPlan respeita updatedAt (vence o mais recente)', () => {
  const local = { ...createEmptyPlan(), updatedAt: '2026-12-20T10:00:00.000Z' };
  local.days[0].groupIds = ['peito'];
  const remote = { ...createDefaultPlan(), updatedAt: '2026-12-25T10:00:00.000Z' };

  assert.deepEqual(getDayPlan(mergeWeeklyPlan(local, remote.updatedAt, remote), 1).groupIds, [
    'peito',
    'triceps',
    'ombros',
  ]);
  // Sem updatedAt remoto, mantém o plano local.
  assert.deepEqual(getDayPlan(mergeWeeklyPlan(remote, undefined, remote), 1).groupIds, [
    'peito',
    'triceps',
    'ombros',
  ]);
  // Com updatedAt remoto mais antigo que o local, o local vence.
  assert.deepEqual(
    getDayPlan(mergeWeeklyPlan(local, '2026-12-19T10:00:00.000Z', remote), 1).groupIds,
    ['peito'],
  );
});

test('weekdayFromDateKey mapeia segunda=1 e domingo=7', () => {
  assert.equal(weekdayFromDateKey('2026-12-21'), 1); // segunda
  assert.equal(weekdayFromDateKey('2026-12-26'), 6); // sábado
  assert.equal(weekdayFromDateKey('2026-12-27'), 7); // domingo
  assert.equal(WEEKDAYS[0].label, 'Segunda');
});

test('inferAnimationKind mapeia exercícios padrão aos movimentos certos', () => {
  assert.equal(inferAnimationKind('Supino reto com barra', 'peito'), 'press');
  assert.equal(inferAnimationKind('Puxada frontal na polia', 'costas'), 'pull');
  assert.equal(inferAnimationKind('Rosca direta com barra', 'biceps'), 'curl');
  assert.equal(inferAnimationKind('Tríceps na polia com corda', 'triceps'), 'triceps');
  assert.equal(inferAnimationKind('Agachamento livre', 'pernas'), 'squat');
  assert.equal(inferAnimationKind('Hip thrust com barra', 'gluteos'), 'hip');
  assert.equal(inferAnimationKind('Elevação lateral', 'ombros'), 'raise');
  assert.equal(inferAnimationKind('Abdominal supra', 'abdomen'), 'core');
});

test('getAnimationGuide aceita tipo explícito e fornece passo a passo', () => {
  const guide = getAnimationGuide('Meu exercício', 'peito', 'curl');
  assert.equal(guide.kind, 'curl');
  assert.equal(guide.steps.length, 3);
  assert.ok(guide.breathing.length > 0);
});
