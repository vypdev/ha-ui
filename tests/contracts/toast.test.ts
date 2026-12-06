import {expect, test} from 'vitest';
import {toastIntent, toastState, ToastInputError} from '../../packages/core/src/toast-contracts.js';

test('requires a bounded message and snapshots the app-owned toast state', () => {
  const raw = {message: 'Items saved', announceText: 'Six items saved', open: true, tone: 'status',
    placement: 'inline', actionLabel: '', dismissLabel: 'Dismiss', timeoutMs: 2000, bottomOffset: 32};
  const state = toastState(raw);
  expect(state).toEqual(raw);
  expect(Object.isFrozen(state)).toBe(true);
  raw.message = 'Changed';
  expect(state.message).toBe('Items saved');
  expect(toastState({message: 'Settings saved'})).toEqual({message: 'Settings saved', open: false, announceText: '',
    tone: 'status', placement: 'viewport', actionLabel: '', dismissLabel: '', timeoutMs: 0, bottomOffset: 0});
  expect(toastState({...raw, supportingText: 'Six items'}).supportingText).toBe('Six items');
  expect(toastState({...raw, supportingText: ''})).toEqual(toastState(raw));
  for (const bad of [false, null, [], {}, {message: ''}, {message: 'A'.repeat(1025)},
    {...raw, tone: 'quiet'}, {...raw, placement: 'bottom'}, {...raw, open: 'true'}, {...raw, timeoutMs: 300001},
    {...raw, timeoutMs: '100'}, {...raw, bottomOffset: 1.5}, {...raw, bottomOffset: -1}, {...raw, dismissLabel: 'A'.repeat(129)},
    {...raw, supportingText: null}, {...raw, supportingText: 'A'.repeat(1025)},
    {...raw, extra: true}, {...raw, [Symbol()]: 'extra'}, {...raw, get open() {throw Error('getter');}}]) {
    expect(() => toastState(bad)).toThrow(ToastInputError);
  }
});

test('keeps actionable and urgent notices available until the application responds', () => {
  for (const flags of [{tone: 'alert'}, {actionLabel: 'Undo'}]) {
    expect(() => toastState({message: 'Changes were saved', timeoutMs: 4000, ...flags})).toThrow(ToastInputError);
    expect(toastState({message: 'Changes were saved', ...flags}).timeoutMs).toBe(0);
  }
  expect(toastState({message: 'Synced', timeoutMs: 5000}).timeoutMs).toBe(5000);
});

test('validates bounded immutable action and dismissal intents', () => {
  for (const reason of ['action', 'dismiss', 'timeout']) {
    expect(toastIntent({reason})).toEqual({reason});
    expect(Object.isFrozen(toastIntent({reason}))).toBe(true);
  }
  for (const raw of [null, [], 2, {}, {value: 'action'}, {reason: 'close'}, {reason: 'action', extra: true},
    {get reason() {throw Error('getter');}}]) expect(() => toastIntent(raw)).toThrow(ToastInputError);
});
