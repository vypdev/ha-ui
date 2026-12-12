import {presentationText} from './presentation-text.js';
import type {DialogAction} from './dialog-contracts.js';

export const SECTION_COLUMNS = 12;
export const MAX_SECTION_ITEMS = 128;
const MAX_VIEW_COLUMNS = 128;

/** A multiple of twelve, up to 1536 tracks. */
export type SectionColumns = number;

export interface SectionItem {
  readonly id: string;
  readonly columns: number;
  readonly compactColumns: number;
  readonly rows: number;
  readonly hidden?: boolean;
  readonly reorderLabel?: string;
}

export interface SectionsState {
  readonly items: readonly SectionItem[];
  readonly layout: 'grid' | 'masonry';
  readonly label: string;
  readonly columns?: SectionColumns;
  readonly reorderInstructions?: string;
}

export interface SectionsViewItem {
  readonly id: string;
  readonly columns: number;
  readonly rows: number;
  readonly hidden?: boolean;
  readonly reorderLabel?: string;
  readonly transferLabel?: string;
}

export type SectionsViewPanel = 'content' | 'sidebar';

export interface SectionsViewSidebar {
  readonly slot: string;
  readonly hidden?: boolean;
  readonly activePanel?: SectionsViewPanel;
  readonly contentLabel?: string;
  readonly sidebarLabel?: string;
}

export interface SectionsViewPanelChange {
  readonly panel: SectionsViewPanel;
}

export interface SectionsViewState {
  readonly items: readonly SectionsViewItem[];
  readonly maxColumns: number;
  readonly layout: 'grid' | 'dense';
  readonly label: string;
  readonly reorderInstructions?: string;
  readonly createSection?: SectionCreationLabels;
  readonly sidebar?: SectionsViewSidebar;
}

export interface SectionCreationLabels {
  readonly label: string;
  readonly dropLabel: string;
}

export interface SectionsReorderRequest<Item extends SectionItem | SectionsViewItem> {
  readonly id: string;
  readonly items: readonly Item[];
}

export interface SectionCardTransferRequest {
  readonly cardId: string;
  readonly fromSectionId: string;
  readonly toSectionId: string;
  /** Null appends the card. Otherwise insert it before this destination card. */
  readonly beforeCardId: string | null;
}

export type SectionCreateRequest =
  | {readonly type: 'empty'}
  | {readonly type: 'card'; readonly cardId: string; readonly fromSectionId: string};

export interface SectionCardSize {
  readonly columns: number | 'full';
  readonly rows: number | 'auto';
}

export interface SectionSizePickerState {
  readonly size: SectionCardSize;
  readonly precise: boolean;
  readonly columnCount: number;
  readonly rowCount: number;
  readonly minColumns: number;
  readonly maxColumns: number;
  readonly minRows: number;
  readonly maxRows: number;
  readonly autoRows: number;
  readonly labels: Readonly<typeof sizePickerLabels>;
}

export interface SectionSizeRequest {
  readonly size: SectionCardSize;
  readonly precise: boolean;
  readonly reason: 'columns' | 'rows' | 'preview' | 'precision';
}

const sizePickerLabels = {
  columns: 'Columns', rows: 'Rows', precision: 'Precise sizing',
  fullWidth: 'Full width', autoHeight: 'Fit to content',
};

const editorPanels = ['configuration', 'visibility', 'layout'] as const;
export type SectionCardEditorPanel = typeof editorPanels[number];

const editorLabels = {
  configuration: 'Configuration', visibility: 'Visibility', layout: 'Layout',
  recommended: 'Use recommended size', recommendation: '', autoHeightHelp: 'Fit the card height to its content',
  fullWidthHelp: 'Always span the entire section, regardless of its size', preview: 'Preview',
  showCode: 'Show code editor', showVisual: 'Show visual editor', close: 'Close', cancel: 'Cancel',
  save: 'Save', saving: 'Saving…',
};

export interface SectionCardEditorState {
  readonly title: string;
  readonly picker: SectionSizePickerState;
  /** Null represents the card's recommended dimensions, inherited from picker.size. */
  readonly size: SectionCardSize | null;
  readonly initialPanel: SectionCardEditorPanel;
  readonly codeEnabled: boolean;
  readonly dirty: boolean;
  readonly saveDisabled: boolean;
  readonly pending: boolean;
  readonly guardDismiss: boolean;
  readonly labels: Readonly<typeof editorLabels>;
}

export type SectionCardEditorRequest =
  | {readonly type: 'dialog'; readonly action: DialogAction}
  | {readonly type: 'layout'; readonly size: SectionCardSize | null};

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

export function sectionSizePickerState(raw: unknown): SectionSizePickerState {
  const {size = {}, precise = false, columnCount = SECTION_COLUMNS, rowCount = 8,
    minColumns = 1, maxColumns = columnCount, minRows = 1, maxRows = rowCount, autoRows = minRows, labels = {}} =
    record(raw, ['size', 'precise', 'columnCount', 'rowCount', 'minColumns', 'maxColumns', 'minRows', 'maxRows', 'autoRows', 'labels']);
  if (typeof precise !== 'boolean'
    || !span(columnCount, SECTION_COLUMNS, SECTION_COLUMNS * MAX_VIEW_COLUMNS) || columnCount % SECTION_COLUMNS !== 0
    || !span(rowCount, 1, 24) || !span(minColumns, 1, columnCount) || !span(maxColumns, minColumns, columnCount)
    || !span(minRows, 1, rowCount) || !span(maxRows, minRows, rowCount) || !span(autoRows, minRows, maxRows)) {
    throw new SectionsInputError();
  }
  const {columns = Math.min(maxColumns, Math.max(minColumns, 6)), rows = Math.min(maxRows, Math.max(minRows, 2))} =
    record(size, ['columns', 'rows']);
  const copy = {...sizePickerLabels, ...record(labels, Object.keys(sizePickerLabels))};
  if ((columns !== 'full' && !span(columns, minColumns, maxColumns)) || (rows !== 'auto' && !span(rows, minRows, maxRows))
    || Object.values(copy).some(label => !presentationText(label, 256))) throw new SectionsInputError();
  return Object.freeze({size: Object.freeze({columns, rows}), precise, columnCount, rowCount,
    minColumns, maxColumns, minRows, maxRows, autoRows, labels: Object.freeze(copy)});
}

export function sectionCardEditorState(raw: unknown): SectionCardEditorState {
  const {title, picker = {}, size = null, initialPanel = 'configuration', codeEnabled = false,
    dirty = false, saveDisabled = false, pending = false, guardDismiss = false, labels = {}} =
    record(raw, ['title', 'picker', 'size', 'initialPanel', 'codeEnabled', 'dirty', 'saveDisabled', 'pending', 'guardDismiss', 'labels']);
  const copy = {...editorLabels, ...record(labels, Object.keys(editorLabels))};
  if (!presentationText(title, 256) || !editorPanels.includes(initialPanel as SectionCardEditorPanel)
    || typeof codeEnabled !== 'boolean' || typeof dirty !== 'boolean' || typeof saveDisabled !== 'boolean' || typeof pending !== 'boolean'
    || typeof guardDismiss !== 'boolean'
    || Object.entries(copy).some(([key, value]) => !presentationText(value, 256, key === 'recommendation'))) {
    throw new SectionsInputError();
  }
  const recommendation = sectionSizePickerState(picker);
  const customSize = size === null ? null : sectionSizePickerState({...recommendation, size}).size;
  return Object.freeze({title, picker: recommendation, size: customSize, initialPanel: initialPanel as SectionCardEditorPanel,
    codeEnabled, dirty, saveDisabled, pending, guardDismiss, labels: Object.freeze(copy)});
}

function uniqueId(id: unknown, ids: Set<string>): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/u.test(id) && !ids.has(id);
}

function itemVisibility(hidden: unknown): {hidden?: boolean} {
  if (hidden === undefined) return {};
  if (typeof hidden !== 'boolean') throw new SectionsInputError();
  return {hidden};
}

function optionalText<K extends 'reorderLabel' | 'reorderInstructions' | 'transferLabel'>(key: K, value: unknown): Partial<Record<K, string>> {
  if (value === undefined) return {};
  if (!presentationText(value, 256)) throw new SectionsInputError();
  return {[key]: value} as Record<K, string>;
}

export function sectionsState(raw: unknown): SectionsState {
  const {items = [], layout = 'grid', label = '', columns: tracks = SECTION_COLUMNS, reorderInstructions} =
    record(raw, ['items', 'layout', 'label', 'columns', 'reorderInstructions']);
  if (!Array.isArray(items) || items.length > MAX_SECTION_ITEMS || (layout !== 'grid' && layout !== 'masonry')
    || !presentationText(label, 256, true) || !span(tracks, SECTION_COLUMNS, SECTION_COLUMNS * MAX_VIEW_COLUMNS)
    || tracks % SECTION_COLUMNS !== 0) throw new SectionsInputError();

  const ids = new Set<string>();
  const entries = Array.from(items, item => {
    const {id, columns = tracks, compactColumns, rows = 0, hidden, reorderLabel} =
      record(item, ['id', 'columns', 'compactColumns', 'rows', 'hidden', 'reorderLabel']);
    if (!uniqueId(id, ids)
      || !span(columns, 1, tracks) || !span(rows, 0, 24)) throw new SectionsInputError();
    const compact = compactColumns === undefined ? Math.min(columns, SECTION_COLUMNS) : compactColumns;
    if (!span(compact, 1, SECTION_COLUMNS)) throw new SectionsInputError();

    ids.add(id);
    return Object.freeze({id, columns, compactColumns: compact, rows, ...itemVisibility(hidden), ...optionalText('reorderLabel', reorderLabel)});
  });
  const normalized: SectionsState = {items: Object.freeze(entries), layout, label, ...optionalText('reorderInstructions', reorderInstructions)};
  return Object.freeze(tracks === SECTION_COLUMNS ? normalized : {...normalized, columns: tracks});
}

export function sectionsViewState(raw: unknown): SectionsViewState {
  const {items = [], maxColumns = 4, layout = 'grid', label = '', reorderInstructions, createSection, sidebar} =
    record(raw, ['items', 'maxColumns', 'layout', 'label', 'reorderInstructions', 'createSection', 'sidebar']);
  if (!Array.isArray(items) || items.length > MAX_SECTION_ITEMS || !span(maxColumns, 1, MAX_VIEW_COLUMNS)
    || (layout !== 'grid' && layout !== 'dense') || !presentationText(label, 256, true)) throw new SectionsInputError();

  const ids = new Set(['header', 'footer']);
  const entries = Array.from(items, item => {
    const {id, columns = 1, rows = 1, hidden, reorderLabel, transferLabel} =
      record(item, ['id', 'columns', 'rows', 'hidden', 'reorderLabel', 'transferLabel']);
    if (!uniqueId(id, ids) || !span(columns, 1, MAX_VIEW_COLUMNS) || !span(rows, 1, 24)) throw new SectionsInputError();
    ids.add(id);
    return Object.freeze({id, columns, rows, ...itemVisibility(hidden), ...optionalText('reorderLabel', reorderLabel),
      ...optionalText('transferLabel', transferLabel)});
  });
  const normalized: SectionsViewState = {items: Object.freeze(entries), maxColumns, layout, label,
    ...optionalText('reorderInstructions', reorderInstructions),
    ...(sidebar === undefined ? {} : {sidebar: sectionsViewSidebar(sidebar, ids)})};
  if (createSection === undefined) return Object.freeze(normalized);
  const {label: createLabel, dropLabel} = record(createSection, ['label', 'dropLabel']);
  if (!presentationText(createLabel, 256) || !presentationText(dropLabel, 256)) throw new SectionsInputError();
  return Object.freeze({...normalized, createSection: Object.freeze({label: createLabel, dropLabel})});
}

function sectionsViewSidebar(raw: unknown, ids: Set<string>): SectionsViewSidebar {
  const {slot, hidden = false, activePanel = 'content', contentLabel, sidebarLabel} =
    record(raw, ['slot', 'hidden', 'activePanel', 'contentLabel', 'sidebarLabel']);
  if (!uniqueId(slot, ids) || typeof hidden !== 'boolean'
    || (activePanel !== 'content' && activePanel !== 'sidebar')) throw new SectionsInputError();
  return Object.freeze({slot, hidden, activePanel, ...compactLabel('contentLabel', contentLabel), ...compactLabel('sidebarLabel', sidebarLabel)});
}

function compactLabel<K extends 'contentLabel' | 'sidebarLabel'>(key: K, value: unknown): Partial<Record<K, string>> {
  if (value === undefined) return {};
  if (typeof value !== 'string') throw new SectionsInputError();
  const blank = value.trim() === '';
  if (!presentationText(blank ? value + '.' : value, blank ? 257 : 256)) throw new SectionsInputError();
  return {[key]: blank ? '' : value} as Record<K, string>;
}

/** Pack along the logical inline axis while preserving row-major reading order. */
export function placeSectionCards(cards: readonly {columns: number; height: number}[], gap: number, tracks: SectionColumns = SECTION_COLUMNS) {
  const columnBottoms = Array<number>(tracks).fill(0);
  let previousTop = 0;
  let previousColumn = 0;

  const positions = cards.map(({columns, height}) => {
    let bestTop = Infinity;
    let bestColumn = 0;
    // Keep the tallest occupied track at the front of the current span.
    const tallest: number[] = [];
    let first = 0;
    for (let end = 0; end < tracks; end++) {
      const column = end - columns + 1;
      if (tallest[first] < column) first++;
      while (tallest.length > first && columnBottoms[tallest[tallest.length - 1]] <= columnBottoms[end]) tallest.pop();
      tallest.push(end);
      if (column < 0) continue;
      const firstAllowedTop = column < previousColumn ? previousTop + Math.max(gap, 1) : previousTop;
      const occupied = columnBottoms[tallest[first]];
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
