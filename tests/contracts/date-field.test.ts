import {describe, expect, test} from 'vitest';
import {calendarWeeks, clampCalendarDate, shiftCalendarDays, shiftCalendarMonths} from '../../packages/core/src/calendar-date.js';
import {dateFieldIntent, dateFieldState, dateFieldValidity, dateFieldValue, formatDateFieldValue} from '../../packages/core/src/date-field-contracts.js';

const state = (overrides = {}) => dateFieldState({label: 'Start date', ...overrides});

describe('civil date contract', () => {
  test.each([null, '0001-01-01', '1900-02-28', '2000-02-29', '2024-02-29', '9999-12-31'])('preserves %s literally', value => {
    expect(dateFieldValue(value)).toBe(value);
  });
  test.each([false, 0, undefined, {}, '', '0000-01-01', '10000-01-01', '2023-02-29', '1900-02-29',
    '2024-02-30', '2024-00-01', '2024-01-00', '2024-04-31', '2024-2-29', '2024-02-29T00:00:00Z', '2024-02-29\n'])(
    'rejects malformed or rolled-over dates %s', value => expect(() => dateFieldValue(value)).toThrow('invalid_date_field'),
  );
  test('bounds, text policy and translations become immutable state', () => {
    const text = state({locale: 'es-es', min: null, max: '2024-03-01', today: '2024-03-01', firstWeekday: 0,
      labels: {clear: 'Vaciar'}});
    expect(Object.isFrozen(text) && Object.isFrozen(text.labels)).toBe(true);
    expect(text).toMatchObject({locale: 'es-ES', min: null, max: '2024-03-01', today: '2024-03-01', firstWeekday: 0,
      labels: {today: 'Hoy', clear: 'Vaciar', confirm: 'OK'}});
    expect(state({locale: 'es-ES', labels: {confirm: 'Aceptar'}}).labels.confirm).toBe('Aceptar');
    expect(state()).toMatchObject({locale: 'en-US', min: '1970-01-01', labels: {confirm: 'OK'}});
  });
  test.each([null, [], 4, {label: ''}, {label: 'Start', locale: 'not_a_locale'}, {label: 'Start', locale: 1},
    {label: 'Start', locale: 'x'.repeat(49)}, {label: 'Start', required: 'true'}, {label: 'Start', readOnly: 'true'},
    {label: 'Start', clearable: 1}, {label: 'Start', firstWeekday: '1'}, {label: 'Start', firstWeekday: 1.5},
    {label: 'Start', firstWeekday: -1}, {label: 'Start', firstWeekday: 7}, {label: 'Start', labels: {clear: false}},
    {label: 'Start', labels: {unknown: 'Invalid'}}, {label: 'Start', typo: true},
    {label: 'Start', min: '2024-03-01', max: '2024-02-29'}, {label: 'Start', [Symbol('field')]: true},
    Object.defineProperty({label: 'Start'}, 'min', {get: () => { throw Error('Getter must stay inert'); }})])(
    'rejects unsupported field input %j', raw => expect(() => dateFieldState(raw)).toThrow('invalid_date_field'),
  );
  test('validation signals required, both bounds and app-owned messages independently', () => {
    const constraints = state({required: true, min: '2024-02-29', max: '2024-03-10'});
    expect(dateFieldValidity(null, constraints)).toMatchObject({flags: {valueMissing: true}, message: 'Select a date.'});
    expect(dateFieldValidity('2024-02-28', constraints).flags.rangeUnderflow).toBe(true);
    expect(dateFieldValidity('2024-03-11', constraints).flags.rangeOverflow).toBe(true);
    expect(dateFieldValidity('2024-03-10', constraints).message).toBe('');
    expect(dateFieldValidity('0001-01-01', state({min: null})).message).toBe('');
    expect(dateFieldValidity('2024-03-10', state({error: 'Select an available date.'}))).toMatchObject({
      flags: {customError: true}, message: 'Select an available date.',
    });
  });
  test('intents validate canonical selection, clearing and native form lifecycle', () => {
    for (const reason of ['select', 'reset', 'restore', 'autocomplete']) {
      const intent = dateFieldIntent({value: '2024-02-29', reason});
      expect(Object.isFrozen(intent)).toBe(true);
      expect(intent).toEqual({value: '2024-02-29', reason});
    }
    expect(dateFieldIntent({value: null, reason: 'clear'})).toEqual({value: null, reason: 'clear'});
    for (const raw of [{value: null, reason: 'select'}, {value: '2024-02-29', reason: 'clear'}, {value: null, reason: 'change'}]) {
      expect(() => dateFieldIntent(raw)).toThrow('invalid_date_field');
    }
  });
  test('formats the calendar day without interpreting it in the runtime time zone', () => {
    expect(formatDateFieldValue('2024-02-29', 'en-US')).toBe('2/29/2024');
    expect(formatDateFieldValue('2024-02-29', 'es-ES')).toBe('29/2/2024');
    expect(formatDateFieldValue(null, 'en-US')).toBe('');
  });
  test('calendar arithmetic handles leap, year and month transitions with bounded edge cells', () => {
    expect(clampCalendarDate('2024-02-28', '2024-02-29', null)).toBe('2024-02-29');
    expect(shiftCalendarMonths('2024-03-31', -1)).toBe('2024-02-29');
    expect(shiftCalendarMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(shiftCalendarMonths('0001-01-29', -1)).toBeNull();
    expect(shiftCalendarDays('9999-12-31', 1)).toBeNull();
    expect(shiftCalendarDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(calendarWeeks('2024-02-29', 0).at(0)?.at(0)).toBe('2024-01-28');
    expect(calendarWeeks('2024-02-29', 1).at(0)?.at(0)).toBe('2024-01-29');
    expect(calendarWeeks('9999-12-01', 1).at(-1)?.at(-1)).toBeNull();
  });
});
