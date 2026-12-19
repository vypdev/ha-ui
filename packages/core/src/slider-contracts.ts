import {presentationText} from './presentation-text.js';
import {scaleDecimals} from './decimal-steps.js';

export interface SliderState {
  readonly label: string;
  readonly description: string;
  readonly valueText: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly size: 's' | 'm';
  readonly withMarkers: boolean;
  readonly withTooltip: boolean;
  readonly appearance?: 'form' | 'control' | 'scrubber' | 'cursor';
  readonly inverted?: boolean;
  readonly showHandle?: boolean;
  readonly valueKnown?: boolean;
  readonly unknownValueText?: string;
  readonly locale?: string;
  readonly unit?: string;
}

export type SliderReason = 'input' | 'reset' | 'restore' | 'autocomplete';
export interface SliderIntent {readonly value: number; readonly reason: SliderReason;}

export class SliderInputError extends Error {
  readonly code = 'invalid_slider';
  constructor() {
    super('invalid_slider');
    this.name = 'SliderInputError';
  }
}

export function sliderValue(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) throw new SliderInputError();
  return raw === 0 ? 0 : raw;
}

const stateKeys = ['label', 'description', 'valueText', 'min', 'max', 'step', 'size', 'withMarkers', 'withTooltip',
  'appearance', 'inverted', 'showHandle', 'valueKnown', 'unknownValueText', 'locale', 'unit'];

export function sliderState(raw: unknown): SliderState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SliderInputError();
  const entries = Object.getOwnPropertyDescriptors(raw);
  if (Reflect.ownKeys(entries).some(key => typeof key !== 'string' || !stateKeys.includes(key) || !('value' in entries[key]))) {
    throw new SliderInputError();
  }
  const value = (key: string, fallback: unknown): unknown => entries[key]?.value === undefined ? fallback : entries[key].value;
  const text = (key: string, limit: number, empty = true): string => {
    const rawValue = value(key, '');
    if (!presentationText(rawValue, limit, empty)) throw new SliderInputError();
    return rawValue;
  };
  const flag = (key: string, fallback: boolean): boolean => {
    const rawValue = value(key, fallback);
    if (typeof rawValue !== 'boolean') throw new SliderInputError();
    return rawValue;
  };
  const min = sliderValue(value('min', 0));
  const max = sliderValue(value('max', 100));
  const step = sliderValue(value('step', 1));
  const size = value('size', 's');
  const appearance = value('appearance', 'form');
  const inverted = flag('inverted', false);
  const unknownValueText = text('unknownValueText', 256);
  const unit = text('unit', 24);
  let locale: string | undefined;
  if (value('locale', undefined) !== undefined) {
    try {locale = new Intl.Locale(text('locale', 48, false)).toString();}
    catch {throw new SliderInputError();}
  }
  if (min >= max || !Number.isFinite(max - min) || step <= 0 || (size !== 's' && size !== 'm')
    || (appearance !== 'form' && appearance !== 'control' && appearance !== 'scrubber' && appearance !== 'cursor')
    || (inverted && appearance !== 'control')) {
    throw new SliderInputError();
  }
  return Object.freeze({
    label: text('label', 256, false),
    description: text('description', 512),
    valueText: text('valueText', 256),
    min, max, step, size,
    withMarkers: flag('withMarkers', false),
    withTooltip: flag('withTooltip', true),
    ...(appearance === 'form' ? {} : {appearance}),
    ...(inverted ? {inverted} : {}),
    ...(flag('showHandle', false) ? {showHandle: true} : {}),
    ...(flag('valueKnown', true) ? {} : {valueKnown: false}),
    ...(unknownValueText ? {unknownValueText} : {}),
    ...(locale ? {locale} : {}),
    ...(unit ? {unit} : {}),
  });
}

export function sliderIntent(raw: unknown): SliderIntent {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw) || Reflect.ownKeys(raw).length !== 2) throw new SliderInputError();
  const value = Object.getOwnPropertyDescriptor(raw, 'value');
  const reason = Object.getOwnPropertyDescriptor(raw, 'reason');
  if (!value || !('value' in value) || !reason || !('value' in reason)) throw new SliderInputError();
  const intentReason = reason.value as SliderReason;
  if (!['input', 'reset', 'restore', 'autocomplete'].includes(intentReason)) throw new SliderInputError();
  return Object.freeze({value: sliderValue(value.value), reason: intentReason});
}

/** Clamp and snap to the nearest aligned value. A tie advances toward the maximum. */
export function sliderPosition(raw: unknown, {min, max, step}: Pick<SliderState, 'min' | 'max' | 'step'>): number {
  const clamped = Math.min(Math.max(sliderValue(raw), min), max);
  const {scaled: [target, start, end, increment], exponent} = scaleDecimals([clamped, min, max, step]);
  const last = (end - start) / increment;
  const nearest = ((target - start) * 2n + increment) / (increment * 2n);
  const moved = (nearest > last ? last : nearest) * increment;
  return Number(`${start + moved}e${exponent}`);
}

/** Return interior marks only. Dense grids retain their increment without painting marks. */
export function sliderMarkers({min, max, step, withMarkers}: SliderState): readonly number[] {
  if (!withMarkers) return [];
  const {scaled: [start, end, increment]} = scaleDecimals([min, max, step]);
  const intervals = (end - start) / increment;
  if (intervals > 100n) return [];
  return Array.from({length: Math.max(0, Number(intervals) - 1)}, (_, index) => (index + 1) * (step / (max - min)));
}

const serializedNumber = /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/iu;
export function sliderRestoreValue(raw: unknown): number {
  if (typeof raw !== 'string' || raw.length > 64 || !serializedNumber.test(raw)) throw new SliderInputError();
  return sliderValue(Number(raw));
}
