import {presentationText} from './presentation-text.js';
import {scaleDecimals} from './decimal-steps.js';

export type NumberFieldValue = number | null;
export type NumberFieldReason = 'input' | 'reset' | 'restore' | 'autocomplete';
export interface NumberFieldIntent {
  readonly value: NumberFieldValue;
  readonly reason: NumberFieldReason;
}

export interface NumberFieldState {
  readonly label: string;
  readonly description: string;
  readonly placeholder: string;
  readonly unit: string;
  readonly min: number | null;
  readonly max: number | null;
  readonly step: number | 'any';
  readonly required: boolean;
  readonly readOnly: boolean;
  readonly hideSpinButtons: boolean;
  readonly error: string;
}

export class NumberFieldInputError extends Error {
  readonly code = 'invalid_number_field';
  constructor() {
    super('invalid_number_field');
    this.name = 'NumberFieldInputError';
  }
}

function finite(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) throw new NumberFieldInputError();
  return raw === 0 ? 0 : raw;
}

export function numberFieldValue(raw: unknown): NumberFieldValue {
  return raw === null ? null : finite(raw);
}

const stateKeys = ['label', 'description', 'placeholder', 'unit', 'min', 'max', 'step',
  'required', 'readOnly', 'hideSpinButtons', 'error'];

export function numberFieldState(raw: unknown): NumberFieldState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new NumberFieldInputError();
  const entries = Object.getOwnPropertyDescriptors(raw);
  if (Reflect.ownKeys(entries).some(key => typeof key !== 'string' || !stateKeys.includes(key) || !('value' in entries[key]))) {
    throw new NumberFieldInputError();
  }
  const value = (key: string): unknown => entries[key]?.value;
  function text(key: string, maximum: number, empty = true): string {
    const rawValue = value(key) ?? '';
    if (!presentationText(rawValue, maximum, empty)) throw new NumberFieldInputError();
    return rawValue;
  }
  function flag(key: string): boolean {
    const rawValue = value(key) ?? false;
    if (typeof rawValue !== 'boolean') throw new NumberFieldInputError();
    return rawValue;
  }
  const min = numberFieldValue(value('min') ?? null);
  const max = numberFieldValue(value('max') ?? null);
  const rawStep = value('step') ?? 1;
  const step = rawStep === 'any' ? rawStep : finite(rawStep);
  if ((min !== null && max !== null && min > max) || (step !== 'any' && step <= 0)) throw new NumberFieldInputError();
  return Object.freeze({
    label: text('label', 256, false),
    description: text('description', 512),
    placeholder: text('placeholder', 128),
    unit: text('unit', 64),
    min, max, step,
    required: flag('required'),
    readOnly: flag('readOnly'),
    hideSpinButtons: flag('hideSpinButtons'),
    error: text('error', 512),
  });
}

export function numberFieldIntent(raw: unknown): NumberFieldIntent {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new NumberFieldInputError();
  const keys = Reflect.ownKeys(raw);
  const value = Object.getOwnPropertyDescriptor(raw, 'value');
  const reason = Object.getOwnPropertyDescriptor(raw, 'reason');
  if (keys.length !== 2 || value === undefined || !('value' in value) || reason === undefined || !('value' in reason)) {
    throw new NumberFieldInputError();
  }
  const intentReason = reason.value as NumberFieldReason;
  if (!['input', 'reset', 'restore', 'autocomplete'].includes(intentReason)) throw new NumberFieldInputError();
  return Object.freeze({value: numberFieldValue(value.value), reason: intentReason});
}

const serializedNumber = /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/iu;

export function numberFieldRestoreValue(raw: unknown): NumberFieldValue {
  if (raw === '') return null;
  if (typeof raw !== 'string' || raw.length > 64 || !serializedNumber.test(raw)) throw new NumberFieldInputError();
  return finite(Number(raw));
}

function stepMismatch(value: number, base: number, step: number): boolean {
  const {scaled: [scaledValue, scaledBase, scaledStep]} = scaleDecimals([value, base, step]);
  return (scaledValue - scaledBase) % scaledStep !== 0n;
}

export function numberFieldValidity(rawValue: unknown, rawState: unknown) {
  const value = numberFieldValue(rawValue);
  const state = numberFieldState(rawState);
  return Object.freeze({
    valueMissing: value === null && state.required,
    rangeUnderflow: value !== null && state.min !== null && value < state.min,
    rangeOverflow: value !== null && state.max !== null && value > state.max,
    stepMismatch: value !== null && state.step !== 'any' && stepMismatch(value, state.min ?? 0, state.step),
    customError: !!state.error,
  });
}
