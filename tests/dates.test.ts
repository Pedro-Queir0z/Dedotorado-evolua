import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addDaysKey,
  diffDays,
  endOfWeekKey,
  formatDateBadge,
  formatDateWithWeekday,
  formatLongDate,
  formatLongDateWithWeekday,
  formatNumericDate,
  formatRelativeDate,
  formatRelativeDateLong,
  formatShortDate,
  formatWeekdayShort,
  getDateStepperLabel,
  getDayOfWeek,
  getGreeting,
  isFutureDate,
  isValidDateKey,
  parseDateKey,
  startOfWeekKey,
  toDateKey,
  todayKey,
  todayLongLabel,
} from '../src/domain/dates';

test('toDateKey e todayKey usam data local', () => {
  const local = new Date(2026, 11, 23, 23, 59, 59);
  assert.equal(toDateKey(local), '2026-12-23');
  assert.equal(todayKey(local), '2026-12-23');
  // 1º de janeiro às 00:05 local continua sendo 1º de janeiro (sem deslocamento de fuso).
  assert.equal(todayKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
});

test('parseDateKey cria data local ao meio-dia', () => {
  const date = parseDateKey('2026-12-23');
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 23);
  assert.equal(date.getHours(), 12);
});

test('addDaysKey atravessa mês, ano e ano bissexto', () => {
  assert.equal(addDaysKey('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysKey('2027-01-01', -1), '2026-12-31');
  assert.equal(addDaysKey('2024-02-28', 1), '2024-02-29');
  assert.equal(addDaysKey('2025-02-28', 1), '2025-03-01');
  assert.equal(addDaysKey('2026-12-23', 0), '2026-12-23');
  assert.equal(addDaysKey('2026-12-23', 30), '2027-01-22');
});

test('diffDays conta dias entre datas locais', () => {
  assert.equal(diffDays('2026-12-23', '2026-12-20'), 3);
  assert.equal(diffDays('2026-12-20', '2026-12-23'), -3);
  assert.equal(diffDays('2027-01-01', '2026-12-31'), 1);
  assert.equal(diffDays('2026-12-23', '2026-12-23'), 0);
  // Atravessa mudança de horário de verão em fusos que têm DST.
  assert.equal(diffDays('2026-03-09', '2026-03-07'), 2);
});

test('semana civil vai de segunda a domingo', () => {
  // 2026-12-23 é quarta-feira.
  assert.equal(startOfWeekKey('2026-12-23'), '2026-12-21');
  assert.equal(endOfWeekKey('2026-12-23'), '2026-12-27');
  // Segunda e domingo pertencem à mesma semana.
  assert.equal(startOfWeekKey('2026-12-21'), '2026-12-21');
  assert.equal(startOfWeekKey('2026-12-27'), '2026-12-21');
  assert.equal(endOfWeekKey('2026-12-27'), '2026-12-27');
  // Virada de mês/ano.
  assert.equal(startOfWeekKey('2027-01-01'), '2026-12-28');
  assert.equal(endOfWeekKey('2027-01-01'), '2027-01-03');
});

test('isValidDateKey valida formato e existência da data', () => {
  assert.equal(isValidDateKey('2026-12-23'), true);
  assert.equal(isValidDateKey('2024-02-29'), true);
  assert.equal(isValidDateKey('2025-02-29'), false);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('2026-00-10'), false);
  assert.equal(isValidDateKey('23/12/2026'), false);
  assert.equal(isValidDateKey('2026-12-23T10:00:00'), false);
  assert.equal(isValidDateKey(null), false);
  assert.equal(isValidDateKey(20261223), false);
});

test('formatação de datas em pt-BR', () => {
  assert.equal(formatShortDate('2026-12-23'), '23 dez');
  assert.equal(formatShortDate('2026-01-05'), '5 jan');
  assert.equal(formatLongDate('2026-12-23'), '23 de dezembro');
  assert.equal(formatDateWithWeekday('2026-12-23'), 'qua, 23 dez');
  assert.equal(formatLongDateWithWeekday('2026-12-23'), 'Quarta-feira, 23 de dezembro');
  assert.equal(formatLongDateWithWeekday('2026-12-27'), 'Domingo, 27 de dezembro');
  assert.equal(formatNumericDate('2026-12-23'), '23/12');
  assert.equal(formatNumericDate('2026-12-23', true), '23/12/2026');
  assert.deepEqual(formatDateBadge('2026-12-05'), { day: '05', month: 'DEZ' });
  assert.equal(formatWeekdayShort('2026-12-23'), 'qua');
  assert.equal(formatWeekdayShort('2026-12-27'), 'dom');
  assert.equal(getDayOfWeek('2026-12-21'), 1);
});

test('formatRelativeDate usa Hoje/Ontem/Amanhã e omite ano quando é o mesmo', () => {
  const today = '2026-12-23';
  assert.equal(formatRelativeDate('2026-12-23', today), 'Hoje');
  assert.equal(formatRelativeDate('2026-12-22', today), 'Ontem');
  assert.equal(formatRelativeDate('2026-12-24', today), 'Amanhã');
  assert.equal(formatRelativeDate('2026-12-20', today), '20 dez');
  assert.equal(formatRelativeDate('2025-12-20', today), '20 dez 2025');
  assert.equal(formatRelativeDateLong('2026-12-23', today), 'Hoje');
  assert.equal(formatRelativeDateLong('2026-12-22', today), 'Ontem');
  assert.equal(formatRelativeDateLong('2026-12-20', today), '20 de dezembro');
});

test('getDateStepperLabel destaca datas próximas', () => {
  const today = '2026-12-23';
  assert.deepEqual(getDateStepperLabel('2026-12-23', today), { primary: 'Hoje', secondary: '23 de dezembro' });
  assert.deepEqual(getDateStepperLabel('2026-12-22', today), { primary: 'Ontem', secondary: '22 de dezembro' });
  assert.deepEqual(getDateStepperLabel('2026-12-24', today), { primary: 'Amanhã', secondary: '24 de dezembro' });
  assert.deepEqual(getDateStepperLabel('2026-12-21', today), { primary: 'seg, 21 dez', secondary: '21 de dezembro' });
});

test('saudação e rótulo longo seguem o horário local', () => {
  assert.equal(getGreeting(new Date(2026, 11, 23, 5, 0)), 'Bom dia');
  assert.equal(getGreeting(new Date(2026, 11, 23, 11, 59)), 'Bom dia');
  assert.equal(getGreeting(new Date(2026, 11, 23, 12, 0)), 'Boa tarde');
  assert.equal(getGreeting(new Date(2026, 11, 23, 17, 59)), 'Boa tarde');
  assert.equal(getGreeting(new Date(2026, 11, 23, 18, 0)), 'Boa noite');
  assert.equal(getGreeting(new Date(2026, 11, 23, 23, 59)), 'Boa noite');
  assert.equal(todayLongLabel(new Date(2026, 11, 23, 10, 0)), 'Quarta-feira, 23 de dezembro');
});

test('isFutureDate compara chaves de data', () => {
  assert.equal(isFutureDate('2026-12-24', '2026-12-23'), true);
  assert.equal(isFutureDate('2026-12-23', '2026-12-23'), false);
  assert.equal(isFutureDate('2026-12-22', '2026-12-23'), false);
});
