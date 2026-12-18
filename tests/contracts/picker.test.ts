import {describe, expect, test} from 'vitest';
import {areaPickerAddRequest, areaPickerState, colorPickerState, entityPickerState, genericPickerState, iconPickerState, PickerInputError, pickerColorCss, pickerIntent, pickerState} from '../../packages/core/src/picker-contracts.js';
import {colorPickerOption, customIconOption, pickerIndex, pickerView, pickerWindow, type PickerOptionRow} from '../../packages/core/src/picker-view.js';

const iconPath = 'M2 3H22V18H2Z';
const options = [
  {id: 'sensor.energy', label: 'Consumo', description: 'Contador principal', group: 'Cocina', keywords: ['Vatios']},
  {id: 'light.cabinet', label: 'Luz del armario', group: 'Cocina', disabled: true},
  {id: 'sensor.office', label: 'Energía', group: 'Despacho', iconPath, unavailable: true},
  {id: 'sensor.other', label: 'Otra lectura'},
];

test('builds immutable typed state and structurally reuses certified option arrays', () => {
  const state = entityPickerState({label: 'Entidad', description: 'Elige una entidad', locale: 'es-es', value: 'sensor.energy', options});
  expect(state).toMatchObject({
    kind: 'entity', label: 'Entidad', locale: 'es-ES', value: 'sensor.energy',
    labels: {search: 'Buscar', unavailable: 'No disponible'}, disabled: false, required: false,
  });
  expect(state.options[2]).toMatchObject({id: 'sensor.office', iconPath, unavailable: true});
  expect(state.options[3]).toMatchObject({description: '', group: '', keywords: [], iconPath: null});
  expect(pickerState(state)).toEqual(state);
  expect(entityPickerState({...state, value: 'sensor.unknown'}).options).toBe(state.options);
  expect(entityPickerState({...state, value: 'sensor.unknown'}).value).toBe('sensor.unknown');
  for (const entry of [state, state.labels, state.options, state.options[0], state.options[0].keywords]) expect(Object.isFrozen(entry)).toBe(true);
  expect(areaPickerState({label: 'Area', labels: {placeholder: 'Choose a room'}, options: [{id: 'garden', label: 'Garden'}]})).toMatchObject({
    kind: 'area', labels: {placeholder: 'Choose a room', search: 'Search'}, options: [{id: 'garden'}],
  });
  expect(iconPickerState({label: 'Icon', value: 'mdi:lamp'}).value).toBe('mdi:lamp');
  expect(() => areaPickerState(state)).toThrow(PickerInputError);
});

test('uses the native field copy and preserves a supplied placeholder', () => {
  for (const [locale, placeholder] of [['en', 'Select an entity'], ['es-ES', 'Selecciona una entidad'], ['ar', 'اختر كياناً'], ['fr', 'Select an entity']]) {
    expect(entityPickerState({label: 'Entity', locale}).labels.placeholder).toBe(placeholder);
  }
  expect(entityPickerState({label: 'Entity', labels: {placeholder: 'Choose a sensor'}}).labels.placeholder).toBe('Choose a sensor');
  expect(areaPickerState({label: 'Area'}).labels.placeholder).toBe('Area');
  expect(iconPickerState({label: 'Icon'}).labels.placeholder).toBe('Icon');
  expect(genericPickerState({label: 'Time zone'}).labels.placeholder).toBe('Time zone');
  expect(colorPickerState({label: 'Color'}).labels.placeholder).toBe('Choose an option');
});

test('localizes missing registry selections and keeps supplied warning text', () => {
  for (const [locale, entity, area] of [
    ['en', 'Unknown entity selected', 'Unknown area selected'],
    ['es-ES', 'Entidad desconocida seleccionada', 'Área desconocida seleccionada'],
    ['ar-SA', 'تم تحديد كيان غير معروف', 'تم تحديد غرفة غير معروفة'],
    ['fr', 'Unknown entity selected', 'Unknown area selected'],
  ]) {
    expect(entityPickerState({label: 'Entity', locale, value: 'sensor.removed'}).labels.missing).toBe(entity);
    expect(areaPickerState({label: 'Area', locale, value: 'removed'}).labels.missing).toBe(area);
  }
  expect(areaPickerState({label: 'Area', labels: {missing: 'Room was removed'}}).labels.missing).toBe('Room was removed');
  expect(genericPickerState({label: 'Time zone'}).labels.missing).toBe('Missing from the list');
});

test('uses Arabic search and action labels by default and preserves supplied labels', () => {
  const locale = 'ar-SA';
  const actions = {search: 'بحث', clearSearch: 'مسح البحث', clear: 'مسح', close: 'إغلاق'};
  expect(entityPickerState({label: 'الكيان', locale}).labels).toMatchObject(actions);
  expect(areaPickerState({label: 'الغرفة', locale}).labels).toMatchObject(actions);
  expect(iconPickerState({label: 'الأيقونة', locale}).labels).toMatchObject(actions);
  const icon = {label: 'الأيقونة', locale, allowCustomValue: true};
  expect(iconPickerState(icon).labels).toMatchObject({...actions, search: 'بحث | إضافة عنصر مخصص'});
  expect(iconPickerState({...icon, locale: 'fr'}).labels.search).toBe('Search | Add custom item');
  const labels = {search: 'Filter icons', clearSearch: 'Clear the filter', clear: 'Clear the icon', close: 'Close the list'};
  expect(iconPickerState({...icon, labels}).labels).toMatchObject(labels);
});

describe('bounded data and typed intents', () => {
  test.each([
    null, [], {}, {...{kind: 'entity', label: 'Entity'}, get options() {throw Error('must not read');}},
    {kind: 'device', label: 'Device'}, {kind: 'area', label: '', options: []},
    {kind: 'area', label: 'Area', options: [undefined]}, {kind: 'area', label: 'Area', options: Array(1)},
    {kind: 'area', label: 'Area', options: Array(15_001)},
    {kind: 'area', label: 'Area', options: Object.defineProperty([], 0, {get() {throw Error('must not read');}})},
    {kind: 'entity', label: 'Entity', locale: 'es_ES'}, {kind: 'area', label: 'Area', value: 1},
    {kind: 'entity', label: 'Entity', value: 'a'.repeat(256)},
    {kind: 'area', label: 'Area', labels: {search: '\ud800'}},
    {kind: 'area', label: 'Area', labels: {typo: 'No'}},
    {kind: 'area', label: 'Area', disabled: 'false'},
    {kind: 'area', label: 'Area', [Symbol('field')]: true},
    {kind: 'area', label: 'Area', options: [{id: 'garden', label: 'Garden'}, {id: 'garden', label: 'Duplicate'}]},
    {kind: 'area', label: 'Area', options: [{id: 'garden', label: 'Garden', iconPath: 'javascript:alert(1)'}]},
    {kind: 'area', label: 'Area', options: [{id: 'garden', label: 'Garden', keywords: Array(17).fill('X')}]},
    {kind: 'entity', label: 'Entity', options: [{id: '../root', label: '<b>Inert</b>'}]},
  ])('rejects invalid picker records', value => {
    expect(() => pickerState(value)).toThrow(PickerInputError);
  });

  test.each([
    {kind: 'entity', reason: 'select', value: 'sensor.energy'},
    {kind: 'area', reason: 'clear', value: null},
    {kind: 'icon', reason: 'select', value: 'mdi:lamp'},
    {kind: 'icon', reason: 'select', value: 'Back arrow', custom: true},
  ])('normalizes $kind $reason', raw => {
    const intent = pickerIntent(raw);
    expect(intent).toEqual(raw);
    expect(Object.isFrozen(intent)).toBe(true);
  });

  test.each([
    {kind: 'entity', reason: 'clear', value: 'sensor.energy'},
    {kind: 'entity', reason: 'open', value: null},
    {kind: 'icon', reason: 'select', value: 'svg tag'},
    {kind: 'icon', reason: 'select', value: 'svg tag', custom: false},
    {kind: 'entity', reason: 'select', value: 'sensor.energy', custom: true},
    {kind: 'icon', reason: 'clear', value: null, custom: true},
    {kind: 'icon', reason: 'select', value: ' back arrow ', custom: true},
    {kind: 'icon', reason: 'select', value: '😀'.repeat(128), custom: true},
  ])('rejects malformed or contradictory requests', raw => {
    expect(() => pickerIntent(raw)).toThrow(PickerInputError);
  });
});

function optionRows(index: ReturnType<typeof pickerIndex>, query: string): PickerOptionRow[] {
  return pickerView(index, query).rows.filter((row): row is PickerOptionRow => 'option' in row);
}

test('keeps new area actions and their bounded name suggestions separate from selection values', () => {
  const state = areaPickerState({label: 'Área', locale: 'es', allowAddArea: true, options: [{id: 'hall', label: 'Hall'}]});
  expect(pickerState(state)).toEqual(state);
  expect(state.labels.addArea).toBe('Añade una nueva área…');
  expect(state.labels.addAreaSuggestion).toBe("Añadir nueva área '{name}'");
  const arabic = areaPickerState({label: 'الغرفة', locale: 'ar-SA', allowAddArea: true});
  expect(pickerState(arabic)).toEqual(arabic);
  expect(arabic.labels).toMatchObject({
    addArea: 'اضف غرفة جديدة…', addAreaSuggestion: "إضافة غرفة جديدة '{name}'",
  });
  const labels = {addArea: 'Create a room', addAreaSuggestion: 'Create {name}'};
  expect(areaPickerState({label: 'الغرفة', locale: 'ar-SA', labels}).labels).toMatchObject(labels);
  expect(areaPickerState({label: 'Zone', locale: 'fr'}).labels).toMatchObject({
    addArea: 'Add new area…', addAreaSuggestion: "Add new area '{name}'",
  });
  const index = pickerIndex(state);
  expect(pickerView(index, ' HALL ', undefined, state.allowAddArea).rows.at(-1)).toMatchObject({suggestedName: null, position: 2, offset: 48});
  const unmatched = pickerView(index, ' Annex ', undefined, true);
  expect(unmatched).toMatchObject({count: 1, emptyBeforeActions: true, selectable: [{suggestedName: 'Annex', position: 1, offset: 0}]});
  expect(pickerView(index, 'a'.repeat(193), undefined, true).selectable).toMatchObject([{suggestedName: null}]);
  expect(areaPickerAddRequest({suggestedName: ' Annex '})).toEqual({suggestedName: 'Annex'});
  expect(areaPickerAddRequest({suggestedName: null})).toEqual({suggestedName: null});
  for (const suggestedName of [undefined, ' ', 'a'.repeat(193), 'Annex\n', 42]) {
    expect(() => areaPickerAddRequest({suggestedName})).toThrow(PickerInputError);
  }
  expect(() => areaPickerAddRequest({suggestedName: null, command: 'save'})).toThrow(PickerInputError);
  expect(() => areaPickerState({label: 'Area', allowAddArea: 'yes'})).toThrow(PickerInputError);
  expect(() => entityPickerState({label: 'Entity', allowAddArea: true})).toThrow(PickerInputError);
});

test('keeps the floor as searchable area metadata and validates it at the contract boundary', () => {
  const state = areaPickerState({label: 'Área', locale: 'es', value: 'utility', options: [
    {id: 'utility', label: 'Lavadero', floor: 'Sótano', description: 'Servicios'},
    {id: 'porch', label: 'Porche'},
  ]});
  expect(pickerState(state).options).toBe(state.options);
  expect(optionRows(pickerIndex(state), 'SOTANO Servicios')).toMatchObject([{height: 65.6, option: {id: 'utility', floor: 'Sótano'}}]);
  expect(optionRows(pickerIndex(state), 'Porche')).toMatchObject([{height: 48, option: {id: 'porch'}}]);
  for (const floor of ['', 'Basement\n', null, 2, 'a'.repeat(193)]) {
    expect(() => areaPickerState({label: 'Area', options: [{id: 'utility', label: 'Utility', floor}]})).toThrow(PickerInputError);
  }
  expect(() => genericPickerState({label: 'Item', options: [{id: 'utility', label: 'Utility', floor: 'Basement'}]})).toThrow(PickerInputError);
});

test('accepts a translated entity domain label and searches it without accepting it on other picker kinds', () => {
  const state = entityPickerState({label: 'Entity', locale: 'en', options: [
    {id: 'sensor.power', label: 'Power meter', description: 'Utility room', domainLabel: 'Energy meter'},
  ]});
  expect(state.options[0].domainLabel).toBe('Energy meter');
  expect(optionRows(pickerIndex(entityPickerState({label: 'Entity', options: [
    {id: 'input_boolean.lab', label: 'Lab', domainLabel: 'Input boolean'},
    {id: 'input_boolean.lab_two', label: 'Lab two', domainLabel: 'Input boolean'},
  ]})), 'Lab')).toMatchObject([
    {height: 56, offset: 0, option: {id: 'input_boolean.lab'}},
    {height: 57, offset: 56, option: {id: 'input_boolean.lab_two'}},
  ]);
  expect(optionRows(pickerIndex(state), 'energy meter').map(row => row.option.id)).toEqual(['sensor.power']);
  for (const domainLabel of ['', 'Meter\n', null, 2, 'x'.repeat(97)]) {
    expect(() => entityPickerState({label: 'Entity', options: [{id: 'sensor.power', label: 'Power', domainLabel}]})).toThrow(PickerInputError);
  }
  expect(() => areaPickerState({label: 'Area', options: [{id: 'utility', label: 'Utility', domainLabel: 'Sensor'}]})).toThrow(PickerInputError);
});

test('preserves application IDs and ordered supporting data for a generic picker', () => {
  const state = genericPickerState({label: 'Zona horaria', locale: 'es', value: 'Europe/Madrid', clearable: false, options: [
    {id: 'Europe/Madrid', label: 'Madrid', description: 'Hora central europea', keywords: ['CET']},
    {id: 'UTC', label: 'UTC'},
  ]});
  expect(state).toMatchObject({kind: 'generic', clearable: false, labels: {placeholder: 'Zona horaria'}});
  expect(pickerState(state).options).toBe(state.options);
  expect(pickerIntent({kind: 'generic', reason: 'select', value: 'Europe/Madrid'}).value).toBe('Europe/Madrid');
  const index = pickerIndex(state);
  expect(optionRows(index, 'CET')).toMatchObject([{height: 65.6, option: {id: 'Europe/Madrid'}}]);
  expect(optionRows(index, 'UTC')).toMatchObject([{height: 48, option: {id: 'UTC'}}]);
  expect(genericPickerState({label: 'Country', clearable: true, labels: {placeholder: 'Choose'}})).toMatchObject({clearable: true, labels: {placeholder: 'Choose'}});
  expect(() => genericPickerState({label: 'Country', clearable: 'false'})).toThrow(PickerInputError);
  for (const id of ['', 'bad\nvalue', 'a'.repeat(256)]) {
    expect(() => genericPickerState({label: 'Country', value: id})).toThrow(PickerInputError);
  }
});

test('matches IDs, names, context and aliases with locale folding and stable group order', () => {
  const index = pickerIndex(entityPickerState({label: 'Entidad', locale: 'es', options}));
  const view = pickerView(index, '');
  expect(view).toMatchObject({count: 4, height: 293.2, rows: [
    {group: 'Cocina', offset: 0}, {option: {id: 'sensor.energy'}, position: 1, offset: 32, height: 65.6},
    {option: {id: 'light.cabinet'}, position: 2, offset: 97.6, height: 49},
    {group: 'Despacho', offset: 146.6}, {option: {id: 'sensor.office'}, position: 3, offset: 178.6, height: 65.6},
    {option: {id: 'sensor.other'}, position: 4, offset: 244.2, height: 49},
  ]});
  expect(view.selectable.map(row => row.position)).toEqual([1, 3, 4]);
  expect(optionRows(index, '  ENERGIA  ').map(row => row.option.id)).toEqual(['sensor.office', 'sensor.energy']);
  expect(optionRows(index, 'vatios cocina').map(row => row.option.id)).toEqual(['sensor.energy']);
  expect(optionRows(index, 'sensor').map(row => row.option.id)).toEqual(['sensor.energy', 'sensor.office', 'sensor.other']);
  expect(optionRows(index, 'armario').map(row => row.option.id)).toEqual(['light.cabinet']);
  expect(optionRows(index, 'no match')).toEqual([]);
});

test('matches typos in Home Assistant picker searches and gives an exact entity ID precedence', () => {
  const entity = pickerIndex(entityPickerState({label: 'Entity', options: [
    {id: 'sensor.alias', label: 'sensor.raster_power'},
    {id: 'sensor.raster_power', label: 'Raster meter', description: 'sensor.raster_power'},
    {id: 'sensor.raster_noise', label: 'Raster noise'},
  ]}));
  expect(optionRows(entity, 'sensor.raster_power').map(({option}) => option.id))
    .toEqual(['sensor.raster_power', 'sensor.alias', 'sensor.raster_noise']);
  expect(optionRows(entity, 'rastr metr').map(({option}) => option.id)).toEqual(['sensor.raster_power']);
  expect(optionRows(entity, 'noise raster').map(({option}) => option.id)).toEqual(['sensor.raster_noise']);
  expect(optionRows(entity, 'r').map(({option}) => option.id))
    .toEqual(['sensor.alias', 'sensor.raster_power', 'sensor.raster_noise']);

  const area = pickerIndex(areaPickerState({label: 'Area', options: [
    {id: 'cafe', label: 'Café central', floor: 'Planta norte', keywords: ['Coffee room']},
    {id: 'garden', label: 'Jardín'},
  ]}));
  expect(optionRows(area, 'caf centrl').map(({option}) => option.id)).toEqual(['cafe']);
  expect(optionRows(area, 'coffee norte').map(({option}) => option.id)).toEqual(['cafe']);
  expect(optionRows(area, 'coffee jardin')).toEqual([]);

  const generic = pickerIndex(genericPickerState({label: 'Items', options: [
    {id: 'one', label: 'Kitchen temperature'},
    {id: 'two', label: 'Kitchen light'},
  ]}));
  expect(optionRows(generic, 'kithen temperatue').map(({option}) => option.id)).toEqual(['one']);
  expect(optionRows(generic, 'kithen liht').map(({option}) => option.id)).toEqual(['two']);
  expect(optionRows(generic, 'kithen').map(({option}) => option.id)).toEqual(['one', 'two']);
  expect(optionRows(generic, 'zzzz qqqq')).toEqual([]);
  expect(optionRows(pickerIndex(colorPickerState({label: 'Color'})), 'primry').map(({option}) => option.id))
    .toEqual(['primary']);
});

test('prioritizes exact icon identifiers and names before partial identifiers and aliases', () => {
  const index = pickerIndex(iconPickerState({label: 'Icono', options: [
    {id: 'mdi:home-assistant', label: 'Assistant'},
    {id: 'mdi:lamp', label: 'Lamp', keywords: ['Home assistant']},
    {id: 'mdi:assistant', label: 'Home assistant'},
    {id: 'mdi:home', label: 'Home'},
  ]}));
  expect(optionRows(index, 'mdi:home-assistant').map(row => row.option.id)).toEqual(['mdi:home-assistant']);
  expect(optionRows(index, 'Home assistant').map(row => row.option.id)).toEqual(['mdi:assistant', 'mdi:home-assistant', 'mdi:lamp']);
  expect(optionRows(index, 'home').map(row => row.option.id)).toEqual(['mdi:home', 'mdi:assistant', 'mdi:home-assistant', 'mdi:lamp']);
});

test('ranks catalog name parts ahead of name and alias matches and sorts ties naturally', () => {
  const index = pickerIndex(iconPickerState({label: 'Icon', locale: 'tr', options: [
    {id: 'mdi:lamp-10', label: 'mdi:lamp-10'},
    {id: 'mdi:lamp', label: 'mdi:lamp'},
    {id: 'mdi:lamp-2', label: 'mdi:lamp-2'},
    {id: 'mdi:coach-lamp', label: 'mdi:coach-lamp'},
    {id: 'mdi:desktop-classic', label: 'mdi:desktop-classic', keywords: ['desktop computer']},
    {id: 'mdi:laptop', label: 'mdi:laptop', keywords: ['computer', 'mdi:laminate']},
    {id: 'mdi:arrow-left', label: 'mdi:arrow-left', keywords: ['back arrow']},
    {id: 'mdi:lightbulb', label: 'mdi:lightbulb', group: 'Kitchen', description: 'Main lamp'},
  ]}));
  expect(optionRows(index, 'LAMP').map(row => row.option.id)).toEqual([
    'mdi:coach-lamp', 'mdi:lamp', 'mdi:lamp-2', 'mdi:lamp-10', 'mdi:lightbulb',
  ]);
  expect(optionRows(index, 'computer').map(row => row.option.id)).toEqual(['mdi:laptop', 'mdi:desktop-classic']);
  expect(optionRows(index, 'mdi:lam').map(row => row.option.id)).toEqual(['mdi:lamp', 'mdi:lamp-2', 'mdi:lamp-10', 'mdi:laptop']);
  expect(optionRows(index, 'back arrow')).toEqual([]);
  expect(optionRows(index, 'kitchen main').map(row => row.option.id)).toEqual(['mdi:lightbulb']);
  expect(optionRows(index, '\u0301')).toEqual([]);
});

test('orders an unfiltered icon catalog naturally without changing the supplied options', () => {
  const state = iconPickerState({label: 'Icon', options: [
    {id: 'mdi:battery-100', label: 'Battery 100'},
    {id: 'mdi:battery-20', label: 'Battery 20'},
    {id: 'mdi:battery-10', label: 'Battery 10'},
    {id: 'mdi:abacus', label: 'Abacus'},
  ]});
  const supplied = state.options.map(option => option.id);
  const index = pickerIndex(state);
  expect(pickerView(index, '').rows.map(row => 'option' in row ? row.option.id : null)).toEqual([
    'mdi:abacus', 'mdi:battery-10', 'mdi:battery-20', 'mdi:battery-100',
  ]);
  expect(state.options.map(option => option.id)).toEqual(supplied);
});

test('keeps preferred icon IDs ordered and separates suggestions from the searchable catalog', () => {
  const suggestedIcons = ['mdi:lamp', 'local:porch', 'mdi:lock'];
  const state = iconPickerState({label: 'Icono', locale: 'es', suggestedIcons, options: [
    {id: 'mdi:lamp-10', label: 'Lamp 10'},
    {id: 'mdi:lock', label: 'Lock', disabled: true},
    {id: 'mdi:lamp', label: 'Lamp'},
    {id: 'mdi:lamp-2', label: 'Lamp 2', group: 'Lighting'},
  ]});
  expect(state.labels).toMatchObject({suggestedIcons: 'Sugeridos', allIcons: 'Todos los iconos'});
  expect(Object.isFrozen(state.suggestedIcons)).toBe(true);
  expect(pickerState(state).suggestedIcons).toBe(state.suggestedIcons);
  expect(iconPickerState({label: 'Icon', labels: {suggestedIcons: 'Preferred', allIcons: 'Catalog'}}).labels)
    .toMatchObject({suggestedIcons: 'Preferred', allIcons: 'Catalog'});
  expect(iconPickerState({label: 'Icon', suggestedIcons: []}).labels).toMatchObject({suggestedIcons: 'Suggested', allIcons: 'All icons'});
  for (const invalid of [['mdi:lamp', 'mdi:lamp'], ['lamp'], Array(1), Array(15_001), 'mdi:lamp']) {
    expect(() => iconPickerState({label: 'Icon', suggestedIcons: invalid})).toThrow(PickerInputError);
  }
  expect(() => areaPickerState({label: 'Area', suggestedIcons})).toThrow(PickerInputError);
  expect(() => entityPickerState({label: 'Entity', labels: {allIcons: 'Catalog'}})).toThrow(PickerInputError);
  expect(() => iconPickerState({label: 'Icon', labels: {suggestedIcons: ''}})).toThrow(PickerInputError);
  const index = pickerIndex(state);
  expect(index.unfilteredRowCount).toBe(7);
  const initial = pickerView(index, '');
  expect(initial.rows).toMatchObject([
    {iconSection: 'suggestedIcons', height: 24},
    {iconSection: 'suggestedIcons', option: {id: 'mdi:lamp'}},
    {iconSection: 'suggestedIcons', option: {id: 'local:porch'}},
    {iconSection: 'suggestedIcons', option: {id: 'mdi:lock', disabled: true}},
    {iconSection: 'allIcons', height: 24},
    {iconSection: 'allIcons', option: {id: 'mdi:lamp-2'}},
    {iconSection: 'allIcons', option: {id: 'mdi:lamp-10'}},
  ]);
  expect(initial.selectable).toHaveLength(4);
  expect(pickerView(index, 'local').count).toBe(0);
  expect(pickerView(index, 'lamp').rows.map(row => 'option' in row ? [row.option.id, row.iconSection] : null))
    .toEqual([['mdi:lamp', undefined], ['mdi:lamp-2', undefined], ['mdi:lamp-10', undefined]]);
  expect(pickerIndex(iconPickerState({...state, suggestedIcons: []})).iconSections).toBeUndefined();
});

test('uses a bounded window even for an installed icon registry with thousands of entries', () => {
  const state = iconPickerState({label: 'Icon', options: Array.from({length: 8_000}, (_, i) => ({id: `mdi:icon-${i}`, label: `Icon ${i}`}))});
  const view = pickerView(pickerIndex(state), '');
  expect(view.count).toBe(8_000);
  expect(pickerWindow(view, 0, 336)).toHaveLength(10);
  const middle = pickerWindow(view, 4_000 * 48, 336);
  expect(middle).toHaveLength(13);
  expect(middle[0]).toMatchObject({position: 3998});
  expect(pickerWindow(view, view.height * 2, 336)).toEqual([]);
});

test('color picker supplies localized theme aliases and admits only opaque literal swatches', () => {
  const state = colorPickerState({label: 'Color', locale: 'es'});
  expect(state.options).toHaveLength(25);
  expect(state.options[0]).toMatchObject({id: 'primary', label: 'Primario', color: 'primary'});
  expect(state.labels).toMatchObject({customColor: 'Color personalizado', noMatches: 'No se encontraron colores coincidentes'});
  expect(colorPickerState({label: 'Color'}).labels.noMatches).toBe('No matching colors found');
  expect(colorPickerState({label: 'Color', labels: {customColor: 'New color', noMatches: 'Try a color'}, options: []}).labels)
    .toMatchObject({customColor: 'New color', noMatches: 'Try a color'});
  expect(colorPickerState({...state, value: '#f0a100'}).options).toBe(state.options);
  expect(pickerColorCss('primary')).toBe('var(--primary-color)');
  expect(pickerColorCss('#005a64')).toBe('#005a64');
  expect(pickerColorCss('var(--background)')).toBeUndefined();
  for (const color of ['var(--red-color)', 'url(https://example.test)', '#1234', null, 23]) {
    expect(() => colorPickerState({label: 'Color', options: [{id: 'alarm', label: 'Alarm', color}]})).toThrow(PickerInputError);
  }
  expect(() => areaPickerState({label: 'Area', options: [{id: 'office', label: 'Office', color: 'red'}]})).toThrow(PickerInputError);
  expect(pickerIntent({kind: 'color', reason: 'select', value: '#005a64'})).toEqual({kind: 'color', reason: 'select', value: '#005a64'});
  expect(pickerIntent({kind: 'color', reason: 'clear', value: null})).toEqual({kind: 'color', reason: 'clear', value: null});
});

test('a custom swatch cannot duplicate a matching configured color', () => {
  const index = pickerIndex(colorPickerState({label: 'Color', options: [{id: '#00ffff', label: 'Aquarium'}]}));
  const view = pickerView(index, 'aqua', colorPickerOption('#00ffff', 'Custom color', 'aqua'));
  expect(view.count).toBe(1);
  expect(view.selectable[0]).toMatchObject({option: {label: 'Aquarium'}});
  expect(view.emptyBeforeActions).toBeUndefined();
});

test('carries the icon-only custom value policy through immutable state', () => {
  const state = iconPickerState({label: 'Icono', locale: 'es', allowCustomValue: true, value: 'local:porch'});
  expect(state).toMatchObject({allowCustomValue: true, labels: {search: 'Buscar | Añadir elemento personalizado'}});
  expect(pickerState(state)).toEqual(state);
  expect(iconPickerState({label: 'Icon', allowCustomValue: true}).labels.search).toBe('Search | Add custom item');
  expect(iconPickerState({label: 'Icon', allowCustomValue: false}).labels.search).toBe('Search');
  expect(iconPickerState({label: 'Icon', allowCustomValue: true, labels: {search: 'Find icon'}}).labels.search).toBe('Find icon');
  expect(() => iconPickerState({label: 'Icon', allowCustomValue: 'true'})).toThrow(PickerInputError);
  expect(() => areaPickerState({label: 'Area', allowCustomValue: true})).toThrow(PickerInputError);
  const literal = iconPickerState({label: 'Icon', allowCustomValue: true, value: 'Back arrow'});
  expect(pickerState(literal)).toEqual(literal);
  expect(() => iconPickerState({label: 'Icon', value: 'Back arrow'})).toThrow(PickerInputError);
  expect(() => iconPickerState({label: 'Icon', allowCustomValue: true, options: [{id: 'Back arrow', label: 'Arrow'}]}))
    .toThrow(PickerInputError);
});

test('lists a valid custom icon after supplied matches without replacing disabled choices', () => {
  const index = pickerIndex(iconPickerState({label: 'Icon', options: [
    {id: 'local:front', label: 'Front', keywords: ['local:porch']},
    {id: 'local:garage', label: 'Garage', group: 'Outside', keywords: ['local:porch']},
    {id: 'mdi:lamp', label: 'Lamp', disabled: true},
    {id: 'mdi:arrow-left', label: 'Arrow left'},
  ]}));
  const custom = customIconOption(index, '  local:porch  ');
  expect(custom).toMatchObject({id: 'local:porch', label: 'local:porch', iconPath: null});
  const available = pickerView(index, 'local:porch', custom);
  expect(available.selectable).toMatchObject([
    {option: {id: 'local:front'}}, {option: {id: 'local:garage'}}, {option: {id: 'local:porch'}},
  ]);
  expect(available.count).toBe(3);
  expect(pickerView(index, 'local:attic', customIconOption(index, 'local:attic')).emptyBeforeActions).toBeUndefined();
  expect(customIconOption(index, 'MDI:LAMP')).toBeUndefined();
  expect(customIconOption(index, 'local:' + 'a'.repeat(249))?.id).toHaveLength(255);
  for (const invalid of ['', 'bad\u007fvalue', 'local:' + 'a'.repeat(250)]) {
    expect(customIconOption(index, invalid)).toBeUndefined();
  }
  expect(customIconOption(index, '  Back arrow  ')?.id).toBe('Back arrow');
  expect(customIconOption(index, 'mdi:<svg>')?.id).toBe('mdi:<svg>');
  const duplicate = customIconOption(index, 'mdi:arrow-left');
  expect(pickerView(index, 'mdi:arrow-left', duplicate).selectable).toMatchObject([
    {position: 1, option: {id: 'mdi:arrow-left', label: 'Arrow left'}},
    {position: 2, customIcon: true, option: {id: 'mdi:arrow-left', label: 'mdi:arrow-left'}},
  ]);
});
