import axe from 'axe-core';
import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {headingState, stateDisplayState, tileState} from '../../packages/core/src/dashboard-contracts.js';
import {HaHeading, HaStateDisplay, HaTile, registerHeading, registerStateDisplay, registerTile} from '../../packages/core/src/components/dashboard.js';

const iconPath = 'M3 3H21V18H3Z';
const display = stateDisplayState({locale: 'es', state: {kind: 'number', value: 21.5, unit: '°C', precision: 1}});
const tile = tileState({id: 'temperature', label: 'Temperature', display, iconPath});
const button = (name: string | RegExp) => page.getByRole('button', {name, exact: true});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

test('requires explicit registration, reuses the canonical definitions and mounts empty hosts', async () => {
  const elements = ['vyp-ha-tile', 'vyp-ha-heading', 'vyp-ha-state-display'].map(tag => {
    expect(customElements.get(tag)).toBeUndefined();
    return document.createElement(tag);
  });
  document.body.append(...elements);
  expect(registerTile()).toBe(HaTile);
  expect(registerHeading()).toBe(HaHeading);
  expect(registerStateDisplay()).toBe(HaStateDisplay);
  expect(registerTile()).toBe(HaTile);
  expect(registerHeading()).toBe(HaHeading);
  expect(registerStateDisplay()).toBe(HaStateDisplay);
  for (const element of elements as [HaTile, HaHeading, HaStateDisplay]) {
    await element.updateComplete;
    expect(element.shadowRoot?.childElementCount).toBe(0);
  }
});

test('follows horizontal tile geometry, paints availability and keeps accepted state stable', async () => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  element.style.inlineSize = 'min(296px, 100%)';
  element.style.setProperty('--ha-card-box-shadow', 'none');
  element.state = tile;
  document.body.append(element);
  await element.updateComplete;
  const root = element.shadowRoot!;
  const surface = root.querySelector('article')!;
  expect(surface.getBoundingClientRect().height).toBe(56);
  expect(root.querySelector('.icon-shape')?.getBoundingClientRect().width).toBe(36);
  expect(root.querySelector('.icon-shape')!.getBoundingClientRect().left - surface.getBoundingClientRect().left).toBe(10);
  expect(root.querySelector('.icon-shape svg')?.getBoundingClientRect().width).toBe(24);
  expect(root.querySelector('path')?.getAttribute('d')).toBe(iconPath);
  expect(root.querySelector('bdi')?.textContent).toBe('21,5 °C');
  expect(root.querySelector('bdi')?.lang).toBe('es');
  expect(root.querySelector('button')).toBeNull();
  expect(() => {element.state = {...tile, iconPath: '<svg onload='};}).toThrow('invalid_dashboard_presentation');
  expect(element.state).toEqual(tile);

  element.state = tileState({...tile, active: true, selected: true, layout: 'vertical', iconPath: null,
    display: {locale: 'es', state: {kind: 'unavailable'}}});
  await element.updateComplete;
  expect(surface.hasAttribute('data-selected')).toBe(true);
  expect(getComputedStyle(surface, '::after').boxShadow).toContain('inset');
  expect(surface.hasAttribute('data-active')).toBe(false);
  expect(surface.hasAttribute('data-unavailable')).toBe(true);
  expect(surface.hasAttribute('data-vertical')).toBe(true);
  expect(root.querySelector('bdi')?.textContent).toBe('No disponible');
  expect(root.querySelector('svg')).toBeNull();
});

test('dispatches separate cancelable actions and keeps inline and stacked features independent', async () => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  element.style.width = '350px';
  element.state = tileState({...tile, active: true, selected: false, actionable: true, iconLabel: 'Adjust temperature'});
  const form = document.createElement('form');
  const first = document.createElement('button'), second = document.createElement('button');
  first.type = 'button';
  first.textContent = 'Decrease';
  second.type = 'button';
  second.textContent = 'Increase';
  second.slot = 'inline-features';
  element.append(first, second);
  form.append(element);
  document.body.append(form);
  await element.updateComplete;
  const root = element.shadowRoot!;
  const requests = vi.fn(), features = vi.fn(), submits = vi.fn();
  const fetch = vi.spyOn(window, 'fetch'), persist = vi.spyOn(Storage.prototype, 'setItem');
  form.addEventListener('submit', event => {event.preventDefault(); submits();});
  element.addEventListener('ha-tile-request', event => {
    expect(event.cancelable && event.composed && event.bubbles).toBe(true);
    expect(Object.isFrozen(event.detail)).toBe(true);
    requests(event.detail);
    event.preventDefault();
  });
  first.onclick = features;
  second.onclick = features;
  expect(root.querySelector('article')?.hasAttribute('data-active')).toBe(true);
  await expect.element(button(/^Temperature 21,5/u)).toHaveAttribute('aria-pressed', 'false');
  await expect.element(button(/^Temperature 21,5/u)).toBeVisible();
  root.querySelector<HTMLButtonElement>('.body')!.focus();
  await userEvent.keyboard('{Enter}');
  expect(requests).toHaveBeenLastCalledWith({kind: 'tile', id: 'temperature'});
  await button('Adjust temperature').click();
  expect(requests).toHaveBeenLastCalledWith({kind: 'tile-icon', id: 'temperature'});
  await button('Increase').click();
  await button('Decrease').click();
  expect(features).toHaveBeenCalledTimes(2);
  expect(requests).toHaveBeenCalledTimes(2);
  expect(submits).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(persist).not.toHaveBeenCalled();
  expect(element.state?.selected).toBe(false);

  const main = root.querySelector<HTMLButtonElement>('.body')!;
  const icon = root.querySelector<HTMLButtonElement>('button.icon-wrapper')!;
  element.state = {...element.state!, actionable: false, iconLabel: ''};
  main.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  icon.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  expect(requests).toHaveBeenCalledTimes(2);
  element.state = {...element.state!, disabled: true, actionable: true, iconLabel: 'Adjust temperature', selected: null};
  await element.updateComplete;
  await expect.element(button(/^Temperature /u)).toBeDisabled();
  expect(root.querySelector('.body')?.hasAttribute('aria-pressed')).toBe(false);
  root.querySelector('.body')!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  expect(requests).toHaveBeenCalledTimes(2);
});

test('renders intrinsic heading levels and independent projected badges with a keyboard action', async () => {
  registerHeading();
  const host = document.createElement('vyp-ha-heading');
  host.style.width = '296px';
  host.dir = 'rtl';
  const label = 'Climate <b>controls</b>';
  host.state = headingState({id: 'climate', label, iconPath});
  const badge = document.createElement('button');
  badge.textContent = 'Two devices';
  host.append(badge);
  document.body.append(host);
  await host.updateComplete;
  const root = host.shadowRoot!;
  expect(root.querySelector('h2')?.textContent).toBe(label);
  expect(root.querySelector('b')).toBeNull();
  expect(root.querySelector('h2 svg')?.getBoundingClientRect().width).toBe(18);
  expect(root.querySelector('h2 button')).toBeNull();
  host.state = headingState({...host.state!, size: 'subtitle', level: 4, actionable: true});
  await host.updateComplete;
  await expect.element(page.getByRole('heading', {name: label, level: 4})).toBeVisible();
  const requests = vi.fn(), badges = vi.fn();
  host.addEventListener('ha-heading-request', event => requests(event.detail));
  badge.onclick = badges;
  await button('Two devices').click();
  expect(requests).not.toHaveBeenCalled();
  expect(badges).toHaveBeenCalledOnce();
  await button(label).click();
  await userEvent.keyboard('{Space}');
  expect(requests).toHaveBeenCalledTimes(2);
  expect(requests).toHaveBeenLastCalledWith({kind: 'heading', id: 'climate'});
  const headingAction = root.querySelector<HTMLButtonElement>('.action')!;
  host.state = {...host.state!, actionable: false};
  headingAction.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  expect(requests).toHaveBeenCalledTimes(2);
  host.state = {...host.state!, actionable: true, disabled: true};
  await host.updateComplete;
  headingAction.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  await expect.element(button(label)).toBeDisabled();
  expect(requests).toHaveBeenCalledTimes(2);
  expect((await axe.run(host)).violations.map(({id}) => id)).toEqual([]);
});

test('shows localized state text in an isolated inline direction context', async () => {
  registerStateDisplay();
  const state = document.createElement('vyp-ha-state-display');
  state.dir = 'rtl';
  state.state = display;
  document.body.append(state);
  await state.updateComplete;
  expect(state.shadowRoot?.querySelector('bdi')?.textContent).toBe('21,5 °C');
  state.state = stateDisplayState({state: {kind: 'text', value: '<svg onload=literal>'}, locale: 'ar'});
  await state.updateComplete;
  expect(state.shadowRoot?.querySelector('bdi')?.textContent).toBe('<svg onload=literal>');
  expect(state.shadowRoot?.querySelector('bdi')?.lang).toBe('ar');
  expect(state.shadowRoot?.querySelector('svg')).toBeNull();
});
