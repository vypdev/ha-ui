import {registerDataTable, type DataTableEvent} from '../../packages/core/src/components/data-table.js';
import {dataTableState, type DataTableIntent, type DataTableState} from '../../packages/core/src/data-table-contracts.js';
import {afterEach, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';
import {registerAppShell, type ShellRequestEvent} from '../../packages/core/src/components/shell.js';
import {shellState, type ShellIntent, type ShellState} from '../../packages/core/src/shell-contracts.js';
import {registerToast, type ToastRequestEvent} from '../../packages/core/src/components/toast.js';
import {toastState, type ToastIntent, type ToastState} from '../../packages/core/src/toast-contracts.js';
import {registerSearchFilters, type SearchFilterEvent} from '../../packages/core/src/components/search-filters.js';
import {searchFiltersState, type SearchFilterIntent, type SearchFiltersState} from '../../packages/core/src/search-filters-contracts.js';
import {registerPicker, type AreaPickerAddEvent, type PickerEvent} from '../../packages/core/src/components/picker.js';
import {areaPickerState, type PickerIntent, type PickerState} from '../../packages/core/src/picker-contracts.js';

export const initialShell = shellState({title: 'Preferences', context: 'standalone'});
export interface ShellOptions {
  state: ShellState;
  project: boolean;
  onRequest?: (event: ShellRequestEvent) => void;
  onIntent?: (intent: ShellIntent) => void;
}
type Mount = {update(patch: Partial<ShellOptions>): Promise<void>; unmount(): Promise<void>};

export interface ToastOptions {
  state: ToastState;
  onRequest?: (event: ToastRequestEvent) => void;
  onIntent?: (intent: ToastIntent) => void;
}
type ToastMount = {update(patch: Partial<ToastOptions>): Promise<void>; unmount(): Promise<void>};
export const initialToast = toastState({message:'Resume the update.',placement:'inline',open:true,actionLabel:'Retry update'});

export function toastAdapterCases(mount: (target:HTMLElement, options:ToastOptions)=>Promise<ToastMount>) {
  test('validates notification requests, respects veto and unsubscribes on teardown',async()=>{
    registerToast();
    const target=document.createElement('div');document.body.append(target);
    const observed=vi.fn(),accepted=vi.fn();
    const app=await mount(target,{state:initialToast});
    const host=target.querySelector('vyp-ha-toast')!;
    const action=page.getByRole('button',{name:'Retry update'});
    try {
      await action.click();
      await app.update({onRequest:event=>{observed(event.detail);event.preventDefault();},onIntent:accepted});
      const nested=document.createElement('span');
      host.append(nested);
      nested.dispatchEvent(new CustomEvent('ha-toast-request',{detail:{reason:'action'},bubbles:true,composed:true}));
      await action.click();
      expect(observed).toHaveBeenCalledExactlyOnceWith({reason:'action'});
      expect(accepted).not.toHaveBeenCalled();
      await app.update({onRequest:event=>observed(event.detail),state:toastState({
        ...initialToast, message:'Update paused.', supportingText:'Try again when connected.',
      })});
      await action.click();
      expect(accepted).toHaveBeenCalledExactlyOnceWith({reason:'action'});
      expect(host.shadowRoot!.querySelector('[part=supporting-text]')?.textContent).toBe('Try again when connected.');
      await expect.element(page.getByRole('status')).toHaveTextContent('Update paused. Try again when connected.');
    } finally {await app.unmount();}
    host.dispatchEvent(new CustomEvent('ha-toast-request',{detail:{reason:'action'},cancelable:true}));
    expect(observed).toHaveBeenCalledTimes(2);
    expect(accepted).toHaveBeenCalledTimes(1);
  });
}

export function shellAdapterCases(mount: (target: HTMLElement, options: ShellOptions) => Promise<Mount>) {
  afterEach(() => document.body.replaceChildren());
  test('projects shell landmarks, validates requests and honors veto and teardown', async () => {
    registerAppShell();
    const target = document.createElement('div');
    target.style.width = '320px';
    document.body.append(target);
    const requested = vi.fn(), accepted = vi.fn();
    const app = await mount(target, {state: initialShell, project: false});
    try {
      const trigger = page.getByRole('button', {name: 'Open navigation'});
      await trigger.click();
      await app.update({project: true, onRequest: event => {requested(event.detail); event.preventDefault();}, onIntent: accepted});
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeVisible();
      await trigger.click();
      expect(requested).toHaveBeenLastCalledWith({open: true, reason: 'toggle'});
      expect(accepted).not.toHaveBeenCalled();
      const host = target.querySelector('vyp-ha-app-shell')!;
      host.querySelector('span')!.dispatchEvent(new CustomEvent('ha-shell-request', {bubbles: true, detail: {open: true, reason: 'toggle'}}));
      expect(requested).toHaveBeenCalledTimes(1);

      await app.update({onRequest: event => requested(event.detail)});
      await trigger.click();
      expect(accepted).toHaveBeenCalledWith({open: true, reason: 'toggle'});
      await app.update({state: shellState({...initialShell, drawerOpen: true})});
      await expect.element(page.getByRole('link', {name: 'Overview'})).toBeVisible();
      await page.getByRole('button', {name: 'Close navigation'}).click();
      expect(accepted).toHaveBeenLastCalledWith({open: false, reason: 'dismiss'});
      await app.update({state: shellState({title: 'Ajustes', context: 'embedded', subpageNavigation: true,
        compactToolbar: true, compactToolbarLeading: true})});
      await expect.element(page.getByRole('heading', {name: 'Ajustes'})).toBeVisible();
      await expect.element(page.getByText('Before', {exact: true})).toBeVisible();
      await expect.element(page.getByRole('link', {name: 'Registry'})).toBeVisible();
      expect(host.shadowRoot!.querySelector('slot[name=section-navigation]')?.parentElement?.className).toBe('bottom-navigation');
      expect(host.shadowRoot!.querySelector('dialog')).toBeNull();
      await app.update({state: shellState({...initialShell, title: 'Detalle del dispositivo', headerLayout: 'detail'})});
      await expect.element(page.getByRole('heading', {name: 'Detalle del dispositivo'})).toBeVisible();
      await expect.element(page.getByRole('button', {name: 'Save'})).toBeVisible();
      expect(host.state?.headerLayout).toBe('detail');
      expect(host.shadowRoot!.querySelector('dialog, [part=drawer-trigger]')).toBeNull();
      target.style.width = '1024px';
      await app.update({state: shellState({...initialShell, sidebarTitle: 'Registry', sidebarCollapsed: true})});
      await expect.element(page.getByRole('button', {name: 'Toggle density'})).toBeVisible();
      await expect.element(page.getByRole('link', {name: 'Help', exact: true})).toBeVisible();
      expect(host.shadowRoot!.querySelector('[part=sidebar]')!.getBoundingClientRect().width).toBe(56);
    } finally {await app.unmount();}
    expect(target.querySelector('vyp-ha-app-shell')).toBeNull();
  });
}

export interface DataTableOptions {
  state: DataTableState;
  projectSearchAction?: boolean;
  onRequest?: (event: DataTableEvent) => void;
  onIntent?: (intent: DataTableIntent) => void;
  onSearchRequest?: (event: SearchFilterEvent) => void;
  onSearchIntent?: (intent: SearchFilterIntent) => void;
}
type DataTableMount = {update(patch: Partial<DataTableOptions>): Promise<void>; unmount(): Promise<void>};
export const initialDataTable = dataTableState({label: 'Devices', columns: [{id: 'entity', label: 'Entity', sortable: true}],
  rows: [{id: 'light', cells: {entity: 'Lamp'}, openable: true}]});

export function dataTableAdapterCases(mount: (target: HTMLElement, options: DataTableOptions) => Promise<DataTableMount>) {
  test('maps table state and intents while respecting veto and unmount', async () => {
    registerDataTable();
    const target = document.createElement('div');
    document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn();
    const app = await mount(target, {state: initialDataTable});
    const host = target.querySelector('vyp-ha-data-table')!;
    const action = page.getByRole('button', {name: 'Lamp', exact: true});
    const detail = {kind: 'open-row', rowId: 'light'};
    try {
      await action.click();
      await app.update({onRequest: event => {observed(event.detail); event.preventDefault();}, onIntent: accepted});
      const nested = document.createElement('span');
      host.append(nested);
      nested.dispatchEvent(new CustomEvent('ha-data-table-request', {detail, bubbles: true, composed: true}));
      await action.click();
      expect(observed).toHaveBeenCalledExactlyOnceWith(detail);
      expect(accepted).not.toHaveBeenCalled();
      await app.update({onRequest: event => observed(event.detail), state: dataTableState({...initialDataTable, label: 'Household devices'})});
      await action.click();
      expect(accepted).toHaveBeenCalledExactlyOnceWith(detail);
      await expect.element(page.getByRole('table', {name: 'Household devices'})).toBeVisible();
    } finally {await app.unmount();}
    host.dispatchEvent(new CustomEvent('ha-data-table-request', {detail, cancelable: true}));
    expect(observed).toHaveBeenCalledTimes(2);
    expect(accepted).toHaveBeenCalledTimes(1);
  });
  test('maps integrated search requests separately and preserves veto and unmount', async () => {
    registerDataTable();
    const target = document.createElement('div');
    document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn(), rowAction = vi.fn();
    const search = searchFiltersState({label: 'Devices', searchLabel: 'Search devices'});
    const state = dataTableState({...initialDataTable, search});
    const app = await mount(target, {state, onIntent: rowAction});
    const host = target.querySelector('vyp-ha-data-table')!;
    const field = page.getByRole('searchbox', {name: 'Search devices'});
    const query = {kind: 'query', value: 'Lamp', reason: 'input'};
    try {
      await field.fill('Door');
      await app.update({onSearchRequest: event => {observed(event.detail); event.preventDefault();}, onSearchIntent: accepted});
      const nested = document.createElement('span');
      host.append(nested);
      nested.dispatchEvent(new CustomEvent('ha-search-filters-request', {detail: query, bubbles: true, composed: true}));
      await field.fill('Lamp');
      expect(observed).toHaveBeenCalledExactlyOnceWith(query);
      expect(accepted).not.toHaveBeenCalled();
      await expect.element(field).toHaveValue('');
      await app.update({onSearchRequest: event => observed(event.detail)});
      await field.fill('Lamp');
      expect(accepted).toHaveBeenCalledExactlyOnceWith(query);
      expect(rowAction).not.toHaveBeenCalled();
      await app.update({state: dataTableState({...state, search: {...search, query: 'Lamp'}})});
      await expect.element(field).toHaveValue('Lamp');
      target.style.width = '360px';
      const compactAction = page.getByRole('button', {name: 'More', exact: true});
      await expect.element(compactAction).not.toBeInTheDocument();
      await app.update({projectSearchAction: true});
      await expect.element(compactAction).toBeVisible();
      target.style.width = '960px';
      await expect.element(compactAction).not.toBeInTheDocument();
    } finally {await app.unmount();}
    host.dispatchEvent(new CustomEvent('ha-search-filters-request', {detail: query, cancelable: true}));
    expect(observed).toHaveBeenCalledTimes(2);
    expect(accepted).toHaveBeenCalledTimes(1);
  });
}

export interface SearchFiltersOptions {
  state: SearchFiltersState;
  project: boolean;
  onRequest?: (event: SearchFilterEvent) => void;
  onIntent?: (intent: SearchFilterIntent) => void;
}

export const initialSearchFilters = searchFiltersState({
  label: 'Devices', searchLabel: 'Search devices', actions: [{id: 'add', label: 'Add device'}],
});

export function searchFiltersAdapterCases(mount: (target: HTMLElement, options: SearchFiltersOptions) => Promise<{
  update(patch: Partial<SearchFiltersOptions>): Promise<void>;
  unmount(): Promise<void>;
}>) {
  test('projects search results and actions and ignores vetoed or nested requests', async () => {
    registerSearchFilters();
    const target = document.createElement('div');
    document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn();
    const app = await mount(target, {state: initialSearchFilters, project: false});
    const host = target.querySelector('vyp-ha-search-filters')!;
    const action = page.getByRole('button', {name: 'Add device', exact: true});
    const detail = {kind: 'action', actionId: 'add'};
    try {
      await action.click();
      await app.update({project: true, onRequest: event => {observed(event.detail); event.preventDefault();}, onIntent: accepted});
      await expect.element(page.getByText('Projected device', {exact: true})).toBeVisible();
      await expect.element(page.getByRole('button', {name: 'More'})).toBeVisible();
      host.querySelector('p')!.dispatchEvent(new CustomEvent('ha-search-filters-request', {detail, bubbles: true, composed: true}));
      await action.click();
      expect(observed).toHaveBeenCalledExactlyOnceWith(detail);
      expect(accepted).not.toHaveBeenCalled();
      await app.update({onRequest: event => observed(event.detail), state: searchFiltersState({...initialSearchFilters, locale: 'es', query: 'Luz'})});
      await expect.element(page.getByRole('searchbox')).toHaveValue('Luz');
      await action.click();
      expect(accepted).toHaveBeenCalledExactlyOnceWith(detail);
    } finally {await app.unmount();}
    host.dispatchEvent(new CustomEvent('ha-search-filters-request', {detail, cancelable: true}));
    expect(observed).toHaveBeenCalledTimes(2);
    expect(accepted).toHaveBeenCalledTimes(1);
  });
}

export interface PickerOptions {
  state: PickerState;
  onRequest?: (event: PickerEvent) => void;
  onIntent?: (intent: PickerIntent) => void;
  onAddAreaRequest?: (event: AreaPickerAddEvent) => void;
}

export const initialPicker = areaPickerState({label: 'Area for this device', value: 'study', options: [{id: 'study', label: 'Study'}]});

export function pickerAdapterCases(mount: (target: HTMLElement, options: PickerOptions) => Promise<{
  update(patch: Partial<PickerOptions>): Promise<void>;
  unmount(): Promise<void>;
}>) {
  test('applies accepted picker values and honors synchronous veto and teardown', async () => {
    registerPicker();
    const target = document.createElement('div');
    document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn(), addArea = vi.fn();
    const state = areaPickerState({...initialPicker, allowAddArea: true});
    const app = await mount(target, {state});
    const host = target.querySelector('vyp-ha-picker')!;
    const clear = page.getByRole('button', {name: 'Clear selection', exact: true});
    const detail = {kind: 'area', reason: 'clear', value: null};
    const addDetail = {suggestedName: 'Annex'};
    const addRequest = () => new CustomEvent('ha-area-picker-add-request', {detail: addDetail, cancelable: true, bubbles: true, composed: true});
    try {
      await clear.click();
      host.dispatchEvent(addRequest());
      await app.update({onRequest: event => {observed(event.detail); event.preventDefault();}, onIntent: accepted,
        onAddAreaRequest: event => {addArea(event.detail); event.preventDefault();}});
      const nested = document.createElement('span');
      host.append(nested);
      nested.dispatchEvent(new CustomEvent('ha-picker-request', {detail, bubbles: true, composed: true}));
      nested.dispatchEvent(addRequest());
      await clear.click();
      expect(observed).toHaveBeenCalledExactlyOnceWith(detail);
      expect(accepted).not.toHaveBeenCalled();
      await app.update({onRequest: event => observed(event.detail)});
      await clear.click();
      expect(accepted).toHaveBeenCalledExactlyOnceWith(detail);
      const request = addRequest();
      expect(host.dispatchEvent(request)).toBe(false);
      expect(addArea).toHaveBeenCalledExactlyOnceWith(addDetail);
      await app.update({state: areaPickerState({...initialPicker, value: null})});
      await expect.element(clear).not.toBeInTheDocument();
    } finally {await app.unmount();}
    host.dispatchEvent(new CustomEvent('ha-picker-request', {detail, cancelable: true}));
    expect(host.dispatchEvent(addRequest())).toBe(true);
    expect(observed).toHaveBeenCalledTimes(2);
    expect(accepted).toHaveBeenCalledTimes(1);
    expect(addArea).toHaveBeenCalledTimes(1);
  });
}
