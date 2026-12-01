import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {dataTableState, type DataTableIntent, type DataTableState} from '../../packages/core/src/data-table-contracts.js';
import {HaDataTable, registerDataTable} from '../../packages/core/src/components/data-table.js';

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
    case 'group-toggle': return {...state, collapsed: intent.expanded ? state.collapsed.filter(key => key !== intent.group) : [...state.collapsed, intent.group]};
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
  await userEvent.click(page.getByRole('menuitem', {name: 'No grouping'}));
  expect(table.state?.groupBy).toBeNull();
  await click('Group by');
  await userEvent.click(page.getByRole('menuitem', {name: 'Area'}));
  expect(table.state?.groupBy).toBe('area');
  await click('Sort by · Entity');
  await userEvent.click(page.getByRole('menuitem', {name: 'Area'}));
  expect(table.state?.sort?.column).toBe('area');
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

test('keeps projected compact data and a separate row command menu with focus recovery', async () => {
  const table = await mount({locale: 'es-ES', groupBy: 'area'}, 360);
  const root = table.shadowRoot!;
  const command = vi.fn((event: CustomEvent<DataTableIntent>) => {if (event.detail.kind === 'row-action') event.preventDefault();});
  table.addEventListener('ha-data-table-request', command);
  expect(root.querySelector('.data-row')?.getBoundingClientRect().height).toBe(72);
  expect(root.querySelector('.group')?.getBoundingClientRect().height).toBe(72);
  await expect.element(page.getByRole('columnheader', {name: 'Area', exact: true})).not.toBeInTheDocument();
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
  expect(selection('change')).toBe(false);
  table.state = {...table.state!, rows: [{...table.state!.rows[0], cells: {}, selectable: false}], selectable: true, selectionMode: true};
  expect(selection('change')).toBe(false);
  table.state = {...table.state!, rows: []};
  row.dispatchEvent(new Event('click'));
  expect(command(rowMenu, 'edit')).toBe(false);
  await table.updateComplete;
  expect(emit).not.toHaveBeenCalled();
});

test('blocks old controls on a disabled or disconnected table and keeps unnamed values accessible', async () => {
  const table = await mount({rows: [{id: 'missing', cells: {}, openable: true, selectable: false}], selectable: true, selectionMode: true});
  const emit = vi.fn();
  table.addEventListener('ha-data-table-request', emit);
  const root = table.shadowRoot!;
  const sort = root.querySelector<HTMLButtonElement>('.sort')!;
  const group = root.querySelector('.toolbar vyp-ha-menu')!;
  const command = new CustomEvent('ha-menu-select', {detail: {id: 'column-area'}, cancelable: true});
  await expect.element(page.getByRole('checkbox', {name: 'Select missing', exact: true})).toBeDisabled();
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
