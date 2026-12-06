/** Civil dates use Gregorian arithmetic. UTC is an arithmetic frame only. */
export const firstCalendarDate = '0001-01-01';
export const lastCalendarDate = '9999-12-31';

export function calendarDateParts(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function calendarDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value) || value < firstCalendarDate) return false;
  const date = calendarDateParts(value);
  return Number.isFinite(date.getTime()) && calendarDateString(date) === value;
}

export function localCalendarToday(date: Date): string {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}

export function clampCalendarDate(value: string, min: string | null, max: string | null): string {
  if (min !== null && value < min) return min;
  if (max !== null && value > max) return max;
  return value;
}

export function shiftCalendarDays(value: string, amount: number): string | null {
  const date = calendarDateParts(value);
  date.setUTCDate(date.getUTCDate() + amount);
  const result = calendarDateString(date);
  return isCalendarDate(result) ? result : null;
}

export function shiftCalendarMonths(value: string, amount: number): string | null {
  const date = calendarDateParts(value);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + amount, 1);
  const result = calendarDateString(date);
  if (!isCalendarDate(result)) return null;
  const last = calendarDateParts(result);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, last.getUTCDate()));
  return calendarDateString(date);
}

export function calendarWeekOffset(value: string, firstWeekday: number): number {
  return (calendarDateParts(value).getUTCDay() - firstWeekday + 7) % 7;
}

export function calendarWeeks(value: string, firstWeekday: number): readonly (readonly (string | null)[])[] {
  const first = `${value.slice(0, 7)}-01`;
  const start = calendarWeekOffset(first, firstWeekday);
  const end = shiftCalendarMonths(first, 1);
  const days = end === null ? 31 : (calendarDateParts(end).getTime() - calendarDateParts(first).getTime()) / 86400000;
  return Array.from({length: Math.ceil((start + days) / 7)}, (_, week) =>
    Array.from({length: 7}, (_, column) => shiftCalendarDays(first, week * 7 + column - start)));
}
