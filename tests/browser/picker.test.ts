import axe from 'axe-core';
import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {areaPickerState, entityPickerState, iconPickerState, type PickerState} from '../../packages/core/src/picker-contracts.js';
import {HaPicker, registerPicker} from '../../packages/core/src/components/picker.js';

const iconPath = 'M2 3H22V18H2Z';
const examples = [
  {id: 'sensor.meter', label: 'Medidor', description: 'Consumo histórico', group: 'Cocina', keywords: ['potencia']},
  {id: 'sensor.disabled', label: 'Deshabilitada', group: 'Cocina', disabled: true},
  {id: 'light.cabinet', label: 'Lámpara', description: '<b>Armario</b>', group: 'Despacho', unavailable: true, iconPath},
];
const entity = (options = {}) => entityPickerState({label: 'Entidad', description: 'Configuración de ejemplo', locale: 'es', options: examples, ...options});
const button = (name: string) => page.getByRole('button', {name, exact: true});
const trigger = (name: string) => page.getByRole('button', {name: new RegExp(`^${name} `, 'u')});
const search = (name = 'Buscar') => page.getByRole('combobox', {name, exact: true});
const popup = (name: string) => page.getByRole('dialog', {name, exact: true});
const match = (name: string | RegExp) => page.getByRole('option', {name});

async function mount(state: PickerState, width = 1280, height = 900) {
  await page.viewport(width, height);
  registerPicker();
  const element = document.createElement('vyp-ha-picker');
  element.style.inlineSize = 'min(100%, 400px)';
  element.state = state;
  document.body.append(element);
  await element.updateComplete;
  return element;
}

afterEach(async () => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  await page.viewport(1280, 900);
});

test('requires explicit registration, presents safe values and preserves accepted state after invalid input', async () => {
  const pending = document.createElement('vyp-ha-picker');
  document.body.append(pending);
  expect(customElements.get('vyp-ha-picker')).toBeUndefined();
  expect(registerPicker()).toBe(HaPicker);
  expect(registerPicker()).toBe(HaPicker);
  await pending.updateComplete;
  expect(pending.shadowRoot?.querySelector('button')).toBeNull();
  pending.remove();
  const element = await mount(entity({value: 'light.cabinet'}));
  await expect.element(trigger('Entidad')).toHaveAccessibleName('Entidad Lámpara <b>Armario</b> · No disponible');
  await expect.element(trigger('Entidad')).toHaveAccessibleDescription('Configuración de ejemplo');
  expect(element.shadowRoot!.querySelector('b')).toBeNull();
  expect(element.shadowRoot!.querySelector('.trigger path')?.getAttribute('d')).toBe(iconPath);
  expect(() => {element.state = {...element.state!, value: '../bad'};}).toThrow('invalid_picker');
  expect(element.state?.value).toBe('light.cabinet');
  new HaPicker().focus();
});

test('uses the HA field, search and row sizes in the compact sheet and desktop popup', async () => {
  const element = await mount(areaPickerState({
    label: 'Area',
    options: [{id: 'attic', label: 'Attic'}, {id: 'porch', label: 'Porch', description: 'Ground floor'}],
  }), 360, 800);
  const root = element.shadowRoot!;
  element.style.setProperty('--primary-color', '#009ac7');
  element.style.setProperty('--ha-color-focus', '#989898');
  const field = root.querySelector('.field')!;
  expect(field.getBoundingClientRect().height).toBe(56);
  expect(getComputedStyle(field).borderRadius).toBe('4px 4px 0px 0px');

  await trigger('Area').click();
  const sheet = root.querySelector('dialog')!;
  const surface = sheet.getBoundingClientRect();
  expect([surface.x, surface.y, surface.width, surface.height]).toEqual([0, 48, 360, 752]);
  const box = root.querySelector('.search')!.getBoundingClientRect();
  expect([box.x, box.y, box.width, box.height]).toEqual([16, 64, 328, 40]);
  expect(getComputedStyle(root.querySelector('.search')!).borderBlockStartColor).toBe('rgb(0, 154, 199)');
  expect([...root.querySelectorAll('.option')].map(row => row.getBoundingClientRect().height)).toEqual([48, 64]);
  await button('Close').click();

  await page.viewport(1280, 900);
  element.style.inlineSize = '312px';
  element.style.marginInlineStart = '24px';
  await trigger('Area').click();
  const popup = root.querySelector('.popup')!.getBoundingClientRect();
  const anchor = field.getBoundingClientRect();
  expect([popup.x, popup.y, popup.width]).toEqual([anchor.x, anchor.bottom, 312]);
  await userEvent.fill(search('Search'), 'Porch');
  expect(root.querySelector('.popup')!.getBoundingClientRect().height).toBe(popup.height);
  await button('Clear search').click();
  await expect.element(search('Search')).toHaveValue('');
  await expect.element(match('Attic')).toBeVisible();
  expect(root.activeElement).toBe(root.querySelector('input'));
  await userEvent.keyboard('{Escape}');
  element.state = {...element.state!, labels: {...element.state!.labels, placeholder: 'Area'}};
  await expect.element(button('Area')).toBeVisible();
});

test('matches name, description, alias or ID, skips disabled rows and retains state on veto', async () => {
  const element = await mount(entity({value: 'sensor.meter'}));
  const observed = vi.fn();
  const request = (event: CustomEvent) => {observed(event.detail); event.preventDefault();};
  element.addEventListener('ha-picker-request', request);
  await trigger('Entidad').click();
  await expect.element(popup('Entidad')).toBeVisible();
  expect(element.shadowRoot!.querySelector('.panel')?.matches(':popover-open')).toBe(true);
  expect(element.shadowRoot!.activeElement?.getAttribute('role')).toBe('combobox');
  expect(element.shadowRoot!.querySelector('input')?.getAttribute('aria-activedescendant')).toBe('option-1');
  await userEvent.keyboard('{End}');
  expect(element.shadowRoot!.querySelector('input')?.getAttribute('aria-activedescendant')).toBe('option-3');
  await userEvent.keyboard('{Home}');
  expect(element.shadowRoot!.querySelector('input')?.getAttribute('aria-activedescendant')).toBe('option-1');
  await expect.element(match('Deshabilitada')).toHaveAttribute('aria-disabled', 'true');
  element.shadowRoot!.querySelector<HTMLElement>('[aria-disabled=true]')!.click();
  expect(observed).not.toHaveBeenCalled();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(observed).toHaveBeenLastCalledWith({kind: 'entity', reason: 'select', value: 'light.cabinet'});
  expect(element.state?.value).toBe('sensor.meter');
  await expect.element(popup('Entidad')).toBeVisible();

  await userEvent.fill(search(), 'potencia');
  await expect.element(match(/Medidor/)).toBeVisible();
  await userEvent.fill(search(), 'despacho lampara');
  await expect.element(match(/Lámpara.*No disponible/)).toBeVisible();
  await userEvent.fill(search(), 'not an option');
  await expect.element(page.getByRole('status')).toHaveTextContent('No hay coincidencias');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(observed).toHaveBeenCalledTimes(1);
  await userEvent.fill(search(), 'sensor.meter');
  await userEvent.keyboard('{Enter}');
  await expect.element(popup('Entidad')).not.toBeInTheDocument();
  expect(observed).toHaveBeenCalledTimes(1);
  expect(element.shadowRoot!.activeElement?.className).toBe('trigger');
  element.removeEventListener('ha-picker-request', request);
  element.addEventListener('ha-picker-request', event => {
    expect(event.cancelable && event.composed && event.bubbles).toBe(true);
    element.state = {...element.state!, value: event.detail.value};
  });
  await trigger('Entidad').click();
  await userEvent.fill(search(), 'light.cabinet');
  await match(/Lámpara/).click();
  expect(element.state?.value).toBe('light.cabinet');
  await button('Borrar selección').click();
  expect(element.state?.value).toBeNull();
  expect(element.shadowRoot?.activeElement?.className).toBe('trigger');
});

test('renders missing and empty area data, reuses the query across layout changes and closes safely', async () => {
  const element = await mount(areaPickerState({label: 'Area', value: 'missing', options: []}), 360, 760);
  element.dir = 'rtl';
  const observed = vi.fn();
  element.addEventListener('ha-picker-request', event => observed(event.detail));
  await expect.element(trigger('Area')).toHaveAccessibleName('Area missing Missing from the list');
  await trigger('Area').click();
  const sheet = element.shadowRoot!.querySelector('dialog')!;
  expect(sheet.matches(':modal')).toBe(true);
  await expect.element(page.getByRole('status')).toHaveTextContent('No options available');
  expect((await axe.run(element)).violations.map(({id}) => id)).toEqual([]);
  element.state = areaPickerState({...element.state!, options: [{id: 'porch', label: 'Porch', description: 'Ground floor'}]});
  await userEvent.fill(search('Search'), 'floor');
  await expect.element(match(/Porch/)).toBeVisible();
  expect((await axe.run(element)).violations.map(({id}) => id)).toEqual([]);
  await page.viewport(1280, 800);
  await expect.poll(() => element.shadowRoot?.querySelector('.popup')?.matches(':popover-open')).toBe(true);
  await expect.element(search('Search')).toHaveValue('floor');
  await page.viewport(360, 760);
  await expect.poll(() => element.shadowRoot?.querySelector('dialog')?.matches(':modal')).toBe(true);
  await button('Close').click();
  expect(element.shadowRoot!.activeElement?.className).toBe('trigger');
  expect(observed).not.toHaveBeenCalled();
  await trigger('Area').click();
  await userEvent.keyboard('{Escape}');
  await expect.element(popup('Area')).not.toBeInTheDocument();
  await trigger('Area').click();
  const dialog = element.shadowRoot!.querySelector('dialog')!;
  element.remove();
  expect(dialog.open).toBe(false);
});

test('virtualizes large icon catalogs and keeps the ARIA active row mounted during keyboard scroll', async () => {
  const state = iconPickerState({
    label: 'Icon', required: true,
    options: Array.from({length: 5000}, (_, index) => ({id: `mdi:sample-${index}`, label: `Sample ${index}`, iconPath})),
  });
  const element = await mount(state);
  const requests = vi.fn();
  const fetch = vi.spyOn(window, 'fetch');
  const persist = vi.spyOn(Storage.prototype, 'setItem');
  element.addEventListener('ha-picker-request', event => {requests(event.detail); element.state = {...state, value: event.detail.value};});
  await trigger('Icon').click();
  const root = element.shadowRoot!;
  expect(root.querySelectorAll('[role=option]').length).toBeLessThan(20);
  const list = root.querySelector<HTMLElement>('.list')!;
  list.scrollTop = 5000;
  list.dispatchEvent(new Event('scroll'));
  await element.updateComplete;
  expect(root.querySelector('[aria-posinset="105"]')).not.toBeNull();
  const searchInput = root.querySelector('input')!;
  searchInput.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', cancelable: true}));
  list.dispatchEvent(new Event('scroll'));
  await element.updateComplete;
  expect(list.scrollTop).toBe(0);
  await trigger('Icon').click();
  await trigger('Icon').click();
  await userEvent.keyboard('{ArrowUp}');
  const input = root.querySelector('input')!;
  const target = root.getElementById(input.getAttribute('aria-activedescendant')!)!;
  expect(target.getAttribute('aria-posinset')).toBe('5000');
  expect(target.getAttribute('aria-setsize')).toBe('5000');
  expect(target.querySelector('path')?.getAttribute('d')).toBe(iconPath);
  await userEvent.keyboard('{Enter}');
  expect(requests).toHaveBeenCalledExactlyOnceWith({kind: 'icon', reason: 'select', value: 'mdi:sample-4999'});
  await expect.element(button('Clear selection')).not.toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
  expect(persist).not.toHaveBeenCalled();
});

test('closes anchored panels when focus leaves and keeps the accepted value or composed query intact', async () => {
  const element = await mount(entity({value: 'sensor.meter'}));
  const root = element.shadowRoot!;
  const popover = popup('Entidad');
  const outside = document.createElement('button');
  outside.textContent = 'Outside the picker';
  document.body.append(outside);
  await trigger('Entidad').click();
  const input = root.querySelector('input')!;
  input.value = 'lampara';
  input.dispatchEvent(new InputEvent('input', {isComposing: true}));
  input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', isComposing: true, cancelable: true}));
  expect(root.querySelectorAll('[role=option]')).toHaveLength(3);
  input.dispatchEvent(new CompositionEvent('compositionend'));
  input.dispatchEvent(new InputEvent('input'));
  await expect.element(match(/Lámpara/)).toBeVisible();
  expect(root.querySelectorAll('[role=option]')).toHaveLength(1);
  element.focus();
  await expect.element(popover).toBeVisible();
  input.focus();
  outside.focus();
  await expect.element(popover).not.toBeInTheDocument();
  expect(document.activeElement).toBe(outside);
  await trigger('Entidad').click();
  await userEvent.keyboard('{Escape}');
  await expect.element(popover).not.toBeInTheDocument();
  expect(root.activeElement?.className).toBe('trigger');
  await trigger('Entidad').click();
  const clear = root.querySelector<HTMLButtonElement>('.icon-button')!;
  element.state = {...element.state!, disabled: true};
  clear.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  root.querySelector('.trigger')!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  await expect.element(popover).not.toBeInTheDocument();
  expect(element.state?.value).toBe('sensor.meter');
  await expect.element(trigger('Entidad')).toBeDisabled();
});

test('recognizes all backdrop edges and releases hidden modal surfaces', async () => {
  const element = await mount(entity(), 360, 760);
  const controls = element.shadowRoot!;
  const ready = () => controls.querySelector<HTMLDialogElement>('dialog')!;
  const send = (target: HTMLElement, clientX: number, clientY: number) => {
    target.dispatchEvent(new MouseEvent('click', {bubbles: true, clientX, clientY}));
  };
  await trigger('Entidad').click();
  const {left, top, right, bottom} = ready().getBoundingClientRect();
  const x = (left + right) / 2, y = (top + bottom) / 2;
  send(ready().querySelector<HTMLElement>('.search')!, x, y);
  send(ready(), x, y);
  expect(ready().open).toBe(true);
  for (const [clientX, clientY] of [[left - 1, y], [right + 1, y], [x, top - 1], [x, bottom + 1]]) {
    send(ready(), clientX, clientY);
    await expect.element(popup('Entidad')).not.toBeInTheDocument();
    await trigger('Entidad').click();
  }
  const closed = ready();
  element.hidden = true;
  await expect.poll(() => closed.open).toBe(false);
  const nativeTrigger = controls.querySelector<HTMLButtonElement>('.trigger')!;
  nativeTrigger.click();
  await element.updateComplete;
  expect(ready()).toBeNull();
});
