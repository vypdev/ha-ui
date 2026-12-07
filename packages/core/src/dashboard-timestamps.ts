import {calendarWeekStart} from './calendar-week.js';

export const stateTimestampFormats = ['relative', 'total', 'date', 'time', 'datetime'] as const;
type Format = typeof stateTimestampFormats[number];
export type StateTimestampFormat = Format | Readonly<{type: Format; style?: 'short' | 'long'}>;
export type StateTimestamp = Readonly<{kind: 'timestamp'; value: number; format: StateTimestampFormat}>;

interface TimestampContext {
  readonly locale: string;
  readonly now?: number;
  readonly timeZone?: string;
  readonly clock?: '12' | '24';
  readonly firstWeekday?: number;
}

export function isRunningTimestamp(format: StateTimestampFormat): boolean {
  const type = typeof format === 'string' ? format : format.type;
  return type === 'relative' || type === 'total';
}

function localDay(date: Date): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

function relativeInterval(from: number, to: number, context: TimestampContext): [number, Intl.RelativeTimeFormatUnit] {
  const seconds = (from - to) / 1_000;
  if (Math.abs(seconds) < 59) return [Math.round(seconds), 'second'];
  const minutes = seconds / 60;
  if (Math.abs(minutes) < 59) return [Math.round(minutes), 'minute'];
  const hours = minutes / 60;
  if (Math.abs(hours) < 22) return [Math.round(hours), 'hour'];

  const fromDate = new Date(from);
  const toDate = new Date(to);
  const days = localDay(fromDate) - localDay(toDate);
  if (days === 0) return [Math.round(hours), 'hour'];
  if (Math.abs(days) < 5) return [days, 'day'];

  const weekStart = calendarWeekStart(context.locale, context.firstWeekday ?? null);
  const fromOffset = (fromDate.getDay() - weekStart + 7) % 7;
  const toOffset = (toDate.getDay() - weekStart + 7) % 7;
  const weeks = (days - fromOffset + toOffset) / 7;
  if (weeks === 0) return [days, 'day'];
  if (Math.abs(weeks) < 4) return [weeks, 'week'];

  const years = fromDate.getFullYear() - toDate.getFullYear();
  const months = years * 12 + fromDate.getMonth() - toDate.getMonth();
  if (months === 0) return [weeks, 'week'];
  return Math.abs(months) < 11 || years === 0 ? [months, 'month'] : [years, 'year'];
}

export function formatDashboardTimestamp(timestamp: StateTimestamp, context: TimestampContext, now: number): string {
  const {value, format} = timestamp;
  const {locale, timeZone, clock} = context;
  const {type, style = 'long'} = typeof format === 'string' ? {type: format} : format;
  if (type === 'relative' || type === 'total') {
    const [amount, unit] = type === 'relative' ? relativeInterval(value, now, context) : relativeInterval(now, value, context);
    const displayed = type === 'relative'
      ? new Intl.RelativeTimeFormat(locale, {numeric: 'auto', style}).format(amount, unit)
      : new Intl.NumberFormat(locale, {style: 'unit', unit, unitDisplay: style}).format(Math.abs(amount));
    const [first] = displayed;
    return first.toUpperCase() + displayed.slice(first.length);
  }

  const numeric = style === 'short';
  const date: Intl.DateTimeFormatOptions = {year: 'numeric', month: numeric ? 'numeric' : 'long', day: 'numeric'};
  if (type === 'date') return new Intl.DateTimeFormat(locale, {...date, timeZone}).format(value);
  // Match Home Assistant's language-based clock choice when the app supplies no override.
  const twelveHours = clock === undefined ? new Date(2023, 0, 1, 22).toLocaleString(locale).includes('10') : clock === '12';
  const time: Intl.DateTimeFormatOptions = {
    hour: type === 'datetime' && !numeric && !twelveHours ? '2-digit' : 'numeric',
    minute: '2-digit', hourCycle: twelveHours ? 'h12' : 'h23',
  };
  if (type === 'time') {
    if (typeof format !== 'string' && format.style === 'long') {
      time.hour = twelveHours ? 'numeric' : '2-digit';
      time.second = '2-digit';
    }
    return new Intl.DateTimeFormat(locale, {...time, timeZone}).format(value);
  }
  if (numeric) {
    const day = new Intl.DateTimeFormat(locale, {...date, timeZone}).format(value);
    return `${day}, ${new Intl.DateTimeFormat(locale, {...time, timeZone}).format(value)}`;
  }
  return new Intl.DateTimeFormat(locale, {...date, ...time, timeZone}).format(value);
}
