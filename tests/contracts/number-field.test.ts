import {expect, test} from 'vitest';
import {NumberFieldInputError, numberFieldIntent, numberFieldRestoreValue, numberFieldState, numberFieldValidity, numberFieldValue}
  from '../../packages/core/src/number-field-contracts.js';

test('preserves finite signed decimal values and rejects malformed model inputs', () => {
  for (const raw of [0, -0, -6.25, 0.1, 1e-200, Number.MAX_VALUE, null]) {
    expect(numberFieldValue(raw)).toBe(Object.is(raw, -0) ? 0 : raw);
  }
  for (const raw of [undefined, '', '12', false, [], {}, NaN, Infinity, -Infinity]) {
    expect(() => numberFieldValue(raw)).toThrow(NumberFieldInputError);
  }
});

test('snapshots bounded presentation data without invoking accessors', () => {
  const raw = {label: 'Setpoint', min: -10, max: 30, step: 0.25, description: 'Choose a threshold', unit: '°C',
    placeholder: '21,5', required: true, readOnly: false, hideSpinButtons: true, error: 'Check the threshold'};
  const state = numberFieldState(raw);
  expect(state).toEqual(raw);
  expect(Object.isFrozen(state)).toBe(true);
  raw.label = 'Changed';
  expect(state.label).toBe('Setpoint');
  expect(numberFieldState({label: 'Default'})).toEqual({label: 'Default', description: '', unit: '', placeholder: '',
    min: null, max: null, step: 1, required: false, readOnly: false, hideSpinButtons: false, error: ''});
  const invalid = [null, 1, [], {}, {label: ''}, {label: 'A'.repeat(257)}, {label: 'Setpoint', unit: ['°C']},
    {label: 'Setpoint', extra: 0}, {label: 'Setpoint', [Symbol()]: 0}, {label: 'Setpoint', required: 'true'},
    {label: 'Setpoint', min: -Infinity}, {label: 'Setpoint', min: 2, max: 1}, {label: 'Setpoint', step: 0},
    {label: 'Setpoint', step: -0.5}, {label: 'Setpoint', step: '0.5'},
    {label: 'Setpoint', get max() { throw new Error('Invoked state getter'); }}];
  for (const input of invalid) expect(() => numberFieldState(input)).toThrow(NumberFieldInputError);
});

test('uses decimal arithmetic with the lower bound as the step origin', () => {
  const state = {label: 'Limit', min: -0.2, max: 0.3, step: 0.1, required: true};
  expect(numberFieldValidity(null, state).valueMissing).toBe(true);
  expect(numberFieldValidity(-0.3, state)).toMatchObject({rangeUnderflow: true, rangeOverflow: false, stepMismatch: false});
  expect(numberFieldValidity(0.35, state)).toMatchObject({rangeUnderflow: false, rangeOverflow: true, stepMismatch: true});
  expect(numberFieldValidity(0.3, state)).toEqual({valueMissing: false, rangeUnderflow: false, rangeOverflow: false, stepMismatch: false, customError: false});
  expect(numberFieldValidity(0.01, {label: 'Limit'}).stepMismatch).toBe(true);
  expect(numberFieldValidity(0.01, {...state, step: 'any', error: 'Review input'})).toMatchObject({stepMismatch: false, customError: true});
  expect(numberFieldValidity(1e-23, {label: 'Limit', step: 1e-24}).stepMismatch).toBe(false);
  expect(numberFieldValidity(1e23, {label: 'Limit', min: Number.MIN_VALUE, step: 0.1}).stepMismatch).toBe(true);
});

test('bounded intent snapshots and restoration use stable numeric data', () => {
  for (const reason of ['input', 'reset', 'restore', 'autocomplete']) {
    const raw = {value: -1.5, reason};
    const detail = numberFieldIntent(raw);
    raw.value = 3;
    expect(detail).toEqual({value: -1.5, reason});
    expect(Object.isFrozen(detail)).toBe(true);
  }
  const invalid = [null, 'input', [], {}, {value: null, reason: 'change'}, {value: '1', reason: 'input'},
    {value: null, extra: true}, {reason: 'input', extra: true}, {value: 1, get reason() { throw new Error('Getter'); }},
    {reason: 'input', get value() { throw new Error('Getter'); }}];
  for (const raw of invalid) expect(() => numberFieldIntent(raw)).toThrow(NumberFieldInputError);
  expect(numberFieldRestoreValue('')).toBeNull();
  for (const value of [-30.25, 1e24, 1e-24, 0]) expect(numberFieldRestoreValue(String(value))).toBe(value);
  for (const invalid of [3, ' 1', 'Infinity', '0x20', '1e500', '9'.repeat(65), '3,5', '12.']) {
    expect(() => numberFieldRestoreValue(invalid)).toThrow(NumberFieldInputError);
  }
});
