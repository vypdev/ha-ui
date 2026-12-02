import {describe, expect, test} from 'vitest';
import {
  requestFilter, searchFilterIntent, searchFiltersState, searchQuery, SearchFiltersInputError,
} from '../../packages/core/src/search-filters-contracts.js';

const config = {label: 'Devices', searchLabel: 'Search devices'};
const options = [
  {id: 'hall', label: 'Hall'},
  {id: 'kitchen', label: 'Kitchen'},
  {id: 'offline', label: 'Unavailable', disabled: true},
];
const group = {id: 'area', label: 'Area', options, selected: ['hall']};

test('supplies immutable locale defaults and accepts exact Unicode searches', () => {
  const normal = searchFiltersState(config);
  expect(normal).toMatchObject({
    locale: 'en-US', query: '', filtersOpen: false, groups: [], actions: [], disabled: false,
    results: {phase: 'ready', count: null}, labels: {filters: 'Filters', oneResult: 'result'},
  });
  const translated = searchFiltersState({ ...config, locale: 'es-es', query: '  Luz ⚡ · 舞 🧑🏽  ',
    labels: {filters: 'Áreas', clearQuery: 'Vaciar', clearFilters: 'Restablecer', close: 'Salir', showResults: 'Mostrar',
      oneResult: 'elemento', results: 'elementos'},
    groups: [group], results: {phase: 'ready', count: 0}, actions: [{id: 'add', label: '<b>Add</b>'}],
  });
  expect(translated).toMatchObject({
    locale: 'es-ES', query: '  Luz ⚡ · 舞 🧑🏽  ', labels: {filters: 'Áreas', results: 'elementos'},
    actions: [{id: 'add', label: '<b>Add</b>', disabled: false}],
  });
  expect(searchFiltersState({...config, locale: 'es'}).labels.close).toBe('Cerrar');
  expect(searchFiltersState(translated)).toEqual(translated);
  for (const object of [translated, translated.groups, translated.groups[0], translated.groups[0].options,
    translated.groups[0].options[0], translated.groups[0].selected, translated.labels, translated.results, translated.actions]) {
    expect(Object.isFrozen(object)).toBe(true);
  }
  expect(searchQuery('🧑'.repeat(256))).toHaveLength(512);
});

test('keeps the optional placeholder independent of the search label', () => {
  expect(searchFiltersState(config)).not.toHaveProperty('placeholder');
  const state = searchFiltersState({...config, placeholder: 'Buscar 2 dispositivos'});
  expect(state).toMatchObject({searchLabel: 'Search devices', placeholder: 'Buscar 2 dispositivos'});
  expect(searchFiltersState(state)).toEqual(state);
  expect(searchFiltersState({...state, placeholder: ''}).placeholder).toBe('');
});

test('round-trips an ordered floor group and a separate count before text search', () => {
  const floor = {id: 'ground', label: 'Ground floor', iconPath: 'M1 1H4Z'};
  const hall = {id: 'hall', label: 'Hall', parentId: 'ground'};
  const state = searchFiltersState({...config, filterResultCount: 12, results: {phase: 'ready', count: 1},
    groups: [{id: 'area', label: 'Areas', options: [floor, hall], selected: ['hall']}]});
  expect(state.filterResultCount).toBe(12);
  expect(state.groups[0].options).toMatchObject([floor, hall]);
  expect(searchFiltersState(state)).toEqual(state);
  expect(requestFilter(state.groups[0], 'ground', true)).toEqual({kind: 'filter', groupId: 'area', selected: ['hall', 'ground']});
});

test('proposes bounded group changes and retains accepted values for disabled and unknown options', () => {
  const {groups: [multiple, single]} = searchFiltersState({...config, groups: [group, {...group, id: 'one', mode: 'single'}]});
  expect(requestFilter(multiple, 'missing', true)).toBeNull();
  expect(requestFilter(multiple, 'offline', true)).toBeNull();
  expect(requestFilter(multiple, 'hall', true)).toBeNull();
  expect(requestFilter(multiple, 'hall', false)).toEqual({kind: 'filter', groupId: 'area', selected: []});
  expect(requestFilter(multiple, 'kitchen', true)).toEqual({kind: 'filter', groupId: 'area', selected: ['hall', 'kitchen']});
  expect(requestFilter(single, 'kitchen', true)).toEqual({kind: 'filter', groupId: 'one', selected: ['kitchen']});
  expect(multiple.selected).toEqual(['hall']);
});

describe('validating accepted results and requests', () => {
  test.each([
    {phase: 'loading', message: 'Loading'},
    {phase: 'empty', message: 'Nothing here'},
    {phase: 'error', message: 'Could not load', retryLabel: 'Retry'},
    {phase: 'error', message: 'Could not load', retryLabel: null},
  ])('round-trips an inert $phase result', results => {
    const state = searchFiltersState({...config, results});
    expect(state.results).toEqual(results);
    expect(searchFiltersState(state)).toEqual(state);
  });

  test.each([
    {kind: 'query', value: '  café', reason: 'input'}, {kind: 'query', value: '', reason: 'clear'},
    {kind: 'filter-pane', open: false}, {kind: 'filter', groupId: 'area', selected: ['hall']},
    {kind: 'clear-filters'}, {kind: 'retry'}, {kind: 'action', actionId: 'add'},
  ])('normalizes and freezes $kind', request => {
    const intent = searchFilterIntent(request);
    expect(intent).toEqual(request);
    expect(Object.isFrozen(intent)).toBe(true);
  });

  test.each([
    null, 'query', [], {}, {get kind() {throw new Error('inaccessible');}}, {kind: '__proto__'},
    {kind: 'query', value: 'remaining', reason: 'clear'}, {kind: 'query', value: '', reason: 'other'},
    {kind: 'filter-pane', open: 'false'}, {kind: 'filter', groupId: '-', selected: ['same', 'same']},
    {kind: 'action', actionId: '?'}, {kind: 'retry', actionId: 'extra'},
  ])('rejects malformed or surprising event data', input => {
    expect(() => searchFilterIntent(input)).toThrow(SearchFiltersInputError);
  });
});

test.each([
  null, ['invalid'], 7, {...config, [Symbol('hidden')]: true}, {...config, unexpected: false},
  {...config, get query() {throw new Error('unread');}},
  {...config, query: false}, {...config, query: '🧑'.repeat(257)}, {...config, query: '\n'}, {...config, query: '\ud800'},
  {...config, placeholder: false}, {...config, placeholder: '\n'}, {...config, placeholder: 'x'.repeat(257)},
  {...config, label: ''}, {...config, locale: 'en_US'}, {...config, labels: {unknown: 'Option'}},
  {...config, disabled: 1}, {...config, groups: null}, {...config, groups: Array(33).fill(group)},
  {...config, groups: Array(1)}, {...config, groups: Object.defineProperty([group], '0', {get() {throw new Error('unread');}})},
  {...config, groups: [{...group, mode: 'unbounded'}]}, {...config, groups: [group, group]},
  {...config, groups: [{...group, options: [options[0], options[0]]}]},
  {...config, groups: [{...group, options: [{...options[0], parentId: 'missing'}]}]},
  {...config, groups: [{...group, options: [options[0], {...options[1], iconPath: '<path>'}]}]},
  {...config, groups: [{...group, options: [options[0], {...options[1], parentId: 'hall'}, {...options[2], parentId: 'kitchen'}]}]},
  {...config, groups: [{...group, selected: ['missing']}]},
  {...config, filterResultCount: -1}, {...config, filterResultCount: '12'},
  {...config, groups: [{...group, mode: 'single', selected: ['hall', 'kitchen']}]},
  {...config, results: {phase: 'ready', count: false}}, {...config, results: {phase: 'ready', count: -1}},
  {...config, results: {phase: 'ready', count: 1.5}}, {...config, results: {phase: 'ready', message: 'wrong shape'}},
  {...config, results: {phase: 'ready', retryLabel: 'Try'}}, {...config, results: {phase: 'empty', count: 0}},
  {...config, results: {phase: 'loading', message: 'Loading', retryLabel: 'Retry'}},
  {...config, results: {phase: 'other'}},
])('rejects unsupported application state using bounded diagnostics', raw => {
  expect(() => searchFiltersState(raw)).toThrow(SearchFiltersInputError);
});
