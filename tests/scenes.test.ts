import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_EXERCISES } from '../src/data/catalog';
import { EXERCISE_GUIDES, getExerciseGuide } from '../src/domain/exerciseGuides';
import { EXERCISE_SCENES, interpolatePose } from '../src/domain/exerciseScenes';

test('todos os 35 exercícios do catálogo têm cena própria', () => {
  assert.equal(DEFAULT_EXERCISES.length, 35);
  for (const exercise of DEFAULT_EXERCISES) {
    const scene = EXERCISE_SCENES[exercise.id];
    assert.ok(scene, `Falta cena para ${exercise.id}`);
    assert.ok(scene.start.head && scene.start.wrist && scene.peak.wrist, `Pose incompleta em ${exercise.id}`);
    assert.notDeepEqual(scene.start, scene.peak, `Cena sem movimento em ${exercise.id}`);
  }
});

test('puxada frontal e remada cavalinho têm posturas e equipamentos distintos', () => {
  const pull = EXERCISE_SCENES['puxada-frontal'];
  const cavalinho = EXERCISE_SCENES['remada-cavalinho'];
  assert.notEqual(pull.bench, cavalinho.bench);
  assert.notDeepEqual(pull.start.head, cavalinho.start.head);
  assert.notDeepEqual(pull.peak.wrist, cavalinho.peak.wrist);
  assert.notEqual(pull.tower, cavalinho.tower);
});

test('cada exercício do catálogo tem passo a passo próprio', () => {
  for (const exercise of DEFAULT_EXERCISES) {
    const guide = EXERCISE_GUIDES[exercise.id];
    assert.ok(guide, `Falta guia para ${exercise.id}`);
    assert.equal(guide.steps.length, 3);
  }
  const pull = getExerciseGuide('puxada-frontal', 'Puxada frontal na polia');
  const cavalinho = getExerciseGuide('remada-cavalinho', 'Remada cavalinho');
  assert.notDeepEqual(pull.steps, cavalinho.steps);
  assert.ok(pull.steps[0].includes('polia') || pull.steps[0].includes('barra'));
  assert.ok(cavalinho.steps[0].includes('banco'));
});

test('interpolatePose calcula posição intermediária', () => {
  const a = EXERCISE_SCENES['supino-reto-barra'];
  const mid = interpolatePose(a.start, a.peak, 0.5);
  assert.equal(mid.wrist.y, (a.start.wrist.y + a.peak.wrist.y) / 2);
  assert.equal(mid.head.x, a.start.head.x);
});
