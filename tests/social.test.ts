import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDemoData } from '../src/data/seed';
import {
  activeDateKeys,
  avatarColorForId,
  buildRanking,
  buildUserStatsRow,
  computePeriodStats,
  computePoints,
  computeStreak,
  periodBounds,
  type UserStatsRow,
} from '../src/domain/social';
import type { AppData, CardioSession, StrengthSession } from '../src/domain/types';

const TODAY = '2026-12-25';

function emptyData(): AppData {
  return { ...createDemoData(), strengthSessions: [], cardioSessions: [] };
}

function strength(id: string, date: string, weightKg = 50, reps = 10): StrengthSession {
  return {
    id,
    exerciseId: 'supino-reto-barra',
    date,
    sets: [{ weightKg, reps }],
    createdAt: `${date}T12:00:00.000Z`,
    updatedAt: `${date}T12:00:00.000Z`,
  };
}

function cardio(id: string, date: string, durationMin = 30, distanceKm = 5): CardioSession {
  return {
    id,
    modalityId: 'bicicleta',
    date,
    durationMin,
    distanceKm,
    createdAt: `${date}T12:00:00.000Z`,
    updatedAt: `${date}T12:00:00.000Z`,
  };
}

test('computeStreak conta dias consecutivos terminando hoje ou ontem', () => {
  const data = emptyData();
  assert.equal(computeStreak(data, TODAY).current, 0);

  data.strengthSessions = [strength('s1', '2026-12-23'), strength('s2', '2026-12-24'), strength('s3', TODAY)];
  const todayStreak = computeStreak(data, TODAY);
  assert.equal(todayStreak.current, 3);
  assert.equal(todayStreak.longest, 3);
  assert.equal(todayStreak.trainedToday, true);

  // Sem treino hoje, mas com treino ontem: sequência ainda viva.
  data.strengthSessions = data.strengthSessions.filter((s) => s.id !== 's3');
  const yesterdayStreak = computeStreak(data, TODAY);
  assert.equal(yesterdayStreak.current, 2);
  assert.equal(yesterdayStreak.trainedToday, false);

  // Mais de 1 dia sem treinar: sequência zera, mas a maior permanece.
  assert.equal(computeStreak(data, '2026-12-27').current, 0);
  assert.equal(computeStreak(data, '2026-12-27').longest, 2);
});

test('activeDateKeys considera musculação e cardio sem duplicar datas', () => {
  const data = emptyData();
  data.strengthSessions = [strength('s1', '2026-12-24')];
  data.cardioSessions = [cardio('c1', '2026-12-24'), cardio('c2', TODAY)];
  assert.deepEqual(activeDateKeys(data), ['2026-12-24', TODAY]);
});

test('periodBounds e computePeriodStats calculam pontos por período', () => {
  assert.deepEqual(periodBounds('day', TODAY), [TODAY, TODAY]);
  assert.deepEqual(periodBounds('week', TODAY), ['2026-12-21', '2026-12-27']);
  assert.deepEqual(periodBounds('month', TODAY), ['2026-12-01', '2026-12-31']);
  assert.deepEqual(periodBounds('year', TODAY), ['2026-01-01', '2026-12-31']);

  const data = emptyData();
  data.strengthSessions = [strength('s1', TODAY, 100, 10), strength('s2', '2026-12-20', 200, 10)];
  data.cardioSessions = [cardio('c1', TODAY, 25, 6), cardio('c2', '2026-01-05', 40, 10)];

  const day = computePeriodStats(data, 'day', TODAY);
  assert.equal(day.activeDays, 1);
  assert.equal(day.volumeKg, 1000);
  assert.equal(day.cardioMinutes, 25);
  assert.equal(day.points, 20 + 10 + 25);

  const week = computePeriodStats(data, 'week', TODAY);
  assert.equal(week.activeDays, 1);
  assert.equal(week.volumeKg, 1000);

  const year = computePeriodStats(data, 'year', TODAY);
  assert.equal(year.activeDays, 3);
  assert.equal(year.volumeKg, 3000);
  assert.equal(year.cardioMinutes, 65);
  assert.equal(year.points, computePoints({ activeDays: 3, strengthVolume: 3000, cardioMinutes: 65 }));
});

test('buildUserStatsRow gera colunas do Neon com streak e período', () => {
  const data = emptyData();
  data.strengthSessions = [strength('s1', '2026-12-24', 80, 10), strength('s2', TODAY, 90, 10)];
  const row = buildUserStatsRow('user-1', data, { username: 'pedro', displayName: 'Pedro', avatarColor: '#FF8A5B' }, TODAY);
  assert.equal(row.user_id, 'user-1');
  assert.equal(row.username, 'pedro');
  assert.equal(row.week_active_days, 2);
  assert.equal(row.week_volume_kg, 1700);
  assert.equal(row.current_streak, 2);
  assert.equal(row.longest_streak, 2);
  assert.equal(row.last_trained_date, TODAY);
});

test('buildRanking ordena por pontos do período e atribui posições', () => {
  const rows: Partial<UserStatsRow>[] = [
    { user_id: 'u1', username: 'ana', display_name: 'Ana', week_points: 120, week_volume_kg: 1000, week_cardio_min: 30, week_active_days: 3, current_streak: 4, longest_streak: 6 },
    { user_id: 'u2', username: 'bob', display_name: 'Bob', week_points: 250, week_volume_kg: 3000, week_cardio_min: 60, week_active_days: 5, current_streak: 2, longest_streak: 3 },
    { user_id: 'u3', username: 'caio', display_name: 'Caio', day_points: 900, week_points: 100, week_volume_kg: 500, week_cardio_min: 10, week_active_days: 2 },
  ];

  const week = buildRanking(rows, 'week');
  assert.deepEqual(week.map((entry) => entry.username), ['bob', 'ana', 'caio']);
  assert.deepEqual(week.map((entry) => entry.position), [1, 2, 3]);
  assert.equal(week[0].points, 250);

  const day = buildRanking(rows, 'day');
  assert.equal(day[0].username, 'caio');
  assert.equal(day[0].points, 900);
  assert.equal(avatarColorForId('u1'), avatarColorForId('u1'));
});
