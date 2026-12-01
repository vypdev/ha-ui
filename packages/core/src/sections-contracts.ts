import {presentationText} from './presentation-text.js';

export const SECTION_COLUMNS = 12;

export interface SectionItem {
  readonly id: string;
  readonly columns: number;
  readonly compactColumns: number;
  readonly rows: number;
}

export interface SectionsState {
  readonly items: readonly SectionItem[];
  readonly layout: 'grid' | 'masonry';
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

export function sectionsState(raw: unknown): SectionsState {
  const {items = [], layout = 'grid', label = ''} = record(raw, ['items', 'layout', 'label']);
  if (!Array.isArray(items) || items.length > 128 || (layout !== 'grid' && layout !== 'masonry')
    || !presentationText(label, 256, true)) throw new SectionsInputError();

  const ids = new Set<string>();
  const entries = Array.from(items, item => {
    const {id, columns = SECTION_COLUMNS, compactColumns = columns, rows = 0} =
      record(item, ['id', 'columns', 'compactColumns', 'rows']);
    if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/u.test(id) || ids.has(id)
      || !span(columns, 1, SECTION_COLUMNS) || !span(compactColumns, 1, SECTION_COLUMNS)
      || !span(rows, 0, 24)) throw new SectionsInputError();

    ids.add(id);
    return Object.freeze({id, columns, compactColumns, rows});
  });
  return Object.freeze({items: Object.freeze(entries), layout, label});
}

/** Pack along the logical inline axis while preserving row-major reading order. */
export function placeSectionCards(cards: readonly {columns: number; height: number}[], gap: number) {
  const columnBottoms = Array<number>(SECTION_COLUMNS).fill(0);
  let previousTop = 0;
  let previousColumn = 0;

  const positions = cards.map(({columns, height}) => {
    let bestTop = Infinity;
    let bestColumn = 0;
    for (let column = 0; column <= SECTION_COLUMNS - columns; column++) {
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
