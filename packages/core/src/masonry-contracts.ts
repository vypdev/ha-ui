export interface MasonryViewItem {
  readonly id: string;
  /** Home Assistant's logical card height. One unit is approximately 50 CSS pixels. */
  readonly size: number;
  readonly hidden?: boolean;
}

export interface MasonryViewState {
  readonly items: readonly MasonryViewItem[];
  readonly maxColumns: number;
  readonly label: string;
}

export class MasonryInputError extends TypeError {}

export function masonryViewState(raw: {
  items?: readonly MasonryViewItem[];
  maxColumns?: number;
  label?: string;
}): MasonryViewState {
  const {items = [], maxColumns = 4, label = ''} = raw;
  if (!Array.isArray(items) || items.length > 128 || !Number.isInteger(maxColumns) || maxColumns < 1 || maxColumns > 4
    || typeof label !== 'string' || label.length > 200) throw new MasonryInputError('Invalid Masonry view');
  const ids = new Set<string>();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id)
      || typeof item.size !== 'number' || !Number.isFinite(item.size) || item.size <= 0
      || item.hidden !== undefined && typeof item.hidden !== 'boolean') throw new MasonryInputError('Invalid Masonry card');
    ids.add(item.id);
  }
  return Object.freeze({items: Object.freeze(items.map(item => Object.freeze({...item}))), maxColumns, label});
}

/** Use the native 300 CSS pixel breakpoints within the available view width. */
export function masonryColumnCount(width: number, maxColumns = 4): number {
  return Math.max(1, Math.min(maxColumns, 4, Math.floor(width / 300)));
}

/** Fill the first column to five logical units, then use the shortest column. */
export function distributeMasonry(items: readonly MasonryViewItem[], count: number): readonly (readonly MasonryViewItem[])[] {
  const visible = items.filter(item => !item.hidden);
  const columns = Array.from({length: Math.min(Math.max(1, Math.floor(count)), visible.length)}, () => [] as MasonryViewItem[]);
  const sizes = columns.map(() => 0);
  for (const item of visible) {
    let target = 0;
    for (let index = 0; index < columns.length; index++) {
      if (sizes[index] < 5) {target = index; break;}
      if (sizes[index] < sizes[target]) target = index;
    }
    columns[target].push(item);
    sizes[target] += item.size;
  }
  return columns.filter(column => column.length).map(column => Object.freeze(column));
}
