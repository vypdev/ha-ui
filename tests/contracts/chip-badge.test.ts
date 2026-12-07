import {expect, test} from 'vitest';
import {chipState, chipIntent, badgeState, badgeIntent, ChipBadgeInputError} from '../../packages/core/src/chip-badge-contracts.js';

const chip = (patch: Record<string, unknown> = {}) => ({id: 'room', label: 'Salón <b>literal</b> 🧹', ...patch});
const badge = (patch: Record<string, unknown> = {}) => ({id: 'climate', value: '21 °C', ...patch});
const icon = 'M3 3H21V21H3Z';
function invalid(code: 'invalid_chip' | 'invalid_badge', read: () => unknown) {
  expect(read).toThrow(ChipBadgeInputError);
  try {read();} catch (error) {
    expect((error as Error).message).toBe(code);
    expect((error as ChipBadgeInputError).code).toBe(code);
  }
}
test('chips default to inert literal status and snapshot bounded accepted presentation', () => {
  const raw = chip(), state = chipState(raw); raw.label = 'Changed';
  expect(state).toEqual({id: 'room', label: 'Salón <b>literal</b> 🧹', kind: 'status',
    selected: false, disabled: false, removeOnly: false, removeLabel: '', iconPath: null});
  expect(Object.isFrozen(state)).toBe(true);
  expect(chipState(chip({kind: 'assist', disabled: true, iconPath: icon}))).toMatchObject({kind: 'assist', disabled: true, iconPath: icon});
  expect(chipState(chip({kind: 'filter', selected: true}))).toMatchObject({kind: 'filter', selected: true});
  expect(chipState(chip({kind: 'input', selected: true, removeOnly: true, removeLabel: 'Quitar Salón'}))).toMatchObject({selected: true, removeOnly: true, removeLabel: 'Quitar Salón'});
});
test('chip modes reject meaningless selection/removal and require an explicit localized remove name', () => {
  for (const raw of [null, [], 7, {}, Object.create(chip()), chip({id: ''}), chip({label: ''}),
    chip({label: 'x'.repeat(257)}), chip({label: 'private\nhelp'}), chip({label: '\ud800'}),
    chip({kind: 'custom'}), chip({selected: true}), chip({kind: 'assist', selected: true}),
    chip({selected: 1}), chip({disabled: 'false'}), chip({removeOnly: 1}), chip({removeOnly: true}),
    chip({removeLabel: 'Remove'}), chip({kind: 'input'}), chip({kind: 'input', removeLabel: ''}),
    chip({kind: 'input', removeLabel: 'x'.repeat(257)}), chip({iconPath: '<svg/>'}),
    chip({extra: 'private'}), chip({[Symbol('extra')]: true})]) invalid('invalid_chip', () => chipState(raw));
  invalid('invalid_chip', () => chipState(new Proxy(chip(), {ownKeys() {throw Error('private');}})));
  invalid('invalid_chip', () => chipState({id: 'room', get label() {throw Error('private');}}));
});
test('chip foreign accessors are read once before producing a frozen record', () => {
  const calls: Record<string, number> = {}, raw = chip({kind: 'input', removeLabel: 'Quitar Salón', selected: false, disabled: false, removeOnly: false, iconPath: null});
  const input = Object.fromEntries(Object.keys(raw).map(key => [key, undefined]));
  for (const key of Object.keys(raw)) Object.defineProperty(input, key, {get() {calls[key] = (calls[key] ?? 0) + 1; return raw[key as keyof typeof raw];}});
  chipState(input); expect(Object.values(calls)).toEqual(Object.keys(raw).map(() => 1));
});
test('chip intents are closed discriminated records and cannot carry application data', () => {
  const raw = {id: 'room', kind: 'select', selected: true}, detail = chipIntent(raw); raw.id = 'other';
  expect(detail).toEqual({id: 'room', kind: 'select', selected: true}); expect(Object.isFrozen(detail)).toBe(true);
  expect(chipIntent({id: 'room', kind: 'select', selected: false})).toEqual({id: 'room', kind: 'select', selected: false});
  for (const kind of ['press', 'remove']) expect(chipIntent({id: 'room', kind})).toEqual({id: 'room', kind});
  for (const raw of [null, [], {}, {id: 'room', kind: 'select'}, {id: 'room', kind: 'select', selected: 1},
    {id: 'room', kind: 'custom'}, {id: '', kind: 'press'}, {id: 'room', kind: 'remove', selected: undefined},
    {id: 'room', kind: 'press', secret: 'private'}]) invalid('invalid_chip', () => chipIntent(raw));
  invalid('invalid_chip', () => chipIntent({id: 'room', get kind() {throw Error('private');}}));
});
test('badges snapshot literal values and optional headings without interpreting units or HA entities', () => {
  const raw = badge(), state = badgeState(raw); raw.value = 'Changed';
  expect(state).toEqual({id: 'climate', value: '21 °C', label: '', kind: 'status', appearance: 'pill', disabled: false,
    iconOnly: false, accessibleLabel: '', iconPath: null}); expect(Object.isFrozen(state)).toBe(true);
  expect(badgeState(badge({kind: 'action', label: 'Clima', disabled: true, iconPath: icon}))).toMatchObject({kind: 'action', label: 'Clima', disabled: true, iconPath: icon});
  for (const kind of ['status', 'action']) expect(badgeState(badge({kind, iconOnly: true, accessibleLabel: 'Estado del clima', iconPath: icon}))).toMatchObject({kind, iconOnly: true, accessibleLabel: 'Estado del clima'});
  expect(badgeState(badge({appearance: 'heading'})).appearance).toBe('heading');
  expect(badgeState(badge({appearance: 'heading-button', kind: 'action'})).appearance).toBe('heading-button');
});
test('badges reject malformed values and unnamed icon-only content without hiding visible labels', () => {
  for (const raw of [null, [], 7, {}, Object.create(badge()), badge({id: ''}), badge({value: ''}),
    badge({value: 'x'.repeat(257)}), badge({value: 'private\nvalue'}), badge({value: '\ud800'}),
    badge({label: 'x'.repeat(257)}), badge({label: 7}), badge({kind: 'custom'}), badge({appearance: 'compact'}),
    badge({appearance: 'heading-button'}),
    badge({disabled: 1}), badge({iconOnly: 'true'}), badge({accessibleLabel: 'Hidden replacement'}),
    badge({iconOnly: true}), badge({iconOnly: true, accessibleLabel: 'Climate'}),
    badge({iconOnly: true, iconPath: icon}), badge({iconPath: '<svg/>'}),
    badge({extra: 'private'}), badge({[Symbol('extra')]: true})]) invalid('invalid_badge', () => badgeState(raw));
  invalid('invalid_badge', () => badgeState(new Proxy(badge(), {ownKeys() {throw Error('private');}})));
  invalid('invalid_badge', () => badgeState({id: 'climate', get value() {throw Error('private');}}));
});
test('badge foreign accessors are read once and request ids cannot carry extra fields', () => {
  const calls: Record<string, number> = {}, raw = badge({label: '', kind: 'status', disabled: false, iconOnly: false, accessibleLabel: '', iconPath: null});
  const input = Object.fromEntries(Object.keys(raw).map(key => [key, undefined]));
  for (const key of Object.keys(raw)) Object.defineProperty(input, key, {get() {calls[key] = (calls[key] ?? 0) + 1; return raw[key as keyof typeof raw];}});
  badgeState(input); expect(Object.values(calls)).toEqual(Object.keys(raw).map(() => 1));
  const source = {id: 'climate'}, detail = badgeIntent(source); source.id = 'other';
  expect(detail).toEqual({id: 'climate'}); expect(Object.isFrozen(detail)).toBe(true);
  for (const raw of [null, [], {}, {id: ''}, {id: 'climate', entity: 'private'}]) invalid('invalid_badge', () => badgeIntent(raw));
});
