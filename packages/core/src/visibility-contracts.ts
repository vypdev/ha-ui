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
  drag: 'Move', dragInstructions: 'Press Space and then Up or Down to move a condition. Press Escape to stop moving.',
};

export interface VisibilityEditorState {
  readonly options: readonly VisibilityConditionOption[];
  readonly rows: readonly VisibilityConditionRow[];
  readonly summary: FeedbackState | null;
  readonly labels: Readonly<typeof defaultLabels>;
}

export interface VisibilityReorderRequest {
  readonly type: 'reorder';
  /** Path of stable row IDs from the root editor to the source rule. */
  readonly source: readonly string[];
  /** Path to the destination group. An empty path denotes the root editor. */
  readonly destination: readonly string[];
  /** Insertion index after the source rule is removed. */
  readonly index: number;
}

export type VisibilityEditorRequest =
  | {readonly type: 'add'; readonly option: string}
  | {readonly type: 'expand'; readonly id: string; readonly expanded: boolean}
  | {readonly type: 'duplicate' | 'remove'; readonly id: string}
  | {readonly type: 'move'; readonly id: string; readonly direction: 'earlier' | 'later'}
  | VisibilityReorderRequest;

export type HomeAssistantCondition = Readonly<Record<string, unknown>> & {readonly condition: string};

export interface HomeAssistantConditionResult {
  readonly visibility: 'visible' | 'hidden' | 'unknown';
  readonly error: string | null;
  readonly templateErrors: readonly string[];
}

type HomeAssistantConditionTest = Readonly<Record<string, unknown>> & {
  readonly type: 'test_condition';
  readonly condition: HomeAssistantCondition | readonly HomeAssistantCondition[];
  readonly variables?: Readonly<Record<string, unknown>>;
};

export interface HomeAssistantConditionConnection {
  subscribeMessage(
    receive: (message: unknown) => void,
    request: Readonly<Record<string, unknown>> & {readonly type: 'subscribe_condition'; readonly condition: HomeAssistantCondition},
  ): Promise<() => void | Promise<void>>;
}

export interface ConditionAbortSignal {
  readonly aborted: boolean;
  addEventListener(type: 'abort', listener: () => void, options: {once: true}): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}

function conditionResult(message: unknown): HomeAssistantConditionResult {
  const data = message as {result?: unknown; error?: unknown; template_errors?: unknown} | null;
  const error = data?.error;
  const detail = typeof error === 'object' && error !== null && 'message' in error ? error.message : error;
  return Object.freeze({
    visibility: data?.result === true ? 'visible' : data?.result === false ? 'hidden' : 'unknown',
    error: typeof detail === 'string' ? detail : null,
    templateErrors: Object.freeze(Array.isArray(data?.template_errors)
      ? data.template_errors.filter((item): item is string => typeof item === 'string') : []),
  });
}

/** Use the application's authenticated Home Assistant WebSocket connection. */
export async function testHomeAssistantCondition(
  call: (request: HomeAssistantConditionTest) => Promise<unknown>,
  condition: HomeAssistantCondition | readonly HomeAssistantCondition[],
  variables?: Readonly<Record<string, unknown>>,
): Promise<HomeAssistantConditionResult> {
  return conditionResult(await call({type:'test_condition', condition, ...(variables && {variables})}));
}

/** Subscribe to one server condition or a group of server conditions. Aborting silences late results. */
export async function subscribeHomeAssistantCondition(
  connection: HomeAssistantConditionConnection,
  condition: HomeAssistantCondition,
  receive: (result: HomeAssistantConditionResult) => void,
  signal: ConditionAbortSignal,
): Promise<() => Promise<void>> {
  const stopped = async () => {};
  if (signal.aborted) return stopped;
  let closed = false;
  const unsubscribe = await connection.subscribeMessage(message => {
    if (!closed && !signal.aborted) receive(conditionResult(message));
  }, {type:'subscribe_condition', condition});
  let closing: Promise<void> | undefined;
  const close = () => {
    closed = true;
    signal.removeEventListener('abort', onAbort);
    return closing ??= Promise.resolve().then(unsubscribe);
  };
  const onAbort = () => {void close().catch(() => undefined);};
  if (signal.aborted) await close();
  else signal.addEventListener('abort', onAbort, {once:true});
  return close;
}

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
