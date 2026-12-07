import {describe, expect, test} from 'vitest';
import {
  DashboardInputError, coverControlsState, dashboardIntent, formatStateDisplay, headingIntent, headingState, stateDisplayState, stateTimestampFormat,
  tileIntent, tileState, type StateTimestampFormat,
} from '../../packages/core/src/dashboard-contracts.js';

const iconPath = 'M3 3H21V18H3Z';
const bareTile = {id: 'temperature', label: 'Temperature'};
const bareHeading = {id: 'climate', label: 'Climate'};

const instant = Date.UTC(2026, 11, 7, 9, 15, 24);

test('preserves ordered timestamp and scalar content and calendar preferences', () => {
  const state = stateDisplayState({locale: 'es', timeZone: 'Europe/Madrid', clock: '24', firstWeekday: 1, now: 0,
    state: {kind: 'binary', value: true}, content: [
      {kind: 'timestamp', value: instant, format: {type: 'time', style: 'long'}}, {kind: 'binary', value: true},
    ]});
  expect(formatStateDisplay(state)).toBe('10:15:24 · Encendido');
  expect(Object.isFrozen(state.content)).toBe(true);
  expect(stateDisplayState(state)).toEqual(state);
  expect(formatStateDisplay(stateDisplayState({...state, content: []}))).toBe('');
  expect(stateTimestampFormat({type: 'date'})).toEqual({type: 'date'});
});

test.each([
  ['date', 'es', 'Europe/Madrid', undefined, '7 de diciembre de 2026'],
  [{type: 'date', style: 'short'}, 'en-US', 'UTC', undefined, '12/7/2026'],
  ['time', 'en-US', 'UTC', undefined, '9:15 AM'],
  [{type: 'time'}, 'es', 'Europe/Madrid', undefined, '10:15'],
  [{type: 'time', style: 'short'}, 'en-US', 'UTC', '24', '09:15'],
  [{type: 'time', style: 'long'}, 'en-US', 'UTC', '12', '9:15:24 AM'],
  [{type: 'time', style: 'long'}, 'es', 'America/New_York', '24', '04:15:24'],
  [{type: 'datetime', style: 'short'}, 'en-US', 'UTC', '12', '12/7/2026, 9:15 AM'],
  ['datetime', 'es', 'Europe/Madrid', '24', '7 de diciembre de 2026 a las 10:15'],
  [{type: 'datetime', style: 'long'}, 'en-US', 'UTC', '12', 'December 7, 2026 at 9:15 AM'],
] satisfies readonly [StateTimestampFormat, string, string, '12' | '24' | undefined, string][])(
  'formats %j in %s with zone %s and clock %s', (format, locale, timeZone, clock, expected) => {
    expect(formatStateDisplay(stateDisplayState({locale, timeZone, clock, state: {kind: 'timestamp', value: instant, format}})))
      .toBe(expected);
  },
);

test.each([
  [new Date(2026, 0, 9, 12, 0, 20), new Date(2026, 0, 9, 12), 20, 'second'],
  [new Date(2026, 0, 9, 12, 1), new Date(2026, 0, 9, 12), 1, 'minute'],
  [new Date(2026, 0, 9, 13), new Date(2026, 0, 9, 12), 1, 'hour'],
  [new Date(2026, 0, 9, 23), new Date(2026, 0, 9), 23, 'hour'],
  [new Date(2026, 0, 10), new Date(2026, 0, 9), 1, 'day'],
  [new Date(2026, 0, 9), new Date(2026, 0, 4), 5, 'day'],
  [new Date(2026, 0, 4), new Date(2026, 0, 18), -2, 'week'],
  [new Date(2026, 0, 1), new Date(2026, 0, 31), -4, 'week'],
  [new Date(2026, 3, 10), new Date(2026, 0, 9), 3, 'month'],
  [new Date(2026, 11, 10), new Date(2026, 0, 9), 11, 'month'],
  [new Date(2026, 11, 10), new Date(2025, 0, 9), 1, 'year'],
] as const)('uses the original relative unit thresholds for %s and %s', (value, now, amount, unit) => {
  const state = stateDisplayState({locale: 'en-US', firstWeekday: 0, now: now.getTime(),
    state: {kind: 'timestamp', value: value.getTime(), format: {type: 'relative', style: 'short'}}});
  const expected = new Intl.RelativeTimeFormat('en-US', {numeric: 'auto', style: 'short'}).format(amount, unit);
  expect(formatStateDisplay(state)).toBe(expected[0].toUpperCase() + expected.slice(1));
});

test('supports default relative time and a total interval without tense', () => {
  const input = {locale: 'en-US', now: instant + 3_600_000, state: {kind: 'timestamp', value: instant}};
  expect(formatStateDisplay(stateDisplayState(input))).toBe('1 hour ago');
  expect(formatStateDisplay(stateDisplayState({...input, state: {...input.state, format: 'total'}}))).toBe('1 hour');
  const earlier = new Date(2026, 0, 4).getTime();
  const later = new Date(2026, 0, 18).getTime();
  expect(formatStateDisplay(stateDisplayState({locale: 'en-US', now: later,
    state: {kind: 'timestamp', value: earlier}}))).toBe('2 weeks ago');
});

test.each([
  {timeZone: 'Not/A/Zone'}, {timeZone: null}, {clock: '13'}, {firstWeekday: '1'}, {firstWeekday: 1.5},
  {firstWeekday: -1}, {firstWeekday: 7}, {now: Infinity}, {content: 'state'}, {content: new Array(1)},
  {content: Array.from({length: 17}, () => ({kind: 'unknown'}))},
  {content: Object.assign([{kind: 'unknown'}], {extra: true})},
  {content: Object.defineProperty([null], '0', {get: () => {throw Error('must not read');}})},
  {state: {kind: 'timestamp', value: '2026-12-07'}}, {state: {kind: 'timestamp', value: 8_640_000_000_000_001}},
  {state: {kind: 'timestamp', value: 0, format: {type: 'wrong'}}},
  {state: {kind: 'timestamp', value: 0, format: {type: 'time', style: 'narrow'}}},
])('rejects invalid timestamp and content input', patch => {
  expect(() => stateDisplayState({state: {kind: 'unknown'}, ...patch})).toThrow(DashboardInputError);
});

describe('displaying accepted states and units', () => {
  test.each([
    ['es-es', {kind: 'number', value: 11.1, unit: '°C', precision: 1}, '11,1 °C'],
    ['es', {kind: 'number', value: 47, unit: '%', precision: 0}, '47%'],
    ['de', {kind: 'number', value: 47, unit: '%', precision: 0}, '47 %'],
    ['en', {kind: 'number', value: 180, unit: '°'}, '180°'],
    ['es', {kind: 'number', value: -3, unit: 'kWh', precision: 2}, '-3,00 kWh'],
    ['en', {kind: 'number', value: 0}, '0'],
    ['en', {kind: 'number', value: 0.0007, unit: 'W'}, '0.0007 W'],
    ['es', {kind: 'number', value: -0.00000479, unit: 'A'}, '-0,00000479 A'],
    ['en', {kind: 'number', value: 0.000000081, unit: 'A'}, '0.000000081 A'],
    ['en', {kind: 'number', value: 1.2345678901234567}, '1.2345678901234567'],
    ['en', {kind: 'number', value: 0.0007, unit: 'W', precision: 2}, '0.00 W'],
    ['es', {kind: 'unavailable'}, 'No disponible'],
    ['en', {kind: 'unknown'}, 'Unknown'],
    ['en', {kind: 'text', value: '<b>Inert</b>'}, '<b>Inert</b>'],
    ['es', {kind: 'binary', value: true}, 'Encendido'],
    ['en', {kind: 'binary', value: false}, 'Off'],
  ] as const)('formats an app-supplied scalar in %s', (locale, state, expected) => {
    const model = stateDisplayState({locale, state});
    expect(formatStateDisplay(model)).toBe(expected);
    expect(stateDisplayState(model)).toEqual(model);
    expect(Object.isFrozen(model) && Object.isFrozen(model.labels) && Object.isFrozen(model.state)).toBe(true);
  });

  test('preserves translated state labels and the accepted numeric value', () => {
    const labels = {on: 'Open', off: 'Closed', unknown: 'Unknown position', unavailable: 'No signal'};
    expect(stateDisplayState({state: {kind: 'binary', value: false}, labels}).labels).toEqual(labels);
    const numeric = stateDisplayState({state: {kind: 'number', value: 1.235, precision: 2}});
    expect(formatStateDisplay(numeric)).toBe('1.24');
    expect(numeric.state).toMatchObject({value: 1.235});
  });

  test.each([
    null, [], {}, {locale: 'en_US', state: {kind: 'unknown'}}, {state: null}, {state: 5},
    {state: {kind: 'unsupported'}}, {state: {kind: 'unknown', unit: 'kWh'}},
    {state: {kind: 'binary', value: 'true'}}, {state: {kind: 'number', value: '1.0'}},
    {state: {kind: 'number', value: Infinity}}, {state: {kind: 'number', value: 1, precision: '2'}},
    {state: {kind: 'number', value: 1, precision: 2.5}}, {state: {kind: 'number', value: 1, precision: -1}},
    {state: {kind: 'number', value: 1, precision: 21}}, {state: {kind: 'number', value: 1, unit: 'x'.repeat(25)}},
    {state: {kind: 'text', value: '\ud800'}}, {state: {kind: 'text', value: 'x'.repeat(257)}},
    {state: {kind: 'unknown'}, labels: {unavailable: '   '}}, {state: {kind: 'unknown'}, labels: {other: 'Unspecified'}},
    {state: {kind: 'unknown'}, get locale() {throw Error('must not read');}},
    {state: {kind: 'unknown'}, [Symbol('extra')]: 'not allowed'},
  ])('rejects invalid state-display data', raw => {
    expect(() => stateDisplayState(raw)).toThrow(DashboardInputError);
  });
});

test('normalizes and freezes horizontal, vertical and selectable tiles', () => {
  const defaultTile = tileState(bareTile);
  expect(defaultTile).toEqual({
    ...bareTile, display: null, iconPath: null, iconLabel: '', layout: 'horizontal',
    active: false, selected: null, actionable: false, disabled: false,
  });
  const active = tileState({...bareTile, display: {state: {kind: 'number', value: 20}}, iconPath, iconLabel: 'Adjust',
    layout: 'vertical', active: true, selected: true, actionable: true, disabled: true});
  expect(active).toMatchObject({iconPath, layout: 'vertical', active: true, selected: true, disabled: true});
  expect(tileState(active)).toEqual(active);
  expect(Object.isFrozen(active)).toBe(true);
  expect(() => tileState({...bareTile, iconLabel: 'Missing icon'})).toThrow(DashboardInputError);
  expect(() => tileState({...bareTile, iconPath: 'javascript:alert(1)'})).toThrow(DashboardInputError);
  expect(() => tileState({...bareTile, selected: 'maybe'})).toThrow(DashboardInputError);
  expect(() => tileState({...bareTile, layout: 'responsive'})).toThrow(DashboardInputError);
});

test('normalizes built-in and custom heading levels', () => {
  expect(headingState(bareHeading)).toMatchObject({level: 2, size: 'title', iconPath: null, actionable: false});
  expect(headingState({...bareHeading, size: 'subtitle'})).toMatchObject({level: 3});
  for (const level of [2, 3, 4, 5, 6]) {
    const state = headingState({...bareHeading, level, iconPath, disabled: true, actionable: true});
    expect(state).toMatchObject({level, iconPath, disabled: true, actionable: true});
    expect(Object.isFrozen(state)).toBe(true);
  }
  expect(() => headingState({...bareHeading, level: 1})).toThrow(DashboardInputError);
  expect(() => headingState({...bareHeading, size: 'legend'})).toThrow(DashboardInputError);
  expect(() => headingState({...bareHeading, id: 'å'})).toThrow(DashboardInputError);
});

test('validates independent tile and icon gesture options', () => {
  const state = tileState({...bareTile, iconLabel: 'Details', iconPath, iconTap: false,
    gestures: {hold: true}, iconGestures: {doubleTap: true}});
  expect(state).toMatchObject({gestures: {hold: true, doubleTap: false},
    iconGestures: {hold: false, doubleTap: true}, iconTap: false});
  expect(tileState(state)).toEqual(state);
  expect(Object.isFrozen(state.gestures)).toBe(true);
  expect(tileState({...bareTile, gestures: {hold: false}, iconGestures: {}})).toEqual(tileState(bareTile));
  expect(() => tileState({...bareTile, iconPath, iconGestures: {hold: true}})).toThrow(DashboardInputError);
  for (const patch of [{gestures: null}, {gestures: {hold: 'yes'}}, {gestures: {other: true}}, {iconTap: 1}]) {
    expect(() => tileState({...bareTile, ...patch})).toThrow(DashboardInputError);
  }
});

test('accepts only canonical literal command names and IDs', () => {
  for (const kind of ['tile', 'tile-icon', 'heading']) {
    const detail = dashboardIntent({kind, id: 'example.tile-1'});
    expect(detail).toEqual({kind, id: 'example.tile-1'});
    expect(Object.isFrozen(detail)).toBe(true);
  }
  expect(tileIntent({kind: 'tile-icon', id: 'climate'})).toEqual({kind: 'tile-icon', id: 'climate'});
  expect(headingIntent({kind: 'heading', id: 'climate'})).toEqual({kind: 'heading', id: 'climate'});
  expect(tileIntent({kind: 'tile', id: 'climate', gesture: 'hold'})).toEqual({kind: 'tile', id: 'climate', gesture: 'hold'});
  expect(tileIntent({kind: 'tile-icon', id: 'climate', gesture: 'double-tap'})).toEqual({kind: 'tile-icon', id: 'climate', gesture: 'double-tap'});
  expect(() => dashboardIntent({kind: 'tile', id: 'climate', gesture: undefined})).toThrow(DashboardInputError);
  expect(() => dashboardIntent({kind: 'heading', id: 'climate', gesture: 'hold'})).toThrow(DashboardInputError);
  expect(() => tileIntent({kind: 'heading', id: 'climate'})).toThrow(DashboardInputError);
  expect(() => headingIntent({kind: 'tile', id: 'climate'})).toThrow(DashboardInputError);
  expect(() => dashboardIntent({kind: 'toggle', id: 'climate'})).toThrow(DashboardInputError);
  expect(() => dashboardIntent({kind: 'tile', id: 1})).toThrow(DashboardInputError);
  expect(() => dashboardIntent({kind: 'heading', id: 'x'.repeat(129)})).toThrow(DashboardInputError);
});
describe('cover control presentation', () => {
  test('prepares immutable defaults and local overrides without any browser input', () => {
    const raw = {id: 'cover.study', phase: 'opening', actions: {stop: false}, labels: {close: 'Cerrar'}};
    const state = coverControlsState(raw);
    expect(state).toEqual({
      id: raw.id, phase: 'opening', position: null, assumed: false, deviceClass: 'other',
      actions: {open: true, stop: false, close: true},
      labels: {group: 'Cover controls', open: 'Open', stop: 'Stop', close: 'Cerrar'},
    });
    raw.actions.stop = true;
    expect(state.actions.stop).toBe(false);
    expect([state, state.actions, state.labels].every(Object.isFrozen)).toBe(true);
    expect(coverControlsState(state)).toEqual(state);
  });

  test.each([
    {phase: 'stopped'}, {position: '50'}, {position: -1}, {position: 101}, {position: 0.9},
    {position: Infinity}, {deviceClass: 'sensor'}, {assumed: 'true'}, {actions: {stop: null}},
    {actions: {toggle: true}}, {labels: {open: ''}}, {labels: {unknown: 'Unknown'}}, {id: 'invalid id'},
  ])('rejects invalid fields %j', patch => {
    expect(() => coverControlsState({id: 'cover.study', phase: 'closed', ...patch})).toThrow(DashboardInputError);
  });
});
