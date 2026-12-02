import {interactiveRowState} from './interactive-row-contracts.js';
import {presentationText} from './presentation-text.js';

export type PickerKind = 'entity' | 'area' | 'icon';

export interface PickerOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly group: string;
  readonly keywords: readonly string[];
  readonly iconPath: string | null;
  readonly disabled: boolean;
  readonly unavailable: boolean;
}

export interface PickerLabels {
  readonly placeholder: string;
  readonly search: string;
  readonly clearSearch?: string;
  readonly clear: string;
  readonly close: string;
  readonly empty: string;
  readonly noMatches: string;
  readonly unavailable: string;
  readonly missing: string;
}

export interface PickerState<Kind extends PickerKind = PickerKind> {
  readonly kind: Kind;
  readonly label: string;
  readonly description: string;
  readonly locale: string;
  readonly value: string | null;
  readonly options: readonly PickerOption[];
  readonly labels: PickerLabels;
  readonly disabled: boolean;
  readonly required: boolean;
}

export type PickerIntent = Readonly<{
  kind: PickerKind;
} & ({reason: 'select'; value: string} | {reason: 'clear'; value: null})>;

export class PickerInputError extends Error {
  readonly code = 'invalid_picker';
  constructor() {
    super('invalid_picker');
    this.name = 'PickerInputError';
  }
}

const english: Required<PickerLabels> = {
  placeholder: 'Choose an option', search: 'Search', clearSearch: 'Clear search', clear: 'Clear selection', close: 'Close',
  empty: 'No options available', noMatches: 'No matching options', unavailable: 'Unavailable', missing: 'Missing from the list',
};
const spanish: Required<PickerLabels> = {
  placeholder: 'Seleccionar una opción', search: 'Buscar', clearSearch: 'Borrar búsqueda', clear: 'Borrar selección', close: 'Cerrar',
  empty: 'No hay opciones disponibles', noMatches: 'No hay coincidencias', unavailable: 'No disponible', missing: 'No está en la lista',
};
const identifiers: Record<PickerKind, RegExp> = {
  entity: /^[a-z0-9_]+\.[a-z0-9_]+$/u,
  area: /^[A-Za-z0-9_-]+$/u,
  icon: /^[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/u,
};
const stateKeys = ['label', 'description', 'locale', 'value', 'options', 'labels', 'disabled', 'required'];
const validatedOptions = new WeakMap<object, PickerKind>();

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new PickerInputError();
  const data: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new PickerInputError();
    data[key] = descriptor.value;
  }
  return data;
}

function list<T>(raw: unknown, maximum: number, read: (entry: unknown) => T): readonly T[] {
  if (!Array.isArray(raw) || raw.length > maximum) throw new PickerInputError();
  return Object.freeze(Array.from({length: raw.length}, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(raw, index);
    if (!entry || !('value' in entry)) throw new PickerInputError();
    return read(entry.value);
  }));
}

function pickerKind(raw: unknown): PickerKind {
  if (raw !== 'entity' && raw !== 'area' && raw !== 'icon') throw new PickerInputError();
  return raw;
}

function id(kind: PickerKind, raw: unknown): string {
  if (typeof raw !== 'string' || raw.length > 255 || !identifiers[kind].test(raw)) throw new PickerInputError();
  return raw;
}

function label(raw: unknown, maximum: number, empty = false): string {
  if (!presentationText(raw, maximum, empty)) throw new PickerInputError();
  return raw;
}

function flag(raw: unknown): boolean {
  if (typeof raw !== 'boolean') throw new PickerInputError();
  return raw;
}

function pickerLabels(raw: unknown, defaults: Required<PickerLabels>): PickerLabels {
  const values = record(raw, Object.keys(defaults));
  const read = (key: keyof PickerLabels) => label(Object.hasOwn(values, key) ? values[key] : defaults[key], 192);
  return Object.freeze({
    placeholder: read('placeholder'), search: read('search'), clearSearch: read('clearSearch'), clear: read('clear'), close: read('close'),
    empty: read('empty'), noMatches: read('noMatches'), unavailable: read('unavailable'), missing: read('missing'),
  });
}

function option(kind: PickerKind, raw: unknown): PickerOption {
  const {id: optionId, label: title, description = '', group = '', keywords = [], iconPath = null, disabled = false, unavailable = false} =
    record(raw, ['id', 'label', 'description', 'group', 'keywords', 'iconPath', 'disabled', 'unavailable']);
  let path: string | null;
  try {
    path = interactiveRowState({id: 'picker-option', label: 'Option', iconPath}).iconPath;
  } catch {
    throw new PickerInputError();
  }
  return Object.freeze({
    id: id(kind, optionId), label: label(title, 192), description: label(description, 384, true), group: label(group, 192, true),
    keywords: list(keywords, 16, item => label(item, 96)), iconPath: path, disabled: flag(disabled), unavailable: flag(unavailable),
  });
}

function entries(kind: PickerKind, raw: unknown): readonly PickerOption[] {
  if (Array.isArray(raw) && validatedOptions.get(raw) === kind) return raw;
  const options = list(raw, 15_000, entry => option(kind, entry));
  if (new Set(options.map(entry => entry.id)).size !== options.length) throw new PickerInputError();
  validatedOptions.set(options, kind);
  return options;
}

function parse<Kind extends PickerKind>(kind: Kind, raw: unknown): PickerState<Kind> {
  const {kind: supplied = kind, label: title, description = '', locale = 'en', value = null, options = [],
    labels = {}, disabled = false, required = false} = record(raw, ['kind', ...stateKeys]);
  if (supplied !== kind) throw new PickerInputError();
  let language: Intl.Locale;
  try {
    language = new Intl.Locale(label(locale, 48));
  } catch {
    throw new PickerInputError();
  }
  return Object.freeze({
    kind, label: label(title, 192), description: label(description, 384, true), locale: language.toString(),
    value: value === null ? null : id(kind, value), options: entries(kind, options),
    labels: pickerLabels(labels, language.language === 'es' ? spanish : english), disabled: flag(disabled), required: flag(required),
  });
}

export function pickerState(raw: unknown): PickerState {
  const {kind, ...config} = record(raw, ['kind', ...stateKeys]);
  return parse(pickerKind(kind), config);
}

export function entityPickerState(raw: unknown): PickerState<'entity'> {return parse('entity', raw);}
export function areaPickerState(raw: unknown): PickerState<'area'> {return parse('area', raw);}
export function iconPickerState(raw: unknown): PickerState<'icon'> {return parse('icon', raw);}

export function pickerIntent(raw: unknown): PickerIntent {
  const {kind: rawKind, reason, value} = record(raw, ['kind', 'reason', 'value']);
  const kind = pickerKind(rawKind);
  if (reason === 'select') return Object.freeze({kind, reason, value: id(kind, value)});
  if (reason === 'clear' && value === null) return Object.freeze({kind, reason, value});
  throw new PickerInputError();
}
