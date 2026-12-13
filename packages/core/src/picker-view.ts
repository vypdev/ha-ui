import {isIconPickerIdentifier, type PickerKind, type PickerOption, type PickerState} from './picker-contracts.js';
import {presentationText} from './presentation-text.js';

export function colorPickerOption(id: string, label = id, description = ''): PickerOption {
  return {id, label, description, color: id, group: '', keywords: [], iconPath: null, disabled: false, unavailable: false};
}

interface IndexedOption {
  readonly option: PickerOption;
  readonly id: string;
  readonly name: string;
  readonly fields: readonly string[];
}

export interface PickerIndex {
  readonly kind: PickerKind;
  readonly locale: string;
  readonly entries: readonly IndexedOption[];
  readonly unfilteredRowCount: number;
}

export function customIconOption(index: PickerIndex, query: string): PickerOption | undefined {
  const value = query.trim();
  if (!isIconPickerIdentifier(value)) return undefined;
  const identifier = value.toLowerCase();
  if (index.entries.some(({option}) => option.id.toLowerCase() === identifier)) return undefined;
  return {id: value, label: value, description: '', group: '', keywords: [], iconPath: null, disabled: false, unavailable: false};
}

interface PickerGroupRow {
  readonly group: string;
  readonly offset: number;
  readonly height: number;
}

export interface PickerOptionRow {
  readonly option: PickerOption;
  readonly offset: number;
  readonly height: number;
  readonly position: number;
}

export interface PickerAddAreaRow {
  readonly suggestedName: string | null;
  readonly offset: number;
  readonly height: number;
  readonly position: number;
}

export type PickerSelectableRow = PickerOptionRow | PickerAddAreaRow;
export type PickerRow = PickerGroupRow | PickerSelectableRow;

export interface PickerView {
  readonly rows: readonly PickerRow[];
  readonly selectable: readonly PickerSelectableRow[];
  readonly count: number;
  readonly height: number;
  readonly emptyBeforeActions?: boolean;
}

function fold(value: string, locale: string): string {
  return value.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/gu, ' ');
}

export function pickerIndex(state: PickerState): PickerIndex {
  const {kind, locale, options} = state;
  const value = state.value;
  const choices = kind === 'color' && value?.startsWith('#') && !options.some(option => option.id === value)
    ? [...options, colorPickerOption(value)] : options;
  const groups = new Set(choices.map(({group}) => group));
  groups.delete('');
  return {
    kind, locale, unfilteredRowCount: choices.length + groups.size, entries: choices.map(option => {
      const id = fold(option.id, locale);
      const name = fold(option.label, locale);
      const supportingFields = [option.group, option.description, option.floor ?? '', ...option.keywords];
      return {option, id, name, fields: [id, name, ...supportingFields.map(field => fold(field, locale))]};
    }),
  };
}

function match(item: IndexedOption, query: string, tokens: readonly string[], kind: PickerKind): number {
  const identifier = kind === 'icon' ? query.replaceAll(' ', '-') : query;
  if (item.id === identifier || item.name === query) return 0;
  if (kind === 'icon' && item.id.split(':')[1] === identifier) return 1;
  if (item.id.startsWith(identifier) || item.name.startsWith(query)) return 2;
  if (item.id.includes(identifier) || item.name.includes(query)) return 3;
  return tokens.every(token => item.fields.some(field => field.includes(token))) ? 4 : -1;
}

export function pickerView(index: PickerIndex, value: string, custom?: PickerOption, addArea = false): PickerView {
  const query = fold(value, index.locale);
  const tokens = query.split(' ');
  const matches = (query
    ? index.entries.map(entry => ({entry, rank: match(entry, query, tokens, index.kind)}))
      .filter(match => match.rank >= 0).sort((a, b) => a.rank - b.rank).map(match => match.entry)
    : index.entries).map(({option}) => option);
  const append = custom && !matches.some(option => option.id === custom.id) ? custom : undefined;
  const customIcon = index.kind === 'icon' ? append : undefined;
  const emptyBeforeActions = matches.length === 0 && (addArea || (index.kind !== 'icon' && custom !== undefined));
  if (append && !customIcon) matches.push(append);
  const groups = new Map<string, PickerOption[]>();
  for (const option of matches) {
    const bucket = groups.get(option.group);
    if (bucket) bucket.push(option);
    else groups.set(option.group, [option]);
  }
  const rows: PickerRow[] = [], selectable: PickerSelectableRow[] = [];
  const detailedRowHeight = index.kind === 'color' || index.kind === 'generic' ? 65.6 : 64;
  let offset = 0, position = 0;
  const addOption = (option: PickerOption) => {
    const height = option.floor ? 65.6 : option.description || option.unavailable ? detailedRowHeight : 48;
    const row = {option, offset, height, position: ++position};
    rows.push(row);
    if (!option.disabled) selectable.push(row);
    offset += row.height;
  };
  for (const [group, options] of groups) {
    if (group) {
      rows.push({group, offset, height: 32});
      offset += 32;
    }
    for (const option of options) addOption(option);
  }
  if (customIcon) addOption(customIcon);
  if (addArea) {
    const name = value.trim();
    const folded = name.toLowerCase();
    const duplicate = index.entries.some(({option}) => option.label.toLowerCase() === folded);
    const row = {suggestedName: presentationText(name, 192) && !duplicate ? name : null, offset, height: 48, position: ++position};
    rows.push(row);
    selectable.push(row);
    offset += row.height;
  }
  return {rows, selectable, count: position, height: offset, ...(emptyBeforeActions ? {emptyBeforeActions} : {})};
}

/** Render the list viewport with a buffer on either side. */
export function pickerWindow(view: PickerView, scrollTop: number, height: number, buffer = 144): readonly PickerRow[] {
  const start = scrollTop - buffer, end = scrollTop + height + buffer;
  let lower = 0, upper = view.rows.length;
  while (lower < upper) {
    const median = Math.floor((lower + upper) / 2);
    const row = view.rows[median];
    if (row.offset + row.height <= start) lower = median + 1;
    else upper = median;
  }
  let last = lower;
  while (last < view.rows.length && view.rows[last].offset < end) last++;
  return view.rows.slice(lower, last);
}
