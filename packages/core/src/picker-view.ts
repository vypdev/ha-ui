import {isCustomIconValue, type PickerKind, type PickerOption, type PickerState} from './picker-contracts.js';
import {searchPickerEntries, type PickerSearchEntry} from './picker-search.js';
import {presentationText} from './presentation-text.js';

export function colorPickerOption(id: string, label = id, description = ''): PickerOption {
  return {id, label, description, color: id, group: '', keywords: [], iconPath: null, disabled: false, unavailable: false};
}

export interface PickerIndex {
  readonly kind: PickerKind;
  readonly locale: string;
  readonly entries: readonly PickerSearchEntry[];
  readonly unfilteredRowCount: number;
  readonly iconSections?: {
    readonly suggested: readonly PickerOption[];
    readonly catalog: readonly PickerOption[];
  };
}

type IconSection = 'suggestedIcons' | 'allIcons';
export const minIconSectionHeight = 24;
export const defaultIconSectionHeights: Readonly<Record<IconSection, number>> = {
  suggestedIcons: minIconSectionHeight,
  allIcons: minIconSectionHeight,
};

export function customIconOption(index: PickerIndex, query: string): PickerOption | undefined {
  const value = query.trim();
  if (!isCustomIconValue(value)) return undefined;
  const identifier = value.toLowerCase();
  if (index.entries.some(({option}) => option.disabled && option.id.toLowerCase() === identifier)) return undefined;
  return {id: value, label: value, description: '', group: '', keywords: [], iconPath: null, disabled: false, unavailable: false};
}

interface PickerGroupRow {
  readonly group: string;
  readonly iconSection?: IconSection;
  readonly offset: number;
  readonly height: number;
}

export interface PickerOptionRow {
  readonly option: PickerOption;
  readonly customIcon?: true;
  readonly iconSection?: IconSection;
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

const iconOrder = new Intl.Collator(undefined, {sensitivity: 'accent', numeric: true});

function iconSections(options: readonly PickerOption[], suggestions: readonly string[]): NonNullable<PickerIndex['iconSections']> {
  const catalog = new Map(options.map(option => [option.id, option]));
  const suggested = suggestions.map(id => {
    const option = catalog.get(id);
    catalog.delete(id);
    return option ?? {id, label: id, description: '', group: '', keywords: [], iconPath: null, disabled: false, unavailable: false};
  });
  return {suggested, catalog: [...catalog.values()].sort((a, b) => iconOrder.compare(a.id, b.id))};
}

export function pickerIndex(state: PickerState): PickerIndex {
  const {kind, locale, options} = state;
  const value = state.value;
  const choices = kind === 'color' && value?.startsWith('#') && !options.some(option => option.id === value)
    ? [...options, colorPickerOption(value)] : options;
  const sections = state.suggestedIcons?.length ? iconSections(options, state.suggestedIcons) : undefined;
  const groups = new Set(choices.map(({group}) => group));
  groups.delete('');
  const unfilteredRowCount = sections ? sections.suggested.length + sections.catalog.length + 2 : choices.length + groups.size;
  const entries = choices.map(option => {
    const id = fold(option.id, locale);
    const name = fold(option.label, locale);
    const description = fold(option.description, locale);
    return {option, id, name, description: kind === 'entity' && description === id ? '' : description,
      domainLabel: fold(option.domainLabel ?? '', locale), floor: fold(option.floor ?? '', locale), group: fold(option.group, locale),
      keywords: option.keywords.map(keyword => fold(keyword, locale))};
  });
  if (kind === 'icon') entries.sort((a, b) => iconOrder.compare(a.option.id, b.option.id));
  return {
    kind, locale, unfilteredRowCount, ...(sections ? {iconSections: sections} : {}), entries,
  };
}

function indexIcon(entry: PickerSearchEntry) {
  const id = entry.option.id.toLowerCase();
  const name = id.slice(id.indexOf(':') + 1);
  // Applications can supply friendly names and supporting text alongside catalog identifiers.
  const friendlyName = entry.name === entry.id ? '' : entry.name;
  const supporting = friendlyName || entry.group || entry.description
    ? [entry.id, friendlyName, entry.group, entry.description, ...entry.keywords] : undefined;
  return {entry, id, name, friendlyName, supporting, parts: name.split('-'),
    aliases: entry.option.keywords.map(keyword => keyword.toLowerCase())};
}

const indexedIcons = new WeakMap<readonly PickerSearchEntry[], readonly ReturnType<typeof indexIcon>[]>();

function iconRank(icon: ReturnType<typeof indexIcon>, identifier: string, query: string, tokens: readonly string[]): number {
  const {entry, id, name, parts, aliases, friendlyName, supporting} = icon;
  if (friendlyName && query) {
    if (entry.id === identifier || friendlyName === query) return 0;
    if (friendlyName.startsWith(query)) return 1;
  }
  if (parts.includes(identifier)) return 2;
  if (name === identifier || aliases.includes(identifier)) return 3;
  if (id.includes(identifier)) return 4;
  if (aliases.some(alias => alias.includes(identifier))) return 5;
  return supporting && tokens.length && tokens.every(token => supporting.some(field => field.includes(token))) ? 6 : -1;
}

function searchIcons(entries: readonly PickerSearchEntry[], identifier: string, query: string): PickerSearchEntry[] {
  let icons = indexedIcons.get(entries);
  if (!icons) {
    icons = entries.map(indexIcon).sort((a, b) => iconOrder.compare(a.entry.option.id, b.entry.option.id));
    indexedIcons.set(entries, icons);
  }
  const tokens = query ? query.split(' ') : [];
  const ranks: PickerSearchEntry[][] = [[], [], [], [], [], [], []];
  for (const icon of icons) {
    const rank = iconRank(icon, identifier, query, tokens);
    if (rank >= 0) ranks[rank].push(icon.entry);
  }
  return ranks.flat();
}

export function pickerView(index: PickerIndex, value: string, custom?: PickerOption, addArea = false,
  iconSectionHeights = defaultIconSectionHeights): PickerView {
  const query = fold(value, index.locale);
  const searching = value.trim() !== '';
  const sections = index.iconSections;
  let entries = index.entries;
  if (index.kind === 'icon') {
    const identifier = value.trim().toLowerCase().replace(/\s+/gu, '-');
    if (identifier) entries = searchIcons(entries, identifier, query);
  } else if (query) {
    entries = searchPickerEntries(entries, index.kind, query);
  }
  const matches = entries.map(({option}) => option);
  const customIcon = index.kind === 'icon' ? custom : undefined;
  const emptyBeforeActions = matches.length === 0 && (addArea || (index.kind !== 'icon' && custom !== undefined));
  if (custom && index.kind !== 'icon' && !matches.some(option => option.id === custom.id)) matches.push(custom);
  const rows: PickerRow[] = [], selectable: PickerSelectableRow[] = [];
  const detailedRowHeight = index.kind === 'color' || index.kind === 'generic' || index.kind === 'entity' ? 65.6 : 64;
  let offset = 0, position = 0;
  const addOption = (option: PickerOption, meta?: Pick<PickerOptionRow, 'customIcon' | 'iconSection'>) => {
    const baseHeight = option.floor ? 65.6 : option.description || option.unavailable ? detailedRowHeight
      : index.kind === 'entity' && option.domainLabel ? 56 : 48;
    const height = baseHeight + (index.kind === 'entity' && rows.length > 0 && 'option' in rows[rows.length - 1] ? 1 : 0);
    const row = {option, offset, height, position: ++position, ...meta};
    rows.push(row);
    if (!option.disabled) selectable.push(row);
    offset += row.height;
  };
  const addGroup = (group: string, height: number, iconSection?: IconSection) => {
    rows.push({group, offset, height, ...(iconSection ? {iconSection} : {})});
    offset += height;
  };
  if (sections) {
    if (searching) {
      for (const option of matches) addOption(option);
    } else {
      addGroup('', iconSectionHeights.suggestedIcons, 'suggestedIcons');
      for (const option of sections.suggested) addOption(option, {iconSection: 'suggestedIcons'});
      addGroup('', iconSectionHeights.allIcons, 'allIcons');
      for (const option of sections.catalog) addOption(option, {iconSection: 'allIcons'});
    }
  } else {
    const groups = new Map<string, PickerOption[]>();
    for (const option of matches) {
      const bucket = groups.get(option.group);
      if (bucket) bucket.push(option);
      else groups.set(option.group, [option]);
    }
    for (const [group, options] of groups) {
      if (group) addGroup(group, 32);
      for (const option of options) addOption(option);
    }
  }
  if (customIcon) addOption(customIcon, {customIcon: true});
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
