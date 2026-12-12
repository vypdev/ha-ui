import {selectSelection, selectState, type SelectOption, type SelectValue} from './select-contracts.js';

const tones = ['brand', 'neutral', 'success', 'warning', 'danger'] as const;
export type ButtonToggleGroupTone = typeof tones[number];
export type ButtonToggleGroupValue = SelectValue | null;

export interface ButtonToggleGroupState {
  readonly label: string;
  readonly options: readonly SelectOption[];
  readonly size: 'small' | 'medium';
  readonly variant: ButtonToggleGroupTone;
  readonly activeVariant: ButtonToggleGroupTone;
  readonly fullWidth: boolean;
  readonly nowrap: boolean;
  readonly disabled: boolean;
}

export interface ButtonToggleGroupRequest {
  readonly value: SelectValue;
}

export class ButtonToggleGroupInputError extends Error {
  readonly code = 'invalid_button_toggle_group';

  constructor() {
    super('invalid_button_toggle_group');
    this.name = 'ButtonToggleGroupInputError';
  }
}

function tone(value: unknown): ButtonToggleGroupTone {
  if (!tones.includes(value as ButtonToggleGroupTone)) throw new ButtonToggleGroupInputError();
  return value as ButtonToggleGroupTone;
}

export function buttonToggleGroupState(raw: unknown): ButtonToggleGroupState {
  const keys = ['label', 'options', 'size', 'variant', 'activeVariant', 'fullWidth', 'nowrap', 'disabled'];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)
    || Reflect.ownKeys(raw).some(key => typeof key !== 'string' || !keys.includes(key))) {
    throw new ButtonToggleGroupInputError();
  }
  const {label, options, size = 'medium', variant = 'brand', activeVariant = variant,
    fullWidth = false, nowrap = false, disabled = false} = raw as Record<string, unknown>;
  if ((size !== 'small' && size !== 'medium')
    || [fullWidth, nowrap, disabled].some(flag => typeof flag !== 'boolean')) {
    throw new ButtonToggleGroupInputError();
  }
  try {
    const normalized = selectState({label, options});
    return Object.freeze({
      label: normalized.label,
      options: normalized.options,
      size,
      variant: tone(variant),
      activeVariant: tone(activeVariant),
      fullWidth: fullWidth as boolean,
      nowrap: nowrap as boolean,
      disabled: disabled as boolean,
    });
  } catch {
    throw new ButtonToggleGroupInputError();
  }
}

export function buttonToggleGroupRequest(raw: unknown): ButtonToggleGroupRequest {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)
    || Reflect.ownKeys(raw).length !== 1 || !Object.hasOwn(raw, 'value')) {
    throw new ButtonToggleGroupInputError();
  }
  const value = buttonToggleGroupValue((raw as {value: unknown}).value);
  if (value === null) throw new ButtonToggleGroupInputError();
  return Object.freeze({value});
}

export function buttonToggleGroupValue(raw: unknown): ButtonToggleGroupValue {
  try {
    const value = selectSelection(raw);
    if (value !== null && typeof value === 'object') throw new ButtonToggleGroupInputError();
    return value;
  } catch {
    throw new ButtonToggleGroupInputError();
  }
}
