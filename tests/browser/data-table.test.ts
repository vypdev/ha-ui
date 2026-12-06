import {afterEach, expect, test, vi} from 'vitest';
import {cdp, page, userEvent} from 'vitest/browser';
import {dataTableState, type DataTableIntent, type DataTableState} from '../../packages/core/src/data-table-contracts.js';
import {HaDataTable, registerDataTable} from '../../packages/core/src/components/data-table.js';
import {searchFiltersState} from '../../packages/core/src/search-filters-contracts.js';

const columns = [{id: 'name', label: 'Entity', sortable: true}, {id: 'area', label: 'Area', sortable: true, groupable: true}, {id: 'status', label: 'Active', showNarrow: true}, {id: 'power', label: 'Power', numeric: true}];
const rows = [{id: 'light', cells: {name: 'Lamp 2', area: 'Hall', status: false, power: 7.5}, openable: true, iconPath: 'M3 3L20 12 3 21Z', actions: [{id: 'edit', label: 'Edit'}, {id: 'remove', label: 'Remove', disabled: true}]},
  {id: 'light-10', cells: {name: 'Lamp 10', area: 'Hall', status: true}, openable: true, selectable: false},
  {id: 'door', cells: {name: 'Entry', area: 'Garage', status: true}, openable: true}, {id: 'unknown', cells: {name: '', area: null}}];

async function mount(state = {}, width = 900) {
  registerDataTable();
  const field = document.createElement('vyp-ha-data-table');
  field.style.width = `${width}px`;
  field.state = dataTableState({label: 'Entities', columns, rows, ...state});
  document.body.append(field);
  await field.updateComplete;
  return field;
}
const button = (name: string | RegExp) => page.getByRole('button', {name, exact: true});
const click = (name: string | RegExp) => userEvent.click(button(name));

function acceptView(state: DataTableState, intent: DataTableIntent): DataTableState {
  switch (intent.kind) {
    case 'sort': return {...state, sort: {column: intent.column, direction: intent.direction}};
    case 'group': return {...state, groupBy: intent.column, collapsed: []};
    case 'column-layout': return {...state, columnLayout: intent.layout};
    case 'group-toggle': return {...state, collapsed: intent.expanded ? state.collapsed.filter(key => key !== intent.group) : [...state.collapsed, intent.group]};
    case 'groups-toggle': return {...state, collapsed: intent.expanded ? [] : intent.groups, page: 0};
    case 'page': return {...state, page: intent.page};
    case 'selection-mode': return {...state, selectionMode: intent.enabled};
    case 'selection': return {...state, selected: intent.checked ? [...new Set([...state.selected, ...intent.rows])] : state.selected.filter(id => !intent.rows.includes(id))};
    default: return state;
  }
}

afterEach(() => {document.body.replaceChildren();});

test('explicit registration, desktop sorting, grouped keyboard controls and pagination', async () => {
  const field = document.createElement('vyp-ha-data-table');
  document.body.append(field);
  expect(customElements.get(field.localName)).toBeUndefined();
  expect(registerDataTable()).toBe(HaDataTable);
  expect(registerDataTable()).toBe(HaDataTable);
  await field.updateComplete;
  expect(field.shadowRoot?.querySelector('[role=table]')).toBeNull();
  expect(field.scrollPosition).toEqual({top: 0, left: 0});
  field.scrollPosition = {top: 40, left: 60};
  field.remove();
  const table = await mount({groupBy: 'area', pageSize: 2});
  const event = vi.fn();
  table.addEventListener('ha-data-table-request', e => {event(e.detail); if (!e.defaultPrevented) table.state = acceptView(table.state!, e.detail);});
  const root = table.shadowRoot!;
  expect(root.querySelector('.header')?.getBoundingClientRect().height).toBe(57);
  expect(root.querySelector('.data-row')?.getBoundingClientRect().height).toBe(60);
  await click('Entity');
  expect(event.mock.lastCall?.[0]).toEqual({kind: 'sort', column: 'name', direction: 'ascending'});
  await click('Entity');
  expect(root.querySelector('[aria-sort]')?.getAttribute('aria-sort')).toBe('descending');
  await click(/^Collapse group Garage /);
  await expect.element(button(/^Expand group Garage /)).toBeVisible();
  await click(/^Expand group Garage /);
  await expect.element(button('Entry')).toBeVisible();
  await click('Next page');
  await expect.element(page.getByText('Page 2 of 2', {exact: true})).toBeVisible();
  await expect.element(button('Next page')).toBeDisabled();
  await click('Previous page');
  await expect.element(button('Previous page')).toBeDisabled();
  await click('Group by · Area');
  await userEvent.click(page.getByRole('menuitemradio', {name: 'No grouping'}));
  expect(table.state?.groupBy).toBeNull();
  await click('Group by');
  await userEvent.click(page.getByRole('menuitemradio', {name: 'Area'}));
  expect(table.state?.groupBy).toBe('area');
  await click('Sort by · Entity');
  await userEvent.click(page.getByRole('menuitem', {name: 'Area'}));
  expect(table.state?.sort?.column).toBe('area');
});

test('proposes group expansion across every page and keeps a vetoed command open', async () => {
  const search = searchFiltersState({label: 'Devices', searchLabel: 'Search devices'});
  const keyedRows = rows.map(row => row.cells.area === 'Hall' ? {...row, groupKeys: {area: 'entrance'}} : row);
  const table = await mount({rows: keyedRows, search, pageSize: 2}, 360);
  const requests: DataTableIntent[] = [];
  let veto = true;
  table.addEventListener('ha-data-table-request', event => {
    requests.push(event.detail);
    if (veto && event.detail.kind === 'groups-toggle') event.preventDefault();
    if (!event.defaultPrevented) table.state = acceptView(table.state!, event.detail);
  });
  const item = (name: string) => page.getByRole('menuitem', {name, exact: true});
  const collapse = item('Collapse all groups'), expand = item('Expand all groups');

  await click('Group by');
  await expect.element(collapse).toBeDisabled();
  await expect.element(expand).toBeDisabled();
  const area = page.getByRole('menuitemradio', {name: 'Area', exact: true});
  await expect.element(page.getByRole('menuitemradio', {name: 'No grouping'})).toHaveAttribute('aria-checked', 'true');
  await userEvent.click(area);
  await click('Group by Area');
  await expect.element(area).toHaveAttribute('aria-checked', 'true');
  expect(getComputedStyle(area.element()).borderInlineStartWidth).toBe('1px');
  const popup = page.getByRole('menu', {name: 'Group by Area', exact: true});
  await expect.poll(() => popup.element().getBoundingClientRect().left)
    .toBeCloseTo(button('Group by Area').element().getBoundingClientRect().left);
  await expect.element(page.getByRole('separator')).toBeVisible();
  await userEvent.click(collapse);
  expect(requests.at(-1)).toEqual({kind: 'groups-toggle', groups: ['entrance', 'Garage', null], expanded: false});
  expect(table.state!.collapsed).toEqual([]);
  await expect.element(collapse).toBeVisible();

  veto = false;
  await userEvent.click(collapse);
  expect(table.state!.collapsed).toEqual(['entrance', 'Garage', null]);
  await expect.element(button('Expand group Hall 2')).toBeVisible();
  await expect.element(collapse).not.toBeInTheDocument();
  await expect.poll(() => button('Group by Area').element().matches(':focus')).toBe(true);
  await click('Next page');
  await expect.element(button(/^Expand group Ungrouped /)).toBeVisible();
  await click('Group by Area');
  await userEvent.click(expand);
  expect(requests.at(-1)).toEqual({kind: 'groups-toggle', groups: ['entrance', 'Garage', null], expanded: true});
  expect(table.state!.collapsed).toEqual([]);
  expect(table.state!.page).toBe(0);
  await expect.element(button('Entry')).toBeVisible();
  await expect.poll(() => button('Group by Area').element().matches(':focus')).toBe(true);
});

test('captures and restores table body scroll without changing page scroll or focus', async () => {
  const table = await mount({
    columns: columns.map(column => ({...column, narrowWidth: column.id === 'name' ? 300 : 180})),
  }, 320);
  table.style.setProperty('--ha-data-table-max-height', '120px');
  const scroller = table.shadowRoot!.querySelector<HTMLElement>('.scroller')!;
  scroller.scrollTo({top: 80, left: 60});
  const position = table.scrollPosition;
  expect(position).toEqual({top: 80, left: 60});
  table.remove();
  document.body.append(table);
  await table.updateComplete;
  table.scrollPosition = position;
  expect(table.scrollPosition).toEqual(position);
  expect(table.shadowRoot!.activeElement).toBeNull();
  const pageTop = window.scrollY;
  table.focus({preventScroll: true});
  expect(table.shadowRoot!.activeElement).toBe(scroller);
  expect(table.scrollPosition).toEqual(position);
  expect(window.scrollY).toBe(pageTop);
});

test('associates a decorative image with its stable row and restores the path when it is removed', async () => {
  const table = await mount({columnLayout: {}});
  const root = table.shadowRoot!;
  const image = document.createElement('img');
  image.slot = 'icon-light';
  image.alt = '';
  image.setAttribute('tabindex', '0');
  table.append(image);
  const slot = root.querySelector<HTMLSlotElement>('slot[name=icon-light]')!;
  expect(slot.assignedElements()).toEqual([image]);
  expect(slot.parentElement?.inert).toBe(true);
  expect(slot.parentElement?.getAttribute('aria-hidden')).toBe('true');
  expect(image.getBoundingClientRect().width).toBe(24);
  expect(image.getBoundingClientRect().height).toBe(24);
  image.focus();
  expect(document.activeElement).not.toBe(image);
  table.state = {...table.state!, sort: {column: 'name', direction: 'descending'}};
  await table.updateComplete;
  expect(slot.closest('[role=row]')?.querySelector('.row-command')?.textContent).toBe('Lamp 2');
  expect(slot.assignedElements()).toEqual([image]);
  image.remove();
  expect(slot.assignedElements()).toEqual([]);
  expect(slot.querySelector('path')?.getAttribute('d')).toBe(rows[0].iconPath);
  table.state = {...table.state!, columnLayout: {...table.state!.columnLayout!, showIcons: false}};
  await table.updateComplete;
  expect(root.querySelector('slot[name=icon-light]')).toBeNull();
});

test('keeps the integration mark in the same position when an image falls back to SVG', async () => {
  const table = await mount({
    columns: [{...columns[0], minWidth: 150, grow: 2}, ...columns.slice(1)],
    columnLayout: {}, selectable: true, rows: [rows[0]],
    search: searchFiltersState({label: 'Devices', searchLabel: 'Search devices', results: {phase: 'ready', count: 1}}),
  });
  const slot = table.shadowRoot!.querySelector<HTMLSlotElement>('slot[name=icon-light]')!;
  const fallback = slot.querySelector('svg')!;
  const image = document.createElement('img');
  image.slot = 'icon-light';
  image.alt = '';
  image.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="24" height="24"/%3E';
  await image.decode();
  for (const width of [360, 900]) {
    table.style.width = `${width}px`;
    for (const direction of ['ltr', 'rtl']) {
      table.dir = direction;
      for (const selectionMode of [false, true]) {
        table.state = {...table.state!, selectionMode};
        await table.updateComplete;
        table.append(image);
        const bounds = image.getBoundingClientRect();
        expect([bounds.width, bounds.height]).toEqual([24, 24]);
        image.remove();
        expect(fallback.getBoundingClientRect().toJSON(), `${width}px ${direction}, selection ${selectionMode}`).toEqual(bounds.toJSON());
      }
    }
  }
});

test('projects a secondary cell without changing its numeric sort, slot identity, or fallback', async () => {
  const table = await mount({
    columns: columns.map(column => column.id === 'power' ? {...column, projected: true, showNarrow: true, sortable: true} : column),
    rows: [rows[0], {...rows[1], cells: {...rows[1].cells, power: 12.5}}],
  }, 360);
  const root = table.shadowRoot!;
  const reading = document.createElement('span');
  reading.slot = 'cell-power:light';
  reading.textContent = '7.5 watts';
  table.append(reading);
  const slot = root.querySelector<HTMLSlotElement>('slot[name="cell-power:light"]')!;
  expect(slot.assignedElements()).toEqual([reading]);
  expect(slot.closest('[role=cell]')?.hasAttribute('data-numeric')).toBe(true);
  table.state = {...table.state!, sort: {column: 'power', direction: 'descending'}};
  await table.updateComplete;
  expect(root.querySelector('.data-row .row-command')?.textContent).toBe('Lamp 10');
  expect(slot.assignedElements()).toEqual([reading]);
  reading.remove();
  expect(slot.assignedElements()).toEqual([]);
  expect(slot.textContent).toBe('7.5');
});

test('keeps projected and empty icon cells aligned without requiring a fallback glyph', async () => {
  const table = await mount({iconColumn: true, columnLayout: {}, rows: [rows[1], rows[3]]});
  const root = table.shadowRoot!;
  const image = document.createElement('img');
  image.slot = 'icon-light-10';
  image.alt = '';
  image.tabIndex = 0;
  table.append(image);
  const [projected, empty] = root.querySelectorAll<HTMLSlotElement>('.data-row .icon-cell slot');
  expect(projected.assignedElements()).toEqual([image]);
  expect(projected.parentElement?.inert).toBe(true);
  expect(projected.parentElement?.getAttribute('aria-hidden')).toBe('true');
  expect(empty.assignedElements()).toEqual([]);
  expect(empty.querySelector('svg')).toBeNull();
  expect(projected.closest('.icon-cell')?.getBoundingClientRect().width).toBe(64);
  expect(empty.closest('.icon-cell')?.getBoundingClientRect().width).toBe(64);
  await click('Customize table');
  await expect.element(button('Hide column Icon')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  table.state = dataTableState({...table.state!, rows: [rows[3]]});
  await table.updateComplete;
  expect(root.querySelector('.data-row .icon-cell')?.getBoundingClientRect().width).toBe(64);
  table.state = {...table.state!, columnLayout: {...table.state!.columnLayout!, showIcons: false}};
  await table.updateComplete;
  expect(root.querySelector('.data-row .icon-cell')).toBeNull();
});

test('uses controlled checkboxes, ignores veto and keeps selection outside the visible page', async () => {
  const table = await mount({selectionMode: false, selectable: true, selected: ['door', 'offscreen'], pageSize: 2});
  const veto = (event: CustomEvent<DataTableIntent>) => {
    if (event.detail.kind === 'selection' && event.detail.scope === 'row') event.preventDefault();
  };
  table.addEventListener('ha-data-table-request', veto);
  table.addEventListener('ha-data-table-request', e => {if (!e.defaultPrevented) table.state = acceptView(table.state!, e.detail);});
  await click('Enter selection mode');
  const selected = page.getByRole('checkbox', {name: 'Select Lamp 2', exact: true});
  const all = page.getByRole('checkbox', {name: 'Select all rows on this page', exact: true});
  await expect.element(page.getByRole('checkbox', {name: 'Select Lamp 10', exact: true})).toBeDisabled();
  await userEvent.click(selected);
  await expect.element(selected).not.toBeChecked();
  await click('Lamp 2');
  await expect.element(selected).not.toBeChecked();
  await userEvent.click(all);
  await expect.element(selected).toBeChecked();
  expect(table.state?.selected).toEqual(['door', 'offscreen', 'light']);
  await userEvent.click(all);
  expect(table.state?.selected).toEqual(['door', 'offscreen']);
  await click('Exit selection mode');
  await expect.element(selected).not.toBeInTheDocument();
});

test('activates integrated rows from secondary cells with native hover and independent controls', async () => {
  const search = searchFiltersState({label: 'Devices', searchLabel: 'Search devices'});
  const table = await mount({search, selectable: true});
  table.style.setProperty('--primary-text-color', '#212121');
  table.style.setProperty('--primary-color', '#03a9f4');
  const pixel = document.createElement('canvas').getContext('2d')!;
  const paintedColor = (color: string, surface: string) => {
    pixel.fillStyle = surface;
    pixel.fillRect(0, 0, 1, 1);
    pixel.fillStyle = color;
    pixel.fillRect(0, 0, 1, 1);
    return [...pixel.getImageData(0, 0, 1, 1).data];
  };
  const requests: DataTableIntent[] = [];
  table.addEventListener('ha-data-table-request', event => {
    requests.push(event.detail);
    table.state = acceptView(table.state!, event.detail);
  });
  const root = table.shadowRoot!;
  const [first, , , passive] = root.querySelectorAll<HTMLElement>('.data-row');
  const command = button('Lamp 2');
  const reading = page.getByRole('cell', {name: '7.5', exact: true});
  await reading.hover();
  const rowColor = () => getComputedStyle(first).backgroundColor;
  expect(paintedColor(rowColor(), '#fff')).toEqual(paintedColor('rgba(33, 33, 33, .04)', '#fff'));
  table.style.setProperty('--primary-text-color', '#e1e1e1');
  expect(paintedColor(rowColor(), '#1c1c1c')).toEqual(paintedColor('rgba(225, 225, 225, .04)', '#1c1c1c'));
  await reading.click();
  const opened = {kind: 'open-row', rowId: 'light'};
  expect(requests).toEqual([opened]);
  expect(root.activeElement).toBe(command.element());
  await userEvent.keyboard('{Enter}');
  expect(requests).toEqual([opened, opened]);

  const extra = document.createElement('button');
  extra.slot = 'row-extra-light';
  extra.textContent = 'Projected action';
  const activated = vi.fn();
  extra.addEventListener('click', activated);
  table.append(extra);
  await click('Projected action');
  expect(activated).toHaveBeenCalledOnce();
  expect(requests).toHaveLength(2);
  const cancel = (event: Event) => event.preventDefault();
  reading.element().addEventListener('click', cancel, {once: true});
  await reading.click();
  expect(requests).toHaveLength(2);
  await userEvent.hover(passive);
  expect(getComputedStyle(passive).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  await userEvent.click(passive);
  expect(requests).toHaveLength(2);

  table.state = {...table.state!, selectionMode: true};
  await table.updateComplete;
  await reading.click();
  expect(requests.at(-1)).toEqual({kind: 'selection', rows: ['light'], checked: true, scope: 'row'});
  expect(paintedColor(rowColor(), '#fff')).toEqual(paintedColor('rgba(3, 169, 244, .04)', '#fff'));
  table.state = {...table.state!, disabled: true};
  await table.updateComplete;
  await reading.click();
  expect(requests).toHaveLength(3);
});

test('preserves the open filter group, checked option and its focus across the native docking boundary', async () => {
  const search = searchFiltersState({
    label: 'Entity filters', searchLabel: 'Search entities',
    groups: [
      {id: 'area', label: 'Areas', options: [
        {id: 'ground', label: 'Ground floor', iconPath: 'M1 1H4Z'},
        {id: 'hall', label: 'Hall', parentId: 'ground'},
        {id: 'garage', label: 'Garage', parentId: 'ground'},
      ]},
      {id: 'state', label: 'Status', mode: 'single', options: [{id: 'available', label: 'Available'}]},
    ],
    labels: {showResults: 'Show {count} results'}, results: {phase: 'ready', count: 4}, filterResultCount: 7,
  });
  const table = await mount({search, selectable: true}, 751);
  table.addEventListener('ha-search-filters-request', event => {
    const intent = event.detail;
    const state = table.state!;
    const accepted = state.search!;
    if (intent.kind === 'filter-pane') table.state = {...state, search: {...accepted, filtersOpen: intent.open}};
    if (intent.kind === 'filter') table.state = {...state, search: {...accepted,
      groups: accepted.groups.map(group => group.id === intent.groupId ? {...group, selected: intent.selected} : group)}};
    if (intent.kind === 'clear-filters') table.state = {...state, search: {...accepted,
      groups: accepted.groups.map(group => ({...group, selected: []}))}};
  });

  const searchRoot = table.shadowRoot!.querySelector('vyp-ha-search-filters')!.shadowRoot!;
  const docked = page.getByRole('complementary', {name: 'Filters'});
  const dialog = page.getByRole('dialog', {name: 'Filters'});
  const hall = page.getByRole('checkbox', {name: 'Hall', exact: true});
  await click('Filters');
  await expect.element(docked).toBeVisible();
  expect(searchRoot.querySelector('aside')!.getBoundingClientRect().width).toBe(250);
  await expect.element(button('Areas')).toHaveAttribute('aria-expanded', 'false');
  await expect.element(hall).not.toBeInTheDocument();
  await click('Areas');
  await expect.element(button('Areas')).toHaveAttribute('aria-controls', 'filter-group-area');
  await expect.element(hall).toHaveAttribute('aria-describedby', 'filter-option-area:ground');
  const parent = searchRoot.getElementById('filter-option-area:ground')!;
  expect(parent.textContent).toBe('Ground floor');
  expect(parent.parentElement?.querySelector('.option-icon svg path')?.getAttribute('d')).toBe('M1 1H4Z');
  const hallBranch = hall.element().parentElement!.querySelector('.option-branch')!;
  const garageBranch = page.getByRole('checkbox', {name: 'Garage'}).element().parentElement!.querySelector('.option-branch')!;
  expect(hallBranch.querySelector('line')?.getAttribute('y2')).toBe('48');
  expect(garageBranch.querySelector('line')?.getAttribute('y2')).toBe('24');
  table.dir = 'rtl';
  expect(getComputedStyle(hallBranch).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  table.dir = 'ltr';
  await userEvent.click(hall);
  expect(searchRoot.activeElement).toBe(hall.element());
  const marker = hall.element().parentElement!.querySelector('.option-check')!;
  const mark = marker.querySelector('svg')!.getBoundingClientRect();
  const box = marker.getBoundingClientRect();
  expect(mark.x + mark.width / 2).toBeCloseTo(box.x + box.width / 2, 1);

  table.style.width = '750px';
  await expect.element(dialog).toBeVisible();
  await expect.element(docked).not.toBeInTheDocument();
  await expect.element(hall).toBeChecked();
  await expect.poll(() => searchRoot.activeElement).toBe(hall.element());
  const bounds = dialog.element().getBoundingClientRect();
  if (innerWidth > 870 && innerHeight > 500) {
    expect(bounds.width).toBeCloseTo(innerWidth * .95, 1);
    expect(bounds.height).toBeCloseTo(innerHeight - 80, 1);
  } else {
    expect(bounds.width).toBe(innerWidth);
    expect(bounds.height).toBeCloseTo(Math.min(innerHeight * .9, innerHeight - 48), 1);
  }
  await expect.element(button('Show 7 results')).toBeVisible();

  table.style.width = '751px';
  await expect.element(docked).toBeVisible();
  await expect.element(hall).toBeChecked();
  await expect.poll(() => searchRoot.activeElement).toBe(hall.element());
  await click('Status');
  await expect.element(hall).not.toBeInTheDocument();
  await expect.element(page.getByRole('radio', {name: 'Available'})).toBeVisible();
  await click('Status');
  await expect.element(page.getByRole('radio', {name: 'Available'})).not.toBeInTheDocument();
  table.style.width = '750px';
  await expect.element(dialog).toBeVisible();
  await expect.poll(() => searchRoot.activeElement).toBe(button('Status').element());
  table.style.width = '751px';
  await expect.element(docked).toBeVisible();
  await expect.poll(() => searchRoot.activeElement).toBe(button('Status').element());
  await userEvent.keyboard('{Escape}');
  await expect.element(docked).not.toBeInTheDocument();
  expect(searchRoot.activeElement).toBe(button('Filters (1)').element());
  expect(table.state?.search?.groups[0].selected).toEqual(['hall']);
  await userEvent.keyboard('{Escape}');
  await click('Filters (1)');
  await click('Clear filters: Areas');
  expect(searchRoot.activeElement).toBe(button('Areas').element());
  expect(table.state?.search?.groups[0].selected).toEqual([]);
  await click('Areas');
  await userEvent.click(hall);
  await click('Clear filters');
  await expect.element(button('Clear filters')).not.toBeInTheDocument();
  expect(table.state?.search?.groups[0].selected).toEqual([]);
  await userEvent.keyboard('{Escape}');
  await expect.element(docked).not.toBeInTheDocument();
});

test('allows a native-size table filter sheet to track and dismiss on a downward gesture', async () => {
  const previous = {width: innerWidth, height: innerHeight};
  await page.viewport(360, 440);
  try {
    const table = await mount({search: searchFiltersState({
      label: 'Entity filters', searchLabel: 'Search entities',
      groups: [{id: 'area', label: 'Area', options: [{id: 'hall', label: 'Hall'}]}],
      results: {phase: 'empty', message: 'No matches'}, labels: {showResults: 'Show {count} results'},
    })}, 360);
    table.addEventListener('ha-search-filters-request', event => {
      if (event.detail.kind === 'filter-pane') table.state = {...table.state!, search: {...table.state!.search!, filtersOpen: event.detail.open}};
    });
    await click('Filters');
    const dialog = page.getByRole('dialog', {name: 'Filters'});
    await expect.element(dialog).toBeVisible();
    await expect.element(button('Show 0 results')).toBeVisible();
    table.state = {...table.state!, search: {...table.state!.search!, results: {phase: 'loading', message: 'Loading'}}};
    await expect.element(button('Show results')).toBeVisible();
    const touch = (sheet: Element, type: string, time: number, y: number) => {
      const point = new Touch({identifier: 0, target: sheet, clientX: 180, clientY: y});
      const event = new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [point], changedTouches: [point]});
      Object.defineProperty(event, 'timeStamp', {value: time});
      sheet.dispatchEvent(event);
      return event;
    };
    const sheet = dialog.element();
    expect(sheet.getBoundingClientRect().top).toBe(48);
    touch(sheet, 'touchstart', 100, 54);
    expect(touch(sheet, 'touchmove', 140, 114).defaultPrevented).toBe(true);
    expect(sheet.getBoundingClientRect().top).toBe(108);
    touch(sheet, 'touchend', 150, 114);
    await expect.element(dialog).not.toBeInTheDocument();
    expect(button('Filters').element().matches(':focus')).toBe(true);
    await page.viewport(1280, 840);
    await click('Filters');
    await expect.element(dialog).toBeVisible();
    const centered = dialog.element();
    expect(centered.getBoundingClientRect().top).toBe(40);
    touch(centered, 'touchstart', 200, 54);
    expect(touch(centered, 'touchmove', 240, 114).defaultPrevented).toBe(false);
    touch(centered, 'touchend', 250, 114);
    expect(centered.getBoundingClientRect().top).toBe(40);
  } finally {
    await page.viewport(previous.width, previous.height);
  }
});

test('combines the toolbar at desktop width and adapts to both a docked pane and a narrow host', async () => {
  const search = searchFiltersState({label: 'Entity filters', searchLabel: 'Search entities', groups: [
    {id: 'area', label: 'Area', mode: 'multiple', options: [{id: 'hall', label: 'Hall'}, {id: 'garage', label: 'Garage'}]},
  ], results: {phase: 'ready', count: 4}});
  const table = await mount({search, selectable: true}, 1024);
  table.addEventListener('ha-data-table-request', event => {
    if (!event.defaultPrevented) table.state = acceptView(table.state!, event.detail);
  });
  table.addEventListener('ha-search-filters-request', event => {
    const intent = event.detail;
    if (intent.kind === 'filter-pane') table.state = {...table.state!, search: {...search, filtersOpen: intent.open}};
  });
  const root = table.shadowRoot!;
  const searchHost = root.querySelector('vyp-ha-search-filters')!;
  const searchRoot = searchHost.shadowRoot!;
  const tools = searchRoot.querySelector('.toolbar')!.getBoundingClientRect();
  expect(tools.height).toBe(56);
  expect(getComputedStyle(searchRoot.querySelector('.toolbar')!).columnGap).toBe('16px');
  const header = root.querySelector('.header')!.getBoundingClientRect();
  expect(header.top).toBe(tools.bottom);
  expect(header.height).toBe(57);
  expect(getComputedStyle(root.querySelector('.header')!).fontSize).toBe('14px');
  const [firstDataRow, secondRow, , lastRow] = root.querySelectorAll('.data-row');
  expect(getComputedStyle(firstDataRow).fontSize).toBe('12.25px');
  expect(getComputedStyle(firstDataRow).lineHeight).toBe('14.7px');
  const rowCommand = firstDataRow.querySelector('.row-command')!;
  expect(getComputedStyle(rowCommand).letterSpacing).toBe('0.218749px');
  table.style.setProperty('--ha-data-table-row-letter-spacing', '.5px');
  expect(getComputedStyle(rowCommand).letterSpacing).toBe('0.5px');
  table.style.removeProperty('--ha-data-table-row-letter-spacing');
  expect(getComputedStyle(firstDataRow).borderBlockStartWidth).toBe('0px');
  expect(getComputedStyle(firstDataRow, '::after').content).toBe('none');
  expect(getComputedStyle(secondRow).borderBlockStartWidth).toBe('1px');
  expect(secondRow.getBoundingClientRect().top).toBe(firstDataRow.getBoundingClientRect().bottom);
  expect(getComputedStyle(lastRow, '::after').insetBlockEnd).toBe('-1px');
  const rects = [searchRoot.querySelector('.toggle')!, root.querySelector('[slot=before-search]')!,
    searchRoot.querySelector('.search')!, ...root.querySelectorAll('.table-tools vyp-ha-menu')]
    .map(element => element.getBoundingClientRect());
  expect(rects.map(rect => rect.left)).toEqual([...rects].sort((a, b) => a.left - b.left).map(rect => rect.left));
  for (const rect of rects) expect(Math.abs(rect.top + rect.height / 2 - (tools.top + tools.height / 2))).toBeLessThanOrEqual(1);
  expect(rects[1].width).toBe(34);
  expect(rects[1].height).toBe(32);
  const filter = button('Filters').element();
  const selection = root.querySelector('[slot=before-search]')!;
  expect(getComputedStyle(filter).lineHeight).toBe('17.5px');
  expect(getComputedStyle(filter, '::before').insetBlockStart).toBe('-7px');
  expect(getComputedStyle(filter, '::before').insetBlockEnd).toBe('-7px');
  expect(getComputedStyle(selection, '::after').insetBlockStart).toBe('-7px');
  expect(getComputedStyle(selection, '::after').insetInlineStart).toBe('-6px');
  for (const [control, outline] of [[filter, '::after'], [selection, '::before']] as const) {
    expect(getComputedStyle(control).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(control, outline).borderRadius).toBe('10px');
    expect(getComputedStyle(control, outline).borderTopWidth).toBe('1px');
    expect(getComputedStyle(control, outline).pointerEvents).toBe('none');
  }
  for (const menu of root.querySelectorAll<HTMLElementTagNameMap['vyp-ha-menu']>('.table-tools vyp-ha-menu')) {
    const trigger = menu.shadowRoot!.querySelector('vyp-ha-button')!;
    await trigger.updateComplete;
    expect(getComputedStyle(trigger.shadowRoot!.querySelector('.label')!).lineHeight).toBe('17.5px');
    const surface = trigger.shadowRoot!.querySelector('[part=surface]')!;
    expect(getComputedStyle(surface).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(surface, '::after').borderRadius).toBe('10px');
    expect(getComputedStyle(surface, '::after').borderTopWidth).toBe('1px');
    expect(getComputedStyle(surface, '::after').pointerEvents).toBe('none');
    const caret = menu.querySelector('[slot="trigger-trailing"]')!;
    expect(caret.getBoundingClientRect().width).toBe(18);
    expect(caret.getAttribute('aria-hidden')).toBe('true');
    await expect.poll(() => trigger.shadowRoot!.querySelector('button')!.getAttribute('aria-haspopup')).toBe('menu');
  }
  const status = searchRoot.querySelector('[role=status]')!;
  expect(status.textContent).toBe('4 results');
  expect(getComputedStyle(status).clipPath).toBe('inset(50%)');

  table.state = {...table.state!, search: {...search, groups: [{...search.groups[0], selected: ['hall', 'garage']}]}};
  await expect.element(button('Filters (1)')).toBeVisible();
  const badge = searchRoot.querySelector('.filter-count')!;
  expect(badge.textContent).toBe('1');
  expect(badge.getBoundingClientRect().height).toBe(16);
  table.state = {...table.state!, search};
  await expect.element(button('Filters')).toBeVisible();

  await click('Enter selection mode');
  await expect.element(page.getByRole('checkbox', {name: 'Select all rows on this page'})).toBeVisible();
  await click('Group by');
  await page.getByRole('menuitemradio', {name: 'Area', exact: true}).click();
  expect(table.state?.groupBy).toBe('area');
  await expect.element(button('Group by Area')).toBeVisible();
  await click('Sort by');
  const sortEntity = page.getByRole('menuitemradio', {name: 'Entity', exact: true});
  await sortEntity.click();
  expect(table.state?.sort?.column).toBe('name');
  const sorted = button('Sort by Entity');
  await expect.element(sorted).toBeVisible();
  await expect.element(sortEntity).toHaveAttribute('aria-checked', 'true');
  await expect.element(sortEntity).toHaveAccessibleDescription('Ascending');
  table.addEventListener('ha-data-table-request', event => event.preventDefault(), {capture: true, once: true});
  await userEvent.keyboard('{Enter}');
  await expect.element(sortEntity).toHaveAccessibleDescription('Ascending');
  await userEvent.keyboard('{Enter}');
  await expect.element(sortEntity).toHaveAccessibleDescription('Descending');
  expect(sortEntity.element().matches(':focus')).toBe(true);
  await userEvent.keyboard('{Space}');
  await expect.element(sortEntity).toHaveAccessibleDescription('Ascending');
  await userEvent.keyboard('{Escape}');
  await expect.element(sortEntity).not.toBeInTheDocument();
  await expect.poll(() => sorted.element().matches(':focus')).toBe(true);
  table.style.width = '780px';
  const searchFrame = searchRoot.querySelector('.search')!;
  expect(searchFrame.getBoundingClientRect().height).toBe(40);
  expect(searchRoot.querySelector('.toolbar')!.getBoundingClientRect().height).toBe(113);
  await click('Filters');
  await expect.element(page.getByRole('complementary', {name: 'Filters'})).toBeVisible();
  expect(root.querySelector('.data-row')!.getBoundingClientRect().height).toBe(72);
  await click('Filters');

  table.style.width = '320px';
  await expect.poll(() => searchRoot.querySelector('[data-compact]')).not.toBeNull();
  const narrowSearch = searchRoot.querySelector('.search')!;
  const searchRow = searchRoot.querySelector('.table-search')!;
  const rail = searchRoot.querySelector('.table-commands')!;
  expect(narrowSearch.getBoundingClientRect().height).toBe(40);
  expect(narrowSearch.getBoundingClientRect().width).toBe(288);
  expect(narrowSearch.getBoundingClientRect().bottom).toBeLessThan(rail.getBoundingClientRect().top);
  expect(searchRow.getBoundingClientRect().bottom).toBe(rail.getBoundingClientRect().top);
  expect(getComputedStyle(rail).borderBlockStartWidth).toBe('0px');
  expect(getComputedStyle(rail).boxShadow).toContain('0px -1px 0px 0px');
  expect(rail.getBoundingClientRect().height).toBe(57);
  expect(rail.scrollWidth).toBeGreaterThan(rail.clientWidth);
  await click('Filters');
  await expect.element(page.getByRole('dialog', {name: 'Filters'})).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => searchRoot.activeElement).toBe(searchRoot.querySelector('.toggle'));
  const commandFocus: string[] = [];
  for (let index = 0; index < 3; index++) {
    await userEvent.tab();
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    commandFocus.push(active?.getAttribute('aria-label') ?? active?.localName ?? '');
  }
  expect(commandFocus).toEqual(['Exit selection mode', 'Group by Area', 'Sort by Entity']);
  const sortTrigger = button('Sort by Entity').element();
  expect(sortTrigger.getBoundingClientRect().right).toBeLessThanOrEqual(rail.getBoundingClientRect().right);
  await userEvent.keyboard('{Enter}');
  await expect.element(sortEntity).toHaveAccessibleDescription('Ascending');
  await userEvent.keyboard('{Escape}');

  await click('Exit selection mode');
  const firstRow = root.querySelector('.group')!;
  expect(firstRow.getBoundingClientRect().top).toBe(rail.getBoundingClientRect().bottom);
  const dataRow = root.querySelector('.data-row')!;
  expect(dataRow.getBoundingClientRect().height).toBe(72);
  const primary = dataRow.querySelector('.row-command')!;
  const secondary = dataRow.querySelector('.summary')!;
  expect(getComputedStyle(primary).lineHeight).toBe('14.7px');
  expect(Math.abs(parseFloat(getComputedStyle(primary).letterSpacing) - .21875)).toBeLessThan(.001);
  expect(secondary.getBoundingClientRect().top - primary.getBoundingClientRect().bottom).toBe(2);
  await expect.element(page.getByRole('columnheader', {name: 'Entity'})).toBeInTheDocument();
  await expect.element(button('Entity')).not.toBeInTheDocument();

  table.state = {...table.state!, search: {...search, query: 'Lamp'}};
  await expect.element(button('Clear search')).toBeVisible();
  const searchBounds = narrowSearch.getBoundingClientRect();
  const queryInput = searchRoot.querySelector('input[type=search]')!;
  const clearButton = button('Clear search').element();
  const clearBounds = clearButton.getBoundingClientRect();
  const clearGlyph = clearButton.querySelector('svg')!.getBoundingClientRect();
  expect(searchBounds.height).toBe(40);
  expect([clearBounds.width, clearBounds.height]).toEqual([32, 44]);
  expect(queryInput.getBoundingClientRect().right).toBe(clearBounds.left);
  expect(clearGlyph.left + clearGlyph.width / 2).toBe(clearBounds.left + 12);
  expect(firstRow.getBoundingClientRect().top).toBe(rail.getBoundingClientRect().bottom);

  (queryInput as HTMLInputElement).focus();
  table.state = {...table.state!, search: {...search, query: 'No matches', results: {phase: 'empty', message: 'No matches'}}};
  await expect.poll(() => status.textContent).toBe('No matches');
  expect(getComputedStyle(status).clipPath).toBe('inset(50%)');
  const empty = page.getByRole('cell', {name: 'No matches'});
  await expect.element(empty).toBeVisible();
  expect(empty.element().parentElement!.getBoundingClientRect().height).toBe(72);
  expect(root.querySelector('.data-row')).toBeNull();
  expect(table.state!.rows).toHaveLength(4);
  expect(searchRoot.activeElement).toBe(queryInput);

  table.style.width = '900px';
  await expect.element(button('Entity')).toBeVisible();
  expect(empty.element().parentElement!.getBoundingClientRect().height).toBe(60);
  table.state = {...table.state!, search};
  await expect.element(empty).not.toBeInTheDocument();
  await expect.element(button('Lamp 2')).toBeVisible();
  expect(searchRoot.activeElement).toBe(queryInput);
});

test('keeps the pager available outside a bounded table body only when there are more pages', async () => {
  const table = await mount({pagination: 'auto'}, 1000);
  table.style.setProperty('--ha-data-table-frame-max-height', '160px');
  const frame = table.shadowRoot!.querySelector<HTMLElement>('.frame')!;
  const body = table.shadowRoot!.querySelector<HTMLElement>('.scroller')!;
  expect(frame.getBoundingClientRect().height).toBe(160);
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  expect(table.shadowRoot!.querySelector('.pagination')).toBeNull();
  table.state = {...table.state!, pageSize: 2};
  await table.updateComplete;
  const pager = table.shadowRoot!.querySelector('.pagination')!;
  expect(frame.getBoundingClientRect().height).toBe(160);
  expect(body.getBoundingClientRect().bottom).toBe(pager.getBoundingClientRect().top);
  await expect.element(button('Next page')).toBeEnabled();
  expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  table.state = {...table.state!, rows: table.state!.rows.slice(0, 1)};
  await table.updateComplete;
  expect(table.shadowRoot!.querySelector('.pagination')).toBeNull();
  table.style.setProperty('--ha-data-table-frame-max-height', '240px');
  expect(frame.getBoundingClientRect().height).toBeLessThan(240);
  table.style.setProperty('--ha-data-table-frame-height', '300px');
  expect(frame.getBoundingClientRect().height).toBe(240);
  expect(body.getBoundingClientRect().bottom).toBe(frame.getBoundingClientRect().bottom - 1);
});

test('aligns a fixed-width status column with flexible table tracks on desktop and reflows it on narrow hosts', async () => {
  const configured = columns.map(column => column.id === 'status' ? {...column, width: 80} : column);
  const table = await mount({columns: configured});
  const root = table.shadowRoot!;
  function widths(row: string) {
    return [...root.querySelectorAll(`${row} .cell`)].map(cell => cell.getBoundingClientRect().width);
  }
  const wide = widths('.header');
  expect(wide[3]).toBe(80);
  expect(wide[1]).toBe(wide[2]);
  expect(wide[2]).toBe(wide[4]);
  expect(widths('.data-row:first-child')).toEqual(wide);

  table.style.width = '360px';
  const compact = widths('.header');
  expect(compact[2]).toBe(0);
  expect(compact[3]).toBeGreaterThanOrEqual(56);
  expect(compact[3]).not.toBe(80);
  expect(widths('.data-row:first-child')).toEqual(compact);
  expect(root.querySelector('.scroller')!.scrollWidth).toBe(root.querySelector('.scroller')!.clientWidth);
});

test('aligns proportional registry columns and preserves a fixed compact track', async () => {
  const search = searchFiltersState({label: 'Devices', searchLabel: 'Search devices'});
  const sized = [{...columns[0], grow: 2}, {...columns[1], minWidth: 120, empty: 'blank'},
    {...columns[2], width: 101, narrowWidth: 101, projected: true}, {...columns[3], minWidth: 120}];
  const longArea = 'First floor meeting room and adjoining equipment storage';
  const devices = rows.map((row, index) => ({...row, cells: {
    ...row.cells, area: [null, '', longArea, row.cells.area][index],
  }}));
  const table = await mount({search, columns: sized, rows: devices, columnLayout: {}}, 1024);
  const root = table.shadowRoot!;
  const widths = (selector: string) => [...root.querySelectorAll(`${selector} .cell`)].map(cell => cell.getBoundingClientRect().width);
  const wide = widths('.header');
  expect(wide[0]).toBe(64);
  expect(wide[1]).toBeGreaterThan(wide[2]);
  expect(wide[2]).toBeGreaterThanOrEqual(120);
  expect(wide[3]).toBe(101);
  expect(widths('.data-row:first-child')).toEqual(wide);
  expect([...root.querySelectorAll('.data-row [data-fold]')].slice(0, 3).map(cell => cell.textContent)).toEqual(['', '7.5', '']);
  const textCell = page.getByRole('cell', {name: longArea, exact: true}).element();
  expect(textCell.scrollWidth).toBeGreaterThan(textCell.clientWidth);
  expect(getComputedStyle(textCell).textOverflow).toBe('ellipsis');
  textCell.scrollLeft = 20;
  expect(textCell.scrollLeft).toBe(0);
  const projectedCell = root.querySelector('slot[name="cell-status:light"]')!.parentElement!;
  expect(getComputedStyle(projectedCell).overflowX).toBe('hidden');
  const command = button('Lamp 2').element();
  const label = command.querySelector('.row-command-label')!;
  const number = page.getByRole('cell', {name: '7.5', exact: true}).element();
  expect(getComputedStyle(label).overflowX).toBe('hidden');
  expect(label.getBoundingClientRect().width).toBeLessThan(command.getBoundingClientRect().width);
  table.dir = 'rtl';
  expect(getComputedStyle(textCell).overflowX).toBe('hidden');
  expect(getComputedStyle(textCell).textOverflow).toBe('ellipsis');
  expect(getComputedStyle(number).direction).toBe('ltr');
  expect(getComputedStyle(number).textAlign).toBe('left');
  expect(page.getByRole('cell', {name: longArea, exact: true}).element()).toBe(textCell);
  table.dir = 'ltr';
  expect(getComputedStyle(textCell).overflowX).toBe('clip');
  expect(getComputedStyle(number).textAlign).toBe('end');
  const sortPath = () => root.querySelector('[aria-sort] .sort svg path')!.getAttribute('d');
  table.state = {...table.state!, sort: {column: 'name', direction: 'ascending'}};
  await table.updateComplete;
  expect(sortPath()).toBe('M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z');
  table.state = {...table.state!, sort: {column: 'name', direction: 'descending'}};
  await table.updateComplete;
  expect(sortPath()).toBe('M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z');
  const caption = root.querySelector('[aria-sort=descending] .sort span')!;
  expect(getComputedStyle(caption).fontSize).toBe('12px');
  expect(getComputedStyle(caption).insetInlineStart).toBe('24px');
  const body = root.querySelector('.scroller')!;
  table.style.width = '320px';
  await expect.poll(() => widths('.data-row:first-child')).toEqual([64, 107, 0, 101, 0, 48]);
  expect(body.scrollWidth).toBe(body.clientWidth);
  table.state = {...table.state!, columnLayout: {
    ...table.state!.columnLayout!, order: ['name', 'area', 'power', 'status'], hidden: ['area'],
  }};
  await table.updateComplete;
  expect(widths('.data-row:first-child')).toEqual([64, 107, 0, 101, 48]);
  table.style.width = '920px';
  await expect.poll(() => getComputedStyle(root.querySelector('.header')!).display).toBe('flex');
  expect(widths('.data-row:first-child')[3]).toBe(101);
  expect(widths('.data-row:first-child')).toEqual(widths('.header'));
});

test('customizes visible columns, moves them by keyboard or drag, and restores defaults on request', async () => {
  const search = searchFiltersState({label: 'Entity filters', searchLabel: 'Search entities'});
  const options = columns.map(column => ({...column, defaultHidden: column.id === 'power'}));
  const table = await mount({search, columns: options, columnLayout: {}}, 1024);
  const root = table.shadowRoot!;
  const requests = vi.fn();
  let veto = false;
  table.addEventListener('ha-data-table-request', event => {
    requests(event.detail);
    if (veto) event.preventDefault();
    else table.state = acceptView(table.state!, event.detail);
  });
  const opener = button('Customize table');
  const dialog = page.getByRole('dialog', {name: 'Customize'});
  const headerLabels = () => [...root.querySelectorAll('.header .cell')].map(cell => cell.textContent!.trim()).filter(Boolean);
  await expect.element(opener).toBeVisible();
  expect(root.querySelector('.column-settings-trigger')!.getBoundingClientRect().width).toBe(34);
  await click('Customize table');
  await expect.element(dialog).toBeVisible();
  await expect.element(button('Hide column Entity')).toBeDisabled();
  await expect.element(button('Show column Power')).toBeVisible();
  expect(headerLabels()).toEqual(['Icon', 'Entity', 'Area', 'Active', 'Actions']);

  const area = button('Move column Area');
  await userEvent.click(area);
  await userEvent.keyboard('{ArrowUp} ');
  expect(requests).not.toHaveBeenCalled();
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(headerLabels).toEqual(['Icon', 'Entity', 'Active', 'Area', 'Actions']);
  await expect.poll(() => root.activeElement?.getAttribute('aria-label')).toBe('Move column Area');

  const handle = root.querySelector<HTMLButtonElement>('[data-column="area"] .column-handle')!;
  const target = root.querySelector('[data-column="status"]')!;
  const drag = new DataTransfer();
  handle.dispatchEvent(new DragEvent('dragstart'));
  expect(target.dispatchEvent(new DragEvent('dragover', {cancelable: true}))).toBe(true);
  target.dispatchEvent(new DragEvent('drop', {cancelable: true}));
  handle.dispatchEvent(new DragEvent('dragstart', {dataTransfer: drag}));
  expect(target.dispatchEvent(new DragEvent('dragover', {dataTransfer: drag, cancelable: true}))).toBe(false);
  handle.parentElement!.dispatchEvent(new DragEvent('drop', {dataTransfer: drag, cancelable: true}));
  expect(requests).toHaveBeenCalledTimes(1);
  handle.dispatchEvent(new DragEvent('dragstart', {dataTransfer: drag}));
  target.dispatchEvent(new DragEvent('drop', {dataTransfer: drag, cancelable: true}));
  handle.dispatchEvent(new DragEvent('dragend', {dataTransfer: drag}));
  await expect.poll(headerLabels).toEqual(['Icon', 'Entity', 'Area', 'Active', 'Actions']);

  await click('Hide column Icon');
  await expect.element(button('Show column Icon')).toBeVisible();
  expect(headerLabels()).not.toContain('Icon');
  await click('Show column Icon');
  await expect.element(button('Hide column Icon')).toBeVisible();
  await click('Hide column Area');
  await expect.element(button('Show column Area')).toBeVisible();
  expect(headerLabels()).not.toContain('Area');
  await click('Show column Power');
  await expect.poll(headerLabels).toContain('Power');
  veto = true;
  await click('Restore defaults');
  await expect.element(dialog).toBeVisible();
  expect(headerLabels()).toContain('Power');
  veto = false;
  await click('Restore defaults');
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.poll(() => root.activeElement?.getAttribute('aria-label')).toBe('Customize table');
  expect(headerLabels()).toEqual(['Icon', 'Entity', 'Area', 'Active', 'Actions']);
  root.querySelector<HTMLButtonElement>('[data-column="area"] button:not(.column-handle)')!.click();
  expect(headerLabels()).toContain('Area');
  await click('Customize table');
  await click('Done');
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.poll(() => root.activeElement?.getAttribute('aria-label')).toBe('Customize table');
});

test('touch reorders movable columns, scrolls the dialog edge and respects application control', async () => {
  const extra = Array.from({length: 20}, (_, index) => ({id: `extra-${index}`, label: `Extra ${index}`}));
  const table = await mount({rows: [], columns: [...columns, ...extra], columnLayout: {hidden: ['power']}}, 320);
  const root = table.shadowRoot!;
  const intents = vi.fn();
  let veto = false;
  table.addEventListener('ha-data-table-request', event => {
    intents(event.detail);
    if (veto) event.preventDefault();
    else table.state = acceptView(table.state!, event.detail);
  });
  const settings = root.querySelector('vyp-ha-dialog.column-settings')!;
  (settings as HTMLElement).style.setProperty('--ha-dialog-max-height', '380px');
  await click('Customize table');
  await expect.element(page.getByRole('dialog', {name: 'Customize'})).toBeVisible();
  const scroller = settings.shadowRoot!.querySelector<HTMLElement>('[part=body]')!;
  const row = (id: string) => settings.querySelector<HTMLElement>(`[data-column="${id}"]`)!;
  const handle = (id: string) => row(id).querySelector('button.column-handle')!;
  const center = (node: Element) => {
    const box = node.getBoundingClientRect();
    const frame = window.frameElement?.getBoundingClientRect();
    return {x: box.x + box.width / 2 + (frame?.x ?? 0), y: box.y + box.height / 2 + (frame?.y ?? 0)};
  };
  const session = cdp();
  let touchInProgress = false;
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: {x: number; y: number}) => {
    await session.send('Input.dispatchTouchEvent', {type, touchPoints: point ? [point] : []});
    touchInProgress = type === 'touchStart' || type === 'touchMove';
  };
  const pointerCapabilities = () => [matchMedia('(hover: hover)').matches, matchMedia('(pointer: fine)').matches, navigator.maxTouchPoints];
  const initialCapabilities = pointerCapabilities();
  const order = () => table.state!.columnLayout!.order;
  const from = handle('area');
  const target = handle('status');
  const trusted = vi.fn();
  let pointerId = -1;
  from.addEventListener('pointerdown', pointer => {
    const event = pointer as PointerEvent;
    trusted(event.isTrusted, event.pointerType);
    pointerId = event.pointerId;
  });
  try {
    await touch('touchStart', center(from));
    await touch('touchEnd');
    expect(trusted).toHaveBeenLastCalledWith(true, 'touch');
    expect(intents).not.toHaveBeenCalled();

    await touch('touchStart', center(from));
    const fromTop = row('area').getBoundingClientRect().top;
    const targetTop = row('status').getBoundingClientRect().top;
    await touch('touchMove', center(target));
    await expect.poll(() => row('status').hasAttribute('data-touch-destination')).toBe(true);
    await expect.poll(() => row('area').getBoundingClientRect().top).toBe(targetTop);
    await expect.poll(() => row('status').getBoundingClientRect().top).toBe(fromTop);
    expect(order().slice(0, 3)).toEqual(['name', 'area', 'status']);
    expect(from.dispatchEvent(new DragEvent('dragstart', {cancelable: true, dataTransfer: new DataTransfer()}))).toBe(false);
    await touch('touchCancel');
    await expect.poll(() => row('status').hasAttribute('data-touch-destination')).toBe(false);
    expect(row('area').getBoundingClientRect().top).toBe(fromTop);
    expect(intents).not.toHaveBeenCalled();

    await touch('touchStart', center(from));
    const destination = center(target);
    await touch('touchMove', destination);
    await expect.poll(() => from.hasPointerCapture(pointerId)).toBe(true);
    from.releasePointerCapture(pointerId);
    await touch('touchMove', {...destination, y: destination.y + 2});
    await expect.poll(() => row('area').getBoundingClientRect().top).toBe(fromTop);
    await touch('touchEnd');
    expect(intents).not.toHaveBeenCalled();

    const outside = {...center(target), x: center(scroller).x - scroller.clientWidth / 2 - 8};
    for (const [label, point] of [['the pinned column', center(row('name'))], ['outside the dialog', outside]] as const) {
      await touch('touchStart', center(from));
      await touch('touchMove', point);
      await touch('touchEnd');
      expect(intents, label).not.toHaveBeenCalled();
    }

    veto = true;
    await touch('touchStart', center(from));
    await touch('touchMove', center(target));
    await touch('touchEnd');
    expect(intents).toHaveBeenCalledTimes(1);
    expect(order().slice(0, 3)).toEqual(['name', 'area', 'status']);
    veto = false;
    await touch('touchStart', center(from));
    await touch('touchMove', center(target));
    await touch('touchEnd');
    expect(intents).toHaveBeenCalledTimes(2);
    expect(order().slice(0, 3)).toEqual(['name', 'status', 'area']);

    await touch('touchStart', center(from));
    await touch('touchMove', center(target));
    await expect.poll(() => row('area').getBoundingClientRect().top).toBe(fromTop);
    await touch('touchCancel');
    await expect.poll(() => [from.hasAttribute('data-dragging'), row('area').getBoundingClientRect().top])
      .toEqual([false, targetTop]);
    expect(intents).toHaveBeenCalledTimes(2);

    const bounds = scroller.getBoundingClientRect();
    const position = center(scroller);
    const edge = {...position, y: position.y + bounds.height / 2 - 8};
    await touch('touchStart', center(from));
    await touch('touchMove', edge);
    await expect.poll(() => from.hasAttribute('data-dragging')).toBe(true);
    await expect.poll(() => scroller.scrollTop).toBeGreaterThan(48);
    await touch('touchMove', {...position, y: position.y - bounds.height / 2 + 8});
    await expect.poll(() => scroller.scrollTop).toBe(0);
    await touch('touchMove', edge);
    await expect.poll(() => scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop, {timeout: 3000}).toBeLessThanOrEqual(1);
    const lastRow = row('extra-19');
    const list = lastRow.parentElement!;
    // The preview translates rows. Aim at the last row's layout position before releasing.
    const listTop = center(list).y - list.getBoundingClientRect().height / 2;
    await touch('touchMove', {x: center(handle('extra-19')).x, y: listTop + lastRow.offsetTop + lastRow.offsetHeight / 2});
    await expect.poll(() => lastRow.hasAttribute('data-touch-destination')).toBe(true);
    await touch('touchEnd');
    expect(intents).toHaveBeenCalledTimes(3);
    expect(order().indexOf('area')).toBeGreaterThan(order().indexOf('extra-19'));
    expect(table.state!.columnLayout!.hidden).toEqual(['power']);
  } finally {
    if (touchInProgress) await touch('touchCancel');
  }
  expect(pointerCapabilities()).toEqual(initialCapabilities);
});

test('ignores stale column controls and closes customization when the app disables it', async () => {
  const table = await mount({rows: [], locale: 'es-ES', columnLayout: {showIcons: false}}, 360);
  const root = table.shadowRoot!;
  const requests = vi.fn();
  table.addEventListener('ha-data-table-request', event => {
    requests(event.detail);
    table.state = acceptView(table.state!, event.detail);
  });
  const opener = button('Personalizar tabla');
  const sheet = page.getByRole('dialog', {name: 'Personalizar'});
  await click('Personalizar tabla');
  await expect.element(sheet).toBeVisible();
  await click('Mostrar columna Icono');
  await expect.element(button('Mostrar columna Icono')).not.toBeInTheDocument();
  const handle = root.querySelector<HTMLButtonElement>('[data-column="area"] .column-handle')!;
  const target = root.querySelector('[data-column="status"]')!;
  const transfer = new DataTransfer();
  handle.dispatchEvent(new DragEvent('dragstart', {dataTransfer: transfer}));
  const oldVisibility = root.querySelector<HTMLButtonElement>('[data-column="area"] button:not(.column-handle)')!;
  table.state = {...table.state!, columnLayout: {...table.state!.columnLayout!, hidden: ['area']}};
  oldVisibility.click();
  target.dispatchEvent(new DragEvent('drop', {dataTransfer: transfer, cancelable: true}));
  const statusHandle = target.querySelector<HTMLButtonElement>('.column-handle')!;
  statusHandle.dispatchEvent(new DragEvent('dragstart', {dataTransfer: transfer}));
  handle.parentElement!.dispatchEvent(new DragEvent('drop', {dataTransfer: transfer, cancelable: true}));
  expect(requests).toHaveBeenCalledTimes(1);
  await userEvent.keyboard('{Escape}');
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.poll(() => root.activeElement?.getAttribute('aria-label')).toBe('Personalizar tabla');

  await click('Personalizar tabla');
  const oldHandle = root.querySelector<HTMLButtonElement>('[data-column="status"] .column-handle')!;
  table.state = {...table.state!, columnLayout: undefined};
  oldHandle.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown'}));
  root.querySelector<HTMLButtonElement>('.column-settings-trigger')!.click();
  await expect.element(sheet).not.toBeInTheDocument();
  expect(requests).toHaveBeenCalledTimes(1);
  table.state = {...table.state!, disabled: true, columnLayout: {order: ['name', 'area', 'status', 'power'], hidden: [], showIcons: true}};
  await expect.element(opener).toBeDisabled();
});

test('forwards a single cancelable search request from the table and honors current state', async () => {
  const search = searchFiltersState({label: 'Entity filters', searchLabel: 'Search entities'});
  const table = await mount({search});
  const inner = table.shadowRoot!.querySelector('vyp-ha-search-filters')!;
  const received = vi.fn<(event: HTMLElementEventMap['ha-search-filters-request']) => void>();
  table.addEventListener('ha-search-filters-request', received);
  const request = () => new CustomEvent('ha-search-filters-request', {
    detail: {kind: 'query', value: 'Lamp', reason: 'input'}, bubbles: true, composed: true, cancelable: true,
  });
  const canceled = request();
  canceled.preventDefault();
  expect(inner.dispatchEvent(canceled)).toBe(false);
  expect(received).not.toHaveBeenCalled();
  received.mockImplementationOnce(event => {
    expect(event.composedPath()[0]).toBe(table);
    event.preventDefault();
  });
  expect(inner.dispatchEvent(request())).toBe(false);
  expect(inner.dispatchEvent(request())).toBe(true);
  expect(received).toHaveBeenCalledTimes(2);

  table.state = {...table.state!, disabled: true};
  expect(inner.dispatchEvent(request())).toBe(false);
  table.state = {...table.state!, disabled: false, search: {...search, disabled: true}};
  expect(inner.dispatchEvent(request())).toBe(false);
  const {search: _search, ...withoutSearch} = table.state!;
  table.state = withoutSearch;
  expect(inner.dispatchEvent(request())).toBe(false);
  expect(received).toHaveBeenCalledTimes(2);
  await table.updateComplete;
  expect(table.shadowRoot!.querySelector('vyp-ha-search-filters')).toBeNull();
});

test('keeps projected compact data and a separate row command menu with focus recovery', async () => {
  const table = await mount({locale: 'es-ES', groupBy: 'area'}, 360);
  const root = table.shadowRoot!;
  const extra = document.createElement('span');
  extra.slot = 'row-extra-light';
  extra.textContent = 'Guest area';
  table.append(extra);
  const command = vi.fn((event: CustomEvent<DataTableIntent>) => {if (event.detail.kind === 'row-action') event.preventDefault();});
  table.addEventListener('ha-data-table-request', command);
  expect(root.querySelector('.data-row')?.getBoundingClientRect().height).toBe(72);
  expect(root.querySelector('.group')?.getBoundingClientRect().height).toBe(72);
  await expect.element(page.getByRole('columnheader', {name: 'Area', exact: true})).not.toBeInTheDocument();
  expect(extra.assignedSlot?.parentElement?.querySelector('.row-command')?.textContent).toBe('Lamp 2');
  await expect.element(page.getByText('Guest area', {exact: true})).toBeVisible();
  const summary = [...root.querySelectorAll('.summary')].find(element => element.textContent?.includes('7,5'))!;
  expect(getComputedStyle(summary).display).toBe('block');
  await expect.element(page.getByText('Sin grupo', {exact: true})).toBeVisible();
  await click('Lamp 2');
  expect(command.mock.lastCall?.[0].detail).toEqual({kind: 'open-row', rowId: 'light'});
  await click('Acciones · Lamp 2');
  await expect.element(page.getByRole('menuitem', {name: 'Remove', exact: true})).toBeDisabled();
  await userEvent.click(page.getByRole('menuitem', {name: 'Edit', exact: true}));
  expect(command.mock.lastCall?.[0].detail).toEqual({kind: 'row-action', rowId: 'light', actionId: 'edit'});
  await expect.element(page.getByRole('menu')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  const menu = root.querySelector('.action-cell vyp-ha-menu')!;
  const triggerRoot = menu.shadowRoot!.querySelector('vyp-ha-icon-button')!.shadowRoot!;
  expect(triggerRoot.activeElement).toBe(triggerRoot.querySelector('button'));
  table.removeEventListener('ha-data-table-request', command);
  await click('Acciones · Lamp 2');
  await userEvent.click(page.getByRole('menuitem', {name: 'Edit', exact: true}));
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  root.querySelector<HTMLButtonElement>('.row-command')!.focus();
  table.state = {...table.state!, rows: []};
  await table.updateComplete;
  expect(root.activeElement?.className).toBe('scroller');
  await expect.element(page.getByRole('status')).toHaveTextContent('No hay resultados');
});

test('retains the focused keyed control and closes a removed or disabled row menu', async () => {
  const table = await mount();
  const root = table.shadowRoot!;
  const old = root.querySelector<HTMLButtonElement>('.row-command')!;
  old.focus();
  table.state = {...table.state!, label: 'Live entities'};
  old.blur();
  await table.updateComplete;
  expect(root.activeElement).toBe(old);
  await click('Actions · Lamp 2');
  await expect.element(page.getByRole('menu')).toBeVisible();
  table.state = {...table.state!, label: 'Updated entities'};
  await table.updateComplete;
  await expect.element(page.getByRole('menu')).toBeVisible();
  table.state = {...table.state!, disabled: true};
  await table.updateComplete;
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  table.state = {...table.state!, disabled: false};
  await table.updateComplete;
  await click('Actions · Lamp 2');
  table.state = {...table.state!, rows: table.state!.rows.slice(1)};
  await table.updateComplete;
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  expect(root.activeElement?.className).toBe('scroller');
});

test('ignores stale sorting, grouping, selection and row actions after accepted state changes', async () => {
  const table = await mount({groupBy: 'area', selectable: true, selectionMode: true});
  const emit = vi.fn();
  table.addEventListener('ha-data-table-request', emit);
  const root = table.shadowRoot!;
  const sort = root.querySelector<HTMLButtonElement>('.sort')!;
  const [groupMenu, sortMenu] = root.querySelectorAll('.toolbar vyp-ha-menu');
  const groups = root.querySelectorAll<HTMLButtonElement>('.group-control');
  const row = [...root.querySelectorAll<HTMLButtonElement>('.row-command')].find(button => button.textContent?.trim() === 'Lamp 2')!;
  const rowMenu = root.querySelector('.action-cell vyp-ha-menu')!;
  const header = root.querySelector('.header vyp-ha-checkbox')!;
  const mode = root.querySelector('.toolbar > button')!;
  const prev = root.querySelector('.pagination button')!;
  const menuRequest = (menu: Element, open: boolean) => menu.dispatchEvent(new CustomEvent('ha-menu-request', {detail: {open}}));
  const selection = (reason: string) => header.dispatchEvent(new CustomEvent('ha-check-request', {detail: {checked: true, reason}, cancelable: true}));
  const command = (menu: Element, id: string) => menu.dispatchEvent(new CustomEvent('ha-menu-select', {detail: {id}, cancelable: true}));
  menuRequest(rowMenu, true);
  menuRequest(sortMenu, false);
  expect(selection('reset')).toBe(true);
  expect(command(rowMenu, 'remove')).toBe(false);
  table.state = {...table.state!, groupBy: null, selectable: false,
    columns: table.state!.columns.map(column => ({...column, sortable: false, groupable: false})),
    rows: table.state!.rows.map(item => ({...item, openable: false}))};
  sort.dispatchEvent(new Event('click'));
  groups[0].dispatchEvent(new Event('click'));
  groups[groups.length - 1].dispatchEvent(new Event('click'));
  mode.dispatchEvent(new Event('click'));
  row.dispatchEvent(new Event('click'));
  prev.dispatchEvent(new Event('click'));
  expect(command(groupMenu, 'column-area')).toBe(false);
  expect(command(groupMenu, 'collapse-all')).toBe(false);
  expect(selection('change')).toBe(false);
  table.state = {...table.state!, rows: [{...table.state!.rows[0], cells: {}, selectable: false}], selectable: true, selectionMode: true};
  expect(selection('change')).toBe(false);
  table.state = {...table.state!, rows: []};
  row.dispatchEvent(new Event('click'));
  expect(command(rowMenu, 'edit')).toBe(false);
  await table.updateComplete;
  expect(emit).not.toHaveBeenCalled();
});

test('updates visible selection when a checked row becomes unselectable', async () => {
  const table = await mount({selectable: true, selectionMode: true, selected: ['light', 'unloaded'], pageSize: 2});
  const emit = vi.fn();
  table.addEventListener('ha-data-table-request', emit);
  const checked = page.getByRole('checkbox', {name: 'Select Lamp 2', exact: true});
  const all = page.getByRole('checkbox', {name: 'Select all rows on this page', exact: true});
  const acceptedRows = table.state!.rows;
  await expect.element(checked).toBeChecked();
  await expect.element(all).toBeChecked();
  table.state = {...table.state!, rows: [{...acceptedRows[0], selectable: false}, ...acceptedRows.slice(1)]};
  await expect.element(checked).toBeDisabled();
  await expect.element(checked).not.toBeChecked();
  await expect.element(all).toBeDisabled();
  await expect.element(all).not.toBeChecked();
  expect(table.state!.selected).toEqual(['unloaded']);
  expect(table.shadowRoot!.querySelector('[data-selected]')).toBeNull();
  table.state = {...table.state!, rows: acceptedRows};
  await expect.element(checked).toBeEnabled();
  await expect.element(checked).not.toBeChecked();
  expect(emit).not.toHaveBeenCalled();
});

test('selects visible checkbox ranges with Shift and leaves a vetoed range unchanged', async () => {
  const data = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'].map((name, index) => ({id: name.toLowerCase(),
    cells: {name}, selectable: index !== 1}));
  const field = await mount({rows: data, pageSize: 4, selectable: true, selectionMode: true, selected: ['off-page']});
  const requests: DataTableIntent[] = [];
  let veto = true;
  field.addEventListener('ha-data-table-request', event => {
    const intent = event.detail;
    requests.push(intent);
    if (veto && intent.kind === 'selection' && intent.scope === 'range') event.preventDefault();
    else field.state = acceptView(field.state!, intent);
  });
  const row = (name: string) => page.getByRole('checkbox', {name: `Select ${name}`, exact: true});
  const shift = (name: string) => userEvent.click(row(name), {modifiers: ['Shift']});
  const header = page.getByRole('checkbox', {name: 'Select all rows on this page', exact: true});
  await userEvent.click(row('Alpha'));
  const disabled = field.shadowRoot!.querySelectorAll('.data-row vyp-ha-checkbox')[1];
  expect(disabled.dispatchEvent(new MouseEvent('click', {shiftKey: true, cancelable: true}))).toBe(true);
  expect(requests).toHaveLength(1);
  await shift('Delta');
  expect(requests.at(-1)).toEqual({kind: 'selection', scope: 'range', rows: ['charlie', 'delta'], checked: true});
  await expect.element(row('Delta')).not.toBeChecked();
  expect(field.state!.selected).toEqual(['off-page', 'alpha']);
  veto = false;
  await shift('Charlie');
  expect(requests.at(-1)).toEqual({kind: 'selection', scope: 'range', rows: ['charlie'], checked: true});
  await shift('Delta');
  await expect.element(header).toBeChecked();
  const count = requests.length;
  await shift('Alpha');
  expect(requests).toHaveLength(count);
  await expect.element(row('Alpha')).toBeChecked();
  await userEvent.click(header);
  await shift('Delta');
  expect(requests.at(-1)).toEqual({kind: 'selection', scope: 'row', rows: ['delta'], checked: true});
  await click('Next page');
  await shift('Echo');
  expect(requests.at(-1)).toEqual({kind: 'selection', scope: 'row', rows: ['echo'], checked: true});
  expect(field.state!.selected).toEqual(['off-page', 'delta', 'echo']);
});

test('names checkbox controls from text primary data and uses localized labels for unnamed rows', async () => {
  const values = ['—', '', 42, true, null];
  const table = await mount({selectable: true, selectionMode: true, locale: 'es',
    rows: values.map((name, index) => ({id: `sample-${index}`, cells: {name}}))});
  await expect.element(page.getByRole('checkbox', {name: 'Seleccionar —', exact: true})).toBeEnabled();
  expect(page.getByRole('checkbox', {name: 'Seleccionar fila', exact: true}).elements()).toHaveLength(4);
  table.state = {...table.state!, labels: {...table.state!.labels, selectRowGeneric: 'Elegir registro'}};
  await expect.poll(() => page.getByRole('checkbox', {name: 'Elegir registro', exact: true}).elements().length).toBe(4);
});

test.each([false, true])('themes only separators between data rows when search is integrated %s', async integrated => {
  const table = await mount(integrated ? {search: searchFiltersState({label: 'Devices', searchLabel: 'Search'})} : {});
  const root = table.shadowRoot!;
  const [first, second] = root.querySelectorAll('.data-row');
  const border = () => integrated ? getComputedStyle(second).borderBlockStartWidth : getComputedStyle(first, '::after').borderBlockEndWidth;
  const header = root.querySelector('.header')!;
  expect(border()).toBe('1px');
  for (const width of ['3px', '0px']) {
    table.style.setProperty('--data-table-row-border-width', width);
    expect(border()).toBe(width);
    expect(getComputedStyle(header, '::after').borderBlockEndWidth).toBe('1px');
  }
});

test('blocks old controls on a disabled or disconnected table and keeps unnamed values accessible', async () => {
  const table = await mount({rows: [{id: 'missing', cells: {}, openable: true, selectable: false, actions: [{id: 'edit', label: 'Edit'}]}],
    selectable: true, selectionMode: true});
  const emit = vi.fn();
  table.addEventListener('ha-data-table-request', emit);
  const root = table.shadowRoot!;
  const sort = root.querySelector<HTMLButtonElement>('.sort')!;
  const group = root.querySelector('.toolbar vyp-ha-menu')!;
  const command = new CustomEvent('ha-menu-select', {detail: {id: 'column-area'}, cancelable: true});
  await expect.element(page.getByRole('checkbox', {name: 'Select row', exact: true})).toBeDisabled();
  await expect.element(button('Actions · missing')).toBeEnabled();
  await expect.element(page.getByRole('checkbox', {name: 'Select all rows on this page', exact: true})).toBeDisabled();
  table.state = {...table.state!, disabled: true};
  sort.dispatchEvent(new Event('click'));
  expect(group.dispatchEvent(command)).toBe(false);
  table.state = {...table.state!, disabled: false};
  await table.updateComplete;
  table.remove();
  sort.dispatchEvent(new Event('click'));
  expect(emit).not.toHaveBeenCalled();
});
