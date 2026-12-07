import {scaleDecimals} from './decimal-steps.js';
import {presentationText} from './presentation-text.js';

export type TimeFieldValue = string | null;
export type TimeFieldPrecision = 'minute' | 'second' | 'millisecond';
export type TimeFieldClock = 'locale' | 12 | 24;
export type TimeFieldReason = 'input' | 'clear' | 'reset' | 'restore' | 'autocomplete';
export interface TimeFieldIntent {
  readonly value: TimeFieldValue;
  readonly reason: TimeFieldReason;
}
export interface TimeParts {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly millisecond: number;
  readonly precision: TimeFieldPrecision;
}
export interface TimeFieldLabels {
  readonly hour: string;
  readonly minute: string;
  readonly second: string;
  readonly millisecond: string;
  readonly period: string;
  readonly clear: string;
  readonly required: string;
  readonly bounds: string;
  readonly step: string;
  readonly invalid: string;
}
export interface TimeFieldState {
  readonly label: string;
  readonly description: string;
  readonly locale: string;
  readonly clock: TimeFieldClock;
  readonly precision: TimeFieldPrecision;
  readonly min: TimeFieldValue;
  readonly max: TimeFieldValue;
  /** Step in seconds; fractional steps have up to millisecond precision. */
  readonly step: number | 'any';
  readonly required: boolean;
  readonly readOnly: boolean;
  readonly hideLabel: boolean;
  readonly placeholderLabels?: boolean;
  readonly clearable: boolean;
  readonly error: string;
  readonly labels: Readonly<TimeFieldLabels>;
}

export class TimeFieldInputError extends Error {
  readonly code = 'invalid_time_field';
  constructor() {
    super('invalid_time_field');
    this.name = 'TimeFieldInputError';
  }
}

const supportedTime = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,3}))?)?$/u;
const precisionStep = {minute: 60, second: 1, millisecond: .001} as const;
const millisecondUnits = [3600000, 60000, 1000, 1];
const labelsEn: TimeFieldLabels = Object.freeze({hour: 'Hours', minute: 'Minutes', second: 'Seconds',
  millisecond: 'Milliseconds', period: 'Time period', clear: 'Clear time', required: 'Enter a time.',
  bounds: 'Enter a time within the allowed range.', step: 'Enter a time at the allowed interval.', invalid: 'Enter a valid time.'});
const labelsEs: TimeFieldLabels = Object.freeze({hour: 'Horas', minute: 'Minutos', second: 'Segundos',
  millisecond: 'Milisegundos', period: 'Periodo del día', clear: 'Borrar hora', required: 'Introduce una hora.',
  bounds: 'Introduce una hora dentro del intervalo permitido.', step: 'Introduce una hora en un intervalo válido.', invalid: 'Introduce una hora válida.'});

function ownData(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new TimeFieldInputError();
  const output: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new TimeFieldInputError();
    output[key] = descriptor.value;
  }
  return output;
}

function text(value: unknown, max: number, empty = false): string {
  if (!presentationText(value, max, empty)) throw new TimeFieldInputError();
  return value;
}

export function timeFieldValue(raw: unknown): TimeFieldValue {
  if (raw === null) return null;
  if (typeof raw === 'string') {
    const match = supportedTime.exec(raw);
    if (match?.[0] === raw) return raw;
  }
  throw new TimeFieldInputError();
}

export function timeFieldParts(value: string): TimeParts {
  const match = supportedTime.exec(value);
  if (!match || match[0] !== value) throw new TimeFieldInputError();
  const [, hour, minute, second, fraction] = match;
  return Object.freeze({hour: Number(hour), minute: Number(minute), second: Number(second ?? 0),
    millisecond: Number(fraction?.padEnd(3, '0') ?? 0), precision: fraction !== undefined ? 'millisecond' : second !== undefined ? 'second' : 'minute'});
}

function milliseconds(value: string): number {
  const {hour, minute, second, millisecond} = timeFieldParts(value);
  return hour * millisecondUnits[0] + minute * millisecondUnits[1] + second * millisecondUnits[2] + millisecond;
}

function stepMilliseconds(step: number): bigint {
  const {scaled: [milliseconds, second]} = scaleDecimals([step, .001]);
  if (milliseconds % second !== 0n) throw new TimeFieldInputError();
  return milliseconds / second;
}

export function timeFieldState(raw: unknown): TimeFieldState {
  const {label, description = '', locale = 'en-US', clock = 'locale', precision = 'minute', min = null, max = null,
    step: rawStep, required = false, readOnly = false, hideLabel = false, clearable = false, placeholderLabels = false,
    error = '', labels = {}} = ownData(raw,
      ['label', 'description', 'locale', 'clock', 'precision', 'min', 'max', 'step', 'required', 'readOnly', 'hideLabel', 'clearable', 'placeholderLabels', 'error', 'labels']);
  if (typeof locale !== 'string' || locale.length > 48 || (clock !== 'locale' && clock !== 12 && clock !== 24)
    || (precision !== 'minute' && precision !== 'second' && precision !== 'millisecond') || typeof required !== 'boolean'
    || typeof readOnly !== 'boolean' || typeof hideLabel !== 'boolean' || typeof clearable !== 'boolean') {
    throw new TimeFieldInputError();
  }
  const step = rawStep === undefined ? precisionStep[precision] : rawStep;
  if (step !== 'any' && (typeof step !== 'number' || !Number.isFinite(step) || step < .001 || step > 86400)) throw new TimeFieldInputError();
  if (typeof placeholderLabels !== 'boolean') throw new TimeFieldInputError();
  let language: Intl.Locale;
  try { language = new Intl.Locale(locale); } catch { throw new TimeFieldInputError(); }
  if (step !== 'any') stepMilliseconds(step);
  const defaults = language.language === 'es' ? labelsEs : labelsEn;
  const translated = {...defaults};
  for (const [key, value] of Object.entries(ownData(labels, Object.keys(defaults)))) translated[key as keyof TimeFieldLabels] = text(value, 160);
  return Object.freeze({label: text(label, 256), description: text(description, 512, true), locale: language.toString(),
    clock, precision, min: timeFieldValue(min), max: timeFieldValue(max), step, required, readOnly, hideLabel, clearable, placeholderLabels,
    error: text(error, 512, true), labels: Object.freeze(translated)});
}

export function timeFieldIntent(raw: unknown): TimeFieldIntent {
  const {value, reason} = ownData(raw, ['value', 'reason']);
  if (reason !== 'input' && reason !== 'clear' && reason !== 'reset' && reason !== 'restore' && reason !== 'autocomplete') {
    throw new TimeFieldInputError();
  }
  const time = timeFieldValue(value);
  if ((reason === 'input' && time === null) || (reason === 'clear' && time !== null)) throw new TimeFieldInputError();
  return Object.freeze({value: time, reason});
}

export function timeFieldValidity(value: TimeFieldValue, state: TimeFieldState) {
  const {min, max, step, required, error, labels} = state;
  const time = value === null ? null : milliseconds(value);
  const lower = min === null ? null : milliseconds(min), upper = max === null ? null : milliseconds(max);
  const below = time !== null && lower !== null && time < lower;
  const above = time !== null && upper !== null && time > upper;
  const wrapped = lower !== null && upper !== null && lower > upper;
  const flags = {valueMissing: required && value === null, rangeUnderflow: below && (!wrapped || above),
    rangeOverflow: above && (!wrapped || below), stepMismatch: time !== null && step !== 'any' && BigInt(time - (lower ?? 0)) % stepMilliseconds(step) !== 0n,
    customError: error !== ''};
  const message = error || (flags.valueMissing ? labels.required : flags.rangeUnderflow || flags.rangeOverflow ? labels.bounds
    : flags.stepMismatch ? labels.step : '');
  return Object.freeze({flags: Object.freeze(flags), message});
}

export function timeFieldClock(state: Pick<TimeFieldState, 'clock' | 'locale'>): 12 | 24 {
  if (state.clock !== 'locale') return state.clock;
  const cycle = new Intl.DateTimeFormat(state.locale, {hour: 'numeric'}).resolvedOptions().hourCycle;
  return cycle === 'h11' || cycle === 'h12' ? 12 : 24;
}

export type TimePeriod = 'AM' | 'PM';
export type TimeFieldSegment = 'hour' | 'minute' | 'second' | 'millisecond';
export interface TimeFieldSegments {
  readonly hour: string;
  readonly minute: string;
  readonly second: string;
  readonly millisecond: string;
  readonly period: TimePeriod;
}

export function timeFieldSegments(value: TimeFieldValue, clock: 12 | 24): TimeFieldSegments {
  if (value === null) return Object.freeze({hour: '', minute: '', second: '', millisecond: '', period: 'AM'});
  const {hour, minute, second, millisecond} = timeFieldParts(value);
  return Object.freeze({hour: String(clock === 12 ? hour % 12 || 12 : hour), minute: String(minute).padStart(2, '0'),
    second: String(second).padStart(2, '0'), millisecond: String(millisecond).padStart(3, '0'), period: hour >= 12 ? 'PM' : 'AM'});
}

const precisionRank = {minute: 0, second: 1, millisecond: 2};

/** An explicitly adjusted segment may extend the configured precision. Existing accepted precision is retained. */
export function timeFieldEdit(accepted: TimeFieldValue, state: TimeFieldState, segments: TimeFieldSegments): TimeFieldValue {
  const clock = timeFieldClock(state);
  if (segments.hour === '' && segments.minute === '' && segments.second === '' && segments.millisecond === '') return null;
  const hour = segment(segments.hour, 23), minute = segment(segments.minute, 59);
  const second = segment(segments.second, 59), millisecond = segment(segments.millisecond, 999);
  let canonicalHour = hour;
  if (clock === 12 && hour <= 12) canonicalHour = hour % 12 + (segments.period === 'PM' ? 12 : 0);
  if (clock === 12 && segments.period !== 'AM' && segments.period !== 'PM') throw new TimeFieldInputError();
  const previous = accepted === null ? null : timeFieldParts(accepted);
  if (previous?.hour === canonicalHour && previous.minute === minute && previous.second === second && previous.millisecond === millisecond) return accepted;
  const time = `${String(canonicalHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const originalPrecision = previous === null ? 0 : precisionRank[previous.precision];
  const usedPrecision = Math.max(originalPrecision, precisionRank[state.precision], millisecond > 0 ? 2 : second > 0 ? 1 : 0);
  if (usedPrecision === 0) return time;
  const withSeconds = `${time}:${String(second).padStart(2, '0')}`;
  if (usedPrecision === 1) return withSeconds;
  const previousFraction = accepted?.split('.')[1];
  const fraction = previousFraction !== undefined && previous?.millisecond === millisecond
    ? previousFraction : String(millisecond).padStart(3, '0');
  return `${withSeconds}.${fraction}`;
}

function segment(value: string, maximum: number): number {
  if (value === '') return 0;
  const number = Number(value);
  if (!/^\d{1,3}$/u.test(value) || !Number.isInteger(number) || number > maximum) throw new TimeFieldInputError();
  return number;
}
