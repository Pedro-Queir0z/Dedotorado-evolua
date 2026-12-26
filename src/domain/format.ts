/**
 * Formatação pt-BR feita à mão para ter o mesmo resultado no iOS, Android e web.
 */

import type { WorkoutSet } from './types';

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatDecimal(value: number, maxDecimals = 2, minDecimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = round(value, maxDecimals);
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  const fixed = safe.toFixed(maxDecimals);
  let [integerPart, decimalPart = ''] = fixed.split('.');
  decimalPart = decimalPart.replace(/0+$/, '');
  if (decimalPart.length < minDecimals) decimalPart = decimalPart.padEnd(minDecimals, '0');
  integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimalPart ? `${integerPart},${decimalPart}` : integerPart;
}

export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Quantidade de carga sem unidade: 42,5 / 30 / 12,25 */
export function formatLoad(weightKg: number): string {
  return formatDecimal(weightKg, 2, 0);
}

/** Carga com unidade: 42,5 kg */
export function formatWeight(weightKg: number): string {
  return `${formatDecimal(weightKg, 2, 0)} kg`;
}

/** Volume total em kg, sem casas decimais: 12.450 kg */
export function formatVolume(volumeKg: number): string {
  return `${formatInteger(volumeKg)} kg`;
}

/** Números grandes para eixos e rótulos de gráfico: 12,4k */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${formatDecimal(value / 1_000_000, 1)}mi`;
  if (abs >= 10_000) return `${formatDecimal(value / 1000, 0)}k`;
  if (abs >= 1000) return `${formatDecimal(value / 1000, 1)}k`;
  return formatDecimal(value, abs < 10 ? 1 : 0);
}

export function formatDistance(distanceKm: number): string {
  return `${formatDecimal(distanceKm, 2, 0)} km`;
}

export function formatDuration(totalMinutes: number): string {
  const total = Math.max(0, Math.round(totalMinutes));
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}min`;
}

/** Versão curta para gráficos e espaços reduzidos: 1h15 / 45m */
export function formatDurationCompact(totalMinutes: number): string {
  const total = Math.max(0, Math.round(totalMinutes));
  if (total < 60) return `${total}m`;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h${String(minutes).padStart(2, '0')}`;
}

export function formatSpeed(kmh: number): string {
  if (!Number.isFinite(kmh) || kmh <= 0) return '0 km/h';
  return `${formatDecimal(kmh, 1, 1)} km/h`;
}

export function formatPercent(value: number, showSign = true): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Math.round(value);
  const sign = showSign && rounded > 0 ? '+' : '';
  return `${sign}${rounded}%`;
}

export function formatTrendPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '';
  const rounded = Math.round(value);
  if (rounded === 0) return '0%';
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

export function formatLoadDelta(deltaKg: number): string {
  if (!Number.isFinite(deltaKg)) return '';
  const rounded = round(deltaKg, 2);
  if (rounded === 0) return '0 kg';
  const abs = formatDecimal(Math.abs(rounded), 2, 0);
  return `${rounded > 0 ? '+' : '−'}${abs} kg`;
}

export function formatRepsDelta(deltaReps: number): string {
  if (!Number.isFinite(deltaReps)) return '';
  const rounded = Math.round(deltaReps);
  if (rounded === 0) return '0 rep';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} rep`;
}

export function formatKmDelta(deltaKm: number): string {
  if (!Number.isFinite(deltaKm)) return '';
  const rounded = round(deltaKm, 2);
  if (rounded === 0) return '0 km';
  return `${rounded > 0 ? '+' : '−'}${formatDecimal(Math.abs(rounded), 2, 0)} km`;
}

export function formatMinDelta(deltaMin: number): string {
  if (!Number.isFinite(deltaMin)) return '';
  const rounded = Math.round(deltaMin);
  if (rounded === 0) return '0 min';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)} min`;
}

/** Resumo curto de uma série: "42,5 kg × 10" ou "Corpo × 15". */
export function formatSetShort(set: WorkoutSet): string {
  if (set.weightKg <= 0) return `Corpo × ${set.reps}`;
  return `${formatDecimal(set.weightKg, 2, 0)} kg × ${set.reps}`;
}

/** Lista de séries para o histórico: "42,5 kg × 10 · 42,5 kg × 9 · 37,5 kg × 8" */
export function formatSetsSummary(sets: WorkoutSet[], separator = '  ·  '): string {
  return sets.map(formatSetShort).join(separator);
}

/** Série principal (maior carga e, em empate, mais repetições). */
export function formatTopSet(sets: WorkoutSet[]): string {
  if (sets.length === 0) return '—';
  let best = sets[0];
  for (const set of sets) {
    if (set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.reps > best.reps)) {
      best = set;
    }
  }
  return formatSetShort(best);
}

/** "3 séries" / "1 série" */
export function formatSetCount(count: number): string {
  return `${count} ${count === 1 ? 'série' : 'séries'}`;
}

export function parseNumberInput(text: string): number | null {
  const cleaned = text.trim().replace(/\s/g, '').replace(',', '.');
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/** Mantém apenas dígitos e uma vírgula decimal enquanto o usuário digita. */
export function sanitizeDecimalInput(value: string): string {
  const normalized = value.replace(/\./g, ',').replace(/[^0-9,]/g, '');
  const [integerPart, ...rest] = normalized.split(',');
  if (rest.length === 0) return integerPart.slice(0, 5);
  return `${integerPart.slice(0, 5)},${rest.join('').slice(0, 2)}`;
}

export function sanitizeIntegerInput(value: string): string {
  return value.replace(/[^0-9]/g, '').slice(0, 4);
}

/** "30" a partir de 30; "30,5" a partir de 30.5 — para preencher inputs. */
export function numberToInput(value: number, decimals = 2): string {
  return formatDecimal(value, decimals, 0);
}
