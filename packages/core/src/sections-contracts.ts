import {presentationText} from './presentation-text.js';

export const SECTION_COLUMNS = 12;
export type SectionColumns = 12 | 24;

export interface SectionItem {
  readonly id: string;
  readonly columns: number;
  readonly compactColumns: number;
  readonly rows: number;
  readonly hidden?: boolean;
}

export interface SectionsState {
  readonly items: readonly SectionItem[];
  readonly layout: 'grid' | 'masonry';
  readonly label: string;
  readonly columns?: SectionColumns;
}

export interface SectionsViewItem {
  readonly id: string;
  readonly columns: number;
  readonly rows: number;
  readonly hidden?: boolean;
}

export interface SectionsViewState {
  readonly items: readonly SectionsViewItem[];
  readonly maxColumns: number;
  readonly layout: 'grid' | 'dense';
  readonly label: string;
}

export class SectionsInputError extends Error {
  readonly code = 'invalid_sections';

  constructor() {
    super('invalid_sections');
    this.name = 'SectionsInputError';
  }
}

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (
    typeof raw !== 'object' || raw === null || Array.isArray(raw)
    || Reflect.ownKeys(raw).some(key => typeof key !== 'string' || !keys.includes(key))
  ) throw new SectionsInputError();
  return raw as Record<string, unknown>;
}

function span(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function uniqueId(id: unknown, ids: Set<string>): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/u.test(id) && !ids.has(id);
}

function itemVisibility(hidden: unknown): {hidden?: boolean} {
  if (hidden === undefined) return {};
  if (typeof hidden !== 'boolean') throw new SectionsInputError();
  return {hidden};
}

export function sectionsState(raw: unknown): SectionsState {
  const {items = [], layout = 'grid', label = '', columns: tracks = SECTION_COLUMNS} = record(raw, ['items', 'layout', 'label', 'columns']);
  if (!Array.isArray(items) || items.length > 128 || (layout !== 'grid' && layout !== 'masonry')
    || !presentationText(label, 256, true) || (tracks !== SECTION_COLUMNS && tracks !== 24)) throw new SectionsInputError();

  const ids = new Set<string>();
  const entries = Array.from(items, item => {
    const {id, columns = tracks, compactColumns, rows = 0, hidden} =
      record(item, ['id', 'columns', 'compactColumns', 'rows', 'hidden']);
    if (!uniqueId(id, ids)
      || !span(columns, 1, tracks) || !span(rows, 0, 24)) throw new SectionsInputError();
    const compact = compactColumns === undefined ? Math.min(columns, SECTION_COLUMNS) : compactColumns;
    if (!span(compact, 1, SECTION_COLUMNS)) throw new SectionsInputError();

    ids.add(id);
    return Object.freeze({id, columns, compactColumns: compact, rows, ...itemVisibility(hidden)});
  });
  const normalized: SectionsState = {items: Object.freeze(entries), layout, label};
  return Object.freeze(tracks === SECTION_COLUMNS ? normalized : {...normalized, columns: tracks});
}

export function sectionsViewState(raw: unknown): SectionsViewState {
  const {items = [], maxColumns = 4, layout = 'grid', label = ''} = record(raw, ['items', 'maxColumns', 'layout', 'label']);
  if (!Array.isArray(items) || items.length > 128 || !span(maxColumns, 1, 128)
    || (layout !== 'grid' && layout !== 'dense') || !presentationText(label, 256, true)) throw new SectionsInputError();

  const ids = new Set(['header', 'footer']);
  const entries = Array.from(items, item => {
    const {id, columns = 1, rows = 1, hidden} = record(item, ['id', 'columns', 'rows', 'hidden']);
    if (!uniqueId(id, ids) || !span(columns, 1, 128) || !span(rows, 1, 24)) throw new SectionsInputError();
    ids.add(id);
    return Object.freeze({id, columns, rows, ...itemVisibility(hidden)});
  });
  return Object.freeze({items: Object.freeze(entries), maxColumns, layout, label});
}

/** Pack along the logical inline axis while preserving row-major reading order. */
export function placeSectionCards(cards: readonly {columns: number; height: number}[], gap: number, tracks: SectionColumns = SECTION_COLUMNS) {
  const columnBottoms = Array<number>(tracks).fill(0);
  let previousTop = 0;
  let previousColumn = 0;

  const positions = cards.map(({columns, height}) => {
    let bestTop = Infinity;
    let bestColumn = 0;
    for (let column = 0; column <= tracks - columns; column++) {
      const firstAllowedTop = column < previousColumn ? previousTop + Math.max(gap, 1) : previousTop;
      const occupied = Math.max(...columnBottoms.slice(column, column + columns));
      const top = Math.max(firstAllowedTop, occupied);
      if (top < bestTop) {
        bestTop = top;
        bestColumn = column;
      }
    }
    const bottom = bestTop + height;
    columnBottoms.fill(bottom + gap, bestColumn, bestColumn + columns);
    previousTop = bestTop;
    previousColumn = bestColumn;
    return {column: bestColumn, top: bestTop, bottom};
  });
  return {positions, height: Math.max(0, ...positions.map(position => position.bottom))};
}
