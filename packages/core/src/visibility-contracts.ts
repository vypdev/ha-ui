import {feedbackState, type FeedbackState, type FeedbackTone} from './feedback-contracts.js';
import {menuState} from './menu-contracts.js';
import {presentationText} from './presentation-text.js';

export interface VisibilityConditionOption {
  readonly id: string;
  readonly label: string;
  readonly iconPath: string | null;
}

export interface VisibilityConditionRow {
  readonly id: string;
  readonly label: string;
  readonly status: string;
  readonly tone: FeedbackTone;
  readonly expanded: boolean;
}

const defaultLabels = {
  add: 'Add condition', actions: 'Condition actions', duplicate: 'Duplicate',
  remove: 'Delete', earlier: 'Move up', later: 'Move down',
};

export interface VisibilityEditorState {
  readonly options: readonly VisibilityConditionOption[];
  readonly rows: readonly VisibilityConditionRow[];
  readonly summary: FeedbackState | null;
  readonly labels: Readonly<typeof defaultLabels>;
}

export type VisibilityEditorRequest =
  | {readonly type: 'add'; readonly option: string}
  | {readonly type: 'expand'; readonly id: string; readonly expanded: boolean}
  | {readonly type: 'duplicate' | 'remove'; readonly id: string}
  | {readonly type: 'move'; readonly id: string; readonly direction: 'earlier' | 'later'};

export class VisibilityInputError extends Error {
  readonly code = 'invalid_visibility_editor';

  constructor() {
    super('invalid_visibility_editor');
    this.name = 'VisibilityInputError';
  }
}

function record(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new VisibilityInputError();
  const result: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(raw)) {
    const field = Object.getOwnPropertyDescriptor(raw, key)!;
    if (typeof key !== 'string' || !keys.includes(key) || !('value' in field)) throw new VisibilityInputError();
    result[key] = field.value;
  }
  return result;
}

function readLabels(raw: unknown) {
  const values = record(raw, Object.keys(defaultLabels));
  const result = {...defaultLabels};
  for (const key of Object.keys(defaultLabels) as (keyof typeof defaultLabels)[]) {
    const value = values[key] ?? defaultLabels[key];
    if (!presentationText(value, 96)) throw new VisibilityInputError();
    result[key] = value;
  }
  return Object.freeze(result);
}

function denseMap<T>(raw: unknown, map: (entry: unknown) => T): readonly T[] {
  if (!Array.isArray(raw) || raw.length > 128) throw new VisibilityInputError();
  return Object.freeze(Array.from({length: raw.length}, (_, index) => {
    const entry = Object.getOwnPropertyDescriptor(raw, index);
    if (!entry || !('value' in entry)) throw new VisibilityInputError();
    return map(entry.value);
  }));
}

export function visibilityEditorState(raw: unknown): VisibilityEditorState {
  const {options: rawOptions, rows: rawRows = [], summary = null, labels: rawLabels = {}} =
    record(raw, ['options', 'rows', 'summary', 'labels']);
  const labels = readLabels(rawLabels);
  try {
    const menuItems = denseMap(rawOptions, option => record(option, ['id', 'label', 'iconPath']));
    const options = Object.freeze(menuState({label: labels.add, items: menuItems}).items.map(({id, label, iconPath}) =>
      Object.freeze({id, label, iconPath})));
    const ids = new Set<string>();
    const rows = denseMap(rawRows, rawRow => {
      const {id, label, status, tone = 'info', expanded = false} = record(rawRow, ['id', 'label', 'status', 'tone', 'expanded']);
      if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/u.test(id) || ids.has(id) ||
        !presentationText(label, 156) || !presentationText(status, 192) || typeof expanded !== 'boolean') {
        throw new VisibilityInputError();
      }
      ids.add(id);
      const notice = feedbackState({kind: 'notice', tone, message: status});
      return Object.freeze({id, label, status, tone: notice.tone, expanded});
    });
    const notice = summary === null ? null : feedbackState(summary);
    if (notice !== null && notice.kind !== 'notice') throw new VisibilityInputError();
    return Object.freeze({options, rows, summary: notice, labels});
  } catch {
    throw new VisibilityInputError();
  }
}
