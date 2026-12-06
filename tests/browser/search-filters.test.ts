import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {searchFiltersState, type SearchFilterIntent} from '../../packages/core/src/search-filters-contracts.js';
import {HaSearchFilters, registerSearchFilters} from '../../packages/core/src/components/search-filters.js';

const config = {
  label: 'Devices', searchLabel: 'Search devices',
  groups: [
    {id: 'area', label: 'Area', options: [{id: 'hall', label: 'Hall'}, {id: 'office', label: '<b>Office</b>'}, {id: 'unknown', label: 'Unavailable', disabled: true}]},
    {id: 'device', label: 'Device type', mode: 'single', selected: ['light'], options: [{id: 'light', label: 'Light'}, {id: 'switch', label: 'Switch'}]},
  ],
  actions: [{id: 'new', label: 'Add device'}, {id: 'export', label: 'Export', disabled: true}],
  results: {phase: 'ready', count: 1260},
};

async function mount(state = {}, width = 900) {
  registerSearchFilters();
  const element = document.createElement('vyp-ha-search-filters');
  element.style.width = `${width}px`;
  element.state = searchFiltersState({...config, ...state});
  const result = document.createElement('button');
  result.textContent = 'Open lamp';
  element.append(result);
  const command = document.createElement('button');
  command.slot = 'actions';
  command.textContent = 'Custom action';
  element.append(command);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

function accept(element: HaSearchFilters, intent: SearchFilterIntent): void {
  const state = element.state!;
  if (intent.kind === 'query') element.state = {...state, query: intent.value};
  if (intent.kind === 'filter-pane') element.state = {...state, filtersOpen: intent.open};
  if (intent.kind === 'filter') {
    element.state = {...state, groups: state.groups.map(group => group.id === intent.groupId ? {...group, selected: intent.selected} : group)};
  }
  if (intent.kind === 'clear-filters') element.state = {...state, groups: state.groups.map(group => ({...group, selected: []}))};
}

function listen(element: HaSearchFilters, veto: (intent: SearchFilterIntent) => boolean = () => false) {
  const log = vi.fn<(intent: SearchFilterIntent) => void>();
  element.addEventListener('ha-search-filters-request', event => {
    expect(event.cancelable && event.composed && event.bubbles).toBe(true);
    log(event.detail);
    if (veto(event.detail)) event.preventDefault();
    if (!event.defaultPrevented) accept(element, event.detail);
  });
  return log;
}

const button = (name: string) => page.getByRole('button', {name, exact: true});
const search = () => page.getByRole('searchbox', {name: 'Search devices'});
const click = (name: string) => userEvent.click(button(name));
const text = (value: string) => page.getByText(value, {exact: true});

afterEach(() => {document.body.replaceChildren();});

test('requires explicit registration and preserves accepted state after malformed updates', async () => {
  const pending = document.createElement('vyp-ha-search-filters');
  document.body.append(pending);
  expect(customElements.get(pending.localName)).toBeUndefined();
  expect(registerSearchFilters()).toBe(HaSearchFilters);
  expect(registerSearchFilters()).toBe(HaSearchFilters);
  await pending.updateComplete;
  expect(pending.shadowRoot?.querySelector('[role=group]')).toBeNull();
  pending.remove();

  const element = await mount();
  expect(() => { element.state = {...element.state!, query: '\ud800'}; }).toThrow('invalid_search_filters');
  expect(element.state?.query).toBe('');
  await expect.element(text('1,260 results')).toBeVisible();
  await expect.element(button('Open lamp')).toBeVisible();
  await expect.element(button('Custom action')).toBeVisible();
  await expect.element(button('Export')).toBeDisabled();
});

test('composes exact search text, suppresses IME drafts and restores query after a veto', async () => {
  const element = await mount();
  const log = listen(element, intent => intent.kind === 'query' && intent.value.includes('!'));
  await userEvent.fill(search(), '  Lamp ');
  expect(element.state?.query).toBe('  Lamp ');
  await userEvent.fill(search(), '!');
  await expect.element(search()).toHaveValue('  Lamp ');
  const input = element.shadowRoot!.querySelector('input')!;
  input.dispatchEvent(new CompositionEvent('compositionstart'));
  input.value = '灯';
  input.dispatchEvent(new InputEvent('input', {isComposing: true}));
  input.dispatchEvent(new InputEvent('input'));
  input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', isComposing: true, cancelable: true}));
  input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', cancelable: true}));
  const composingRequests = log.mock.calls.length;
  element.state = {...element.state!, results: {phase: 'loading', message: 'Fetching devices'}};
  await element.updateComplete;
  expect(input.value).toBe('灯');
  expect(log).toHaveBeenCalledTimes(composingRequests);
  input.dispatchEvent(new CompositionEvent('compositionend'));
  input.dispatchEvent(new InputEvent('input'));
  expect(log).toHaveBeenCalledTimes(composingRequests + 1);
  expect(element.state?.query).toBe('灯');
  input.value = '🧑'.repeat(257);
  input.dispatchEvent(new InputEvent('input'));
  expect(input.value).toBe('灯');
  await click('Clear search');
  expect(log).toHaveBeenLastCalledWith({kind: 'query', value: '', reason: 'clear'});
  expect(element.shadowRoot?.activeElement).toBe(element.shadowRoot?.querySelector('input[type=search]'));
  await expect.element(search()).toHaveValue('');
  await userEvent.keyboard('{Escape}');
  expect(log).toHaveBeenCalledTimes(composingRequests + 2);
  await userEvent.fill(search(), 'Focus');
  await userEvent.keyboard('{Escape}');
  expect(element.state?.query).toBe('');
});

test('preserves the caret when the framework accepts an edit after the event', async () => {
  const element = await mount({query: 'Lamp'});
  const input = element.shadowRoot!.querySelector('input[type=search]') as HTMLInputElement;
  const edits: SearchFilterIntent[] = [];
  element.addEventListener('ha-search-filters-request', event => {edits.push(event.detail);});
  element.focus({preventScroll: true});
  expect(element.shadowRoot?.activeElement).toBe(input);
  input.value = 'Laamp';
  input.setSelectionRange(3, 3);
  input.dispatchEvent(new InputEvent('input'));
  expect(input.value).toBe('Lamp');
  element.state = {...element.state!, results: {phase: 'loading', message: 'Updating'}};
  await element.updateComplete;
  accept(element, edits[0]);
  await element.updateComplete;
  expect(input.value).toBe('Laamp');
  expect(input.selectionStart).toBe(3);
  expect(input.selectionEnd).toBe(3);
});

test('updates visible search guidance while preserving the name, focus and caret', async () => {
  const element = await mount({query: 'Lamp'});
  const log = listen(element);
  const input = element.shadowRoot!.querySelector<HTMLInputElement>('input[type=search]')!;
  await expect.element(search()).toHaveAttribute('placeholder', 'Search devices');
  input.focus();
  input.setSelectionRange(1, 3);
  element.state = {...element.state!, placeholder: 'Search 2 devices'};
  await expect.element(search()).toHaveAttribute('placeholder', 'Search 2 devices');
  expect(element.shadowRoot?.activeElement).toBe(input);
  expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(['Lamp', 1, 3]);
  element.state = {...element.state!, placeholder: ''};
  await expect.element(search()).toHaveAttribute('placeholder', '');
  expect(log).not.toHaveBeenCalled();
});

test('docks filters, preserves controlled checkbox and radio states, and restores focus', async () => {
  const element = await mount();
  let veto = true;
  const log = listen(element, intent => veto && intent.kind === 'filter');
  await click('Filters (1)');
  await expect.element(page.getByRole('complementary', {name: 'Filters'})).toBeVisible();
  const hall = page.getByRole('checkbox', {name: 'Hall'});
  const light = page.getByRole('radio', {name: 'Light'});
  const outlet = page.getByRole('radio', {name: 'Switch'});
  await expect.element(page.getByRole('checkbox', {name: 'Unavailable'})).toBeDisabled();
  await expect.element(page.getByRole('checkbox', {name: '<b>Office</b>'})).toBeVisible();
  await userEvent.click(outlet);
  await expect.element(light).toBeChecked();
  await expect.element(outlet).not.toBeChecked();
  await userEvent.click(hall);
  await expect.element(hall).not.toBeChecked();
  veto = false;
  await userEvent.click(hall);
  await expect.element(hall).toBeChecked();
  await userEvent.click(outlet);
  expect(log).toHaveBeenLastCalledWith({kind: 'filter', groupId: 'device', selected: ['switch']});
  await expect.element(outlet).toBeChecked();
  await click('Clear filters');
  await expect.poll(() => element.shadowRoot?.activeElement?.textContent?.trim()).toBe('Close');
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => element.shadowRoot?.activeElement?.className).toBe('toggle');
});

test('uses a compact modal, respects veto, adapts while open and closes on hide or detach', async () => {
  const element = await mount({locale: 'es-ES'}, 360);
  element.dir = 'rtl';
  let veto = true;
  listen(element, intent => veto && intent.kind === 'filter-pane' && !intent.open);
  const dialog = page.getByRole('dialog', {name: 'Filtros'});
  await click('Filtros (1)');
  await expect.element(dialog).toBeVisible();
  await expect.poll(() => element.shadowRoot?.activeElement?.hasAttribute('data-dismiss')).toBe(true);
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog).toBeVisible();
  veto = false;
  await userEvent.keyboard('{Escape}');
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.poll(() => element.shadowRoot?.activeElement?.className).toBe('toggle');
  await click('Filtros (1)');
  element.style.width = '900px';
  await expect.element(page.getByRole('complementary', {name: 'Filtros'})).toBeVisible();
  await expect.poll(() => element.shadowRoot?.activeElement?.textContent?.trim()).toBe('Cerrar');
  expect(element.state?.filtersOpen).toBe(true);
  element.style.width = '360px';
  await expect.element(dialog).toBeVisible();
  element.hidden = true;
  await expect.poll(() => element.shadowRoot?.querySelector('dialog')?.open).toBe(false);
  element.hidden = false;
  await expect.element(dialog).toBeVisible();
  const modal = element.shadowRoot!.querySelector('dialog')!;
  element.remove();
  expect(modal.open).toBe(false);
});

test('presents busy, empty, ready and recovery states without invoking actions on its own', async () => {
  const element = await mount({results: {phase: 'loading', message: 'Loading devices'}});
  const log = listen(element);
  expect(element.shadowRoot?.querySelector('.results')?.getAttribute('aria-busy')).toBe('true');
  await expect.element(text('Loading devices')).toBeVisible();
  const projection = element.shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])')!;
  const [device] = projection.assignedElements();
  expect(device?.textContent).toBe('Open lamp');
  expect(projection.parentElement?.hidden).toBe(true);
  await expect.element(button('Open lamp')).not.toBeInTheDocument();
  element.state = {...element.state!, results: {phase: 'empty', message: 'No matches'}};
  await expect.element(text('No matches')).toBeVisible();
  element.state = {...element.state!, results: {phase: 'error', message: 'Request failed', retryLabel: 'Retry'}};
  await click('Retry');
  expect(log).toHaveBeenLastCalledWith({kind: 'retry'});
  element.state = {...element.state!, results: {phase: 'ready', count: 1}};
  await expect.element(text('1 result')).toBeVisible();
  expect(element.shadowRoot?.activeElement).toBe(element.shadowRoot?.querySelector('input[type=search]'));
  await expect.element(button('Open lamp')).toBeVisible();
  expect(projection.assignedElements()[0]).toBe(device);
  expect(projection.parentElement?.hidden).toBe(false);
  await click('Add device');
  expect(log).toHaveBeenLastCalledWith({kind: 'action', actionId: 'new'});
  element.state = {...element.state!, disabled: true, groups: [], results: {phase: 'ready', count: null}};
  await expect.element(search()).toBeDisabled();
  await expect.element(button('Add device')).toBeDisabled();
  await expect.element(button('Filters')).not.toBeInTheDocument();
  const input = element.shadowRoot!.querySelector('input[type=search]') as HTMLInputElement;
  const total = log.mock.calls.length;
  input.value = 'Synthetic edit';
  input.dispatchEvent(new InputEvent('input'));
  expect(log).toHaveBeenCalledTimes(total);
  expect(input.value).toBe('');
});

test('dismisses the compact panel only on a backdrop hit and handles immediate state replacement', async () => {
  const element = await mount({filtersOpen: true, results: {phase: 'loading', message: 'Preparing results'}}, 360);
  const log = listen(element, intent => intent.kind === 'filter-pane');
  const root = element.shadowRoot!;
  const dialog = root.querySelector('dialog')!;
  element.state = {...element.state!, results: {phase: 'loading', message: 'Updating results'}};
  await element.updateComplete;
  expect(dialog.open).toBe(true);
  const bounds = dialog.getBoundingClientRect();
  const middleX = bounds.left + bounds.width / 2, middleY = bounds.top + bounds.height / 2;
  const surfaceClick = (target: HTMLElement, clientX: number, clientY: number) => {
    target.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX, clientY}));
  };
  surfaceClick(dialog.querySelector('h2')!, middleX, middleY);
  surfaceClick(dialog, middleX, middleY);
  expect(log).not.toHaveBeenCalled();
  surfaceClick(dialog, middleX, bounds.top - 1);
  surfaceClick(dialog, middleX, bounds.bottom + 1);
  surfaceClick(dialog, bounds.left - 1, middleY);
  surfaceClick(dialog, bounds.right + 1, middleY);
  expect(log.mock.calls).toEqual(Array(4).fill([{kind: 'filter-pane', open: false}]));
  await expect.element(button('Show results')).toBeVisible();
  await click('Show results');
  expect(dialog.open).toBe(true);

  const hall = dialog.querySelector<HTMLInputElement>('input[value=hall]')!;
  hall.dispatchEvent(new Event('change', {bubbles: true}));
  expect(log).toHaveBeenCalledTimes(5);
  element.addEventListener('ha-search-filters-request', event => {
    if (event.detail.kind === 'filter') element.state = {...element.state!, groups: []};
  });
  hall.checked = true;
  hall.dispatchEvent(new Event('change', {bubbles: true}));
  hall.dispatchEvent(new Event('change', {bubbles: true}));
  await element.updateComplete;
  expect(hall.checked).toBe(false);
  expect(root.activeElement).toBe(root.querySelector('input[type=search]'));
  element.state = {...element.state!, query: 'Detached'};
  element.remove();
  await element.updateComplete;
});
