import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CARDIO_MODALITIES, DEFAULT_EXERCISES, DEFAULT_GROUPS } from '../src/data/catalog';
import {
  describeProfile,
  estimateOneRepMax,
  getAllTimeSummary,
  getBest1RM,
  getBestSet,
  getCalendarWeekProgress,
  getCardioPRInfo,
  getCardioStats,
  getExerciseProgressList,
  getExerciseSessions,
  getExerciseStats,
  getPersonalRecords,
  getRecentActivity,
  getRollingWeekWindows,
  getSessionMetrics,
  getStrengthPRInfo,
  getTopWeight,
  getTotalReps,
  getTrendPercent,
  getVolume,
  getWeeklyComparison,
  getWeeklySeries,
  summarizePeriod,
} from '../src/domain/metrics';
import type { CardioSession, StrengthSession, WorkoutSet } from '../src/domain/types';

function s(
  id: string,
  exerciseId: string,
  date: string,
  sets: WorkoutSet[],
  extra: Partial<StrengthSession> = {},
): StrengthSession {
  return {
    id,
    exerciseId,
    date,
    sets,
    createdAt: `${date}T12:00:00.000Z`,
    ...extra,
  };
}

function c(
  id: string,
  modalityId: string,
  date: string,
  durationMin: number,
  distanceKm: number,
  extra: Partial<CardioSession> = {},
): CardioSession {
  return {
    id,
    modalityId,
    date,
    durationMin,
    distanceKm,
    createdAt: `${date}T12:00:00.000Z`,
    ...extra,
  };
}

const ex1 = DEFAULT_EXERCISES.find((exercise) => exercise.id === 'supino-reto-barra')!;
const ex2 = DEFAULT_EXERCISES.find((exercise) => exercise.id !== ex1.id)!;
const peito = DEFAULT_GROUPS.find((group) => group.id === 'peito')!;

/* -------------------------------------------------------------------------- */
/*                              Séries e métricas                             */
/* -------------------------------------------------------------------------- */

test('métricas básicas de séries', () => {
  const sets: WorkoutSet[] = [
    { weightKg: 40, reps: 10 },
    { weightKg: 50, reps: 8 },
    { weightKg: 50, reps: 9 },
    { weightKg: 0, reps: 15 },
  ];
  assert.equal(getTopWeight(sets), 50);
  assert.equal(getTopWeight([]), 0);
  assert.equal(getVolume(sets), 1250);
  assert.equal(getVolume([]), 0);
  assert.equal(getTotalReps(sets), 42);
  assert.deepEqual(getBestSet(sets), { weightKg: 50, reps: 9 });
  assert.deepEqual(getBestSet([{ weightKg: 0, reps: 12 }, { weightKg: 0, reps: 20 }]), { weightKg: 0, reps: 20 });
  assert.equal(getBestSet([]), null);
});

test('estimateOneRepMax usa Epley e trata casos inválidos', () => {
  assert.equal(estimateOneRepMax(100, 1), 100);
  assert.ok(Math.abs(estimateOneRepMax(100, 5) - 116.6667) < 0.001);
  assert.equal(estimateOneRepMax(0, 10), 0);
  assert.equal(estimateOneRepMax(40, 0), 0);
  assert.equal(estimateOneRepMax(-10, 5), 0);
  const sets = [
    { weightKg: 40, reps: 10 },
    { weightKg: 50, reps: 8 },
    { weightKg: 50, reps: 9 },
    { weightKg: 0, reps: 15 },
  ];
  assert.ok(Math.abs(getBest1RM(sets) - 65) < 0.001);
  assert.equal(getBest1RM([]), 0);
});

test('getSessionMetrics agrega a sessão', () => {
  const session = s('s1', ex1.id, '2026-01-01', [
    { weightKg: 40, reps: 10 },
    { weightKg: 50, reps: 8 },
  ]);
  const metrics = getSessionMetrics(session);
  assert.equal(metrics.topWeight, 50);
  assert.equal(metrics.volume, 800);
  assert.equal(metrics.totalReps, 18);
  assert.ok(Math.abs(metrics.best1RM - 50 * (1 + 8 / 30)) < 0.001);
});

/* -------------------------------------------------------------------------- */
/*                         Sessões de musculação / PR                         */
/* -------------------------------------------------------------------------- */

const strengthFixture: StrengthSession[] = [
  s('s4', ex1.id, '2026-01-22', [{ weightKg: 50, reps: 8 }]),
  s('s2', ex1.id, '2026-01-08', [{ weightKg: 45, reps: 8 }]),
  s('s1', ex1.id, '2026-01-01', [
    { weightKg: 40, reps: 10 },
    { weightKg: 42.5, reps: 6 },
  ]),
  s('s3', ex1.id, '2026-01-15', [{ weightKg: 45, reps: 9 }]),
  s('b1', ex2.id, '2026-01-02', [{ weightKg: 20, reps: 10 }]),
  s('b2', ex2.id, '2026-01-09', [{ weightKg: 22.5, reps: 10 }]),
];

test('getExerciseSessions filtra e ordena cronologicamente', () => {
  const ordered = getExerciseSessions(strengthFixture, ex1.id);
  assert.deepEqual(ordered.map((session) => session.id), ['s1', 's2', 's3', 's4']);
  // Não muta o array original.
  assert.equal(strengthFixture[0].id, 's4');
  assert.deepEqual(getExerciseSessions(strengthFixture, 'inexistente'), []);
});

test('getStrengthPRInfo marca recordes por exercício', () => {
  const info = getStrengthPRInfo(strengthFixture);
  assert.deepEqual(info.s1, { isPR: false, previousTopWeight: null });
  assert.deepEqual(info.s2, { isPR: true, previousTopWeight: 42.5 });
  assert.deepEqual(info.s3, { isPR: false, previousTopWeight: 45 });
  assert.deepEqual(info.s4, { isPR: true, previousTopWeight: 45 });
  assert.deepEqual(info.b1, { isPR: false, previousTopWeight: null });
  assert.deepEqual(info.b2, { isPR: true, previousTopWeight: 20 });
  // Sessões com carga zero nunca viram PR.
  const bodyweight = [s('w1', 'ex', '2026-01-01', [{ weightKg: 0, reps: 10 }]), s('w2', 'ex', '2026-01-02', [{ weightKg: 0, reps: 12 }])];
  const bodyInfo = getStrengthPRInfo(bodyweight);
  assert.equal(bodyInfo.w1.isPR, false);
  assert.equal(bodyInfo.w2.isPR, false);
});

test('getExerciseStats resume histórico, recordes e deltas', () => {
  const stats = getExerciseStats(strengthFixture, ex1.id);
  assert.equal(stats.totalSessions, 4);
  assert.equal(stats.lastSession?.id, 's4');
  assert.equal(stats.previousSession?.id, 's3');
  assert.deepEqual(stats.points.map((point) => point.sessionId), ['s1', 's2', 's3', 's4']);
  assert.equal(stats.latestTopWeight, 50);
  assert.equal(stats.previousTopWeight, 45);
  assert.equal(stats.topWeightDeltaLast, 5);
  assert.equal(stats.latestVolume, 400);
  assert.equal(stats.previousVolume, 405);
  assert.equal(stats.volumeDeltaLast, -5);
  assert.equal(stats.latestReps, 8);
  assert.equal(stats.bestWeight, 50);
  assert.equal(stats.bestWeightDate, '2026-01-22');
  assert.equal(stats.bestWeightSessionId, 's4');
  assert.equal(stats.firstTopWeight, 42.5);
  assert.equal(stats.weightGain, 7.5);
  assert.equal(stats.repsGain, 8 - 16);
  assert.equal(stats.totalVolume, 655 + 360 + 405 + 400);
  assert.deepEqual(stats.prSessionIds, ['s2', 's4']);
  assert.ok(Math.abs(stats.best1RM - 50 * (1 + 8 / 30)) < 0.001);
  assert.deepEqual(
    stats.points.map((point) => point.topWeight),
    [42.5, 45, 45, 50],
  );
});

test('getExerciseStats lida com exercício sem sessões e séries sem carga', () => {
  const empty = getExerciseStats(strengthFixture, 'inexistente');
  assert.equal(empty.totalSessions, 0);
  assert.equal(empty.lastSession, null);
  assert.equal(empty.bestWeight, 0);
  assert.equal(empty.bestWeightDate, null);
  assert.equal(empty.weightGain, 0);
  assert.deepEqual(empty.points, []);

  const bodyweight = getExerciseStats([s('w1', 'ex', '2026-01-01', [{ weightKg: 0, reps: 12 }])], 'ex');
  assert.equal(bodyweight.totalSessions, 1);
  assert.equal(bodyweight.bestWeight, 0);
  assert.equal(bodyweight.bestWeightDate, null);
  assert.deepEqual(bodyweight.prSessionIds, []);
  assert.equal(bodyweight.latestVolume, 0);
  assert.equal(bodyweight.latestReps, 12);
});

/* -------------------------------------------------------------------------- */
/*                          Períodos e comparações                            */
/* -------------------------------------------------------------------------- */

test('summarizePeriod soma apenas sessões dentro do intervalo', () => {
  const data = {
    strengthSessions: [
      s('s1', 'ex', '2026-01-01', [{ weightKg: 10, reps: 10 }]),
      s('s2', 'ex', '2026-01-03', [{ weightKg: 20, reps: 5 }, { weightKg: 10, reps: 5 }]),
      s('sFora', 'ex', '2026-01-08', [{ weightKg: 99, reps: 99 }]),
    ],
    cardioSessions: [
      c('c1', 'bicicleta', '2026-01-03', 30, 10, { calories: 200 }),
      c('c2', 'esteira', '2026-01-07', 20, 3),
      c('cFora', 'remo', '2026-01-10', 60, 12, { calories: 500 }),
    ],
  };
  const summary = summarizePeriod(data, '2026-01-01', '2026-01-07');
  assert.equal(summary.strengthSessions, 2);
  assert.equal(summary.strengthSets, 3);
  assert.equal(summary.strengthVolume, 100 + 150);
  assert.equal(summary.cardioSessions, 2);
  assert.equal(summary.cardioMinutes, 50);
  assert.equal(summary.cardioDistanceKm, 13);
  assert.equal(summary.cardioCalories, 200);
  assert.equal(summary.activeDays, 3); // dias 1, 3 e 7
  assert.equal(summary.totalSessions, 4);
});

test('getTrendPercent retorna null sem base de comparação', () => {
  assert.ok(Math.abs(getTrendPercent(120, 100)! - 20) < 0.0001);
  assert.ok(Math.abs(getTrendPercent(80, 100)! + 20) < 0.0001);
  assert.equal(getTrendPercent(0, 100), -100);
  assert.equal(getTrendPercent(100, 0), null);
  assert.equal(getTrendPercent(0, 0), null);
});

test('getRollingWeekWindows gera janelas móveis de 7 dias', () => {
  const windows = getRollingWeekWindows('2026-01-31', 6);
  assert.equal(windows.length, 6);
  assert.deepEqual(windows[0], { startKey: '2025-12-21', endKey: '2025-12-27' });
  assert.deepEqual(windows[3], { startKey: '2026-01-11', endKey: '2026-01-17' });
  assert.deepEqual(windows[4], { startKey: '2026-01-18', endKey: '2026-01-24' });
  assert.deepEqual(windows[5], { startKey: '2026-01-25', endKey: '2026-01-31' });
  // Janelas consecutivas não se sobrepõem.
  for (let i = 1; i < windows.length; i += 1) {
    assert.equal(windows[i].startKey, addOneDay(windows[i - 1].endKey));
  }
  assert.equal(getRollingWeekWindows('2026-01-31', 1).length, 1);
});

function addOneDay(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day + 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

test('getWeeklyComparison compara últimos 7 dias com os 7 anteriores', () => {
  const data = {
    strengthSessions: [
      s('sCur1', 'ex', '2026-01-25', [
        { weightKg: 10, reps: 10 },
        { weightKg: 10, reps: 10 },
        { weightKg: 10, reps: 10 },
      ]),
      s('sCur2', 'ex', '2026-01-31', [{ weightKg: 20, reps: 5 }]),
      s('sPrev1', 'ex', '2026-01-18', [
        { weightKg: 20, reps: 5 },
        { weightKg: 20, reps: 5 },
      ]),
      s('sPrev2', 'ex', '2026-01-24', [{ weightKg: 20, reps: 5 }]),
      s('sOld', 'ex', '2026-01-17', [{ weightKg: 99, reps: 99 }]),
      s('sFuture', 'ex', '2026-02-01', [{ weightKg: 99, reps: 99 }]),
    ],
    cardioSessions: [
      c('cCur', 'bicicleta', '2026-01-30', 30, 5, { calories: 200 }),
      c('cPrev', 'bicicleta', '2026-01-20', 20, 3, { calories: 100 }),
      c('cOld', 'bicicleta', '2026-01-10', 100, 50, { calories: 900 }),
    ],
  };
  const comparison = getWeeklyComparison(data, '2026-01-31');
  assert.deepEqual(comparison.currentWindow, { startKey: '2026-01-25', endKey: '2026-01-31' });
  assert.deepEqual(comparison.previousWindow, { startKey: '2026-01-18', endKey: '2026-01-24' });
  assert.equal(comparison.current.strengthVolume, 400);
  assert.equal(comparison.previous.strengthVolume, 300);
  assert.equal(comparison.current.strengthSessions, 2);
  assert.equal(comparison.previous.strengthSessions, 2);
  assert.equal(comparison.current.activeDays, 3);
  assert.equal(comparison.previous.activeDays, 3);
  assert.equal(comparison.current.cardioMinutes, 30);
  assert.equal(comparison.previous.cardioMinutes, 20);
  assert.equal(comparison.current.cardioDistanceKm, 5);
  assert.equal(comparison.previous.cardioDistanceKm, 3);
  assert.ok(Math.abs(comparison.volumeTrend! - (100 / 300) * 100) < 0.0001);
  assert.ok(Math.abs(comparison.cardioMinutesTrend! - 50) < 0.0001);
  assert.ok(Math.abs(comparison.cardioDistanceTrend! - (2 / 3) * 100) < 0.0001);
});

test('getWeeklyComparison sem histórico retorna tendências nulas', () => {
  const comparison = getWeeklyComparison({ strengthSessions: [], cardioSessions: [] }, '2026-01-31');
  assert.equal(comparison.current.totalSessions, 0);
  assert.equal(comparison.volumeTrend, null);
  assert.equal(comparison.cardioMinutesTrend, null);
  assert.equal(comparison.cardioDistanceTrend, null);
});

test('getCalendarWeekProgress conta dias ativos distintos na semana civil', () => {
  const data = {
    profile: { name: 'Atleta', weeklyGoal: 5 },
    strengthSessions: [
      s('s1', 'ex', '2026-12-21', [{ weightKg: 10, reps: 10 }]),
      s('s2', 'ex', '2026-12-24', [{ weightKg: 10, reps: 10 }]), // futuro dentro da semana: ignora
      s('s3', 'ex', '2026-12-20', [{ weightKg: 10, reps: 10 }]), // semana anterior: ignora
    ],
    cardioSessions: [
      c('c1', 'bicicleta', '2026-12-21', 20, 5), // mesmo dia da musculação: conta uma vez
      c('c2', 'esteira', '2026-12-23', 25, 4),
    ],
  };
  const progress = getCalendarWeekProgress(data, '2026-12-23');
  assert.equal(progress.weekStartKey, '2026-12-21');
  assert.equal(progress.weekEndKey, '2026-12-27');
  assert.equal(progress.activeDays, 2);
  assert.equal(progress.goal, 5);
  assert.equal(progress.remaining, 3);
  assert.ok(Math.abs(progress.ratio - 0.4) < 0.0001);
  assert.deepEqual(progress.activeDateKeys, ['2026-12-21', '2026-12-23']);

  // Meta atingida: reason nunca passa de 1 e remaining nunca fica negativo.
  const done = getCalendarWeekProgress({ ...data, profile: { name: 'Atleta', weeklyGoal: 2 } }, '2026-12-23');
  assert.equal(done.remaining, 0);
  assert.equal(done.ratio, 1);

  // Meta inválida é limitada a pelo menos 1.
  const clamped = getCalendarWeekProgress({ ...data, profile: { name: 'Atleta', weeklyGoal: 0 } }, '2026-12-23');
  assert.equal(clamped.goal, 1);
  assert.equal(clamped.ratio, 1);
});

test('getWeeklySeries gera série móvel para força e cardio', () => {
  const data = {
    strengthSessions: [
      s('sOld', 'ex', '2026-01-17', [{ weightKg: 50, reps: 20 }]), // 1000
      s('sPrev', 'ex', '2026-01-18', [{ weightKg: 30, reps: 10 }]), // 300
      s('sCur', 'ex', '2026-01-31', [{ weightKg: 40, reps: 10 }]), // 400
      s('sFuture', 'ex', '2026-02-01', [{ weightKg: 99, reps: 10 }]),
    ],
    cardioSessions: [
      c('cOld', 'bicicleta', '2026-01-11', 100, 20),
      c('cPrev', 'bicicleta', '2026-01-24', 20, 5),
      c('cCur', 'esteira', '2026-01-25', 30, 4),
    ],
  };
  const strength = getWeeklySeries(data, '2026-01-31', 'strength', 3);
  assert.deepEqual(strength.map((point) => point.label), ['S-2', 'S-1', 'Atual']);
  assert.deepEqual(strength.map((point) => point.value), [1000, 300, 400]);
  assert.deepEqual(strength.map((point) => point.weeksBack), [2, 1, 0]);
  assert.deepEqual(strength[2], {
    label: 'Atual',
    value: 400,
    startKey: '2026-01-25',
    endKey: '2026-01-31',
    weeksBack: 0,
  });

  const cardio = getWeeklySeries(data, '2026-01-31', 'cardio', 3);
  assert.deepEqual(cardio.map((point) => point.value), [100, 20, 30]);
  assert.deepEqual(cardio.map((point) => point.label), ['S-2', 'S-1', 'Atual']);
});

/* -------------------------------------------------------------------------- */
/*                                   Cardio                                   */
/* -------------------------------------------------------------------------- */

const cardioFixture: CardioSession[] = [
  c('c4', 'bicicleta', '2026-01-20', 45, 13.5, { calories: 350 }),
  c('c1', 'bicicleta', '2026-01-05', 30, 10, { calories: 250 }),
  c('r2', 'esteira', '2026-01-12', 25, 3.5, { calories: 220 }),
  c('c3', 'bicicleta', '2026-01-15', 40, 14, { calories: 320 }),
  c('r1', 'esteira', '2026-01-06', 20, 3, { calories: 180 }),
  c('c2', 'bicicleta', '2026-01-10', 35, 10, { calories: 300 }),
];

test('getCardioPRInfo marca recordes de distância por modalidade', () => {
  const info = getCardioPRInfo(cardioFixture);
  assert.deepEqual(info.c1, { isPR: false, previousDistanceKm: null });
  assert.deepEqual(info.c2, { isPR: false, previousDistanceKm: 10 });
  assert.deepEqual(info.c3, { isPR: true, previousDistanceKm: 10 });
  assert.deepEqual(info.c4, { isPR: false, previousDistanceKm: 14 });
  assert.deepEqual(info.r1, { isPR: false, previousDistanceKm: null });
  assert.deepEqual(info.r2, { isPR: true, previousDistanceKm: 3 });
});

test('getCardioStats agrega todas as modalidades', () => {
  const stats = getCardioStats(cardioFixture);
  assert.equal(stats.totalSessions, 6);
  assert.equal(stats.totalMinutes, 195);
  assert.equal(stats.totalDistanceKm, 54);
  assert.equal(stats.totalCalories, 1620);
  assert.equal(stats.bestDistanceKm, 14);
  assert.equal(stats.bestDistanceDate, '2026-01-15');
  assert.equal(stats.bestDistanceSessionId, 'c3');
  assert.equal(stats.longestDurationMin, 45);
  assert.ok(Math.abs(stats.avgSpeedKmh - 54 / (195 / 60)) < 0.0001);
  assert.deepEqual(stats.points.map((point) => point.sessionId), ['c1', 'r1', 'c2', 'r2', 'c3', 'c4']);
  assert.equal(stats.lastSession?.id, 'c4');
  assert.equal(stats.previousSession?.id, 'c3');
  assert.equal(stats.distanceDeltaLast, -0.5);
  assert.equal(stats.durationDeltaLast, 5);
  assert.deepEqual([...stats.prSessionIds].sort(), ['c3', 'r2']);
});

test('getCardioStats filtra por modalidade', () => {
  const bike = getCardioStats(cardioFixture, 'bicicleta');
  assert.equal(bike.totalSessions, 4);
  assert.equal(bike.totalMinutes, 150);
  assert.equal(bike.totalDistanceKm, 47.5);
  assert.equal(bike.totalCalories, 1220);
  assert.equal(bike.bestDistanceKm, 14);
  assert.equal(bike.longestDurationMin, 45);
  assert.equal(bike.lastSession?.id, 'c4');
  assert.deepEqual(bike.points.map((point) => point.sessionId), ['c1', 'c2', 'c3', 'c4']);
  assert.deepEqual(bike.prSessionIds, ['c3']);

  const remo = getCardioStats(cardioFixture, 'remo');
  assert.equal(remo.totalSessions, 0);
  assert.equal(remo.totalMinutes, 0);
  assert.equal(remo.avgSpeedKmh, 0);
  assert.equal(remo.lastSession, null);
  assert.equal(remo.bestDistanceDate, null);
  assert.deepEqual(remo.prSessionIds, []);
});

/* -------------------------------------------------------------------------- */
/*                              Feed e listas                                 */
/* -------------------------------------------------------------------------- */

test('getRecentActivity mistura força e cardio em ordem decrescente', () => {
  const data = {
    groups: DEFAULT_GROUPS,
    exercises: [ex1, ex2],
    strengthSessions: [
      s('s1', ex1.id, '2026-01-01', [{ weightKg: 40, reps: 10 }]),
      s('s2', ex1.id, '2026-01-08', [{ weightKg: 42.5, reps: 10 }]),
      s('sOrphan', 'exercicio-removido', '2026-01-10', [{ weightKg: 99, reps: 10 }]),
    ],
    cardioSessions: [
      c('c1', 'bicicleta', '2026-01-05', 30, 5),
      c('c2', 'bicicleta', '2026-01-09', 35, 5.5),
    ],
  };
  const activity = getRecentActivity(data, 10);
  assert.deepEqual(activity.map((item) => item.id), ['c2', 's2', 'c1', 's1']);

  const cardioItem = activity[0];
  assert.equal(cardioItem.kind, 'cardio');
  if (cardioItem.kind === 'cardio') {
    assert.equal(cardioItem.modality.name, 'Bicicleta');
    assert.equal(cardioItem.distanceKm, 5.5);
    assert.equal(cardioItem.durationMin, 35);
    assert.equal(cardioItem.isPR, true);
    assert.equal(cardioItem.deltaDistanceKm, 0.5);
  }

  const strengthItem = activity[1];
  assert.equal(strengthItem.kind, 'strength');
  if (strengthItem.kind === 'strength') {
    assert.equal(strengthItem.exercise.id, ex1.id);
    assert.equal(strengthItem.group?.id, 'peito');
    assert.equal(strengthItem.topWeight, 42.5);
    assert.equal(strengthItem.volume, 425);
    assert.equal(strengthItem.setCount, 1);
    assert.equal(strengthItem.isPR, true);
    assert.equal(strengthItem.deltaWeight, 2.5);
  }

  // Limite e condição de primeira sessão (sem delta nem PR).
  const limited = getRecentActivity(data, 10);
  const first = limited[limited.length - 1];
  assert.equal(first.kind, 'strength');
  if (first.kind === 'strength') {
    assert.equal(first.deltaWeight, null);
    assert.equal(first.isPR, false);
  }
  assert.equal(getRecentActivity(data, 2).length, 2);
});

test('getRecentActivity usa modalidade de fallback quando desconhecida', () => {
  const data = {
    groups: DEFAULT_GROUPS,
    exercises: [ex1],
    strengthSessions: [],
    cardioSessions: [c('cx', 'modalidade-nova', '2026-01-05', 30, 5)],
  };
  const activity = getRecentActivity(data, 5, CARDIO_MODALITIES);
  assert.equal(activity.length, 1);
  if (activity[0].kind === 'cardio') {
    assert.equal(activity[0].modality.id, 'modalidade-nova');
    assert.equal(activity[0].modality.name, 'modalidade-nova');
    assert.equal(activity[0].deltaDistanceKm, null);
    assert.equal(activity[0].isPR, false);
  }
});

test('getExerciseProgressList e getPersonalRecords ordenam por atividade e recorde', () => {
  const ex3 = DEFAULT_EXERCISES.filter((exercise) => exercise.id !== ex1.id && exercise.id !== ex2.id)[0];
  const data = {
    groups: DEFAULT_GROUPS,
    exercises: [ex1, ex2, ex3],
    strengthSessions: [
      s('a1', ex1.id, '2026-01-05', [{ weightKg: 30, reps: 10 }]),
      s('a2', ex1.id, '2026-01-20', [{ weightKg: 35, reps: 10 }]),
      s('b1', ex2.id, '2026-01-25', [{ weightKg: 20, reps: 12 }]),
    ],
  };
  const progress = getExerciseProgressList(data);
  assert.deepEqual(progress.map((item) => item.exercise.id), [ex2.id, ex1.id]);
  assert.equal(progress[0].group?.id, ex2.groupId);
  assert.equal(progress[0].stats.totalSessions, 1);
  assert.equal(progress[1].stats.totalSessions, 2);

  const records = getPersonalRecords(data);
  assert.deepEqual(records.map((record) => record.exercise.id), [ex2.id, ex1.id]);
  assert.equal(records[0].weightKg, 20);
  assert.equal(records[0].date, '2026-01-25');
  assert.equal(records[0].estimated1RM, 20 * (1 + 12 / 30));
  assert.equal(records[1].weightKg, 35);
  assert.equal(records[1].date, '2026-01-20');
  assert.equal(records[1].group?.id, peito.id);

  // Exercícios sem carga (ou sem sessão) não entram nos recordes.
  const bodyweight = {
    groups: DEFAULT_GROUPS,
    exercises: [ex1, ex2, ex3],
    strengthSessions: [s('w', ex1.id, '2026-01-01', [{ weightKg: 0, reps: 12 }])],
  };
  assert.deepEqual(getPersonalRecords(bodyweight), []);
  assert.equal(getExerciseProgressList(bodyweight).length, 1);
});

test('getAllTimeSummary soma tudo e conta dias ativos únicos', () => {
  const summary = getAllTimeSummary({
    strengthSessions: [
      s('s1', 'ex', '2026-01-01', [{ weightKg: 10, reps: 10 }]),
      s('s2', 'ex', '2026-01-08', [
        { weightKg: 20, reps: 5 },
        { weightKg: 10, reps: 5 },
      ]),
    ],
    cardioSessions: [
      c('c1', 'bicicleta', '2026-01-08', 30, 10),
      c('c2', 'esteira', '2026-01-05', 20, 3),
    ],
  });
  assert.deepEqual(summary, {
    strengthVolume: 250,
    strengthSessions: 2,
    strengthSets: 3,
    cardioMinutes: 50,
    cardioDistanceKm: 13,
    cardioSessions: 2,
    activeDays: 3,
  });
  assert.deepEqual(getAllTimeSummary({ strengthSessions: [], cardioSessions: [] }), {
    strengthVolume: 0,
    strengthSessions: 0,
    strengthSets: 0,
    cardioMinutes: 0,
    cardioDistanceKm: 0,
    cardioSessions: 0,
    activeDays: 0,
  });
});

test('describeProfile usa o nome ou cai para Atleta', () => {
  assert.equal(describeProfile({ name: '  Ana  ', weeklyGoal: 4 }), 'Ana');
  assert.equal(describeProfile({ name: '   ', weeklyGoal: 4 }), 'Atleta');
});
