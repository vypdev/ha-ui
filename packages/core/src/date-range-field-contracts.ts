import {calendarDateParts, isCalendarDate, localCalendarToday, shiftCalendarDays} from './calendar-date.js';
import {dateFieldState, type DatePickerLabels} from './date-field-contracts.js';
import {presentationText} from './presentation-text.js';
import {timeFieldClock, timeFieldParts, timeFieldValue, type TimeFieldClock} from './time-field-contracts.js';

export interface DateRangePoint {
  readonly date: string;
  readonly time: string | null;
}

export interface DateRange {
  readonly start: DateRangePoint;
  readonly end: DateRangePoint;
}
export type DateRangeValue = DateRange | null;

export interface DateRangeDraft {
  readonly start: DateRangePoint | null;
  readonly end: DateRangePoint | null;
}

export interface DateRangeConstraints {
  readonly min: string | null;
  readonly max: string | null;
  readonly required: boolean;
}

export interface DateRangePreset {
  readonly id: string;
  readonly label: string;
  readonly value: DateRange;
}

export interface DateRangeLabels extends DatePickerLabels {
  readonly empty: string;
  readonly presets: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly partial: string;
  readonly order: string;
  readonly previousRange: string;
  readonly nextRange: string;
}

export interface DateRangeFieldState extends DateRangeConstraints {
  readonly label: string;
  readonly description: string;
  readonly locale: string;
  readonly today: string | null;
  readonly firstWeekday: number | null;
  readonly readOnly: boolean;
  readonly clearable: boolean;
  readonly timePicker: boolean;
  readonly clock?: TimeFieldClock;
  readonly navigation: boolean;
  readonly appearance?: 'field' | 'toolbar';
  readonly error: string;
  readonly labels: DateRangeLabels;
  readonly presets: readonly DateRangePreset[];
}

export type DateRangeReason = 'select' | 'preset' | 'previous' | 'next' | 'clear' | 'reset' | 'restore' | 'autocomplete';
export interface DateRangeIntent {
  readonly value: DateRange | null;
  readonly reason: DateRangeReason;
  readonly presetId?: string;
}

export class DateRangeInputError extends Error {
  readonly code = 'invalid_date_range';

  constructor() {
    super('invalid_date_range');
    this.name = 'DateRangeInputError';
  }
}

export const emptyDateRangeDraft: DateRangeDraft = Object.freeze({start: null, end: null});

function ownData(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new DateRangeInputError();
  const fields: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new DateRangeInputError();
    fields[key] = descriptor.value;
  }
  return fields;
}

function point(raw: unknown): DateRangePoint | null {
  if (raw === null) return null;
  const {date, time = null} = ownData(raw, ['date', 'time']);
  if (!isCalendarDate(date)) throw new DateRangeInputError();
  try { return Object.freeze({date, time: timeFieldValue(time)}); }
  catch { throw new DateRangeInputError(); }
}

function clockMillis(value: string): number {
  const {hour, minute, second, millisecond} = timeFieldParts(value);
  return ((hour * 60 + minute) * 60 + second) * 1000 + millisecond;
}

function ordered(start: DateRangePoint, end: DateRangePoint): boolean {
  if (start.date !== end.date) return start.date < end.date;
  return start.time === null || end.time === null || clockMillis(start.time) <= clockMillis(end.time);
}

export function dateRangeDraft(raw: unknown): DateRangeDraft {
  const {start = null, end = null} = ownData(raw, ['start', 'end']);
  return Object.freeze({start: point(start), end: point(end)});
}

export function dateRangeValue(raw: unknown): DateRange | null {
  if (raw === null) return null;
  const {start, end} = dateRangeDraft(raw);
  if (start === null || end === null || !ordered(start, end)) throw new DateRangeInputError();
  return Object.freeze({start, end});
}

export function dateRangeValidity(draft: DateRangeDraft, bounds: DateRangeConstraints) {
  const {start, end} = draft;
  const {min, max, required} = bounds;
  const valueMissing = required && start === null && end === null;
  const incomplete = (start === null) !== (end === null);
  const outOfOrder = start !== null && end !== null && !ordered(start, end);
  const dates = [start?.date, end?.date].filter(date => date !== undefined);
  const rangeUnderflow = min !== null && dates.some(date => date < min);
  const rangeOverflow = max !== null && dates.some(date => date > max);
  return Object.freeze({valueMissing, incomplete, outOfOrder, rangeUnderflow, rangeOverflow});
}

export function dateRangeFieldValidity(value: DateRangeValue, state: DateRangeFieldState) {
  const {valueMissing, rangeUnderflow, rangeOverflow} = dateRangeValidity(value ?? emptyDateRangeDraft, state);
  const flags = {valueMissing, rangeUnderflow, rangeOverflow, customError: state.error !== ''};
  const message = state.error || (valueMissing ? state.labels.required : rangeUnderflow || rangeOverflow ? state.labels.bounds : '');
  return {flags, message};
}

/** Calendar selection restarts a completed pair and accepts earlier second days. */
export function selectDateRangeDay(draft: DateRangeDraft, day: string): DateRangeDraft {
  if (!isCalendarDate(day)) throw new DateRangeInputError();
  const selected = Object.freeze({date: day, time: null});
  if (draft.start === null || draft.end !== null) return Object.freeze({start: selected, end: null});
  if (day < draft.start.date) return Object.freeze({start: selected, end: draft.start});
  return Object.freeze({start: draft.start, end: selected});
}

const labelsEn: DateRangeLabels = {title: 'Select date range', close: 'Close', clear: 'Clear range', previous: 'Previous month', next: 'Next month',
  today: 'Today', cancel: 'Cancel', confirm: 'Select', required: 'Select a date range.', bounds: 'Select dates within the allowed range.',
  empty: 'Select a date range', presets: 'Preset ranges', startTime: 'Time from', endTime: 'Time to',
  partial: 'Select both dates.', order: 'The end must be at or after the start.', previousRange: 'Previous range', nextRange: 'Next range'};
const labelsEs: DateRangeLabels = {title: 'Seleccionar intervalo de fechas', close: 'Cerrar', clear: 'Borrar intervalo', previous: 'Mes anterior', next: 'Mes siguiente',
  today: 'Hoy', cancel: 'Cancelar', confirm: 'Seleccionar', required: 'Selecciona un intervalo de fechas.', bounds: 'Selecciona fechas dentro del intervalo permitido.',
  empty: 'Selecciona un intervalo de fechas', presets: 'Intervalos predefinidos', startTime: 'Tiempo desde', endTime: 'Tiempo hasta',
  partial: 'Selecciona las dos fechas.', order: 'El final debe ser igual o posterior al inicio.', previousRange: 'Intervalo anterior', nextRange: 'Intervalo siguiente'};

function presetId(id: unknown): string {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/u.test(id)) throw new DateRangeInputError();
  return id;
}

export function dateRangeFieldState(raw: unknown): DateRangeFieldState {
  const {label, description, locale, min = null, max, today, firstWeekday, required, readOnly, clearable,
    timePicker = false, clock = 'locale', navigation = true, appearance = 'field', error, labels = {}, presets = []} = ownData(raw,
    ['label', 'description', 'locale', 'min', 'max', 'today', 'firstWeekday', 'required', 'readOnly', 'clearable', 'timePicker', 'clock', 'navigation', 'appearance', 'error', 'labels', 'presets']);
  if (typeof timePicker !== 'boolean' || typeof navigation !== 'boolean' || !Array.isArray(presets) || presets.length > 64) throw new DateRangeInputError();
  if ((appearance !== 'field' && appearance !== 'toolbar') || (clock !== 'locale' && clock !== 12 && clock !== 24)) throw new DateRangeInputError();
  let field;
  try { field = dateFieldState({label, description, locale, min, max, today, firstWeekday, required, readOnly, clearable, error}); }
  catch { throw new DateRangeInputError(); }
  const translation = {...(new Intl.Locale(field.locale).language === 'es' ? labelsEs : labelsEn)};
  for (const [key, value] of Object.entries(ownData(labels, Object.keys(translation)))) {
    if (!presentationText(value, 160)) throw new DateRangeInputError();
    translation[key as keyof DateRangeLabels] = value;
  }
  const ids = new Set<string>();
  const entries = Array.from({length: presets.length}, (_, index) => {
    const descriptor = Object.getOwnPropertyDescriptor(presets, index);
    if (descriptor === undefined || !('value' in descriptor)) throw new DateRangeInputError();
    const {id, label: caption, value: input} = ownData(descriptor.value, ['id', 'label', 'value']);
    const key = presetId(id), value = dateRangeValue(input);
    if (ids.has(key) || !presentationText(caption, 160) || value === null) throw new DateRangeInputError();
    ids.add(key);
    return Object.freeze({id: key, label: caption, value});
  });
  return Object.freeze({label: field.label, description: field.description, locale: field.locale, min: field.min, max: field.max,
    today: field.today, firstWeekday: field.firstWeekday, required: field.required, readOnly: field.readOnly,
    clearable: field.clearable, timePicker, clock, navigation, appearance, error: field.error, labels: Object.freeze(translation), presets: Object.freeze(entries)});
}

export function dateRangeIntent(raw: unknown): DateRangeIntent {
  const {value: input, reason, presetId: id} = ownData(raw, ['value', 'reason', 'presetId']);
  const value = dateRangeValue(input);
  switch (reason) {
    case 'preset':
      if (value === null) throw new DateRangeInputError();
      return Object.freeze({value, reason, presetId: presetId(id)});
    case 'select': case 'previous': case 'next':
      if (value === null || id !== undefined) throw new DateRangeInputError();
      break;
    case 'clear':
      if (value !== null || id !== undefined) throw new DateRangeInputError();
      break;
    case 'reset': case 'restore': case 'autocomplete':
      if (id !== undefined) throw new DateRangeInputError();
      break;
    default: throw new DateRangeInputError();
  }
  return Object.freeze({value, reason});
}

export function dateRangeFormValue(value: DateRange | null): string {
  return value === null ? '' : JSON.stringify(value);
}

export function restoreDateRange(raw: unknown): DateRange | null {
  if (raw === '') return null;
  if (typeof raw !== 'string' || raw.length > 180) throw new DateRangeInputError();
  let data: unknown;
  try { data = JSON.parse(raw); } catch { throw new DateRangeInputError(); }
  return dateRangeValue(data);
}

export function formatDateRange(value: DateRange | null, state: DateRangeFieldState): string {
  if (value === null) return '';
  const {locale, timePicker, clock = 'locale', appearance} = state;
  const toolbar = appearance === 'toolbar';
  const displayClock = toolbar || clock !== 'locale' ? timeFieldClock({locale, clock}) : undefined;
  const hourCycle = displayClock === 24 ? 'h23' : displayClock === 12 ? 'h12' : undefined;
  const currentYear = toolbar ? (state.today ?? localCalendarToday(new Date())).slice(0, 4) : '';
  const format = (point: DateRangePoint) => {
    const calendarDay = calendarDateParts(point.date);
    const date: Intl.DateTimeFormatOptions = {calendar: 'gregory', timeZone: 'UTC', month: 'short', day: 'numeric',
      year: point.date.slice(0, 4) === currentYear ? undefined : 'numeric'};
    if (!timePicker || point.time === null) return new Intl.DateTimeFormat(locale, date).format(calendarDay);
    const {hour, minute, second, millisecond, precision} = timeFieldParts(point.time);
    calendarDay.setUTCHours(hour, minute, second, millisecond);
    const time: Intl.DateTimeFormatOptions = {timeZone: 'UTC', hour: displayClock === 24 ? '2-digit' : 'numeric', hourCycle, minute: '2-digit',
      second: toolbar || precision === 'minute' ? undefined : '2-digit',
      fractionalSecondDigits: !toolbar && precision === 'millisecond' ? 3 : undefined};
    if (toolbar) return new Intl.DateTimeFormat(locale, {...date, ...time}).format(calendarDay);
    return `${new Intl.DateTimeFormat(locale, date).format(calendarDay)}, ${new Intl.DateTimeFormat(locale, time).format(calendarDay)}`;
  };
  return `${format(value.start)} – ${format(value.end)}`;
}

const dayMilliseconds = 86_400_000;

/** Move by whole occupied days for date-only ranges and by elapsed civil time when both ends have times. */
export function shiftDateRange(value: DateRange, direction: -1 | 1): DateRange | null {
  const {start, end} = value;
  const firstDay = calendarDateParts(start.date).getTime(), lastDay = calendarDateParts(end.date).getTime();
  if (start.time === null || end.time === null) {
    const days = ((lastDay - firstDay) / dayMilliseconds + 1) * direction;
    const startDate = shiftCalendarDays(start.date, days), endDate = shiftCalendarDays(end.date, days);
    return startDate === null || endDate === null ? null : dateRangeValue({start: {...start, date: startDate}, end: {...end, date: endDate}});
  }
  const startTime = firstDay + clockMillis(start.time), endTime = lastDay + clockMillis(end.time);
  const shift = (endTime - startTime || dayMilliseconds) * direction;
  const format = (position: number, precision: number) => {
    const [date, time] = new Date(position + shift).toISOString().split('T');
    if (!isCalendarDate(date)) return null;
    const clock = time.slice(0, -1);
    const length = clock.slice(6) === '00.000' && precision === 5 ? 5 :
      clock.slice(9) === '000' && precision <= 8 ? 8 : Math.max(precision, clock.replace(/0+$/u, '').length);
    return {date, time: clock.slice(0, length)};
  };
  const first = format(startTime, start.time.length), last = format(endTime, end.time.length);
  return first === null || last === null ? null : dateRangeValue({start: first, end: last});
}
