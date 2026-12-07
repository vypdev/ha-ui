import axe from 'axe-core';
import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {headingState, stateDisplayState, tileState} from '../../packages/core/src/dashboard-contracts.js';
import {HaHeading, HaStateDisplay, HaTile, registerHeading, registerStateDisplay, registerTile} from '../../packages/core/src/components/dashboard.js';
import {registerSections} from '../../packages/core/src/components/sections.js';
import {sectionsState} from '../../packages/core/src/sections-contracts.js';

const iconPath = 'M3 3H21V18H3Z';
const display = stateDisplayState({locale: 'es', state: {kind: 'number', value: 21.5, unit: '°C', precision: 1}});
const tile = tileState({id: 'temperature', label: 'Temperature', display, iconPath});
const button = (name: string | RegExp) => page.getByRole('button', {name, exact: true});

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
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

test('refreshes only live timestamps while connected and works in both tile and standalone state', async () => {
  registerTile();
  registerStateDisplay();
  vi.useFakeTimers({toFake: ['Date', 'setInterval', 'clearInterval']});
  const now = Date.UTC(2026, 11, 7, 9, 15, 24);
  vi.setSystemTime(now);
  const label = {kind: 'binary', value: true};
  const timestamp = {kind: 'timestamp', value: now - 1_000};
  const live = stateDisplayState({state: label, content: [timestamp, label]});
  const card = document.createElement('vyp-ha-tile');
  const standalone = document.createElement('vyp-ha-state-display');
  card.state = tileState({...tile, display: live});
  standalone.state = stateDisplayState({state: timestamp});
  document.body.append(card, standalone);
  const rendered = (element: HTMLElement) => element.shadowRoot!.querySelector('bdi')?.textContent;
  await Promise.all([card.updateComplete, standalone.updateComplete]);
  expect(rendered(card)).toBe('1 second ago · On');
  expect(rendered(standalone)).toBe('1 second ago');
  expect(vi.getTimerCount()).toBe(2);

  vi.advanceTimersByTime(2_000);
  await Promise.all([card.updateComplete, standalone.updateComplete]);
  expect(rendered(card)).toBe('3 seconds ago · On');
  expect(rendered(standalone)).toBe('3 seconds ago');

  card.state = tileState({...tile, display: {...live, now}});
  standalone.remove();
  standalone.state = stateDisplayState({state: {...timestamp, format: {type: 'total'}}});
  await Promise.all([card.updateComplete, standalone.updateComplete]);
  expect(rendered(card)).toBe('1 second ago · On');
  expect(vi.getTimerCount()).toBe(0);

  vi.advanceTimersByTime(2_000);
  document.body.append(standalone);
  await standalone.updateComplete;
  expect(rendered(standalone)).toBe('5 seconds');
  standalone.state = stateDisplayState({state: {...timestamp, format: 'date'}, content: [label]});
  await standalone.updateComplete;
  expect(rendered(standalone)).toBe('On');
  expect(vi.getTimerCount()).toBe(0);
  standalone.state = stateDisplayState({state: {...timestamp, format: 'date'}});
  await standalone.updateComplete;
  expect(vi.getTimerCount()).toBe(0);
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
  const label = root.querySelector('.label')!;
  expect(surface.getBoundingClientRect().height).toBe(56);
  expect(getComputedStyle(label).overflow).toBe('hidden');
  expect(getComputedStyle(label).overflowWrap).toBe('anywhere');
  expect(root.querySelector('.icon-shape')?.getBoundingClientRect().width).toBe(36);
  expect(root.querySelector('.icon-shape')!.getBoundingClientRect().left - surface.getBoundingClientRect().left).toBe(10);
  const glyph = root.querySelector('.icon-shape svg')!;
  expect(glyph.getBoundingClientRect().width).toBe(24);
  expect(getComputedStyle(glyph).display).toBe('inline-block');
  expect(getComputedStyle(glyph).verticalAlign).toBe('middle');
  expect(root.querySelector('path')?.getAttribute('d')).toBe(iconPath);
  expect(root.querySelector('bdi')?.textContent).toBe('21,5 °C');
  expect(root.querySelector('bdi')?.lang).toBe('es');
  element.dir = 'rtl';
  const stateText = document.createRange();
  const state = root.querySelector('bdi')!;
  stateText.selectNodeContents(state);
  expect(stateText.getBoundingClientRect().right)
    .toBeCloseTo(root.querySelector('.body')!.getBoundingClientRect().right, 1);
  expect(getComputedStyle(state).direction).toBe('rtl');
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

test.each(['horizontal','vertical'] as const)('truncates the %s tile state in RTL without dropping its full text', async layout => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  const unavailable = 'No disponible en este momento por actualización del dispositivo';
  element.style.inlineSize = '140px';
  element.dir = 'rtl';
  element.state = tileState({...tile, layout, actionable:true,
    display:{locale:'es', state:{kind:'unavailable'}, labels:{unavailable}}});
  document.body.append(element);
  await element.updateComplete;

  const root = element.shadowRoot!;
  const state = root.querySelector<HTMLElement>('[part=state]')!;
  const style = getComputedStyle(state);
  expect(style.direction).toBe('rtl');
  expect(style.whiteSpace).toBe('nowrap');
  expect(style.overflow).toBe('hidden');
  expect(style.textOverflow).toBe('ellipsis');
  expect(state.scrollWidth).toBeGreaterThan(state.clientWidth);
  expect(state.getBoundingClientRect().height).toBeCloseTo(Number.parseFloat(style.lineHeight),1);
  expect(state.getBoundingClientRect().width).toBe(root.querySelector('.body')!.getBoundingClientRect().width);
  expect(state.textContent).toBe(unavailable);
  await expect.element(button('Temperature '+unavailable)).toBeVisible();

  element.dir = 'ltr';
  expect(getComputedStyle(state).direction).toBe('ltr');
  expect(state.textContent).toBe(unavailable);
});

test('projects an entity picture inside the icon action and restores the decorative icon on removal', async () => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  element.state = tileState({...tile, iconLabel: 'Open temperature details', display: {locale: 'es', state: {kind: 'unavailable'}}});
  const picture = document.createElement('img');
  picture.slot = 'icon';
  picture.alt = '';
  element.append(picture);
  document.body.append(element);
  const request = vi.fn();
  element.addEventListener('ha-tile-request', request);
  await element.updateComplete;
  const root = element.shadowRoot!;
  const slot = root.querySelector<HTMLSlotElement>('slot[name=icon]')!;
  const icon = button('Open temperature details');
  expect(slot.assignedElements()).toEqual([picture]);
  expect(picture.getBoundingClientRect().width).toBe(36);
  expect(picture.getBoundingClientRect().height).toBe(36);
  expect(getComputedStyle(picture).objectFit).toBe('cover');
  expect(root.querySelector('[part=availability-badge]')!.getBoundingClientRect().height).toBe(16);
  await icon.click();
  expect(request.mock.calls[0]?.[0].detail).toEqual({kind: 'tile-icon', id: 'temperature'});
  picture.remove();
  expect(slot.assignedElements()).toEqual([]);
  expect(slot.querySelector('svg')!.getBoundingClientRect().width).toBe(24);
  expect(root.activeElement).toBe(root.querySelector('[aria-label="Open temperature details"]'));
});

test('resolves gestures per hotspot and keeps keyboard actions and projected features independent', async () => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  const state = tileState({...tile, actionable: true, iconLabel: 'Details', gestures: {hold: true, doubleTap: true},
    iconGestures: {doubleTap: true}});
  element.state = state;
  const feature = document.createElement('button');
  feature.textContent = 'Feature';
  feature.slot = 'inline-features';
  element.append(feature);
  const intents: unknown[] = [];
  element.addEventListener('ha-tile-request', event => intents.push(event.detail));
  document.body.append(element);
  await element.updateComplete;
  const body = element.shadowRoot!.querySelector<HTMLButtonElement>('.body')!;
  const icon = element.shadowRoot!.querySelector<HTMLButtonElement>('.icon-wrapper')!;
  icon.focus();
  await userEvent.keyboard('{Enter}');
  expect(intents.splice(0)).toEqual([{kind: 'tile-icon', id: state.id}]);
  await page.getByRole('button', {name: 'Feature', exact: true}).dblClick();
  expect(intents).toEqual([]);

  vi.useFakeTimers();
  function pointer(target: HTMLButtonElement, type: string, time: number, patch: PointerEventInit = {}) {
    const event = new PointerEvent(type, {pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true, ...patch});
    Object.defineProperty(event, 'timeStamp', {value: time});
    target.dispatchEvent(event);
  }
  function tap(target: HTMLButtonElement, time: number) {
    pointer(target, 'pointerdown', time);
    pointer(target, 'pointerup', time + 10);
    target.dispatchEvent(new MouseEvent('click', {detail: 1}));
  }
  function contextMenu(target: HTMLButtonElement) {
    return target.dispatchEvent(new MouseEvent('contextmenu', {cancelable: true}));
  }
  tap(body, 0);
  tap(icon, 100);
  expect(intents).toEqual([]);
  vi.advanceTimersByTime(250);
  expect(intents.splice(0)).toEqual([{kind: 'tile', id: state.id}, {kind: 'tile-icon', id: state.id}]);
  tap(icon, 300);
  element.state = tileState({...state, active: true});
  await element.updateComplete;
  tap(icon, 400);
  expect(intents.splice(0)).toEqual([{kind: 'tile-icon', id: state.id, gesture: 'double-tap'}]);

  expect(contextMenu(body)).toBe(true);
  tap(body, 500);
  pointer(body, 'pointerdown', 600);
  expect(contextMenu(body)).toBe(false);
  vi.advanceTimersByTime(250);
  expect(intents.splice(0)).toEqual([{kind: 'tile', id: state.id}]);
  pointer(body, 'pointerup', 1100);
  body.dispatchEvent(new MouseEvent('click', {detail: 1}));
  expect(intents.splice(0)).toEqual([{kind: 'tile', id: state.id, gesture: 'hold'}]);

  for (const [type, patch] of [
    ['pointermove', {clientY: 11}], ['pointercancel', {}], ['pointerleave', {}],
    ['pointerdown', {pointerId: 2, isPrimary: false}],
  ] as const) {
    pointer(body, 'pointerdown', 1400);
    pointer(body, 'pointermove', 1401, {pointerId: 2});
    pointer(body, type, 1410, patch);
    pointer(body, 'pointerup', 2000);
  }
  pointer(body, 'pointerdown', 2100, {button: 2});
  pointer(body, 'pointerup', 2700, {button: 2});
  pointer(body, 'pointerdown', 2800);
  pointer(body, 'pointerup', 2810, {clientX: 11});
  pointer(body, 'pointerdown', 2850);
  pointer(icon, 'pointerdown', 2860, {pointerId: 2, isPrimary: false});
  pointer(body, 'pointerup', 3600);
  expect(intents).toEqual([]);

  tap(body, 3000);
  element.state = tileState({...state, id: 'alternate', actionable: false, iconTap: false, iconGestures: {hold: true}});
  await element.updateComplete;
  vi.advanceTimersByTime(250);
  icon.click();
  tap(icon, 3100);
  expect(intents).toEqual([]);
  pointer(icon, 'pointerdown', 3200);
  pointer(icon, 'pointerup', 3800);
  expect(intents.splice(0)).toEqual([{kind: 'tile-icon', id: 'alternate', gesture: 'hold'}]);
  tap(body, 3900);
  element.remove();
  vi.advanceTimersByTime(250);
  expect(intents).toEqual([]);

  document.body.append(element);
  element.state = tileState({...state, iconTap: false});
  await element.updateComplete;
  tap(icon, 4000);
  vi.advanceTimersByTime(250);
  expect(intents.splice(0)).toEqual([{kind: 'tile', id: state.id}]);

  pointer(body, 'pointerdown', 4300);
  element.state = tileState({...state, iconTap: false, iconGestures: undefined});
  element.state = tileState({...element.state, gestures: undefined});
  await element.updateComplete;
  pointer(body, 'pointerup', 4350);
  body.dispatchEvent(new MouseEvent('click', {detail: 1}));
  expect(intents).toEqual([]);
  tap(body, 4400);
  expect(intents.splice(0)).toEqual([{kind: 'tile', id: state.id}]);
  expect(element.shadowRoot!.querySelector('span.icon-wrapper')).toBeTruthy();
});

test.each(['direct', 'wrapped'])('fills the space reserved by a Sections row span with %s projection', async projection => {
  registerSections();
  registerTile();
  const section = document.createElement('vyp-ha-sections');
  const element = document.createElement('vyp-ha-tile');
  const project = projection === 'direct' ? element : document.createElement('div');
  if (project !== element) project.append(element);
  project.slot = 'temperature';
  element.state = tileState({...tile, layout: 'vertical'});
  section.state = sectionsState({items: [{id: project.slot, rows: 2}]});
  section.append(project);
  document.body.append(section);
  await Promise.all([element.updateComplete, section.updateComplete]);
  const root = element.shadowRoot!;
  const surface = root.querySelector('article')!;
  const cell = section.shadowRoot!.querySelector('.cell')!;
  const main = root.querySelector('.main')!;
  const body = root.querySelector('.body')!;
  const label = root.querySelector('.label')!;
  expect(surface.getBoundingClientRect().height).toBe(120);
  expect(getComputedStyle(main).gap).toBe('2px');
  expect(getComputedStyle(label).minBlockSize).toBe('32px');
  expect(getComputedStyle(label).letterSpacing).toBe('0.1px');
  expect(getComputedStyle(root.querySelector('.state')!).letterSpacing).toBe('0.4px');
  expect(label.getBoundingClientRect().width).toBe(body.getBoundingClientRect().width);
  element.dir = 'rtl';
  expect(label.getBoundingClientRect().width).toBe(body.getBoundingClientRect().width);

  section.state = sectionsState({layout: 'masonry', items: [{id: project.slot, rows: 3}]});
  await section.updateComplete;
  expect(surface.getBoundingClientRect().height).toBe(184);
  expect(cell.getBoundingClientRect().height).toBe(184);
  expect(getComputedStyle(main).gap).toBe('10px');

  const features = document.createElement('div');
  features.style.height = '180px';
  element.append(features);
  expect(surface.getBoundingClientRect().height).toBeGreaterThan(260);
  expect(cell.getBoundingClientRect().height).toBe(surface.getBoundingClientRect().height);
});

test('shows the icon background only for an independent icon action', async () => {
  registerTile();
  const element = document.createElement('vyp-ha-tile');
  element.style.setProperty('--state-icon-color', 'rgb(30, 70, 110)');
  element.style.setProperty('--state-inactive-color', 'rgb(100, 110, 120)');
  element.style.setProperty('--state-unavailable-color', 'rgb(150, 150, 150)');
  element.state = tileState({...tile, active: true, actionable: true});
  document.body.append(element);
  await element.updateComplete;
  const shape = element.shadowRoot!.querySelector('.icon-shape')!;
  const paint = () => element.shadowRoot!.querySelector('.icon-paint')!;
  expect(getComputedStyle(shape).color).toBe('rgb(30, 70, 110)');
  expect(getComputedStyle(shape).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(paint()).overflow).toBe('hidden');
  expect(getComputedStyle(paint(), '::before').content).toBe('none');

  element.state = tileState({...tile, iconLabel: 'Adjust temperature'});
  await element.updateComplete;
  const interactiveShape = element.shadowRoot!.querySelector('.icon-shape')!;
  expect(interactiveShape.querySelector('.availability-badge')).toBeNull();
  expect(getComputedStyle(interactiveShape).color).toBe('rgb(100, 110, 120)');
  expect(getComputedStyle(paint(), '::before').opacity).toBe('0.2');
  await button('Adjust temperature').hover();
  await expect.poll(() => getComputedStyle(paint(), '::before').opacity).toBe('0.35');

  element.state = tileState({...tile, iconLabel: 'Adjust temperature', active: true,
    display: {locale: 'es', state: {kind: 'unavailable'}}});
  await element.updateComplete;
  expect(getComputedStyle(interactiveShape).color).toBe('rgb(150, 150, 150)');
  const badge = interactiveShape.querySelector('.availability-badge')!;
  expect(paint().contains(badge)).toBe(false);
  const bounds = () => badge.getBoundingClientRect();
  expect(bounds().width).toBe(16);
  expect(bounds().right - interactiveShape.getBoundingClientRect().right).toBe(3);
  expect(badge.getAttribute('aria-hidden')).toBe('true');
  element.dir = 'rtl';
  expect(interactiveShape.getBoundingClientRect().left - bounds().left).toBe(3);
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

test('keeps projected badges in a scrollable row and updates the fades and drag state', async () => {
  registerHeading();
  const host = document.createElement('vyp-ha-heading');
  host.style.width = '312px';
  host.state = headingState({id: 'scroll', label: 'Long entrance and corridor heading', actionable: true});
  document.body.append(host);
  await host.updateComplete;
  const track = host.shadowRoot!.querySelector<HTMLDivElement>('.badges')!;
  expect(track.hidden).toBe(true);
  const badge = document.createElement('button');
  badge.textContent = 'First badge';
  badge.style.cssText = 'inline-size:260px; block-size:26px';
  host.append(badge);
  await vi.waitFor(() => expect(track.hasAttribute('data-fade-end')).toBe(true));
  expect(track.hidden).toBe(false);
  expect(host.getBoundingClientRect().height).toBe(26);
  host.style.width = '240px';
  const heading = host.shadowRoot!.querySelector('.heading')!;
  expect(heading.getBoundingClientRect().width).toBe(150);
  expect(track.clientWidth).toBe(74);
  host.style.width = '168px';
  expect(heading.getBoundingClientRect().width).toBe(150);
  expect(track.clientWidth).toBe(2);
  track.focus();
  expect(track.clientWidth).toBe(56);
  badge.focus();
  expect(track.clientWidth).toBe(56);
  badge.blur();
  expect(track.clientWidth).toBe(2);
  host.style.width = '152px';
  expect(heading.getBoundingClientRect().width).toBe(136);
  expect(track.clientWidth).toBe(0);
  track.focus();
  expect(track.clientWidth).toBe(50);
  track.blur();
  host.style.width = '312px';
  expect(track.scrollWidth).toBeGreaterThan(track.clientWidth);
  expect(track.tabIndex).toBe(0);
  track.focus();
  await userEvent.keyboard('{ArrowRight}');
  await vi.waitFor(() => expect(track.scrollLeft).toBeGreaterThan(0));
  track.scrollLeft = 0;

  const key = (target: EventTarget, name: string, patch: KeyboardEventInit = {}, canceled = false) => {
    const press = new KeyboardEvent('keydown', {key: name, bubbles: true, cancelable: true, composed: true, ...patch});
    if (canceled) press.preventDefault();
    target.dispatchEvent(press);
    return press;
  };
  expect(key(badge, 'ArrowRight').defaultPrevented).toBe(false);
  expect(key(track, 'ArrowRight', {}, true).defaultPrevented).toBe(true);
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
    expect(key(track, 'ArrowRight', {[modifier]: true}).defaultPrevented).toBe(false);
  }
  expect(key(track, 'Enter').defaultPrevented).toBe(false);
  expect(key(track, 'ArrowLeft').defaultPrevented).toBe(false);
  expect(track.scrollLeft).toBe(0);
  expect(key(track, 'ArrowRight').defaultPrevented).toBe(true);
  expect(track.scrollLeft).toBe(40);
  track.scrollLeft = 0;

  const capture = vi.spyOn(track, 'setPointerCapture').mockImplementation(() => {});
  const captured = vi.spyOn(track, 'hasPointerCapture').mockReturnValue(false);
  const event = (type: string, clientX: number, patch: PointerEventInit = {}) =>
    track.dispatchEvent(new PointerEvent(type, {pointerId: 1, pointerType: 'mouse', clientX, button: 0, cancelable: true, composed: true, ...patch}));
  event('pointerdown', 135, {pointerType: 'touch'});
  event('pointerdown', 135, {button: 1});
  event('pointermove', 125);
  expect(capture).not.toHaveBeenCalled();
  event('pointerdown', 135);
  event('pointermove', 125, {pointerId: 2});
  event('pointermove', 133);
  expect(capture).not.toHaveBeenCalled();
  event('pointermove', 90);
  expect(capture).toHaveBeenCalledWith(1);
  expect(track.scrollLeft).toBe(45);
  captured.mockReturnValue(true);
  event('pointermove', 55);
  expect(track.scrollLeft).toBe(80);
  await vi.waitFor(() => expect(track.hasAttribute('data-fade-start')).toBe(true));
  event('pointercancel', 55);
  expect(track.hasAttribute('data-dragging')).toBe(false);
  event('lostpointercapture', 55);
  const activated = vi.fn();
  badge.addEventListener('click', activated);
  badge.click();
  expect(activated).toHaveBeenCalledOnce();
  const pointerClick = new MouseEvent('click', {detail: 1, bubbles: true, composed: true, cancelable: true});
  badge.dispatchEvent(pointerClick);
  expect(pointerClick.defaultPrevented).toBe(true);
  expect(activated).toHaveBeenCalledOnce();

  track.scrollLeft = 0;
  capture.mockClear();
  captured.mockReturnValue(false);
  event('pointerdown', 135);
  event('pointerleave', 70);
  window.dispatchEvent(new PointerEvent('pointermove', {pointerId: 1, pointerType: 'mouse', clientX: 70, cancelable: true}));
  expect(capture).toHaveBeenCalledOnce();
  expect(track.scrollLeft).toBe(65);
  expect(track.hasAttribute('data-dragging')).toBe(true);
  window.dispatchEvent(new PointerEvent('pointerup', {pointerId: 1, pointerType: 'mouse'}));
  expect(track.hasAttribute('data-dragging')).toBe(false);
  window.dispatchEvent(new PointerEvent('pointermove', {pointerId: 1, pointerType: 'mouse', clientX: 20}));
  expect(track.scrollLeft).toBe(65);
  event('pointerdown', 135);
  window.dispatchEvent(new Event('blur'));
  window.dispatchEvent(new PointerEvent('pointermove', {pointerId: 1, pointerType: 'mouse', clientX: 20}));
  expect(capture).toHaveBeenCalledOnce();
  expect(track.scrollLeft).toBe(65);

  host.dir = 'rtl';
  track.scrollLeft = 0;
  expect(key(track, 'ArrowLeft').defaultPrevented).toBe(true);
  expect(track.scrollLeft).toBe(-40);
  track.scrollLeft = -1000;
  track.dispatchEvent(new Event('scroll'));
  expect(track.hasAttribute('data-fade-start')).toBe(true);
  expect(track.hasAttribute('data-fade-end')).toBe(false);
  host.style.width = '700px';
  await vi.waitFor(() => expect(track.hasAttribute('data-fade-start')).toBe(false));
  expect(track.tabIndex).toBe(-1);
  track.blur();
  event('pointerdown', 135);
  event('pointermove', 55);
  expect(capture).toHaveBeenCalledTimes(1);
  badge.remove();
  await vi.waitFor(() => expect(track.hidden).toBe(true));
});
