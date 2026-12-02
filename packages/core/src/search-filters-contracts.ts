import {presentationIconPath, presentationText} from './presentation-text.js';

const maxFilterOptions = 256;

export interface FilterOption {
  readonly id: string;
  readonly label: string;
  readonly disabled: boolean;
}
export interface FilterGroupOption extends FilterOption {
  readonly iconPath?: string;
  readonly parentId?: string;
}
export interface FilterGroup {
  readonly id: string;
  readonly label: string;
  readonly mode: 'single' | 'multiple';
  readonly options: readonly FilterGroupOption[];
  readonly selected: readonly string[];
}
export type SearchResults =
  | Readonly<{phase: 'ready'; count: number | null}>
  | Readonly<{phase: 'loading'; message: string}>
  | Readonly<{phase: 'empty'; message: string}>
  | Readonly<{phase: 'error'; message: string; retryLabel: string | null}>;
export type SearchFilterIntent =
  | Readonly<{kind: 'query'; value: string; reason: 'input' | 'clear'}>
  | Readonly<{kind: 'filter-pane'; open: boolean}>
  | Readonly<{kind: 'filter'; groupId: string; selected: readonly string[]}>
  | Readonly<{kind: 'clear-filters'}>
  | Readonly<{kind: 'retry'}>
  | Readonly<{kind: 'action'; actionId: string}>;

export interface SearchFiltersLabels {
  readonly filters: string;
  readonly clearQuery: string;
  readonly clearFilters: string;
  readonly close: string;
  readonly showResults: string;
  readonly oneResult: string;
  readonly results: string;
}

const english: SearchFiltersLabels = {
  filters: 'Filters', clearQuery: 'Clear search', clearFilters: 'Clear filters',
  close: 'Close', showResults: 'Show results', oneResult: 'result', results: 'results',
};
const spanish: SearchFiltersLabels = {
  filters: 'Filtros', clearQuery: 'Borrar búsqueda', clearFilters: 'Quitar filtros',
  close: 'Cerrar', showResults: 'Mostrar resultados', oneResult: 'resultado', results: 'resultados',
};

/** Compute one request from accepted group state. Unknown and unavailable options are inert. */
export function requestFilter(group: FilterGroup, optionId: string, checked: boolean): SearchFilterIntent | null {
  const option = group.options.find(item => item.id === optionId);
  if (!option || option.disabled || group.selected.includes(optionId) === checked) return null;
  const selected = checked
    ? [...(group.mode === 'single' ? [] : group.selected), optionId]
    : group.selected.filter(id => id !== optionId);
  return Object.freeze({kind: 'filter', groupId: group.id, selected: Object.freeze(selected)});
}

export interface SearchFiltersState {
  readonly label: string;
  readonly searchLabel: string;
  readonly placeholder?: string;
  readonly filterResultCount?: number;
  readonly locale: string;
  readonly labels: SearchFiltersLabels;
  readonly query: string;
  readonly filtersOpen: boolean;
  readonly groups: readonly FilterGroup[];
  readonly results: SearchResults;
  readonly actions: readonly FilterOption[];
  readonly disabled: boolean;
}

export class SearchFiltersInputError extends Error {
  readonly code = 'invalid_search_filters';
  constructor() {super('invalid_search_filters'); this.name = 'SearchFiltersInputError';}
}

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SearchFiltersInputError();
  const data: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new SearchFiltersInputError();
    data[key] = descriptor.value;
  }
  return data;
}

function list<T>(raw: unknown, max: number, parse: (entry: unknown) => T): readonly T[] {
  if (!Array.isArray(raw) || raw.length > max) throw new SearchFiltersInputError();
  return Object.freeze(Array.from({length: raw.length}, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(raw, index);
    if (!entry || !('value' in entry)) throw new SearchFiltersInputError();
    return parse(entry.value);
  }));
}

function key(raw: unknown): string {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/u.test(raw)) throw new SearchFiltersInputError();
  return raw;
}

function title(raw: unknown, max = 192): string {
  if (!presentationText(raw, max)) throw new SearchFiltersInputError();
  return raw;
}

function bool(raw: unknown): boolean {
  if (typeof raw !== 'boolean') throw new SearchFiltersInputError();
  return raw;
}

export function searchQuery(raw: unknown): string {
  if (typeof raw !== 'string' || Array.from(raw).length > 256 || /[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(raw)) throw new SearchFiltersInputError();
  return raw;
}

function option(raw: unknown): FilterOption {
  const {id, label, disabled = false} = record(raw, ['id', 'label', 'disabled']);
  return Object.freeze({id: key(id), label: title(label), disabled: bool(disabled)});
}

function groupOption(raw: unknown): FilterGroupOption {
  const {parentId, iconPath, ...base} = record(raw, ['id', 'label', 'disabled', 'parentId', 'iconPath']);
  if (iconPath !== undefined && !presentationIconPath(iconPath)) throw new SearchFiltersInputError();
  return Object.freeze({...option(base),
    ...(parentId === undefined ? {} : {parentId: key(parentId)}),
    ...(iconPath === undefined ? {} : {iconPath}),
  });
}

function unique<T>(items: readonly T[], identity: (item: T) => string): readonly T[] {
  if (new Set(items.map(identity)).size !== items.length) throw new SearchFiltersInputError();
  return items;
}

function group(raw: unknown): FilterGroup {
  const {id, label, mode = 'multiple', options: entries, selected = []} = record(raw, ['id', 'label', 'mode', 'options', 'selected']);
  if (mode !== 'single' && mode !== 'multiple') throw new SearchFiltersInputError();
  const options = unique(list(entries, maxFilterOptions, groupOption), item => item.id);
  let parent: string | undefined;
  for (const entry of options) {
    if (entry.parentId === undefined) parent = entry.id;
    else if (entry.parentId !== parent) throw new SearchFiltersInputError();
  }
  const ids = unique(list(selected, mode === 'single' ? 1 : maxFilterOptions, key), item => item);
  if (ids.some(id => !options.some(entry => entry.id === id))) throw new SearchFiltersInputError();
  return Object.freeze({id: key(id), label: title(label), mode, options, selected: ids});
}

function resultCount(count: unknown): number {
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) throw new SearchFiltersInputError();
  return count;
}

function result(raw: unknown): SearchResults {
  const {phase, count = null, message, retryLabel = null} = record(raw, ['phase', 'count', 'message', 'retryLabel']);
  if (phase === 'ready') {
    if (message !== undefined || retryLabel !== null) throw new SearchFiltersInputError();
    return Object.freeze({phase, count: count === null ? null : resultCount(count)});
  }
  if (count !== null) throw new SearchFiltersInputError();
  if (phase === 'loading' || phase === 'empty') {
    if (retryLabel !== null) throw new SearchFiltersInputError();
    return Object.freeze({phase, message: title(message, 512)});
  }
  if (phase === 'error') return Object.freeze({phase, message: title(message, 512), retryLabel: retryLabel === null ? null : title(retryLabel)});
  throw new SearchFiltersInputError();
}

function labels(raw: unknown, fallback: SearchFiltersLabels): SearchFiltersLabels {
  const fields = record(raw, Object.keys(fallback));
  return Object.freeze({
    filters: title(fields.filters ?? fallback.filters),
    clearQuery: title(fields.clearQuery ?? fallback.clearQuery),
    clearFilters: title(fields.clearFilters ?? fallback.clearFilters),
    close: title(fields.close ?? fallback.close),
    showResults: title(fields.showResults ?? fallback.showResults),
    oneResult: title(fields.oneResult ?? fallback.oneResult),
    results: title(fields.results ?? fallback.results),
  });
}

export function searchFiltersState(raw: unknown): SearchFiltersState {
  const {label, searchLabel, placeholder, filterResultCount, query = '', locale = 'en-US', labels: overrides = {}, filtersOpen = false,
    groups = [], actions = [], results = {phase: 'ready'}, disabled = false} =
    record(raw, ['label', 'searchLabel', 'placeholder', 'filterResultCount', 'query', 'locale', 'labels', 'filtersOpen', 'groups', 'actions', 'results', 'disabled']);
  let language: Intl.Locale;
  try {language = new Intl.Locale(title(locale, 48));} catch {throw new SearchFiltersInputError();}
  return Object.freeze({label: title(label), searchLabel: title(searchLabel), query: searchQuery(query), locale: language.toString(),
    ...(placeholder === undefined ? {} : {placeholder: placeholder === '' ? '' : title(placeholder, 256)}),
    ...(filterResultCount === undefined ? {} : {filterResultCount: resultCount(filterResultCount)}),
    labels: labels(overrides, language.language === 'es' ? spanish : english),
    filtersOpen: bool(filtersOpen), groups: unique(list(groups, 32, group), item => item.id),
    actions: unique(list(actions, 24, option), item => item.id), results: result(results), disabled: bool(disabled)});
}

const intentFields = {
  query: ['value', 'reason'], 'filter-pane': ['open'], filter: ['groupId', 'selected'],
  'clear-filters': [], retry: [], action: ['actionId'],
};

/** Revalidate external requests before passing them through a framework binding. */
export function searchFilterIntent(raw: unknown): SearchFilterIntent {
  if (typeof raw !== 'object' || raw === null) throw new SearchFiltersInputError();
  const kind = Object.getOwnPropertyDescriptor(raw, 'kind')?.value;
  if (typeof kind !== 'string' || !Object.hasOwn(intentFields, kind)) throw new SearchFiltersInputError();
  const data = record(raw, ['kind', ...intentFields[kind as keyof typeof intentFields]]);
  switch (kind) {
    case 'query': {
      const {reason} = data;
      const value = searchQuery(data.value);
      if (reason !== 'input' && (reason !== 'clear' || value !== '')) throw new SearchFiltersInputError();
      return Object.freeze({kind, value, reason});
    }
    case 'filter-pane': return Object.freeze({kind, open: bool(data.open)});
    case 'filter': return Object.freeze({kind, groupId: key(data.groupId), selected: unique(list(data.selected, maxFilterOptions, key), id => id)});
    case 'clear-filters':
    case 'retry': return Object.freeze({kind});
    default: return Object.freeze({kind: 'action', actionId: key(data.actionId)});
  }
}
