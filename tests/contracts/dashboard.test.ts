import {describe, expect, test} from 'vitest';
import {
  DashboardInputError, dashboardIntent, formatStateDisplay, headingIntent, headingState, stateDisplayState, tileIntent, tileState,
} from '../../packages/core/src/dashboard-contracts.js';

const iconPath = 'M3 3H21V18H3Z';
const bareTile = {id: 'temperature', label: 'Temperature'};
const bareHeading = {id: 'climate', label: 'Climate'};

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
