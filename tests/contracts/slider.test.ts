import {expect, test} from 'vitest';
import {sliderIntent, sliderMarkers, sliderPosition, sliderRestoreValue, sliderState, sliderValue, SliderInputError}
  from '../../packages/core/src/slider-contracts.js';

test('requires a bounded immutable slider configuration and finite values', () => {
  const raw = {label: 'Brightness', min: -0.5, max: 1.5, step: 0.25, size: 'm', valueText: 'Fifty percent',
    description: 'Choose a brightness', withMarkers: true, withTooltip: false};
  const state = sliderState(raw);
  expect(state).toEqual(raw);
  expect(Object.isFrozen(state)).toBe(true);
  raw.label = 'Changed';
  expect(state.label).toBe('Brightness');
  expect(sliderState({label: 'Volume'})).toEqual({label: 'Volume', description: '', valueText: '', min: 0, max: 100,
    step: 1, size: 's', withMarkers: false, withTooltip: true});
  expect(sliderState({label: 'Volume', appearance: 'form', showHandle: false, valueKnown: true, unknownValueText: ''}))
    .toEqual(sliderState({label: 'Volume'}));
  expect(sliderState({label: 'Volume', appearance: 'control', showHandle: true, valueKnown: false, unknownValueText: 'Desconocido'}))
    .toMatchObject({appearance: 'control', showHandle: true, valueKnown: false, unknownValueText: 'Desconocido'});
  expect(sliderState({label: 'Position', appearance: 'control', inverted: true})).toMatchObject({inverted: true});
  expect(sliderState({label: 'Hue', appearance: 'scrubber', max: 360, unit: '°'}))
    .toMatchObject({appearance: 'scrubber', max: 360, unit: '°'});
  expect(sliderState({label: 'Saturation', appearance: 'cursor', unit: '%'}))
    .toMatchObject({appearance: 'cursor', unit: '%'});
  expect(sliderState({label: 'Volume', inverted: false})).toEqual(sliderState({label: 'Volume'}));
  expect(sliderState({label: 'Volume', locale: 'DE-de', unit: '%'})).toMatchObject({locale: 'de-DE', unit: '%'});
  for (const invalid of [null, 3, [], {}, {label: ''}, {label: 'A'.repeat(257)}, {label: 'Volume', step: 0},
    {...raw, min: 1.5}, {...raw, max: Infinity}, {...raw, min: -Number.MAX_VALUE, max: Number.MAX_VALUE},
    {...raw, max: null}, {...raw, step: 'any'}, {...raw, size: 'l'}, {...raw, withMarkers: 'true'},
    {...raw, appearance: 'tile'}, {...raw, inverted: true}, {...raw, appearance: 'scrubber', inverted: true},
    {...raw, appearance: 'cursor', inverted: true},
    {...raw, appearance: 'control', inverted: 'true'},
    {...raw, showHandle: 'true'}, {...raw, valueKnown: null}, {...raw, unknownValueText: 'A'.repeat(257)},
    {...raw, locale: 'invalid_locale'}, {...raw, unit: 'A'.repeat(25)},
    {...raw, [Symbol()]: 'extra'}, {...raw, extra: true}, {...raw, get valueText() {throw Error('state getter');}}]) {
    expect(() => sliderState(invalid)).toThrow(SliderInputError);
  }
  for (const rawValue of [null, undefined, '5', NaN, Infinity, [], {}]) expect(() => sliderValue(rawValue)).toThrow(SliderInputError);
  expect(sliderValue(-0)).toBe(0);
});

test('snaps decimal values to the nearest aligned step from the minimum', () => {
  const state = sliderState({label: 'Threshold', min: -0.2, max: 0.33, step: 0.1});
  for (const [value, expected] of [[-1, -0.2], [-0.15, -0.1], [-0.050001, -0.1], [-0.05, 0],
    [0.26, 0.3], [0.3, 0.3], [0.33, 0.3], [2, 0.3]]) {
    expect(sliderPosition(value, state)).toBe(expected);
  }
  expect(sliderPosition(1.5e-25, sliderState({label: 'Small increment', max: 2e-24, step: 1e-25}))).toBe(2e-25);
  expect(sliderPosition(100, sliderState({label: 'Wide increment', max: 100, step: 200}))).toBe(0);
  expect(sliderMarkers(sliderState({label: 'Volume', withMarkers: true, step: 25}))).toEqual([0.25, 0.5, 0.75]);
  expect(sliderMarkers(sliderState({label: 'Volume', withMarkers: true, step: 200}))).toEqual([]);
  expect(sliderMarkers(sliderState({label: 'Volume', withMarkers: true, step: 0.5}))).toEqual([]);
  expect(sliderMarkers(sliderState({label: 'Volume'}))).toEqual([]);
});

test('snapshots bounded intents and decodes canonical form state', () => {
  for (const reason of ['input', 'reset', 'restore', 'autocomplete']) {
    expect(sliderIntent({value: 20, reason})).toEqual({value: 20, reason});
    expect(Object.isFrozen(sliderIntent({value: 20, reason}))).toBe(true);
  }
  for (const bad of [false, null, [], {}, {value: 20, x: true}, {x: 20, reason: 'reset'}, {value: 20, reason: 'change'},
    {get value() {throw Error('getter');}, reason: 'input'}, {value: 20, get reason() {throw Error('getter');}}]) {
    expect(() => sliderIntent(bad)).toThrow(SliderInputError);
  }
  for (const bad of [null, 2, '', '2,5', '9'.repeat(65), 'Infinity', '1e500']) expect(() => sliderRestoreValue(bad)).toThrow(SliderInputError);
  expect(sliderRestoreValue('-1.25e+20')).toBe(-1.25e20);
});
