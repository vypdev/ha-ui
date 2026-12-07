import {menuState, type MenuItem} from './menu-contracts.js';
import {interactiveRowState} from './interactive-row-contracts.js';
import {presentationText} from './presentation-text.js';
import {searchFiltersState, type SearchFiltersState} from './search-filters-contracts.js';

export type DataTableCell = string | number | boolean | null;
export type DataTableDirection = 'ascending' | 'descending';
export interface DataTableSort {readonly column: string; readonly direction: DataTableDirection;}
export interface DataTableColumn {
  readonly id: string;
  readonly label: string;
  readonly sortable: boolean;
  readonly groupable: boolean;
  readonly numeric: boolean;
  readonly showNarrow: boolean;
  readonly width?: number;
  readonly minWidth?: number;
  readonly grow?: number;
  readonly narrowWidth?: number;
  readonly empty?: 'blank';
  readonly defaultHidden?: boolean;
  readonly projected?: boolean;
}
export interface DataTableColumnLayout {
  readonly order: readonly string[];
  readonly hidden: readonly string[];
  readonly showIcons: boolean;
}
export type DataTableAction = Omit<MenuItem, 'href' | 'current' | 'checked' | 'description'>;
export interface DataTableRow {
  readonly id: string;
  readonly cells: Readonly<Record<string, DataTableCell>>;
  readonly groupKeys?: Readonly<Record<string, DataTableCell>>;
  readonly actions: readonly DataTableAction[];
  readonly iconPath: string | null;
  readonly openable: boolean;
  readonly selectable: boolean;
}
export interface DataTableLabels {
  readonly actions: string;
  readonly clearGrouping: string;
  readonly collapseGroup: string;
  readonly collapseAllGroups?: string;
  readonly empty: string;
  readonly expandGroup: string;
  readonly expandAllGroups?: string;
  readonly groupBy: string;
  readonly icon: string;
  readonly noGroup: string;
  readonly openSelection: string;
  readonly closeSelection: string;
  readonly page: string;
  readonly pageOf: string;
  readonly previousPage: string;
  readonly nextPage: string;
  readonly selectPage: string;
  readonly selectRow: string;
  readonly selectRowGeneric?: string;
  readonly sortBy: string;
  readonly ascending: string;
  readonly descending: string;
  readonly yes: string;
  readonly no: string;
}
export interface DataTableState {
  readonly label: string;
  readonly locale: string;
  readonly columns: readonly DataTableColumn[];
  readonly primary: string;
  readonly rows: readonly DataTableRow[];
  readonly sort: DataTableSort | null;
  readonly groupBy: string | null;
  readonly collapsed: readonly DataTableCell[];
  readonly page: number;
  readonly pageSize: number;
  readonly pagination?: 'auto';
  readonly selected: readonly string[];
  readonly selectionMode: boolean;
  readonly selectable: boolean;
  readonly disabled: boolean;
  readonly labels: DataTableLabels;
  readonly search?: SearchFiltersState;
  readonly columnLayout?: DataTableColumnLayout;
  readonly iconColumn?: boolean;
}

export type DataTableIntent =
  | Readonly<{kind: 'sort'; column: string; direction: DataTableDirection}>
  | Readonly<{kind: 'group'; column: string | null}>
  | Readonly<{kind: 'column-layout'; layout: DataTableColumnLayout}>
  | Readonly<{kind: 'group-toggle'; group: DataTableCell; expanded: boolean}>
  | Readonly<{kind: 'groups-toggle'; groups: readonly DataTableCell[]; expanded: boolean}>
  | Readonly<{kind: 'selection'; rows: readonly string[]; checked: boolean; scope: 'row' | 'page' | 'range'}>
  | Readonly<{kind: 'selection-mode'; enabled: boolean}>
  | Readonly<{kind: 'page'; page: number}>
  | Readonly<{kind: 'open-row'; rowId: string}>
  | Readonly<{kind: 'row-action'; rowId: string; actionId: string}>;

export class DataTableInputError extends Error {
  readonly code = 'invalid_data_table';
  constructor() {super('invalid_data_table'); this.name = 'DataTableInputError';}
}

const labelsEn: Required<DataTableLabels> = {actions: 'Actions', clearGrouping: 'No grouping', collapseGroup: 'Collapse group',
  collapseAllGroups: 'Collapse all groups', empty: 'No results', expandGroup: 'Expand group', expandAllGroups: 'Expand all groups',
  groupBy: 'Group by', icon: 'Icon', noGroup: 'Ungrouped', openSelection: 'Enter selection mode',
  closeSelection: 'Exit selection mode', page: 'Page', pageOf: 'of', previousPage: 'Previous page', nextPage: 'Next page',
  selectPage: 'Select all rows on this page', selectRow: 'Select', selectRowGeneric: 'Select row', sortBy: 'Sort by',
  ascending: 'Ascending', descending: 'Descending', yes: 'Yes', no: 'No'};
const labelsEs: Required<DataTableLabels> = {actions: 'Acciones', clearGrouping: 'Sin agrupación', collapseGroup: 'Contraer grupo',
  collapseAllGroups: 'Contraer todos los grupos', empty: 'No hay resultados', expandGroup: 'Expandir grupo', expandAllGroups: 'Expandir todos los grupos',
  groupBy: 'Agrupar por', icon: 'Icono', noGroup: 'Sin grupo', openSelection: 'Acceder al modo de selección',
  closeSelection: 'Salir del modo de selección', page: 'Página', pageOf: 'de', previousPage: 'Página anterior', nextPage: 'Página siguiente',
  selectPage: 'Seleccionar todas las filas de esta página', selectRow: 'Seleccionar', selectRowGeneric: 'Seleccionar fila', sortBy: 'Ordenar por',
  ascending: 'Ascendente', descending: 'Descendente', yes: 'Sí', no: 'No'};

function record(raw: unknown, keys: readonly string[]) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new DataTableInputError();
  const data: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const descriptor = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in descriptor)) throw new DataTableInputError();
    data[key] = descriptor.value;
  }
  return data;
}

function list<T>(raw: unknown, max: number, parse: (entry: unknown) => T): readonly T[] {
  if (!Array.isArray(raw) || raw.length > max) throw new DataTableInputError();
  const entries = Array.from({length: raw.length}, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(raw, index);
    if (entry === undefined || !('value' in entry)) throw new DataTableInputError();
    return parse(entry.value);
  });
  return Object.freeze(entries);
}

function string(raw: unknown, max = 256): string {
  if (!presentationText(raw, max)) throw new DataTableInputError();
  return raw;
}
function identifier(raw: unknown): string {
  if (typeof raw !== 'string' || !/^[A-Za-z0-9_-]{1,96}$/u.test(raw)) throw new DataTableInputError();
  return raw;
}
function unique<T>(items: readonly T[]): readonly T[] {
  if (new Set(items).size !== items.length) throw new DataTableInputError();
  return items;
}
function layoutIds(raw: unknown) {
  return unique(list(raw, 24, identifier));
}

/** Restore or reconcile an application-owned column layout against the current columns. */
export function dataTableColumnLayout(raw: unknown, {columns, primary}: Pick<DataTableState, 'columns' | 'primary'>): DataTableColumnLayout {
  const {order, hidden, showIcons = true} = record(raw, ['order', 'hidden', 'showIcons']);
  const secondary = columns.filter(column => column.id !== primary);
  const available = secondary.map(column => column.id);
  const requested = order === undefined ? available : layoutIds(order);
  const defaultHidden = secondary.filter(column => column.defaultHidden).map(column => column.id);
  const concealed = hidden === undefined ? defaultHidden : [...layoutIds(hidden), ...defaultHidden.filter(id => !requested.includes(id))];
  return Object.freeze({order: Object.freeze([primary, ...new Set([...requested.filter(id => available.includes(id)), ...available])]),
    hidden: Object.freeze([...new Set(concealed.filter(id => available.includes(id)))]), showIcons: flag(showIcons)});
}
function flag(raw: unknown): boolean {
  if (typeof raw !== 'boolean') throw new DataTableInputError();
  return raw;
}
function integer(raw: unknown, min: number, max: number): number {
  if (typeof raw !== 'number' || !Number.isSafeInteger(raw) || raw < min || raw > max) throw new DataTableInputError();
  return raw;
}
function cell(raw: unknown): DataTableCell {
  if (raw === null || typeof raw === 'boolean' || (typeof raw === 'number' && Number.isFinite(raw))) return raw;
  if (presentationText(raw, 512, true)) return raw;
  throw new DataTableInputError();
}
function columnValues(raw: unknown, ids: readonly string[]): Readonly<Record<string, DataTableCell>> {
  const values: Record<string, DataTableCell> = Object.create(null);
  for (const [key, value] of Object.entries(record(raw, ids))) values[key] = cell(value);
  return Object.freeze(values);
}
function direction(raw: unknown): DataTableDirection {
  if (raw !== 'ascending' && raw !== 'descending') throw new DataTableInputError();
  return raw;
}
function actions(raw: unknown): readonly DataTableAction[] {
  const entries = list(raw, 24, entry => {
    const item = record(entry, ['id', 'label', 'disabled', 'danger', 'iconPath']);
    return {...item, id: identifier(item.id)};
  });
  if (entries.length === 0) return Object.freeze([]);
  try {
    return Object.freeze(menuState({label: 'Actions', items: entries}).items.map(({id, label, disabled, danger, iconPath}) =>
      Object.freeze({id, label, disabled, danger, iconPath})));
  } catch {throw new DataTableInputError();}
}

const maxRows = 20_000;

export function dataTableState(raw: unknown): DataTableState {
  const data = record(raw, ['label', 'locale', 'columns', 'primary', 'rows', 'sort', 'groupBy', 'collapsed', 'page', 'pageSize', 'pagination', 'selected', 'selectionMode', 'selectable', 'disabled', 'labels', 'search', 'columnLayout', 'iconColumn']);
  const {locale = 'en-US', columns: source, rows = [], sort = null, groupBy = null, collapsed = [], selected = [],
    page = 0, pageSize = 25, pagination, selectionMode = false, selectable = false, disabled = false, labels = {}} = data;
  if (pagination !== undefined && pagination !== 'auto') throw new DataTableInputError();
  let local: Intl.Locale;
  try {local = new Intl.Locale(string(locale, 48));} catch {throw new DataTableInputError();}
  const columns = list(source, 24, rawColumn => {
    const {id, label, sortable = false, groupable = false, numeric = false, showNarrow = false,
      width, minWidth, grow, narrowWidth, empty, defaultHidden, projected} =
      record(rawColumn, ['id', 'label', 'sortable', 'groupable', 'numeric', 'showNarrow', 'width', 'minWidth', 'grow',
        'narrowWidth', 'empty', 'defaultHidden', 'projected']);
    if (width !== undefined && (minWidth !== undefined || grow !== undefined)) throw new DataTableInputError();
    if (empty !== undefined && empty !== 'blank') throw new DataTableInputError();
    return Object.freeze({id: identifier(id), label: string(label, 128), sortable: flag(sortable), groupable: flag(groupable),
      numeric: flag(numeric), showNarrow: flag(showNarrow), ...(width === undefined ? {} : {width: integer(width, 48, 640)}),
      ...(minWidth === undefined ? {} : {minWidth: integer(minWidth, 48, 640)}),
      ...(grow === undefined ? {} : {grow: integer(grow, 1, 8)}),
      ...(narrowWidth === undefined ? {} : {narrowWidth: integer(narrowWidth, 48, 320)}),
      ...(empty === undefined ? {} : {empty}),
      ...(defaultHidden === undefined ? {} : {defaultHidden: flag(defaultHidden)}),
      ...(projected === undefined ? {} : {projected: flag(projected)})});
  });
  const ids = unique(columns.map(column => column.id));
  const {primary: primaryColumn = ids[0]} = data;
  const primary = identifier(primaryColumn);
  if (!ids.includes(primary)) throw new DataTableInputError();
  const groupable = columns.filter(column => column.groupable).map(column => column.id);
  const rowList = list(rows, maxRows, rawRow => {
    const {id, cells, groupKeys, actions: commands = [], iconPath: icon = null, openable = false, selectable: rowSelectable = true} =
      record(rawRow, ['id', 'cells', 'groupKeys', 'actions', 'iconPath', 'openable', 'selectable']);
    const rowId = identifier(id);
    let iconPath: string | null = null;
    if (icon !== null) {
      try {iconPath = interactiveRowState({id: rowId, label: rowId, iconPath: icon}).iconPath;}
      catch {throw new DataTableInputError();}
    }
    return Object.freeze({id: rowId, cells: columnValues(cells, ids),
      ...(groupKeys === undefined ? {} : {groupKeys: columnValues(groupKeys, groupable)}), actions: actions(commands), iconPath,
      openable: flag(openable), selectable: flag(rowSelectable)});
  });
  unique(rowList.map(row => row.id));
  const selectedIds = unique(list(selected, maxRows, identifier));
  const unselectableIds = new Set(rowList.filter(row => !row.selectable).map(row => row.id));
  const acceptedSelection = Object.freeze(selectedIds.filter(id => !unselectableIds.has(id)));
  let sortState: DataTableSort | null = null;
  if (sort !== null) {
    const {column, direction: order} = record(sort, ['column', 'direction']);
    const id = identifier(column);
    if (!columns.some(candidate => candidate.id === id && candidate.sortable)) throw new DataTableInputError();
    sortState = Object.freeze({column: id, direction: direction(order)});
  }
  const group = groupBy === null ? null : identifier(groupBy);
  if (group !== null && !groupable.includes(group)) throw new DataTableInputError();
  const translated = {...(local.language === 'es' ? labelsEs : labelsEn)};
  for (const [key, value] of Object.entries(record(labels, Object.keys(translated)))) translated[key as keyof DataTableLabels] = string(value, 96);
  let search: SearchFiltersState | undefined;
  if (data.search !== undefined) {
    try {search = searchFiltersState(data.search);} catch {throw new DataTableInputError();}
  }
  return Object.freeze({label: string(data.label), locale: local.toString(), columns, primary, rows: rowList, sort: sortState, groupBy: group,
    collapsed: unique(list(collapsed, maxRows, cell)), selected: acceptedSelection,
    page: integer(page, 0, maxRows), pageSize: integer(pageSize, 1, 200), ...(pagination === undefined ? {} : {pagination}),
    selectionMode: flag(selectionMode), selectable: flag(selectable),
    disabled: flag(disabled), labels: Object.freeze(translated), ...(search === undefined ? {} : {search}),
    ...(data.iconColumn === undefined ? {} : {iconColumn: flag(data.iconColumn)}),
    ...(data.columnLayout === undefined ? {} : {columnLayout: dataTableColumnLayout(data.columnLayout, {columns, primary})})});
}

export function dataTableIntent(raw: unknown): DataTableIntent {
  const kind = record(raw, ['kind', 'column', 'direction', 'group', 'groups', 'expanded', 'rows', 'checked', 'scope', 'rowId', 'enabled', 'page', 'actionId', 'layout']).kind;
  switch (kind) {
    case 'sort': {
      const {column, direction: order} = record(raw, ['kind', 'column', 'direction']);
      return Object.freeze({kind, column: identifier(column), direction: direction(order)});
    }
    case 'group': {
      const {column} = record(raw, ['kind', 'column']);
      return Object.freeze({kind, column: column === null ? null : identifier(column)});
    }
    case 'column-layout': {
      const {layout} = record(raw, ['kind', 'layout']);
      const data = record(layout, ['order', 'hidden', 'showIcons']);
      const order = layoutIds(data.order), hidden = layoutIds(data.hidden);
      if (order.length === 0 || hidden.includes(order[0]) || hidden.some(id => !order.includes(id))) throw new DataTableInputError();
      return Object.freeze({kind, layout: Object.freeze({order, hidden, showIcons: flag(data.showIcons)})});
    }
    case 'group-toggle': {
      const {group, expanded} = record(raw, ['kind', 'group', 'expanded']);
      return Object.freeze({kind, group: cell(group), expanded: flag(expanded)});
    }
    case 'groups-toggle': {
      const {groups, expanded} = record(raw, ['kind', 'groups', 'expanded']);
      return Object.freeze({kind, groups: unique(list(groups, maxRows, cell)), expanded: flag(expanded)});
    }
    case 'selection': {
      const {rows, checked, scope} = record(raw, ['kind', 'rows', 'checked', 'scope']);
      const ids = unique(list(rows, 200, identifier));
      const requested = flag(checked);
      if ((scope !== 'row' && scope !== 'page' && scope !== 'range') || ids.length === 0 ||
          (scope === 'row' && ids.length !== 1) || (scope === 'range' && !requested)) throw new DataTableInputError();
      return Object.freeze({kind, rows: ids, checked: requested, scope});
    }
    case 'selection-mode': return Object.freeze({kind, enabled: flag(record(raw, ['kind', 'enabled']).enabled)});
    case 'page': return Object.freeze({kind, page: integer(record(raw, ['kind', 'page']).page, 0, maxRows)});
    case 'open-row': return Object.freeze({kind, rowId: identifier(record(raw, ['kind', 'rowId']).rowId)});
    case 'row-action': {
      const {rowId, actionId} = record(raw, ['kind', 'rowId', 'actionId']);
      return Object.freeze({kind, rowId: identifier(rowId), actionId: identifier(actionId)});
    }
    default: throw new DataTableInputError();
  }
}
