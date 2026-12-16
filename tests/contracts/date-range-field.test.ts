import {expect, test} from 'vitest';
import {
  dateRangeDraft, dateRangeFieldState, dateRangeFieldValidity, dateRangeFormValue, dateRangeIntent, dateRangeValidity,
  dateRangeValue, emptyDateRangeDraft, formatDateRange, restoreDateRange, selectDateRangeDay, shiftDateRange,
} from '../../packages/core/src/date-range-field-contracts.js';

const range = dateRangeValue({start: {date: '2024-02-29', time: '04:01:02.07'}, end: {date: '2024-03-01', time: '04:30'}})!;
const label = 'History';

test('validates inert bounded range models, preset identities and localization', () => {
  const state = dateRangeFieldState({label, locale: 'es-es', timePicker: true, navigation: false,
    labels: {confirm: 'Aplicar'}, presets: [{id: 'this-week', label: 'Esta semana', value: range}]});
  expect(state).toMatchObject({locale: 'es-ES', min: null, max: null, labels: {confirm: 'Aplicar', startTime: 'Tiempo desde'}});
  expect([state, state.labels, state.presets, state.presets[0], state.presets[0].value.start].every(Object.isFrozen)).toBe(true);
  const preset = {id: 'some-id', label: 'Some time', value: range};
  for (const raw of [null, [], {label, clock: 'Europe/Madrid'}, {label, get locale() {throw Error('accessed');}},
    {label, [Symbol('extra')]: true}, {label: ''}, {label, locale: 'bad_locale'}, {label, timePicker: 'yes'},
    {label, navigation: 1}, {label, min: '2024-03-01', max: '2024-02-29'}, {label, labels: {other: 'More'}},
    {label, labels: {partial: ' '}}, {label, presets: {}}, {label, presets: Array(65).fill(preset)},
    {label, presets: [preset, preset]}, {label, presets: Array(1)}, {label, presets: [{...preset, label: ''}]},
    {label, presets: [{...preset, id: '$'}]}, {label, presets: [{...preset, value: null}]},
    {label, presets: {0: preset}}, {label, presets: [null]}]) {
    expect(() => dateRangeFieldState(raw)).toThrow('invalid_date_range');
  }
  expect(dateRangeFieldState({label}).labels.confirm).toBe('Select');
});

test('edits partial ranges, sorts day selection and preserves accepted civil precision', () => {
  const first = selectDateRangeDay(emptyDateRangeDraft, '2024-03-01');
  const second = selectDateRangeDay(first, '2024-02-29');
  expect(second).toEqual({start: {date: '2024-02-29', time: null}, end: {date: '2024-03-01', time: null}});
  expect(selectDateRangeDay(second, '2024-03-02')).toEqual({start: {date: '2024-03-02', time: null}, end: null});
  expect(selectDateRangeDay(first, '2024-03-02').end?.date).toBe('2024-03-02');
  for (const raw of [{}, first, {start: null, end: range.end}, {start: range.end, end: range.start},
    {start: {date: '2023-02-29'}, end: range.end}, {start: {date: '2024-02-29', time: '24:00'}, end: range.end},
    {start: {date: '2024-03-01', time: '13:00'}, end: {date: '2024-03-01', time: '12:00'}}]) {
    expect(() => dateRangeValue(raw)).toThrow('invalid_date_range');
  }
  expect(() => selectDateRangeDay(second, '2024-02-30')).toThrow('invalid_date_range');
  expect(dateRangeValue({start: range.start, end: range.start})).toEqual({start: range.start, end: range.start});
  expect(dateRangeValue({start: range.start, end: {date: range.start.date}})?.end.time).toBeNull();
  expect(dateRangeValue({start: {date: range.start.date}, end: range.start})?.start.time).toBeNull();
  expect(dateRangeDraft({end: range.end})).toEqual({start: null, end: range.end});
  expect(restoreDateRange(dateRangeFormValue(range))).toEqual(range);
  expect(restoreDateRange(dateRangeFormValue(null))).toBeNull();
  for (const value of ['not json', new FormData(), '0'.repeat(181)]) expect(() => restoreDateRange(value)).toThrow('invalid_date_range');
});

test('reports partial, order, bounds, and accepted-value custom validity', () => {
  const state = dateRangeFieldState({label, min: '2024-03-01', max: '2024-03-02', required: true});
  expect(dateRangeFieldValidity(null, state)).toMatchObject({flags: {valueMissing: true}, message: state.labels.required});
  expect(dateRangeFieldValidity(range, state)).toMatchObject({flags: {rangeUnderflow: true}, message: state.labels.bounds});
  expect(dateRangeFieldValidity(range, {...state, error: 'Conflict'})).toMatchObject({flags: {customError: true}, message: 'Conflict'});
  expect(dateRangeValidity({start: null, end: {date: '2024-03-03', time: null}}, state)).toMatchObject({incomplete: true, rangeOverflow: true});
  const outOfOrder = dateRangeDraft({start: {date: '2024-03-01', time: '04:01:02.07'}, end: {date: '2024-03-01', time: '04:01:02.069'}});
  expect(dateRangeValidity(outOfOrder, state).outOfOrder).toBe(true);
});

test('serializes every controlled intent and validates the preset metadata', () => {
  for (const reason of ['select', 'previous', 'next', 'reset', 'restore', 'autocomplete']) {
    expect(dateRangeIntent({value: range, reason})).toEqual({value: range, reason});
  }
  expect(dateRangeIntent({value: range, reason: 'preset', presetId: 'today'})).toEqual({value: range, reason: 'preset', presetId: 'today'});
  expect(dateRangeIntent({value: null, reason: 'clear'})).toEqual({value: null, reason: 'clear'});
  for (const [value, reason, presetId] of [[null, 'preset', 'id'], [null, 'select', undefined], [range, 'clear', undefined],
    [range, 'select', 'id'], [null, 'clear', 'id'], [null, 'restore', 'id'], [range, 'change', undefined]]) {
    expect(() => dateRangeIntent({value, reason, presetId})).toThrow('invalid_date_range');
  }
});

test('formats localized dates and moves civil windows across leap days and midnight', () => {
  const state = dateRangeFieldState({label, locale: 'es-ES', timePicker: true});
  expect(formatDateRange(null, state)).toBe('');
  expect(formatDateRange(range, state)).toContain('4:01:02,070');
  expect(formatDateRange(range, {...state, timePicker: false})).not.toContain('04:30');
  const dates = dateRangeValue({start: {date: '2024-02-28'}, end: {date: '2024-02-29'}})!;
  expect(shiftDateRange(dates, 1)).toEqual(dateRangeValue({start: {date: '2024-03-01'}, end: {date: '2024-03-02'}}));
  expect(shiftDateRange(dateRangeValue({start: {date: '0001-01-01'}, end: {date: '0001-01-01'}})!, -1)).toBeNull();
  expect(shiftDateRange(dateRangeValue({start: {date: '9999-12-31', time: '23:30'}, end: {date: '9999-12-31', time: '23:59'}})!, 1)).toBeNull();
  const evening = dateRangeValue({start: {date: '2024-02-29', time: '23:30'}, end: {date: '2024-03-01', time: '00:30'}})!;
  expect(shiftDateRange(evening, 1)).toEqual(dateRangeValue({start: {date: '2024-03-01', time: '00:30'}, end: {date: '2024-03-01', time: '01:30'}}));
  expect(shiftDateRange(range, 1)?.end.time).toBe('04:58:57.93');
  const single = dateRangeValue({start: {date: '2024-02-29', time: '11:59:30'}, end: {date: '2024-02-29', time: '11:59:30'}})!;
  expect(shiftDateRange(single, 1)?.start).toEqual({date: '2024-03-01', time: '11:59:30'});
  expect(formatDateRange(single, state)).toContain('11:59:30');
});

test('formats toolbar ranges like History and validates the optional appearance', () => {
  const value = dateRangeValue({start: {date: '2024-12-31', time: '23:30'}, end: {date: '2025-01-01', time: '08:05'}})!;
  const toolbar = dateRangeFieldState({label, locale: 'en-US', timePicker: true, today: '2025-01-02', appearance: 'toolbar'});
  expect(formatDateRange(value, toolbar)).toBe('Dec 31, 2024, 11:30 PM – Jan 1, 8:05 AM');
  expect(formatDateRange(value, {...toolbar, clock: 24})).toBe('Dec 31, 2024, 23:30 – Jan 1, 08:05');
  expect(formatDateRange(value, {...toolbar, locale: 'es-ES', clock: 12})).toMatch(/8:05 a\.\s*m\./u);
  expect(formatDateRange(value, {...toolbar, locale: 'es-ES'})).toContain('08:05');
  const liveHour = dateRangeValue({start: {date: '2026-12-16', time: '15:09:29.198'},
    end: {date: '2026-12-16', time: '16:09:29.198'}})!;
  const spanishToolbar = {...toolbar, locale: 'es-ES', today: '2026-12-16'};
  expect(formatDateRange(liveHour, spanishToolbar)).toBe('16 dic, 15:09 – 16 dic, 16:09');
  expect(formatDateRange(liveHour, {...spanishToolbar, appearance: 'field'})).toContain('15:09:29,198');
  expect(dateRangeFormValue(liveHour)).toContain('15:09:29.198');
  const current = dateRangeFieldState({label, locale: 'en-US', appearance: 'toolbar'});
  expect(formatDateRange(value, current)).toContain('Dec 31');
  expect(dateRangeFieldState({label}).appearance).toBe('field');
  expect(dateRangeFieldState({label}).clock).toBe('locale');
  expect(() => dateRangeFieldState({label, clock: '24'})).toThrow('invalid_date_range');
  expect(() => dateRangeFieldState({label, appearance: 'pill'})).toThrow('invalid_date_range');
});
