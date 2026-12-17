import {interactiveRowState} from './interactive-row-contracts.js';
import {presentationText} from './presentation-text.js';
import {paletteOptions, pickerColorCss} from './picker-colors.js';

export type PickerKind = 'entity' | 'area' | 'icon' | 'color' | 'generic';

export interface PickerOption {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly group: string;
  readonly keywords: readonly string[];
  readonly iconPath: string | null;
  readonly disabled: boolean;
  readonly unavailable: boolean;
  readonly color?: string;
  readonly floor?: string;
  readonly domainLabel?: string;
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
  readonly customColor?: string;
  readonly addArea?: string;
  readonly addAreaSuggestion?: string;
  readonly suggestedIcons?: string;
  readonly allIcons?: string;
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
  readonly clearable?: boolean;
  readonly allowCustomValue?: boolean;
  readonly allowAddArea?: boolean;
  readonly suggestedIcons?: readonly string[];
}

export type PickerIntent = Readonly<
  {kind: PickerKind; reason: 'select'; value: string; custom?: never}
  | {kind: 'icon'; reason: 'select'; value: string; custom: true}
  | {kind: PickerKind; reason: 'clear'; value: null; custom?: never}
>;

export interface AreaPickerAddRequest {
  readonly suggestedName: string | null;
}

export class PickerInputError extends Error {
  readonly code = 'invalid_picker';
  constructor() {
    super('invalid_picker');
    this.name = 'PickerInputError';
  }
}

type DefaultLabels = Required<Omit<PickerLabels, 'customColor' | 'addArea' | 'addAreaSuggestion' | 'suggestedIcons' | 'allIcons'>>;
const english: DefaultLabels = {
  placeholder: 'Choose an option', search: 'Search', clearSearch: 'Clear search', clear: 'Clear selection', close: 'Close',
  empty: 'No options available', noMatches: 'No matching options', unavailable: 'Unavailable', missing: 'Missing from the list',
};
const spanish: DefaultLabels = {
  placeholder: 'Seleccionar una opción', search: 'Buscar', clearSearch: 'Borrar búsqueda', clear: 'Borrar selección', close: 'Cerrar',
  empty: 'No hay opciones disponibles', noMatches: 'No hay coincidencias', unavailable: 'No disponible', missing: 'No está en la lista',
};
const defaultsByLanguage: Readonly<Record<string, DefaultLabels>> = {
  en: english,
  es: spanish,
  ar: {...english, search: 'بحث', clearSearch: 'مسح البحث', clear: 'مسح', close: 'إغلاق'},
};
const customSearchLabels: Readonly<Record<string, string>> = {
  en: 'Search | Add custom item',
  es: 'Buscar | Añadir elemento personalizado',
  ar: 'بحث | إضافة عنصر مخصص',
};
const entityPlaceholders: Readonly<Record<string, string>> = {
  en: 'Select an entity', es: 'Selecciona una entidad', ar: 'اختر كياناً',
};
type PickerStatusLabels = Pick<PickerLabels, 'empty' | 'noMatches' | 'missing'>;
const registryStatusLabels: Readonly<Record<string, Partial<Record<PickerKind, PickerStatusLabels>>>> = {
  en: {
    entity: {empty: 'No items available', noMatches: 'No entities found for {term}', missing: 'Unknown entity selected'},
    area: {empty: 'No areas available', noMatches: 'No areas found for {term}', missing: 'Unknown area selected'},
  },
  es: {
    entity: {empty: 'No hay artículos disponibles', noMatches: 'No se han encontrado entidades para {term}', missing: 'Entidad desconocida seleccionada'},
    area: {empty: 'No hay áreas disponibles', noMatches: 'No se han encontrado áreas para {term}', missing: 'Área desconocida seleccionada'},
  },
  ar: {
    entity: {empty: 'لا توجد عناصر متوفرة', noMatches: 'لم يتم العثور على أي كيان لـ {term}', missing: 'تم تحديد كيان غير معروف'},
    area: {empty: 'لا توجد غرف متاحة', noMatches: 'لم يتم العثور على غرف لـ {term}', missing: 'تم تحديد غرفة غير معروفة'},
  },
};
type AreaCreationLabels = Required<Pick<PickerLabels, 'addArea' | 'addAreaSuggestion'>>;
const areaCreationLabels: Readonly<Record<string, AreaCreationLabels>> = {
  en: {addArea: 'Add new area…', addAreaSuggestion: "Add new area '{name}'"},
  es: {addArea: 'Añade una nueva área…', addAreaSuggestion: "Añadir nueva área '{name}'"},
  ar: {addArea: 'اضف غرفة جديدة…', addAreaSuggestion: "إضافة غرفة جديدة '{name}'"},
};
const identifiers: Record<Exclude<PickerKind, 'generic'>, RegExp> = {
  entity: /^[a-z0-9_]+\.[a-z0-9_]+$/u,
  area: /^[A-Za-z0-9_-]+$/u,
  icon: /^[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/u,
  color: /^(?:[a-z][a-z0-9_-]*|#[0-9a-f]{6})$/iu,
};
const stateKeys = ['label', 'description', 'locale', 'value', 'options', 'labels', 'disabled', 'required', 'clearable', 'allowCustomValue', 'allowAddArea', 'suggestedIcons'];
const validatedOptions = new WeakMap<object, PickerKind>();
const validatedSuggestions = new WeakSet<readonly string[]>();
const colorOptions = [paletteOptions(false), paletteOptions(true)].map(options => entries('color', options));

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
  if (raw !== 'entity' && raw !== 'area' && raw !== 'icon' && raw !== 'color' && raw !== 'generic') throw new PickerInputError();
  return raw;
}

export function isIconPickerIdentifier(value: string): boolean {
  return value.length <= 255 && identifiers.icon.test(value);
}

export function isCustomIconValue(value: unknown): value is string {
  return presentationText(value, 255) && value.length <= 255 && value === value.trim();
}

function id(kind: PickerKind, raw: unknown): string {
  if (typeof raw !== 'string' || raw.length > 255) throw new PickerInputError();
  if (!(kind === 'generic' ? presentationText(raw, 255) : identifiers[kind].test(raw))) throw new PickerInputError();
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

function pickerLabels(raw: unknown, language: string, kind: PickerKind, title: string, customIcon: boolean, suggestions: boolean): PickerLabels {
  const isSpanish = language === 'es';
  const defaults = defaultsByLanguage[language] ?? english;
  const status = (registryStatusLabels[language] ?? registryStatusLabels.en)[kind];
  const color = kind === 'color';
  const area = kind === 'area';
  const areaCreation = areaCreationLabels[language] ?? areaCreationLabels.en;
  const keys = Object.keys(defaults);
  if (color) keys.push('customColor');
  if (area) keys.push('addArea', 'addAreaSuggestion');
  if (kind === 'icon') keys.push('suggestedIcons', 'allIcons');
  const values = record(raw, keys);
  const read = (key: keyof DefaultLabels, fallback = defaults[key]) => label(Object.hasOwn(values, key) ? values[key] : fallback, 192);
  const placeholder = kind === 'entity' ? (entityPlaceholders[language] ?? entityPlaceholders.en)
    : color ? defaults.placeholder : title;
  return Object.freeze({
    placeholder: read('placeholder', placeholder),
    search: read('search', customIcon ? (customSearchLabels[language] ?? customSearchLabels.en) : defaults.search),
    clearSearch: read('clearSearch'), clear: read('clear'), close: read('close'),
    empty: read('empty', status?.empty),
    noMatches: color && !Object.hasOwn(values, 'noMatches')
      ? (isSpanish ? 'No se encontraron colores coincidentes' : 'No matching colors found') : read('noMatches', status?.noMatches),
    unavailable: read('unavailable'), missing: read('missing', status?.missing),
    ...(suggestions || Object.hasOwn(values, 'suggestedIcons') || Object.hasOwn(values, 'allIcons') ? {
      suggestedIcons: label(values.suggestedIcons ?? (isSpanish ? 'Sugeridos' : 'Suggested'), 192),
      allIcons: label(values.allIcons ?? (isSpanish ? 'Todos los iconos' : 'All icons'), 192),
    } : {}),
    ...(color ? {customColor: label(values.customColor ?? (isSpanish ? 'Color personalizado' : 'Custom color'), 192)} : {}),
    ...(area ? {
      addArea: label(values.addArea ?? areaCreation.addArea, 192),
      addAreaSuggestion: label(values.addAreaSuggestion ?? areaCreation.addAreaSuggestion, 192),
    } : {}),
  });
}

function option(kind: PickerKind, raw: unknown): PickerOption {
  const keys = ['id', 'label', 'description', 'group', 'keywords', 'iconPath', 'disabled', 'unavailable'];
  if (kind === 'color') keys.push('color');
  if (kind === 'area') keys.push('floor');
  if (kind === 'entity') keys.push('domainLabel');
  const {id: optionId, label: title, description = '', group = '', keywords = [], iconPath = null, disabled = false,
    unavailable = false, color, floor, domainLabel} = record(raw, keys);
  if (color !== undefined && (typeof color !== 'string' || pickerColorCss(color) === undefined)) throw new PickerInputError();
  let path: string | null;
  try {
    path = interactiveRowState({id: 'picker-option', label: 'Option', iconPath}).iconPath;
  } catch {
    throw new PickerInputError();
  }
  return Object.freeze({
    id: id(kind, optionId), label: label(title, 192), description: label(description, 384, true), group: label(group, 192, true),
    keywords: list(keywords, 16, item => label(item, 96)), iconPath: path, disabled: flag(disabled), unavailable: flag(unavailable),
    ...(color === undefined ? {} : {color: color as string}),
    ...(floor === undefined ? {} : {floor: label(floor, 192)}),
    ...(domainLabel === undefined ? {} : {domainLabel: label(domainLabel, 96)}),
  });
}

function entries(kind: PickerKind, raw: unknown): readonly PickerOption[] {
  if (Array.isArray(raw) && validatedOptions.get(raw) === kind) return raw;
  const options = list(raw, 15_000, entry => option(kind, entry));
  if (new Set(options.map(entry => entry.id)).size !== options.length) throw new PickerInputError();
  validatedOptions.set(options, kind);
  return options;
}

function iconSuggestions(raw: unknown): readonly string[] {
  if (Array.isArray(raw) && validatedSuggestions.has(raw)) return raw;
  const suggestions = list(raw, 15_000, value => id('icon', value));
  if (new Set(suggestions).size !== suggestions.length) throw new PickerInputError();
  validatedSuggestions.add(suggestions);
  return suggestions;
}

function parse<Kind extends PickerKind>(kind: Kind, raw: unknown): PickerState<Kind> {
  const {kind: supplied = kind, label: title, description = '', locale = 'en', value = null, options,
    labels = {}, disabled = false, required = false, clearable, allowCustomValue, allowAddArea, suggestedIcons} = record(raw, ['kind', ...stateKeys]);
  if (supplied !== kind || (kind !== 'icon' && (allowCustomValue !== undefined || suggestedIcons !== undefined))
    || (allowAddArea !== undefined && kind !== 'area')) throw new PickerInputError();
  let language: Intl.Locale;
  try {
    language = new Intl.Locale(label(locale, 48));
  } catch {
    throw new PickerInputError();
  }
  const isSpanish = language.language === 'es';
  const defaults = kind === 'color' ? colorOptions[Number(isSpanish)] : [];
  const fieldLabel = label(title, 192);
  const allowLiteral = kind === 'icon' && allowCustomValue === true;
  const selection = value === null || (allowLiteral && isCustomIconValue(value)) ? value : id(kind, value);
  return Object.freeze({
    kind, label: fieldLabel, description: label(description, 384, true), locale: language.toString(),
    value: selection, options: entries(kind, options === undefined ? defaults : options),
    labels: pickerLabels(labels, language.language, kind, fieldLabel, allowCustomValue === true, suggestedIcons !== undefined),
    disabled: flag(disabled), required: flag(required),
    ...(clearable === undefined ? {} : {clearable: flag(clearable)}),
    ...(allowCustomValue === undefined ? {} : {allowCustomValue: flag(allowCustomValue)}),
    ...(allowAddArea === undefined ? {} : {allowAddArea: flag(allowAddArea)}),
    ...(suggestedIcons === undefined ? {} : {suggestedIcons: iconSuggestions(suggestedIcons)}),
  });
}

export function pickerState(raw: unknown): PickerState {
  const {kind, ...config} = record(raw, ['kind', ...stateKeys]);
  return parse(pickerKind(kind), config);
}

export function entityPickerState(raw: unknown): PickerState<'entity'> {return parse('entity', raw);}
export function areaPickerState(raw: unknown): PickerState<'area'> {return parse('area', raw);}
export function iconPickerState(raw: unknown): PickerState<'icon'> {return parse('icon', raw);}
export function colorPickerState(raw: unknown): PickerState<'color'> {return parse('color', raw);}
export function genericPickerState(raw: unknown): PickerState<'generic'> {return parse('generic', raw);}
export {pickerColorCss} from './picker-colors.js';

export function pickerIntent(raw: unknown): PickerIntent {
  const {kind: rawKind, reason, value, custom} = record(raw, ['kind', 'reason', 'value', 'custom']);
  const kind = pickerKind(rawKind);
  if (custom !== undefined) {
    if (custom !== true || kind !== 'icon' || reason !== 'select' || !isCustomIconValue(value)) throw new PickerInputError();
    return Object.freeze({kind, reason, value, custom});
  }
  if (reason === 'select') return Object.freeze({kind, reason, value: id(kind, value)});
  if (reason === 'clear' && value === null) return Object.freeze({kind, reason, value});
  throw new PickerInputError();
}

export function areaPickerAddRequest(raw: unknown): AreaPickerAddRequest {
  const {suggestedName} = record(raw, ['suggestedName']);
  return Object.freeze({suggestedName: suggestedName === null ? null : label(suggestedName, 192).trim()});
}
