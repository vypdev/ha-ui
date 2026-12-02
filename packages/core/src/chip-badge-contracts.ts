import {interactiveRowState, rowPressDetail} from './interactive-row-contracts.js';
import {presentationText} from './presentation-text.js';

export type ChipKind = 'status' | 'assist' | 'filter' | 'input';
export interface ChipState {
  readonly id: string;
  readonly label: string;
  readonly kind: ChipKind;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly removeOnly: boolean;
  readonly removeLabel: string;
  readonly iconPath: string | null;
}
export type ChipIntent =
  | Readonly<{id: string; kind: 'press'}>
  | Readonly<{id: string; kind: 'select'; selected: boolean}>
  | Readonly<{id: string; kind: 'remove'}>;
export interface BadgeState {
  readonly id: string;
  readonly value: string;
  readonly label: string;
  readonly kind: 'status' | 'action';
  readonly appearance?: 'pill' | 'heading' | 'heading-button';
  readonly disabled: boolean;
  readonly iconOnly: boolean;
  readonly accessibleLabel: string;
  readonly iconPath: string | null;
}
export interface BadgeIntent {readonly id: string;}
type InputCode = 'invalid_chip' | 'invalid_badge';
export class ChipBadgeInputError extends Error {
  constructor(readonly code: InputCode) {super(code); this.name = 'ChipBadgeInputError';}
}
function guard<T>(code: InputCode, read: () => T): T {
  try {return read();} catch {throw new ChipBadgeInputError(code);}
}
function record(raw: unknown, keys: readonly string[], required: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)
    || Reflect.ownKeys(raw).some(key => typeof key !== 'string' || !keys.includes(key))
    || required.some(key => !Object.hasOwn(raw, key))) throw new Error('invalid_record');
  return raw as Record<string, unknown>;
}
function identifier(id: unknown): string {return rowPressDetail({id, kind: 'action'}).id;}

/** Literal compact presentation. Acceptance, collection removal and cross-chip focus stay app-owned. */
export function chipState(raw: unknown): ChipState {
  return guard('invalid_chip', () => {
    const {id, label, kind = 'status', selected = false, disabled = false,
      removeOnly = false, removeLabel = '', iconPath = null} = record(raw,
      ['id', 'label', 'kind', 'selected', 'disabled', 'removeOnly', 'removeLabel', 'iconPath'], ['id', 'label']);
    if (!['status', 'assist', 'filter', 'input'].includes(kind as string)
      || [selected, disabled, removeOnly].some(value => typeof value !== 'boolean')
      || selected && kind !== 'filter' && kind !== 'input'
      || removeOnly && kind !== 'input'
      || (kind === 'input' ? !presentationText(removeLabel, 256) : removeLabel !== '')) throw new Error('invalid_chip');
    const row = interactiveRowState({id, label, iconPath});
    return Object.freeze({id: row.id, label: row.label, kind: kind as ChipKind,
      selected: selected as boolean, disabled: disabled as boolean,
      removeOnly: removeOnly as boolean, removeLabel: removeLabel as string, iconPath: row.iconPath});
  });
}

export function chipIntent(raw: unknown): ChipIntent {
  return guard('invalid_chip', () => {
    const source = record(raw, ['id', 'kind', 'selected'], ['id', 'kind']);
    const {id, kind, selected} = source;
    if (kind === 'select') {
      if (!Object.hasOwn(source, 'selected') || typeof selected !== 'boolean') throw new Error('invalid_chip');
      return Object.freeze({id: identifier(id), kind, selected});
    }
    if (kind !== 'press' && kind !== 'remove' || Object.hasOwn(source, 'selected')) throw new Error('invalid_chip');
    return Object.freeze({id: identifier(id), kind});
  });
}

/** A literal value and optional heading, with explicit naming for an icon-only presentation. */
export function badgeState(raw: unknown): BadgeState {
  return guard('invalid_badge', () => {
    const {id, value, label = '', kind = 'status', appearance = 'pill', disabled = false, iconOnly = false,
      accessibleLabel = '', iconPath = null} = record(raw,
      ['id', 'value', 'label', 'kind', 'appearance', 'disabled', 'iconOnly', 'accessibleLabel', 'iconPath'], ['id', 'value']);
    if (!presentationText(value, 256) || label !== '' && !presentationText(label, 256)
      || kind !== 'status' && kind !== 'action' || typeof disabled !== 'boolean' || typeof iconOnly !== 'boolean'
      || (iconOnly ? !presentationText(accessibleLabel, 256) || iconPath === null : accessibleLabel !== '')) throw new Error('invalid_badge');
    if (appearance !== 'pill' && appearance !== 'heading' && appearance !== 'heading-button'
      || appearance === 'heading-button' && kind !== 'action') throw new Error('invalid_badge');
    const row = interactiveRowState({id, label: value, iconPath});
    return Object.freeze({id: row.id, value, label: label as string, kind, appearance, disabled, iconOnly,
      accessibleLabel: accessibleLabel as string, iconPath: row.iconPath});
  });
}

export function badgeIntent(raw: unknown): Readonly<BadgeIntent> {
  return guard('invalid_badge', () => {
    const {id} = record(raw, ['id'], ['id']);
    return Object.freeze({id: identifier(id)});
  });
}
