import {calendarDateParts, isCalendarDate} from './calendar-date.js';
import {presentationText} from './presentation-text.js';

export type DateFieldValue = string | null;
export type DateFieldReason = 'select' | 'clear' | 'reset' | 'restore' | 'autocomplete';
export interface DateFieldIntent {
  readonly value: DateFieldValue;
  readonly reason: DateFieldReason;
}

export interface DateFieldState {
  readonly label: string;
  readonly description: string;
  readonly locale: string;
  readonly min: DateFieldValue;
  readonly max: DateFieldValue;
  readonly today: DateFieldValue;
  readonly firstWeekday: number | null;
  readonly required: boolean;
  readonly readOnly: boolean;
  readonly hideLabel: boolean;
  readonly clearable: boolean;
  readonly error: string;
  readonly labels: Readonly<DatePickerLabels>;
}

export interface DatePickerLabels {
  readonly title: string;
  readonly close: string;
  readonly clear: string;
  readonly previous: string;
  readonly next: string;
  readonly today: string;
  readonly cancel: string;
  readonly confirm: string;
  readonly required: string;
  readonly bounds: string;
}

export class DateFieldInputError extends Error {
  readonly code = 'invalid_date_field';
  constructor() {
    super('invalid_date_field');
    this.name = 'DateFieldInputError';
  }
}

function ownData(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new DateFieldInputError();
  const output: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new DateFieldInputError();
    output[key] = descriptor.value;
  }
  return output;
}

function text(value: unknown, max: number, empty = false): string {
  if (!presentationText(value, max, empty)) throw new DateFieldInputError();
  return value;
}

const labelsEn: DatePickerLabels = Object.freeze({title: 'Select date', close: 'Close', clear: 'Clear',
  previous: 'Previous month', next: 'Next month', today: 'Today', cancel: 'Cancel', confirm: 'OK',
  required: 'Select a date.', bounds: 'Select a date within the allowed range.'});
const labelsEs: DatePickerLabels = Object.freeze({title: 'Seleccionar fecha', close: 'Cerrar', clear: 'Borrar',
  previous: 'Mes anterior', next: 'Mes siguiente', today: 'Hoy', cancel: 'Cancelar', confirm: 'Aceptar',
  required: 'Selecciona una fecha.', bounds: 'Selecciona una fecha dentro del intervalo permitido.'});

export function dateFieldValue(raw: unknown): DateFieldValue {
  if (raw === null || isCalendarDate(raw)) return raw;
  throw new DateFieldInputError();
}

export function dateFieldState(raw: unknown): DateFieldState {
  const {label, description = '', locale = 'en-US', min = '1970-01-01', max = null, today = null,
    firstWeekday = null, required = false, readOnly = false, hideLabel = false, clearable = false, error = '', labels = {}} =
    ownData(raw, ['label', 'description', 'locale', 'min', 'max', 'today', 'firstWeekday', 'required', 'readOnly', 'hideLabel', 'clearable', 'error', 'labels']);
  if (typeof locale !== 'string' || locale.length > 48 || typeof required !== 'boolean'
    || typeof readOnly !== 'boolean' || typeof hideLabel !== 'boolean' || typeof clearable !== 'boolean'
    || (firstWeekday !== null && (typeof firstWeekday !== 'number' || !Number.isInteger(firstWeekday) || firstWeekday < 0 || firstWeekday > 6))) {
    throw new DateFieldInputError();
  }
  let language: Intl.Locale;
  try { language = new Intl.Locale(locale); } catch { throw new DateFieldInputError(); }
  const lower = dateFieldValue(min), upper = dateFieldValue(max);
  if (lower !== null && upper !== null && lower > upper) throw new DateFieldInputError();
  const defaults = language.language === 'es' ? labelsEs : labelsEn;
  const translated = {...defaults};
  for (const [key, value] of Object.entries(ownData(labels, Object.keys(defaults)))) {
    translated[key as keyof DatePickerLabels] = text(value, 160);
  }
  return Object.freeze({label: text(label, 256), description: text(description, 512, true), locale: language.toString(),
    min: lower, max: upper, today: dateFieldValue(today), firstWeekday, required, readOnly, hideLabel, clearable, error: text(error, 512, true),
    labels: Object.freeze(translated)});
}

export function dateFieldIntent(raw: unknown): DateFieldIntent {
  const {value, reason} = ownData(raw, ['value', 'reason']);
  if (reason !== 'select' && reason !== 'clear' && reason !== 'reset' && reason !== 'restore' && reason !== 'autocomplete') {
    throw new DateFieldInputError();
  }
  const date = dateFieldValue(value);
  if ((reason === 'select' && date === null) || (reason === 'clear' && date !== null)) throw new DateFieldInputError();
  return Object.freeze({value: date, reason});
}

export function dateFieldValidity(value: DateFieldValue, state: DateFieldState) {
  const {required, min, max, error, labels} = state;
  const flags = {valueMissing: required && value === null, rangeUnderflow: value !== null && min !== null && value < min,
    rangeOverflow: value !== null && max !== null && value > max, customError: error !== ''};
  const message = error || (flags.valueMissing ? labels.required : flags.rangeUnderflow || flags.rangeOverflow ? labels.bounds : '');
  return Object.freeze({flags: Object.freeze(flags), message});
}

export function formatDateFieldValue(value: DateFieldValue, locale: string): string {
  if (value === null) return '';
  return new Intl.DateTimeFormat(locale, {calendar: 'gregory', timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric'})
    .format(calendarDateParts(value));
}
