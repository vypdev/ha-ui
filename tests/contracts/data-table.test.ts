import {expect, test} from 'vitest';
import {dataTableIntent, dataTableState} from '../../packages/core/src/data-table-contracts.js';
import {dataTableView} from '../../packages/core/src/data-table-view.js';

const columns = [{id: 'name', label: 'Entity', sortable: true}, {id: 'area', label: 'Area', sortable: true, groupable: true},
  {id: 'power', label: 'Power', sortable: true, numeric: true, showNarrow: true}];
const label = 'Entities';
const iconPath = 'M3 3L20 12 3 21Z';
const row = {id: 'light', cells: {name: 'Lamp 2', area: 'Hall', power: 12.5}, iconPath,
  actions: [{id: 'edit', label: 'Edit', iconPath}, {id: 'remove', label: 'Remove', disabled: true, danger: true}]};

test('validates inert columns, cell values, actions, localized labels and current state', () => {
  const state = dataTableState({label, columns, rows: [row], locale: 'es-es', primary: 'name', sort: {column: 'name', direction: 'ascending'},
    groupBy: 'area', selectable: true, selectionMode: true, selected: ['light'], collapsed: [null], labels: {icon: 'Icono de entidad'}});
  expect(state).toMatchObject({locale: 'es-ES', primary: 'name', labels: {icon: 'Icono de entidad', nextPage: 'Página siguiente'}});
  expect(state.rows[0]).toMatchObject({openable: false, selectable: true, iconPath, actions: [{id: 'edit'}, {id: 'remove', disabled: true}]});
  for (const frozen of [state, state.labels, state.columns, state.sort, state.columns[0], state.rows, state.rows[0].cells, state.rows[0].actions[0], state.selected]) {
    expect(Object.isFrozen(frozen)).toBe(true);
  }
  expect(dataTableState({label, columns}).labels.nextPage).toBe('Next page');
  expect(dataTableState({label, columns, locale: 'es', labels: {collapseAllGroups: 'Contraer todo'}}).labels).toMatchObject({
    collapseAllGroups: 'Contraer todo', expandAllGroups: 'Expandir todos los grupos',
  });
  const invalidRows = [{...row, cells: {typo: false}}, {...row, cells: {name: NaN}}, {...row, cells: {power: 90n}},
    {...row, iconPath: '<svg/>'}, {...row, actions: [{id: 'x'.repeat(97), label: 'Edit'}]},
    {...row, actions: [{id: 'edit', label: ''}]}, {...row, actions: [{id: 'edit', label: 'Edit', href: '#x'}]}, {...row, openable: 1}];
  for (const raw of [null, [], {label, columns: []}, {label, columns: Array(25).fill(columns[0])}, {label, columns: [columns[0], columns[0]]},
    {label, columns: Array(1)}, {label, columns: [{...columns[0], id: '#bad'}]}, {label, columns, primary: 'missing'}, {label: '', columns},
    {label, columns, [Symbol('extra')]: ''}, {label, columns, get rows() {throw Error('accessor executed');}},
    {label, columns, locale: 'no_locale'}, {label, columns, labels: {bogus: 'Help'}}, {label, columns, page: -1},
    {label, columns, page: 1.5}, {label, columns, pageSize: 201}, {label, columns, pageSize: '5'},
    {label, columns, selected: ['a', 'a']}, {label, columns, rows: [row, row]}, {label, columns, groupBy: 'power'},
    {label, columns, sort: {column: 'unknown', direction: 'ascending'}}, {label, columns, sort: {column: 'area', direction: 'asc'}},
    ...invalidRows.map(item => ({label, columns, rows: [item]}))]) expect(() => dataTableState(raw)).toThrow('invalid_data_table');
});

test('normalizes known unselectable IDs while preserving app-owned selections outside the data', () => {
  const selected = ['unloaded', 'light', 'door'];
  const door = {id: 'door', cells: {name: 'Door'}};
  const inputs = {label, columns, rows: [row, {...door, selectable: false}], selected};
  const state = dataTableState(inputs);
  expect(state.selected).toEqual(['unloaded', 'light']);
  expect(selected).toEqual(['unloaded', 'light', 'door']);
  expect(dataTableState({...state, rows: [row, door]}).selected).toEqual(state.selected);
  expect(dataTableState({...inputs, locale: 'es'}).labels.selectRowGeneric).toBe('Seleccionar fila');
  expect(dataTableState({...inputs, labels: {selectRowGeneric: 'Select item'}}).labels.selectRowGeneric).toBe('Select item');
  expect(() => dataTableState({...inputs, selected: ['door', 'door']})).toThrow('invalid_data_table');
});

test('preserves projection options for a value column and validates them as booleans', () => {
  const configurable = columns.map(column => column.id === 'power' ? {...column, projected: true} : column);
  const table = dataTableState({label, columns: configurable, rows: [row]});
  expect(dataTableState(table)).toEqual(table);
  expect(table.columns.find(column => column.id === 'power')?.projected).toBe(true);
  expect(() => dataTableState({label, columns: [{...columns[0], projected: 'true'}]})).toThrow('invalid_data_table');
});

test('reserves an explicit decorative icon column without requiring row paths', () => {
  const state = dataTableState({label: 'Devices', columns: [{id: 'name', label: 'Name'}], rows: [], iconColumn: true});
  expect(dataTableView(state)).toMatchObject({hasRowIcons: false, hasIcons: true});
  expect(dataTableView(dataTableState({...state, iconColumn: false})).hasIcons).toBe(false);
  expect(dataTableView(dataTableState({...state, columnLayout: {showIcons: false}})).hasIcons).toBe(false);
  expect(() => dataTableState({...state, iconColumn: 'true'})).toThrow('invalid_data_table');
});

test('normalizes optional search state without changing the table-only model', () => {
  expect(dataTableState({label, columns})).not.toHaveProperty('search');
  const search = {label, searchLabel: 'Search entities', locale: 'es-es', query: 'Lamp'};
  const combined = dataTableState({label, columns, search});
  expect(combined.search).toMatchObject({...search, locale: 'es-ES'});
  expect(Object.isFrozen(combined.search)).toBe(true);
  for (const invalid of [null, {...search, query: 42}]) {
    expect(() => dataTableState({label, columns, search: invalid})).toThrow('invalid_data_table');
  }
});

test('accepts bounded integer widths on individual wide columns', () => {
  const withStatusWidth = [...columns, {id: 'status', label: 'Status', width: 80}];
  const state = dataTableState({label, columns: withStatusWidth});
  expect(state.columns[0]).not.toHaveProperty('width');
  expect(state.columns[3].width).toBe(80);
  expect(dataTableState(state).columns).toEqual(state.columns);
  for (const width of [48, 640]) {
    expect(dataTableState({label, columns: [{...columns[0], width}]}).columns[0].width).toBe(width);
  }
  for (const width of [47, 641, 80.5, '80px', null, Infinity]) {
    expect(() => dataTableState({label, columns: [{...columns[0], width}]})).toThrow('invalid_data_table');
  }
});

test('validates proportional desktop sizing, fixed compact tracks and blank cells', () => {
  const configurable = [{...columns[0], minWidth: 150, grow: 2},
    {...columns[1], empty: 'blank'}, {...columns[2], width: 101, narrowWidth: 101}];
  const state = dataTableState({label, columns: configurable});
  expect(dataTableState(state).columns).toEqual(state.columns);
  expect(state.columns[0]).toMatchObject({minWidth: 150, grow: 2});
  expect(state.columns[1].empty).toBe('blank');
  expect(state.columns[2]).toMatchObject({width: 101, narrowWidth: 101});
  for (const sizing of [{width: 101, minWidth: 100}, {width: 101, grow: 1}, {minWidth: 47},
    {grow: 0}, {grow: 9}, {grow: 1.5}, {narrowWidth: 321}, {narrowWidth: '101px'}, {empty: false}]) {
    expect(() => dataTableState({label, columns: [{...columns[0], ...sizing}]})).toThrow('invalid_data_table');
  }
});

test('preserves automatic pagination only when explicitly selected', () => {
  expect(dataTableState({label, columns})).not.toHaveProperty('pagination');
  const automatic = dataTableState({label, columns, pagination: 'auto'});
  expect(automatic.pagination).toBe('auto');
  expect(dataTableState(automatic)).toEqual(automatic);
  for (const pagination of [true, null, 'hidden']) {
    expect(() => dataTableState({label, columns, pagination})).toThrow('invalid_data_table');
  }
});

test('reconciles an accepted column layout and keeps the primary column pinned', () => {
  const configurable = columns.map(column => ({...column, defaultHidden: column.id === 'power'}));
  const defaults = dataTableState({label, columns: configurable, rows: [row], columnLayout: {}});
  expect(defaults.columnLayout).toEqual({order: ['name', 'area', 'power'], hidden: ['power'], showIcons: true});
  expect(dataTableView(defaults).visibleColumns.map(column => column.id)).toEqual(['name', 'area']);
  expect(dataTableState(defaults).columnLayout).toEqual(defaults.columnLayout);
  const saved = {order: ['retired', 'area'], hidden: ['name', 'retired'], showIcons: false};
  const restored = dataTableState({...defaults, columnLayout: saved});
  expect(restored.columnLayout).toEqual({order: ['name', 'area', 'power'], hidden: ['power'], showIcons: false});
  expect(dataTableView(restored)).toMatchObject({hasRowIcons: true, hasIcons: false});
  expect(dataTableState({...defaults, columnLayout: {order: ['power', 'area'], hidden: []}}).columnLayout)
    .toEqual({order: ['name', 'power', 'area'], hidden: [], showIcons: true});
  for (const columnLayout of [null, {order: ['area', 'area']}, {hidden: ['a b']}, {showIcons: 'yes'}]) {
    expect(() => dataTableState({label, columns, columnLayout})).toThrow('invalid_data_table');
  }
  expect(() => dataTableState({label, columns: [{...columns[0], defaultHidden: 1}]})).toThrow('invalid_data_table');
});

test('keeps collapsed groups keyed independently from localized labels', () => {
  const grouped = dataTableState({label, columns, groupBy: 'area', collapsed: ['hall'], rows: [
    {id: 'one', cells: {name: 'Switch', area: 'Hall'}, groupKeys: {area: 'hall'}},
    {id: 'two', cells: {name: 'Fan', area: 'Hall'}, groupKeys: {area: 'other-hall'}},
    {id: 'three', cells: {name: 'Sensor', area: 'Unassigned'}, groupKeys: {area: null}},
    {id: 'four', cells: {name: 'Bell', area: 'Garage'}, groupKeys: {}},
  ]});
  expect(dataTableState(grouped)).toEqual(grouped);
  expect(Object.isFrozen(grouped.rows[0].groupKeys)).toBe(true);
  expect(dataTableView(grouped).groups).toMatchObject([
    {key: 'Garage', label: 'Garage', collapsed: false},
    {key: 'hall', label: 'Hall', collapsed: true, rows: []},
    {key: 'other-hall', label: 'Hall', collapsed: false, rows: [{id: 'two'}]},
    {key: null, label: 'Unassigned', collapsed: false},
  ]);
  const localized = dataTableState({...grouped, locale: 'es', rows: grouped.rows.map(item => item.id === 'one'
    ? {...item, cells: {...item.cells, area: 'Entrada'}} : item)});
  expect(dataTableView(localized).groups[0]).toMatchObject({key: 'hall', label: 'Entrada', collapsed: true, rows: []});
  for (const groupKeys of [{name: 'not-groupable'}, {missing: 'unknown-column'}, {area: Number.NaN}]) {
    expect(() => dataTableState({...grouped, rows: [{...grouped.rows[0], groupKeys}]})).toThrow('invalid_data_table');
  }
});

test('projects stable natural sort, grouped pagination, collapsed groups and visible selection', () => {
  const rows = [row, {id: 'door', cells: {name: 'Door 10', area: 'Garage', power: 10}, selectable: false},
    {id: 'door2', cells: {name: 'Door 2', area: 'Garage', power: false}},
    {id: 'door3', cells: {name: 'Door 2', area: 'Garage', power: true}},
    {id: 'other', cells: {name: '', area: null, power: 'Unknown'}}, {id: 'unavailable', cells: {}}];
  const state = dataTableState({label, columns, rows, pageSize: 2, sort: {column: 'name', direction: 'ascending'}, groupBy: 'area', selected: ['door2', 'light', 'offscreen']});
  const view = dataTableView(state);
  expect(view.groups).toMatchObject([{key: 'Garage', count: 3, collapsed: false, rows: [{id: 'door2'}, {id: 'door3'}]}]);
  expect(view).toMatchObject({page: 0, pageCount: 3, resultCount: 6, selectable: ['door2', 'door3'], allSelected: false, someSelected: true, hasIcons: true, hasActions: true});
  expect(dataTableView({...state, selected: ['door2', 'door3']}).allSelected).toBe(true);
  expect(dataTableView({...state, selected: []}).someSelected).toBe(false);
  expect(dataTableView({...state, collapsed: ['Garage']}).groups).toMatchObject([{key: 'Garage', count: 3, collapsed: true, rows: []}, {key: 'Hall', rows: [{id: 'light'}]}]);
  expect(dataTableView({...state, page: 5}).groups[0].key).toBeNull();
  expect(dataTableView({...state, groupBy: null, sort: null, pageSize: 10}).visibleRows.map(item => item.id)).toEqual(rows.map(item => item.id));
  expect(dataTableView({...state, groupBy: null, sort: {column: 'power', direction: 'descending'}, pageSize: 10}).visibleRows.map(item => item.id)).toEqual(['other', 'light', 'door', 'door3', 'door2', 'unavailable']);
  expect(dataTableView({...state, sort: {column: 'area', direction: 'descending'}}).groups[0].key).toBe('Hall');
  expect(dataTableView({...state, rows: []})).toMatchObject({pageCount: 1, allSelected: false, someSelected: false, groups: []});
});

test('checks every typed request and rejects unrecognized keys and mass selections', () => {
  const intents = [{kind: 'sort', column: 'name', direction: 'descending'}, {kind: 'group', column: 'area'}, {kind: 'group', column: null},
    {kind: 'column-layout', layout: {order: ['name', 'area'], hidden: ['area'], showIcons: true}},
    {kind: 'group-toggle', group: false, expanded: true}, {kind: 'groups-toggle', groups: ['Hall', false, null], expanded: false},
    {kind: 'groups-toggle', groups: [], expanded: true}, {kind: 'selection', scope: 'row', rows: ['light'], checked: true},
    {kind: 'selection', scope: 'page', rows: ['light', 'door'], checked: false},
    {kind: 'selection', scope: 'range', rows: ['light', 'door'], checked: true}, {kind: 'selection-mode', enabled: false},
    {kind: 'page', page: 1}, {kind: 'open-row', rowId: 'light'}, {kind: 'row-action', rowId: 'light', actionId: 'edit'}];
  for (const intent of intents) expect(dataTableIntent(intent)).toEqual(intent);
  const selection = {kind: 'selection', scope: 'row', rows: ['light'], checked: false};
  for (const raw of [{kind: 'unknown'}, {...selection, scope: 'all'}, {...selection, rows: []}, {...selection, rows: ['a', 'b']},
    {...selection, scope: 'page', rows: ['a', 'a']}, {...selection, scope: 'range'}, {...selection, checked: 'false'}, {kind: 'sort', column: 'name', direction: 'up'},
    {kind: 'page', page: 2, rowId: 'other'}]) expect(() => dataTableIntent(raw)).toThrow('invalid_data_table');
  for (const groups of [['Hall', 'Hall'], [Number.NaN], [{id: 'Hall'}]]) {
    expect(() => dataTableIntent({kind: 'groups-toggle', groups, expanded: false})).toThrow('invalid_data_table');
  }
  for (const layout of [{order: [], hidden: []}, {order: ['name'], hidden: ['name']}, {order: ['name'], hidden: ['area']}]) {
    expect(() => dataTableIntent({kind: 'column-layout', layout: {...layout, showIcons: true}})).toThrow('invalid_data_table');
  }
});
