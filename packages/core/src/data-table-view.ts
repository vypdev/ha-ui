import type {DataTableCell, DataTableRow, DataTableState} from './data-table-contracts.js';

export interface DataTableGroup {
  readonly key: DataTableCell;
  readonly count: number;
  readonly collapsed: boolean;
  readonly rows: readonly DataTableRow[];
}

const typeOrder = {boolean: 0, number: 1, string: 2};

function compareCells(a: DataTableCell, b: DataTableCell, collator: Intl.Collator, descending = false): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const order = descending ? -1 : 1;
  const types = typeOrder[typeof a as keyof typeof typeOrder] - typeOrder[typeof b as keyof typeof typeOrder];
  if (types !== 0) return order * types;
  if (typeof a === 'number' && typeof b === 'number') return order * (a - b);
  if (typeof a === 'boolean' && typeof b === 'boolean') return order * (Number(a) - Number(b));
  return order * collator.compare(String(a), String(b));
}

/** Derive display order from accepted state without mutating data or issuing requests. */
export function dataTableView(state: DataTableState) {
  const {rows, sort, groupBy, pageSize, locale, columns, columnLayout} = state;
  const visibleColumns = columnLayout === undefined ? columns
    : columnLayout.order.filter(id => !columnLayout.hidden.includes(id)).map(id => columns.find(column => column.id === id)!);
  const collator = new Intl.Collator(locale, {numeric: true, sensitivity: 'base'});
  const ordered = sort === null ? rows : [...rows].sort((a, b) =>
    compareCells(a.cells[sort.column] ?? null, b.cells[sort.column] ?? null, collator, sort.direction === 'descending'));
  const byGroup = new Map<DataTableCell, DataTableRow[]>();
  for (const row of ordered) {
    const group = groupBy === null ? null : row.cells[groupBy] ?? null;
    if (byGroup.has(group)) byGroup.get(group)!.push(row);
    else byGroup.set(group, [row]);
  }
  const collapsed = new Set(state.collapsed);
  const groups = [...byGroup].sort(([a], [b]) => compareCells(a, b, collator, sort?.column === groupBy && sort.direction === 'descending'))
    .map(([key, items]) => ({key, items, collapsed: groupBy !== null && collapsed.has(key)}));
  // A collapsed group keeps its header on a page without reserving slots for hidden rows.
  const slots = groups.reduce((total, group) => total + (group.collapsed ? 1 : group.items.length), 0);
  const pageCount = Math.max(1, Math.ceil(slots / pageSize));
  const page = Math.min(state.page, pageCount - 1);
  const first = page * pageSize, end = first + pageSize;
  let cursor = 0;
  const visible: DataTableGroup[] = [];
  for (const {key, items, collapsed: hidden} of groups) {
    const next = cursor + (hidden ? 1 : items.length);
    if (next > first && cursor < end) {
      visible.push({key, count: items.length, collapsed: hidden,
        rows: hidden ? [] : items.slice(Math.max(0, first - cursor), end - cursor)});
    }
    cursor = next;
  }
  const visibleRows = visible.flatMap(group => group.rows);
  const selectable = visibleRows.filter(row => row.selectable).map(row => row.id);
  const selected = new Set(state.selected);
  const selectionCount = selectable.filter(id => selected.has(id)).length;
  const hasRowIcons = rows.some(row => row.iconPath !== null);
  return {groups: visible, visibleRows, visibleColumns, page, pageCount, resultCount: rows.length, selectable, selected,
    hasActions: rows.some(row => row.actions.length > 0), hasRowIcons,
    hasIcons: (state.iconColumn === true || hasRowIcons) && (columnLayout?.showIcons ?? true),
    allSelected: selectable.length > 0 && selectionCount === selectable.length,
    someSelected: selectionCount > 0 && selectionCount < selectable.length};
}
