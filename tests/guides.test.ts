import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_EXERCISES } from '../src/data/catalog';
import { EXERCISE_GUIDES, getExerciseGuide } from '../src/domain/exerciseGuides';

test('todos os 35 exercícios do catálogo têm passo a passo próprio', () => {
  assert.equal(DEFAULT_EXERCISES.length, 35);
  for (const exercise of DEFAULT_EXERCISES) {
    const guide = EXERCISE_GUIDES[exercise.id];
    assert.ok(guide, `Falta guia para ${exercise.id}`);
    assert.equal(guide.steps.length, 3);
    assert.ok(guide.breathing.length > 0);
  }
});

test('puxada frontal e remada cavalinho têm instruções diferentes', () => {
  const pull = getExerciseGuide('puxada-frontal', 'Puxada frontal na polia');
  const cavalinho = getExerciseGuide('remada-cavalinho', 'Remada cavalinho');
  assert.notDeepEqual(pull.steps, cavalinho.steps);
  assert.ok(cavalinho.steps[0].includes('banco'));
  assert.ok(pull.steps[0].includes('barra'));
});

test('exercício personalizado usa guia do padrão de movimento', () => {
  const guide = getExerciseGuide('ex_custom_1', 'Rosca na polia', 'biceps', 'curl');
  assert.equal(guide.kind, 'curl');
  assert.equal(guide.title, 'Rosca na polia');
  assert.equal(guide.steps.length, 3);
});
