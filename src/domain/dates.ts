/**
 * Utilitários de data baseados em datas locais (YYYY-MM-DD).
 * Evitamos `toISOString()` para não sofrer deslocamento de fuso horário.
 */

export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;
export const MONTHS_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;
export const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;
export const WEEKDAYS_LONG = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Converte um Date local em chave YYYY-MM-DD. */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Cria um Date local ao meio-dia (mais seguro contra mudanças de horário de verão). */
export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now);
}

export function addDaysKey(key: string, amount: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

/** Diferença em dias: positivo se `a` for depois de `b`. */
export function diffDays(a: string, b: string): number {
  const ms = parseDateKey(a).getTime() - parseDateKey(b).getTime();
  return Math.round(ms / 86_400_000);
}

/** Segunda-feira da semana da data informada. */
export function startOfWeekKey(key: string): string {
  const date = parseDateKey(key);
  const weekDay = (date.getDay() + 6) % 7; // 0 = segunda ... 6 = domingo
  return addDaysKey(key, -weekDay);
}

export function endOfWeekKey(key: string): string {
  return addDaysKey(startOfWeekKey(key), 6);
}

export function isValidDateKey(key: unknown): key is string {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function formatShortDate(key: string): string {
  const date = parseDateKey(key);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatLongDate(key: string): string {
  const date = parseDateKey(key);
  return `${date.getDate()} de ${MONTHS_LONG[date.getMonth()]}`;
}

export function formatDateWithWeekday(key: string): string {
  const date = parseDateKey(key);
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatLongDateWithWeekday(key: string): string {
  const date = parseDateKey(key);
  const weekday = WEEKDAYS_LONG[date.getDay()];
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]}`;
}

export function formatNumericDate(key: string, includeYear = false): string {
  const date = parseDateKey(key);
  const base = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
  return includeYear ? `${base}/${date.getFullYear()}` : base;
}

export function formatDateBadge(key: string): { day: string; month: string } {
  const date = parseDateKey(key);
  return { day: pad2(date.getDate()), month: MONTHS_SHORT[date.getMonth()].toUpperCase() };
}

export function formatRelativeDate(key: string, today: string = todayKey()): string {
  const diff = diffDays(key, today);
  if (diff === 0) return 'Hoje';
  if (diff === -1) return 'Ontem';
  if (diff === 1) return 'Amanhã';
  const date = parseDateKey(key);
  const current = parseDateKey(today);
  const sameYear = date.getFullYear() === current.getFullYear();
  return `${formatShortDate(key)}${sameYear ? '' : ` ${date.getFullYear()}`}`;
}

export function formatRelativeDateLong(key: string, today: string = todayKey()): string {
  const diff = diffDays(key, today);
  if (diff === 0) return 'Hoje';
  if (diff === -1) return 'Ontem';
  if (diff === 1) return 'Amanhã';
  return formatLongDate(key);
}

export function formatWeekdayShort(key: string): string {
  return WEEKDAYS_SHORT[parseDateKey(key).getDay()];
}

export function getDayOfWeek(key: string): number {
  return parseDateKey(key).getDay();
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function todayLongLabel(now: Date = new Date()): string {
  return formatLongDateWithWeekday(toDateKey(now));
}

export function isFutureDate(key: string, today: string = todayKey()): boolean {
  return key > today;
}

export interface DateStepperLabel {
  primary: string;
  secondary: string;
}

export function getDateStepperLabel(key: string, today: string = todayKey()): DateStepperLabel {
  const diff = diffDays(key, today);
  let primary: string;
  if (diff === 0) primary = 'Hoje';
  else if (diff === -1) primary = 'Ontem';
  else if (diff === 1) primary = 'Amanhã';
  else primary = formatDateWithWeekday(key);
  return { primary, secondary: formatLongDate(key) };
}
