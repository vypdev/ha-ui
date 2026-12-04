import {expect, test} from 'vitest';
import {
  timeFieldClock, timeFieldEdit, timeFieldIntent, timeFieldParts, timeFieldSegments,
  timeFieldState, timeFieldValidity, timeFieldValue,
} from '../../packages/core/src/time-field-contracts.js';

const state = timeFieldState({label: 'Time', clock: 24});

test('validates closed, immutable control state without reading accessor properties', () => {
  for (const raw of [null, 8, [], {}, {label: ' ', unexpected: true}, {label: 'Clock', [Symbol()]: ''},
    {[Symbol()]: 'name', label: 'Clock'}, {get label() { throw 'unsupported accessor'; }},
    {label: 'Hour', clock: 13}, {label: 'Hour', precision: 'microsecond'}, {label: 'Hour', locale: 'not_a_locale'},
    {label: 'Hour', locale: 'a'.repeat(49)}, {label: 'Hour', locale: 0}, {label: 'Hour', required: 1},
    {label: 'Hour', readOnly: 'maybe'}, {label: 'Hour', hideLabel: 'true'}, {label: 'Hour', clearable: 'yes'}, {label: 'Hour', placeholderLabels: 'yes'},
    {label: 'Hour', step: '.5'}, {label: 'Hour', step: Infinity}, {label: 'Hour', step: 0},
    {label: 'Hour', step: 86401}, {label: 'Hour', step: .0015}, {label: 'Hour', labels: {hour: ' '}},
    {label: 'Hour', labels: {unknown: 'Hour'}}, {label: 'Hour', min: '24:00'}]) {
    expect(() => timeFieldState(raw)).toThrow('invalid_time_field');
  }
  const model = timeFieldState({label: 'Set point', locale: 'es-es', labels: {hour: 'Hora'}, precision: 'second'});
  expect(model).toMatchObject({locale: 'es-ES', step: 1, labels: {hour: 'Hora', minute: 'Minutos'}});
  expect(Object.isFrozen(model) && Object.isFrozen(model.labels)).toBe(true);
});

test('preserves accepted literals and validates strict civil time and intent payloads', () => {
  for (const value of [null, '00:00', '23:59:59', '01:02:03.4', '01:02:03.040']) expect(timeFieldValue(value)).toBe(value);
  for (const value of [42, undefined, '24:00', '12:60', '12:30Z', '1:11', '02:30:60', '02:30:10.0000', '14:00\n']) {
    expect(() => timeFieldValue(value)).toThrow('invalid_time_field');
  }
  expect(() => timeFieldParts('12:48\n')).toThrow('invalid_time_field');
  expect(() => timeFieldParts('invalid')).toThrow('invalid_time_field');
  expect(timeFieldParts('13:17:09.2')).toEqual({hour: 13, minute: 17, second: 9, millisecond: 200, precision: 'millisecond'});
  expect(timeFieldParts('12:34:56')).toEqual({hour: 12, minute: 34, second: 56, millisecond: 0, precision: 'second'});
  for (const reason of ['input', 'reset', 'restore', 'autocomplete']) {
    expect(timeFieldIntent({value: '03:00:01.010', reason})).toEqual({value: '03:00:01.010', reason});
  }
  expect(timeFieldIntent({value: null, reason: 'clear'})).toEqual({value: null, reason: 'clear'});
  expect(() => timeFieldIntent({value: null, reason: 'change'})).toThrow();
  expect(() => timeFieldIntent({value: null, reason: 'input'})).toThrow();
  expect(() => timeFieldIntent({value: '10:00', reason: 'clear'})).toThrow();
});

test('validates exact integral milliseconds, overnight windows and individual constraint flags', () => {
  const fractional = timeFieldState({label: 'Time', precision: 'millisecond', min: '03:00:00.001', max: '03:01', step: 1.001, required: true});
  expect(timeFieldValidity(null, fractional).flags.valueMissing).toBe(true);
  expect(timeFieldValidity('03:00:00.000', fractional).flags.rangeUnderflow).toBe(true);
  expect(timeFieldValidity('03:00:01.002', fractional).message).toBe('');
  expect(timeFieldValidity('03:00:01.000', fractional).flags.stepMismatch).toBe(true);
  expect(timeFieldValidity('03:01:00.001', fractional).flags.rangeOverflow).toBe(true);
  expect(timeFieldValidity('03:00:00.001', {...fractional, error: 'Conflict'}).message).toBe('Conflict');
  expect(timeFieldValidity('00:00:00.001', {...state, step: 'any'}).message).toBe('');
  expect(timeFieldValidity('00:00:00.001', state).flags.stepMismatch).toBe(true);
  const overnight = timeFieldState({label: 'Overnight', min: '22:00', max: '05:30'});
  for (const value of ['22:00', '23:59', '00:00', '05:30']) expect(timeFieldValidity(value, overnight).message).toBe('');
  expect(timeFieldValidity('12:00', overnight).flags).toMatchObject({rangeUnderflow: true, rangeOverflow: true});
});

test('mapping between hour cycles preserves accepted precision and normalizes edited segments', () => {
  const american = timeFieldState({label: 'Time', locale: 'en-US'});
  expect(timeFieldClock(american)).toBe(12);
  expect(timeFieldClock({...american, locale: 'es-ES'})).toBe(24);
  expect(timeFieldClock({...american, locale: 'ja-JP-u-hc-h11'})).toBe(12);
  expect(timeFieldClock(state)).toBe(24);
  const midnight = timeFieldSegments('00:02', 12), evening = timeFieldSegments('17:05:07.04', 12);
  expect(midnight).toEqual({hour: '12', minute: '02', second: '00', millisecond: '000', period: 'AM'});
  expect(evening).toEqual({hour: '5', minute: '05', second: '07', millisecond: '040', period: 'PM'});
  expect(timeFieldEdit('17:05:07.04', american, {...evening, hour: '16'})).toBe('16:05:07.04');
  expect(timeFieldEdit('17:05:07.04', american, {...evening, hour: '0'})).toBe('12:05:07.04');
  expect(timeFieldEdit(null, american, {...timeFieldSegments(null, 12), minute: '5', period: 'PM'})).toBe('12:05');
  expect(timeFieldEdit('17:05:07.04', american, {...evening, millisecond: '48'})).toBe('17:05:07.048');
  expect(timeFieldEdit('17:05:07.04', american, evening)).toBe('17:05:07.04');
  expect(timeFieldEdit(null, american, {...midnight, period: 'PM'})).toBe('12:02');
  expect(timeFieldEdit(null, state, timeFieldSegments(null, 24))).toBe(null);
  expect(timeFieldEdit(null, state, {...timeFieldSegments(null, 24), hour: '21'})).toBe('21:00');
  expect(timeFieldEdit(null, {...state, precision: 'second'}, {...timeFieldSegments(null, 24), minute: '1'})).toBe('00:01:00');
  expect(timeFieldEdit(null, state, {...timeFieldSegments(null, 24), minute: '1', second: '2'})).toBe('00:01:02');
  expect(timeFieldEdit(null, state, {...timeFieldSegments(null, 24), millisecond: '2'})).toBe('00:00:00.002');
  expect(() => timeFieldEdit(null, american, {...midnight, period: 'CUSTOM' as 'AM'})).toThrow();
  expect(() => timeFieldEdit(null, american, {...midnight, minute: '60'})).toThrow();
  expect(() => timeFieldEdit(null, american, {...midnight, second: '0x1'})).toThrow();
});
