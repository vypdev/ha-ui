import {presentationText} from './presentation-text.js';

export interface ToastState {
  readonly message: string;
  readonly supportingText?: string;
  readonly announceText: string;
  readonly tone: 'status' | 'alert';
  readonly placement: 'viewport' | 'inline';
  readonly open: boolean;
  readonly actionLabel: string;
  readonly dismissLabel: string;
  readonly timeoutMs: number;
  readonly bottomOffset: number;
}

export type ToastIntent = Readonly<{reason: 'action' | 'dismiss' | 'timeout'}>;

export class ToastInputError extends Error {
  readonly code = 'invalid_toast';
  constructor() {
    super('invalid_toast');
    this.name = 'ToastInputError';
  }
}

const stateKeys = ['message', 'supportingText', 'announceText', 'tone', 'placement', 'open', 'actionLabel', 'dismissLabel', 'timeoutMs', 'bottomOffset'];

export function toastState(raw: unknown): ToastState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new ToastInputError();
  const entries = Object.getOwnPropertyDescriptors(raw);
  if (Reflect.ownKeys(entries).some(key => typeof key !== 'string' || !stateKeys.includes(key) || !('value' in entries[key]))) {
    throw new ToastInputError();
  }
  const value = (key: string, fallback: unknown): unknown => entries[key]?.value === undefined ? fallback : entries[key].value;
  const text = (key: string, limit: number, empty = true): string => {
    const rawValue = value(key, '');
    if (!presentationText(rawValue, limit, empty)) throw new ToastInputError();
    return rawValue;
  };
  const integer = (key: string, limit: number): number => {
    const rawValue = value(key, 0);
    if (typeof rawValue !== 'number' || !Number.isInteger(rawValue) || rawValue < 0 || rawValue > limit) throw new ToastInputError();
    return rawValue;
  };
  const tone = value('tone', 'status');
  const placement = value('placement', 'viewport');
  const open = value('open', false);
  const supportingText = text('supportingText', 1024);
  const actionLabel = text('actionLabel', 128);
  const timeoutMs = integer('timeoutMs', 300_000);
  if ((tone !== 'status' && tone !== 'alert') || (placement !== 'viewport' && placement !== 'inline') || typeof open !== 'boolean') {
    throw new ToastInputError();
  }
  if (timeoutMs > 0 && (tone === 'alert' || actionLabel)) throw new ToastInputError();
  return Object.freeze({
    message: text('message', 1024, false),
    ...(supportingText ? {supportingText} : {}),
    announceText: text('announceText', 1024),
    tone, placement, open, actionLabel,
    dismissLabel: text('dismissLabel', 128),
    timeoutMs,
    bottomOffset: integer('bottomOffset', 512),
  });
}

export function toastIntent(raw: unknown): ToastIntent {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw) || Reflect.ownKeys(raw).length !== 1) throw new ToastInputError();
  const detail = Object.getOwnPropertyDescriptor(raw, 'reason');
  if (!detail || !('value' in detail) || !['action', 'dismiss', 'timeout'].includes(detail.value)) throw new ToastInputError();
  return Object.freeze({reason: detail.value} as ToastIntent);
}
