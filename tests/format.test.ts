import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  formatCompact,
  formatDecimal,
  formatDistance,
  formatDuration,
  formatDurationCompact,
  formatInteger,
  formatKmDelta,
  formatLoad,
  formatLoadDelta,
  formatMinDelta,
  formatPercent,
  formatRepsDelta,
  formatSetCount,
  formatSetShort,
  formatSetsSummary,
  formatSpeed,
  formatTopSet,
  formatTrendPercent,
  formatVolume,
  formatWeight,
  numberToInput,
  parseNumberInput,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from '../src/domain/format';

test('formatDecimal e formatInteger usam separadores pt-BR', () => {
  assert.equal(formatDecimal(42.5), '42,5');
  assert.equal(formatDecimal(42.567), '42,57');
  assert.equal(formatDecimal(30), '30');
  assert.equal(formatDecimal(30, 2, 2), '30,00');
  assert.equal(formatDecimal(12.5, 2, 2), '12,50');
  assert.equal(formatDecimal(1234.5, 1), '1.234,5');
  assert.equal(formatDecimal(-0.0001, 2), '0');
  assert.equal(formatDecimal(Number.NaN), '0');
  assert.equal(formatInteger(1234567), '1.234.567');
  assert.equal(formatInteger(999.6), '1.000');
  assert.equal(formatInteger(Number.POSITIVE_INFINITY), '0');
});

test('formatos de carga, volume, distância e velocidade', () => {
  assert.equal(formatLoad(42.5), '42,5');
  assert.equal(formatLoad(12.25), '12,25');
  assert.equal(formatLoad(30), '30');
  assert.equal(formatWeight(42.5), '42,5 kg');
  assert.equal(formatVolume(12345.6), '12.346 kg');
  assert.equal(formatDistance(5), '5 km');
  assert.equal(formatDistance(5.256), '5,26 km');
  assert.equal(formatSpeed(12.345), '12,3 km/h');
  assert.equal(formatSpeed(0), '0 km/h');
  assert.equal(formatSpeed(Number.NaN), '0 km/h');
});

test('formatCompact encurta números grandes', () => {
  assert.equal(formatCompact(0), '0');
  assert.equal(formatCompact(9.5), '9,5');
  assert.equal(formatCompact(42), '42');
  assert.equal(formatCompact(1500), '1,5k');
  assert.equal(formatCompact(12345), '12k');
  assert.equal(formatCompact(987654), '988k');
  assert.equal(formatCompact(1250000), '1,3mi');
  assert.equal(formatCompact(Number.NaN), '0');
});

test('formatDuration e formatDurationCompact', () => {
  assert.equal(formatDuration(0), '0 min');
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(75), '1h 15min');
  assert.equal(formatDuration(119.6), '2h');
  assert.equal(formatDurationCompact(45), '45m');
  assert.equal(formatDurationCompact(60), '1h');
  assert.equal(formatDurationCompact(75), '1h15');
  assert.equal(formatDurationCompact(0), '0m');
  assert.equal(formatDuration(-10), '0 min');
  assert.equal(formatDurationCompact(-10), '0m');
});

test('percentuais e variações', () => {
  assert.equal(formatPercent(12.4), '+12%');
  assert.equal(formatPercent(-7.6, false), '-8%');
  assert.equal(formatPercent(0), '0%');
  assert.equal(formatPercent(Number.NaN), '0%');
  assert.equal(formatTrendPercent(7.4), '+7%');
  assert.equal(formatTrendPercent(-11.2), '-11%');
  assert.equal(formatTrendPercent(0.2), '0%');
  assert.equal(formatTrendPercent(null), '');

  assert.equal(formatLoadDelta(5), '+5 kg');
  assert.equal(formatLoadDelta(-2.5), '−2,5 kg');
  assert.equal(formatLoadDelta(0), '0 kg');
  assert.equal(formatLoadDelta(Number.NaN), '');
  assert.equal(formatRepsDelta(3), '+3 rep');
  assert.equal(formatRepsDelta(-1), '−1 rep');
  assert.equal(formatRepsDelta(0), '0 rep');
  assert.equal(formatKmDelta(1.5), '+1,5 km');
  assert.equal(formatKmDelta(-0.25), '−0,25 km');
  assert.equal(formatKmDelta(0), '0 km');
  assert.equal(formatMinDelta(10), '+10 min');
  assert.equal(formatMinDelta(-5), '−5 min');
  assert.equal(formatMinDelta(0), '0 min');
});

test('séries: resumo curto, top set e contagem', () => {
  const sets = [
    { weightKg: 40, reps: 10 },
    { weightKg: 50, reps: 8 },
    { weightKg: 50, reps: 9 },
    { weightKg: 0, reps: 15 },
  ];
  assert.equal(formatSetShort({ weightKg: 42.5, reps: 10 }), '42,5 kg × 10');
  assert.equal(formatSetShort({ weightKg: 0, reps: 15 }), 'Corpo × 15');
  assert.equal(
    formatSetsSummary(sets.slice(0, 2)),
    '40 kg × 10  ·  50 kg × 8',
  );
  assert.equal(formatTopSet(sets), '50 kg × 9');
  assert.equal(formatTopSet([{ weightKg: 0, reps: 12 }, { weightKg: 0, reps: 18 }]), 'Corpo × 18');
  assert.equal(formatTopSet([]), '—');
  assert.equal(formatSetCount(1), '1 série');
  assert.equal(formatSetCount(3), '3 séries');
});

test('parseNumberInput aceita vírgula, ponto e espaços', () => {
  assert.equal(parseNumberInput('42,5'), 42.5);
  assert.equal(parseNumberInput(' 42.5 '), 42.5);
  assert.equal(parseNumberInput('1 200,75'), 1200.75);
  assert.equal(parseNumberInput('0'), 0);
  assert.equal(parseNumberInput(''), null);
  assert.equal(parseNumberInput('   '), null);
  assert.equal(parseNumberInput('abc'), null);
  assert.equal(parseNumberInput('12,5,3'), null);
});

test('sanitizeDecimalInput e sanitizeIntegerInput limitam a digitação', () => {
  assert.equal(sanitizeDecimalInput('42.5'), '42,5');
  assert.equal(sanitizeDecimalInput('42,567'), '42,56');
  assert.equal(sanitizeDecimalInput('abc12,3'), '12,3');
  assert.equal(sanitizeDecimalInput('12,3,4'), '12,34');
  assert.equal(sanitizeDecimalInput('123456'), '12345');
  assert.equal(sanitizeDecimalInput(',5'), ',5');
  assert.equal(sanitizeIntegerInput('12a3'), '123');
  assert.equal(sanitizeIntegerInput('123456'), '1234');
  assert.equal(sanitizeIntegerInput(''), '');
});

test('numberToInput preenche inputs com vírgula e sem zeros sobrando', () => {
  assert.equal(numberToInput(30), '30');
  assert.equal(numberToInput(30.5), '30,5');
  assert.equal(numberToInput(30.567), '30,57');
  assert.equal(numberToInput(30.567, 3), '30,567');
  assert.equal(numberToInput(12.5, 1), '12,5');
});
