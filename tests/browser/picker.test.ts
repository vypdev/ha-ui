import axe from 'axe-core';
import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {areaPickerState, colorPickerState, entityPickerState, genericPickerState, iconPickerState, type PickerState} from '../../packages/core/src/picker-contracts.js';
import {HaPicker, opaquePickerColor, registerPicker} from '../../packages/core/src/components/picker.js';

const iconPath = 'M2 3H22V18H2Z';
const examples = [
  {id: 'sensor.meter', label: 'Medidor', description: 'Consumo histórico', group: 'Cocina', keywords: ['potencia']},
  {id: 'sensor.disabled', label: 'Deshabilitada', group: 'Cocina', disabled: true},
  {id: 'light.cabinet', label: 'Lámpara', description: '<b>Armario</b>', group: 'Despacho', unavailable: true, iconPath},
];
const entity = (options = {}) => entityPickerState({label: 'Entidad', description: 'Configuración de ejemplo', locale: 'es', options: examples, ...options});
const button = (name: string) => page.getByRole('button', {name, exact: true});
const trigger = (name: string) => page.getByRole('button', {name: new RegExp(`^${name}(?: |$)`, 'u')});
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

test('keeps the anchored palette at its opening height and scrolls the last option into the viewport', async () => {
  const element = await mount(colorPickerState({label: 'Color', labels: {placeholder: 'Color'}}), 1280, 840);
  Object.assign(element.style, {position: 'fixed', top: '388px', left: '374px', inlineSize: '532px'});
  const root = element.shadowRoot!;
  await button('Color').click();
  const surface = root.querySelector<HTMLElement>('.popup')!;
  const searchInput = search('Search');
  await expect.element(searchInput).toBeVisible();
  const {top, height} = surface.getBoundingClientRect();
  expect([top, height]).toEqual([444, 400]);

  await userEvent.keyboard('{End}');
  const active = root.getElementById(root.querySelector('input')!.getAttribute('aria-activedescendant')!)!;
  expect(active.getBoundingClientRect().bottom).toBeLessThanOrEqual(root.querySelector('.list')!.getBoundingClientRect().bottom);
  await userEvent.fill(searchInput, 'blue');
  await expect.element(match('Blue')).toBeVisible();
  expect(surface.getBoundingClientRect().height).toBe(400);

  await userEvent.keyboard('{Escape}');
  element.style.top = '630px';
  await button('Color').click();
  expect(surface.isConnected).toBe(false);
  const flipped = root.querySelector<HTMLElement>('.popup')!;
  expect(flipped.dataset.placement).toBe('top');
  expect(flipped.getBoundingClientRect().bottom).toBe(630);
});

test('preserves consumer popup border tokens while preferring the HA theme border', async () => {
  const element = await mount(iconPickerState({label: 'Icon', options: [{id: 'mdi:home', label: 'Home', iconPath}]}));
  element.style.setProperty('--wa-color-surface-border', '#123456');
  await button('Icon').click();
  const panel = element.shadowRoot!.querySelector<HTMLElement>('.popup')!;
  expect(getComputedStyle(panel).borderColor).toBe('rgb(18, 52, 86)');

  element.style.setProperty('--vyp-ha-border', '#654321');
  expect(getComputedStyle(panel).borderColor).toBe('rgb(101, 67, 33)');
  element.style.setProperty('--ha-color-border-neutral-quiet', '#abcdef');
  expect(getComputedStyle(panel).borderColor).toBe('rgb(171, 205, 239)');

  element.style.removeProperty('--ha-color-border-neutral-quiet');
  element.style.removeProperty('--vyp-ha-border');
  element.style.removeProperty('--wa-color-surface-border');
  element.style.setProperty('--divider-color', '#fedcba');
  expect(getComputedStyle(panel).borderColor).toBe('rgb(254, 220, 186)');
});

test('keeps the desktop popup aligned with its field when the page scrolls in both axes', async () => {
  const element = await mount(entity());
  const rootStyle = document.documentElement.style;
  const previous = {width: rootStyle.width, height: rootStyle.height};
  Object.assign(rootStyle, {width: '2400px', height: '2600px'});
  Object.assign(element.style, {position: 'absolute', top: '410px', left: '300px', inlineSize: '380px'});
  const root = element.shadowRoot!;
  const field = root.querySelector<HTMLElement>('.field')!;
  const scroll = () => [window.scrollX, window.scrollY];

  try {
    window.scrollTo(80, 120);
    await expect.poll(scroll).toEqual([80, 120]);
    root.querySelector<HTMLButtonElement>('.trigger')!.click();
    await element.updateComplete;
    const surface = root.querySelector<HTMLElement>('.popup')!;
    const gap = () => {
      const panel = surface.getBoundingClientRect();
      const anchor = field.getBoundingClientRect();
      return [panel.x - anchor.x, panel.y - anchor.bottom];
    };
    expect(scroll()).toEqual([80, 120]);
    expect(gap()).toEqual([0, 0]);

    window.scrollTo(140, 180);
    await expect.poll(scroll).toEqual([140, 180]);
    await expect.poll(gap).toEqual([0, 0]);
    await userEvent.fill(search(), 'potencia');
    await userEvent.keyboard('{Enter}');
    await expect.element(search()).not.toBeInTheDocument();
  } finally {
    window.scrollTo(0, 0);
    Object.assign(rootStyle, previous);
  }
});

test('locks page scroll while any compact picker remains open and preserves the page styles', async () => {
  const first = await mount(entity({label: 'Primera entidad'}), 390, 723);
  const second = document.createElement('vyp-ha-picker');
  second.state = entity({label: 'Segunda entidad'});
  document.body.append(second);
  await second.updateComplete;
  const authorStyles = new CSSStyleSheet();
  authorStyles.replaceSync('body {overflow: auto;} :root {scrollbar-gutter: auto;}');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, authorStyles];
  const root = document.documentElement;
  vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(window.innerWidth - 16);
  const pageOverflow = () => getComputedStyle(document.body).overflowY;
  const gutter = () => getComputedStyle(root).scrollbarGutter;

  try {
    expect(pageOverflow()).toBe('auto');
    expect(gutter()).toBe('auto');
    first.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!.click();
    await first.updateComplete;
    expect(pageOverflow()).toBe('hidden');
    expect(gutter()).toBe('stable');

    second.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!.click();
    await second.updateComplete;
    first.remove();
    expect(pageOverflow()).toBe('hidden');
    expect(gutter()).toBe('stable');

    second.shadowRoot!.querySelector<HTMLButtonElement>('.sheet-close')!.click();
    await second.updateComplete;
    expect(pageOverflow()).toBe('auto');
    expect(gutter()).toBe('auto');
    expect(document.adoptedStyleSheets).toContain(authorStyles);
  } finally {
    first.remove();
    second.remove();
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== authorStyles);
  }
});

test('generic fields keep secondary text in the results and hide clear independently of required state', async () => {
  const state = genericPickerState({label: 'Time zone', options: [
    {id: 'Europe/Madrid', label: 'Madrid', description: 'Central European Time'},
    {id: 'US/Eastern', label: 'Eastern Time', iconPath, unavailable: true},
  ]});
  const element = await mount(state, 360, 800);
  const root = element.shadowRoot!;
  await expect.element(button('Time zone')).toBeVisible();
  element.addEventListener('ha-picker-request', event => {element.state = {...element.state!, value: event.detail.value};});
  await button('Time zone').click();
  expect(root.querySelector('input')!.spellcheck).toBe(false);
  await userEvent.fill(search('Search'), 'Central European');
  await expect.element(match('Madrid Central European Time')).toBeVisible();
  await userEvent.keyboard('{Enter}');
  await expect.element(button('Time zone Madrid')).toBeVisible();
  expect(root.querySelector('.trigger svg')).toBeNull();
  const clear = root.querySelector<HTMLButtonElement>('.icon-button')!;
  element.state = {...element.state!, clearable: false};
  clear.click();
  expect(element.state?.value).toBe('Europe/Madrid');
  await element.updateComplete;
  expect(root.querySelector('.icon-button')).toBeNull();
  await button('Time zone Madrid').click();
  expect(root.querySelector('[aria-selected=true] svg')).toBeNull();
  await userEvent.keyboard('{Escape}');
  element.state = {...element.state!, value: 'US/Eastern'};
  await expect.element(button('Time zone Eastern Time Unavailable')).toBeVisible();
  expect(root.querySelector('.trigger path')?.getAttribute('d')).toBe(iconPath);
  element.state = {...element.state!, disabled: true};
  await expect.element(button('Time zone Eastern Time Unavailable')).toBeDisabled();
});

test('projects the field label and uses the native hover layer and font override', async () => {
  const element = await mount(areaPickerState({label: 'Area'}));
  element.style.cssText += ';color:#141414;--ha-color-form-background:#f3f3f3;--ha-picker-font-family:Arial,sans-serif';
  const field = element.shadowRoot!.querySelector<HTMLElement>('.field')!;
  const action = button('Area');
  await expect.element(action).toBeVisible();
  expect(getComputedStyle(action.element()).fontFamily).toBe('Arial, sans-serif');
  expect(getComputedStyle(field).backgroundColor).toBe('rgb(243, 243, 243)');
  expect(getComputedStyle(field, '::before').content).toBe('none');
  await userEvent.hover(action.element());
  const hover = getComputedStyle(field, '::before');
  expect(hover.backgroundColor).toBe('rgb(20, 20, 20)');
  expect(hover.opacity).toBe('0.08');
  element.style.setProperty('--vyp-ha-font-family', 'Georgia, serif');
  expect(getComputedStyle(action.element()).fontFamily).toBe('Georgia, serif');
  element.state = areaPickerState({...element.state!, disabled: true});
  await element.updateComplete;
  expect(getComputedStyle(field, '::before').content).toBe('none');
});

test('keeps the picker search surface while it is focused and hovered', async () => {
  const element = await mount(iconPickerState({
    label: 'Icon', options: [{id: 'mdi:door', label: 'mdi:door'}],
  }), 390, 723);
  element.style.setProperty('--vyp-ha-surface-raised', '#fff');
  element.style.setProperty('--ha-color-form-background-hover', '#e6e6e6');
  await trigger('Icon').click();
  const input = search('Search');
  await input.click();
  await userEvent.hover(input.element());
  const box = element.shadowRoot!.querySelector('.search')!;
  expect(box.matches(':hover')).toBe(true);
  expect(box.matches(':focus-within')).toBe(true);
  expect(getComputedStyle(box).backgroundColor).toBe('rgb(255, 255, 255)');
});

test('uses the HA field, search and row sizes in the compact sheet and desktop popup', async () => {
  const element = await mount(areaPickerState({
    label: 'Area',
    options: [{id: 'attic', label: 'Attic'}, {id: 'porch', label: 'Porch', description: 'Ground floor'}],
  }), 360, 800);
  const root = element.shadowRoot!;
  element.style.setProperty('--primary-color', '#009ac7');
  element.style.setProperty('--ha-color-focus', '#989898');
  element.style.setProperty('--wa-shadow-l', '4px 8px 12px rgba(0, 0, 0, 0.3)');
  element.style.setProperty('--ha-box-shadow-l', '0 6px 12px -3px rgba(0, 0, 0, 0.12), 0 16px 32px -6px rgba(0, 0, 0, 0.2)');
  const field = root.querySelector('.field')!;
  expect(field.getBoundingClientRect().height).toBe(56);
  expect(getComputedStyle(field).borderRadius).toBe('4px 4px 0px 0px');

  await trigger('Area').click();
  const sheet = root.querySelector('dialog')!;
  const surface = sheet.getBoundingClientRect();
  expect([surface.x, surface.y, surface.width, surface.height]).toEqual([0, 48, 360, 752]);
  const contents = sheet.querySelector('.sheet-content')!;
  expect(contents.getBoundingClientRect().toJSON()).toEqual(surface.toJSON());
  expect(getComputedStyle(contents).overflow).toBe('clip');
  expect(getComputedStyle(contents).borderRadius).toBe('20px 20px 0px 0px');
  expect(getComputedStyle(sheet).overflow).toBe('clip visible');
  expect(getComputedStyle(sheet).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(sheet, '::before').content).toBe('none');
  const closeHandle = sheet.querySelector('.sheet-close')!;
  const handle = closeHandle.getBoundingClientRect();
  expect(root.elementFromPoint(handle.x + handle.width / 2, surface.y - 10)).toBe(closeHandle);
  const shadow = () => getComputedStyle(sheet).boxShadow;
  expect(shadow()).toBe('rgba(0, 0, 0, 0.12) 0px 6px 12px -3px, rgba(0, 0, 0, 0.2) 0px 16px 32px -6px');
  element.style.removeProperty('--ha-box-shadow-l');
  expect(shadow()).toBe('rgba(0, 0, 0, 0.3) 4px 8px 12px 0px');
  const box = root.querySelector('.search')!.getBoundingClientRect();
  expect([box.x, box.y, box.width, box.height]).toEqual([16, 64, 328, 40]);
  expect(getComputedStyle(root.querySelector('.search')!).borderBlockStartColor).toBe('rgb(0, 154, 199)');
  const searchField = root.querySelector('input')!;
  const initialInput = searchField.getBoundingClientRect();
  expect([initialInput.x, initialInput.y, initialInput.width, initialInput.height]).toEqual([43, 65, 292, 38]);
  expect(searchField.spellcheck).toBe(true);
  expect(getComputedStyle(searchField).paddingInlineStart).toBe('4px');
  expect([...root.querySelectorAll('.option')].map(row => row.getBoundingClientRect().height)).toEqual([48, 64]);
  const list = root.querySelector('.list')!;
  const listContent = list.querySelector('.list-content')!;
  expect(listContent.getBoundingClientRect().height).toBe(112);
  expect(getComputedStyle(listContent).overflow).toBe('clip');
  expect(getComputedStyle(list).overflow).toBe('auto');
  await button('Close').click();

  await page.viewport(1280, 480);
  await trigger('Area').click();
  const shortSheet = root.querySelector('dialog')!;
  expect(shortSheet.getBoundingClientRect().width).toBe(600);
  expect(getComputedStyle(shortSheet, '::before').width).toBe('1280px');
  await button('Close').click();

  await page.viewport(1280, 900);
  element.style.inlineSize = '312px';
  element.style.marginInlineStart = '24px';
  await trigger('Area').click();
  const popup = root.querySelector('.popup')!.getBoundingClientRect();
  const anchor = field.getBoundingClientRect();
  expect([popup.x, popup.y, popup.width]).toEqual([anchor.x, anchor.bottom, 312]);
  await userEvent.fill(search('Search'), 'Porch');
  const filledBox = root.querySelector('.search')!.getBoundingClientRect();
  const filledInput = root.querySelector('input')!.getBoundingClientRect();
  const clearSearch = root.querySelector('.search-clear')!;
  const clearBounds = clearSearch.getBoundingClientRect();
  expect([filledInput.x - filledBox.x, filledInput.width, clearBounds.width, clearBounds.height])
    .toEqual([27, filledBox.width - 60, 24, 38]);
  element.style.setProperty('--vyp-ha-text-secondary', '#9b9b9b');
  element.style.setProperty('--ha-color-text-secondary', '#ccc');
  expect(getComputedStyle(clearSearch).color).toBe('rgb(204, 204, 204)');
  element.dir = 'rtl';
  const rtlBox = root.querySelector('.search')!.getBoundingClientRect();
  const rtlInput = root.querySelector('input')!.getBoundingClientRect();
  expect([rtlBox.right - rtlInput.right, rtlInput.width]).toEqual([27, rtlBox.width - 60]);
  element.dir = 'ltr';
  expect(root.querySelector('.popup')!.getBoundingClientRect().height).toBe(popup.height);
  await button('Clear search').click();
  await expect.element(search('Search')).toHaveValue('');
  await expect.element(match('Attic')).toBeVisible();
  expect(root.activeElement).toBe(root.querySelector('input'));
  await userEvent.keyboard('{Escape}');
  element.state = {...element.state!, labels: {...element.state!.labels, placeholder: 'Area'}};
  await expect.element(button('Area')).toBeVisible();
  element.state = {...element.state!, value: 'attic'};
  await element.updateComplete;
  const clear = root.querySelector('.icon-button')!.getBoundingClientRect();
  const arrow = root.querySelector('.arrow')!.getBoundingClientRect();
  expect([clear.width, clear.height]).toEqual([32, 44]);
  expect(arrow.left + arrow.width / 2 - (clear.left + clear.width / 2)).toBe(32);
  expect(root.querySelector('.trigger path')?.getAttribute('d')).toMatch(/^M20 2H4/u);

  const label = root.querySelector('.overline')!;
  const hostFont = document.documentElement.style.fontSize;
  try {
    element.style.setProperty('--ha-font-size-m', '14px');
    for (const fontSize of ['14px', '16px']) {
      document.documentElement.style.fontSize = fontSize;
      expect(getComputedStyle(label).lineHeight).toBe('16.1px');
    }
    element.style.setProperty('--ha-font-size-m', '16px');
    expect(getComputedStyle(label).lineHeight).toBe('18.4px');
  } finally {
    document.documentElement.style.fontSize = hostFont;
  }
});

test.each([[1280, 840], [390, 723], [412, 828], [412, 514]])(
  'registry search clear follows HA pointer and keyboard behavior at %i × %i', async (width, height) => {
    const states = [
      entityPickerState({label: 'Entity', value: 'light.lab', options: [{id: 'light.lab', label: 'Laboratory'}]}),
      areaPickerState({label: 'Area', value: 'lab', options: [{id: 'lab', label: 'Laboratory'}], allowAddArea: true}),
      iconPickerState({label: 'Icon', value: 'mdi:lab-flask', options: [{id: 'mdi:lab-flask', label: 'Laboratory flask', iconPath}]}),
    ];
    for (const state of states) {
      const element = await mount(state, width, height);
      const root = element.shadowRoot!;
      const requests = vi.fn();
      element.addEventListener('ha-picker-request', requests);
      await page.elementLocator(root.querySelector('.trigger')!).click();
      await element.updateComplete;
      const input = page.elementLocator(root.querySelector('input')!);
      await input.fill('lab');
      await page.elementLocator(root.querySelector('.search-clear')!).click();
      await element.updateComplete;
      expect((input.element() as HTMLInputElement).value).toBe('');
      expect(root.querySelector('.panel')).not.toBeNull();
      expect(root.activeElement).toBe(input.element());

      await input.fill('lab');
      root.querySelector<HTMLButtonElement>('.search-clear')!.focus();
      await userEvent.keyboard('{Enter}');
      await element.updateComplete;
      expect(root.querySelector('.panel')).toBeNull();
      expect(root.activeElement).toBe(root.querySelector('.trigger'));
      expect(element.state?.value).toBe(state.value);
      expect(requests).not.toHaveBeenCalled();

      await page.elementLocator(root.querySelector('.trigger')!).click();
      await element.updateComplete;
      expect(root.querySelector('input')?.value).toBe('');
      await input.fill('lab');
      root.querySelector<HTMLButtonElement>('.search-clear')!.focus();
      await userEvent.keyboard(' ');
      await element.updateComplete;
      expect((input.element() as HTMLInputElement).value).toBe('');
      expect(root.querySelector('.panel')).not.toBeNull();
      expect(root.activeElement).toBe(input.element());
      expect(element.state?.value).toBe(state.value);
      expect(requests).not.toHaveBeenCalled();
      element.remove();
    }
  },
);

function touch(target: Element, type: string, time: number, x: number, y: number, contacts = 1, cancelable = true) {
  const points = Array.from({length: contacts}, (_, index) =>
    new Touch({identifier: index, target, clientX: x + index * 10, clientY: y}));
  const ending = type === 'touchend' || type === 'touchcancel';
  const event = new TouchEvent(type, {bubbles: true, composed: true, cancelable, touches: ending ? [] : points, changedTouches: points});
  Object.defineProperty(event, 'timeStamp', {value: time});
  target.dispatchEvent(event);
  return event;
}

test('tracks a downward sheet gesture, restores its position on cancellation and keeps list scrolling independent', async () => {
  const element = await mount(areaPickerState({
    label: 'Area', value: 'area-0',
    options: Array.from({length: 40}, (_, index) => ({id: `area-${index}`, label: `Area ${index}`})),
  }), 360, 800);
  element.style.setProperty('--vyp-ha-motion-duration', '0ms');
  const requests = vi.fn();
  element.addEventListener('ha-picker-request', requests);
  await trigger('Area').click();
  const root = element.shadowRoot!;
  const sheet = root.querySelector('dialog')!;
  const handle = root.querySelector('.sheet-close')!;
  const list = root.querySelector<HTMLElement>('.list')!;
  const top = () => sheet.getBoundingClientRect().top;
  expect(top()).toBe(48);

  touch(handle, 'touchstart', 100, 180, 56);
  expect(touch(handle, 'touchmove', 120, 181, 59).defaultPrevented).toBe(false);
  expect(touch(handle, 'touchmove', 150, 182, 136).defaultPrevented).toBe(true);
  expect(top()).toBe(128);
  touch(handle, 'touchmove', 152, 182, 50);
  expect(top()).toBe(48);
  touch(handle, 'touchcancel', 155, 182, 136);
  expect(top()).toBe(48);
  expect(sheet.open).toBe(true);

  for (const [x, y] of [[225, 61], [180, 36]]) {
    touch(handle, 'touchstart', 200, 180, 56);
    expect(touch(handle, 'touchmove', 230, x, y).defaultPrevented).toBe(false);
    touch(handle, 'touchend', 240, x, y);
    expect(top()).toBe(48);
  }

  touch(handle, 'touchstart', 300, 180, 56);
  touch(handle, 'touchmove', 355, 180, 122);
  touch(handle, 'touchend', 480, 180, 122);
  expect(top()).toBe(48);
  expect(sheet.open).toBe(true);

  list.scrollTop = 192;
  touch(list, 'touchstart', 500, 140, 180);
  expect(touch(list, 'touchmove', 540, 140, 300).defaultPrevented).toBe(false);
  touch(list, 'touchend', 550, 140, 300);
  expect(top()).toBe(48);
  expect(list.scrollTop).toBe(192);

  list.scrollTop = 0;
  touch(list, 'touchstart', 600, 140, 180);
  expect(touch(list, 'touchmove', 640, 140, 270, 1, false).defaultPrevented).toBe(false);
  touch(list, 'touchend', 650, 140, 270);
  expect(sheet.open).toBe(true);

  touch(handle, 'touchstart', 700, 180, 56);
  touch(handle, 'touchmove', 730, 180, 135);
  touch(handle, 'touchstart', 740, 180, 135, 2);
  expect(top()).toBe(48);
  touch(handle, 'touchstart', 750, 180, 56);
  touch(handle, 'touchmove', 760, 180, 90, 2);
  touch(handle, 'touchend', 770, 180, 90);
  touch(handle, 'touchstart', 780, 180, 56);
  touch(handle, 'touchend', 790, 180, 56);
  expect(sheet.open).toBe(true);

  touch(list, 'touchstart', 800, 140, 180);
  expect(touch(list, 'touchmove', 840, 140, 280).defaultPrevented).toBe(true);
  touch(list, 'touchend', 855, 140, 280);
  await expect.element(popup('Area')).not.toBeInTheDocument();
  expect(root.activeElement?.className).toBe('trigger');
  expect(element.state!.value).toBe('area-0');
  expect(requests).not.toHaveBeenCalled();

  await trigger('Area').click();
  const laterHandle = root.querySelector('.sheet-close')!;
  touch(laterHandle, 'touchstart', 1000, 180, 56);
  touch(laterHandle, 'touchmove', 1850, 180, 466);
  touch(laterHandle, 'touchend', 2010, 180, 466);
  await expect.element(popup('Area')).not.toBeInTheDocument();

  element.state = areaPickerState({...element.state!, options: []});
  await trigger('Area').click();
  const emptySheet = root.querySelector('dialog')!;
  const emptyHandle = root.querySelector('.sheet-close')!;
  touch(emptyHandle, 'touchstart', 2100, 180, 56);
  touch(emptyHandle, 'touchmove', 2160, 180, 156);
  expect(emptySheet.getBoundingClientRect().top).toBe(148);
  await page.viewport(1280, 900);
  expect(root.querySelector('dialog')).toBe(emptySheet);
  expect(emptySheet.matches(':modal')).toBe(true);
  await expect.poll(() => emptySheet.style.getPropertyValue('--_sheet-offset')).toBe('');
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
  expect(element.shadowRoot!.querySelector('input')?.hasAttribute('aria-activedescendant')).toBe(false);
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
  await userEvent.fill(search(), '  not an option $& <b>  ');
  const status = page.getByRole('status');
  await expect.element(status).toHaveTextContent('No se han encontrado entidades para ‘not an option $& <b>’');
  expect([...status.element().querySelectorAll('b')].map(term => term.textContent)).toEqual(['‘not an option $& <b>’']);
  const caption = status.element().querySelector('span')!;
  expect(status.element().getBoundingClientRect().right - caption.getBoundingClientRect().right).toBe(16);
  const longQuery = 'unknown item '.repeat(12).trim();
  await userEvent.fill(search(), longQuery);
  await expect.element(status).toHaveTextContent(`No se han encontrado entidades para ‘${longQuery}’`);
  const clipped = status.element().querySelector('span')!;
  expect(clipped.scrollWidth).toBeGreaterThan(clipped.clientWidth);
  expect(status.element().getBoundingClientRect().height).toBe(48);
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

test('shows an area and its floor in the native two-line field and finds the area by floor', async () => {
  const state = areaPickerState({label: 'Area', value: 'porch', options: [
    {id: 'porch', label: 'Porch'}, {id: 'utility', label: 'Utility room', floor: 'Sótano'},
  ]});
  const element = await mount(state);
  const root = element.shadowRoot!;
  const accepted = vi.fn();
  element.addEventListener('ha-picker-request', event => {
    accepted(event.detail);
    element.state = {...state, value: event.detail.value};
  });
  expect(root.querySelector<HTMLElement>('.overline')!.hidden).toBe(false);
  await button('Area Porch').click();
  await userEvent.fill(search('Search'), 'sotano');
  await expect.element(match('Utility room Sótano')).toBeVisible();
  await expect.element(match('Porch')).not.toBeInTheDocument();
  await userEvent.keyboard('{Enter}');
  expect(accepted).toHaveBeenCalledExactlyOnceWith({kind: 'area', reason: 'select', value: 'utility'});
  await expect.element(button('Area Utility room Sótano')).toBeVisible();
  expect(root.activeElement).toBe(root.querySelector('.trigger'));
  expect(root.querySelector<HTMLElement>('.overline')!.hidden).toBe(true);
  expect(root.querySelector('.field')!.getBoundingClientRect().height).toBe(56);
  await button('Clear selection').click();
  expect(element.state?.value).toBeNull();
  expect(root.querySelector('.field .detail')).toBeNull();
});

test('offers an area creation suggestion without changing selection and permits a veto', async () => {
  const state = areaPickerState({label: 'Area', value: 'hall', allowAddArea: true, options: [{id: 'hall', label: 'Hall'}]});
  const element = await mount(state, 360, 800);
  const added = vi.fn();
  const selected = vi.fn();
  let veto = true;
  element.addEventListener('ha-area-picker-add-request', event => {
    added(event.detail);
    expect(event.composed && event.cancelable && event.bubbles).toBe(true);
    expect(Object.isFrozen(event.detail)).toBe(true);
    if (veto) event.preventDefault();
  });
  element.addEventListener('ha-picker-request', event => selected(event.detail));
  await button('Area Hall').click();
  await expect.element(match('Add new area…')).toHaveAttribute('aria-posinset', '2');
  await userEvent.fill(search('Search'), 'Garden $& <b>');
  const action = match("Add new area 'Garden $& <b>'");
  await expect.element(action).toBeVisible();
  expect(action.element().querySelector('b')).toBeNull();
  expect(action.element().getBoundingClientRect().height).toBe(48);
  await expect.element(page.getByRole('status')).toHaveTextContent('No areas found for ‘Garden $& <b>’');
  await userEvent.keyboard('{Enter}');
  expect(added).toHaveBeenLastCalledWith({suggestedName: 'Garden $& <b>'});
  await expect.element(popup('Area')).toBeVisible();
  await expect.element(search('Search')).toHaveValue('Garden $& <b>');
  expect(element.state?.value).toBe('hall');

  veto = false;
  await action.click();
  await expect.element(popup('Area')).not.toBeInTheDocument();
  expect(added).toHaveBeenCalledTimes(2);
  expect(selected).not.toHaveBeenCalled();
  expect(element.shadowRoot!.activeElement?.className).toBe('trigger');

  element.state = areaPickerState({...state, options: [
    ...state.options, ...Array.from({length: 30}, (_, index) => ({id: `area-${index}`, label: `Area ${index}`})),
  ]});
  await button('Area Hall').click();
  const last = match('Add new area…');
  await expect.element(last).not.toBeInTheDocument();
  await userEvent.keyboard('{End}');
  await expect.element(last).toHaveAttribute('aria-posinset', '32');
  const list = element.shadowRoot!.querySelector('.list')!;
  expect(last.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(list.getBoundingClientRect().bottom);
  await userEvent.keyboard('{Enter}');
  expect(added).toHaveBeenLastCalledWith({suggestedName: null});
  expect(element.state?.value).toBe('hall');
});

test('withdraws the area creation action from a live list and ignores its old row', async () => {
  const state = areaPickerState({label: 'Area', allowAddArea: true});
  const element = await mount(state);
  const added = vi.fn();
  element.addEventListener('ha-area-picker-add-request', event => added(event.detail));
  await trigger('Area').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('No areas available');
  const row = match('Add new area…').element() as HTMLElement;
  element.state = {...state, allowAddArea: false};
  await element.updateComplete;
  row.click();
  await expect.element(match('Add new area…')).not.toBeInTheDocument();
  expect(added).not.toHaveBeenCalled();
  expect(element.state?.value).toBeNull();
});

test('keeps entity IDs in the matching options and contextual descriptions in the field', async () => {
  const option = {id: 'sensor.meter', label: 'Meter', description: 'sensor.meter', iconPath};
  const state = entityPickerState({label: 'Entity', value: option.id, options: [option]});
  const element = await mount(state, 390, 723);
  const control = trigger('Entity');
  await expect.element(control).toHaveAccessibleName('Entity Meter');
  const icon = control.element().querySelector('svg')!;
  expect(getComputedStyle(icon).marginInlineStart).toBe('4px');
  await control.click();
  await search('Search').fill(option.id);
  await expect.element(page.getByRole('option', {name: 'Meter sensor.meter'})).toBeVisible();
  await userEvent.keyboard('{Escape}');
  element.state = entityPickerState({...state, options: [{...option, description: 'Kitchen'}]});
  await expect.element(control).toHaveAccessibleName('Entity Meter Kitchen');
});

test('places the required marker in the field and retains a disabled registry warning', async () => {
  const state = entityPickerState({label: 'Entity', required: true});
  const element = await mount(state, 390, 723);
  const root = element.shadowRoot!;
  const label = root.querySelector('#picker-label')!;
  const mark = root.querySelector<HTMLElement>('.placeholder .required')!;
  expect(label.textContent).toBe('Entity');
  expect(mark.textContent).toBe('*');
  expect(getComputedStyle(mark).color).toBe(getComputedStyle(mark.parentElement!).color);

  element.style.setProperty('--ha-color-fill-warning-quiet-resting', '#fff0e4');
  element.style.setProperty('--mdc-text-field-disabled-ink-color', '#a0a0a0');
  element.state = entityPickerState({...state, value: 'sensor.removed', disabled: true});
  await element.updateComplete;
  const control = trigger('Entity');
  await expect.element(control).toBeDisabled();
  expect(root.querySelector('.required')).toBeNull();
  expect(root.querySelector('.icon-button')).toBeNull();
  expect(getComputedStyle(label).color).toBe('rgb(160, 160, 160)');
  const field = root.querySelector<HTMLElement>('[part=field]')!;
  expect(getComputedStyle(field).backgroundColor).toBe('rgb(255, 240, 228)');
  expect(getComputedStyle(field).opacity).toBe('0.5');
  expect(getComputedStyle(control.element()).opacity).toBe('0.5');
  field.click();
  expect(root.querySelector('[part=panel]')).toBeNull();
  expect(element.state?.value).toBe('sensor.removed');

  element.state = areaPickerState({label: 'Area', value: 'removed', required: true, disabled: true});
  await element.updateComplete;
  const areaMark = root.querySelector<HTMLElement>('.overline .required')!;
  expect(areaMark.textContent).toBe('*');
  expect(getComputedStyle(areaMark).color).toBe(getComputedStyle(areaMark.parentElement!).color);
  await expect.element(trigger('Area')).toBeDisabled();
  await expect.element(trigger('Area')).toHaveAccessibleDescription('removed');
  expect(getComputedStyle(field).backgroundColor).toBe('rgb(255, 240, 228)');
});

test('keeps an unknown entity ID visible and restores its label when it reappears', async () => {
  const value = 'sensor.removed';
  const state = entityPickerState({label: 'الكيان', description: 'اختر مستشعرًا', locale: 'ar', value});
  const element = await mount(state, 390, 723);
  element.dir = 'rtl';
  const observed = vi.fn();
  element.addEventListener('ha-picker-request', observed);
  const control = trigger('الكيان');
  const field = element.shadowRoot!.querySelector('[part=field]')!;
  await expect.element(control).toHaveAccessibleName('الكيان sensor.removed تم تحديد كيان غير معروف');
  await expect.element(control).toHaveAccessibleDescription('اختر مستشعرًا');
  await expect.element(page.getByText(value, {exact: true})).toBeVisible();
  expect(field.hasAttribute('data-missing')).toBe(true);
  element.state = entityPickerState({...state, options: [{id: value, label: 'الطاقة'}]});
  await expect.element(control).toHaveAccessibleName('الكيان الطاقة');
  expect(field.hasAttribute('data-missing')).toBe(false);
  expect(element.state?.value).toBe(value);
  expect(observed).not.toHaveBeenCalled();
});

test('renders missing and empty area data, keeps the opening surface across resize and closes safely', async () => {
  const element = await mount(areaPickerState({label: 'Area', value: 'missing', options: []}), 360, 760);
  element.dir = 'rtl';
  const observed = vi.fn();
  element.addEventListener('ha-picker-request', event => observed(event.detail));
  await expect.element(trigger('Area')).toHaveAccessibleName('Area Unknown area selected');
  await expect.element(trigger('Area')).toHaveAccessibleDescription('missing');
  expect(element.state?.value).toBe('missing');
  const field = element.shadowRoot!.querySelector('[part=field]')!;
  expect(field.getBoundingClientRect().height).toBe(56);
  expect(field.querySelector('#picker-value')?.getAttribute('title')).toBe('missing');
  expect(field.querySelector('#picker-missing-id')?.hasAttribute('hidden')).toBe(true);
  await trigger('Area').click();
  const sheet = element.shadowRoot!.querySelector('dialog')!;
  expect(sheet.matches(':modal')).toBe(true);
  const status = page.getByRole('status');
  await expect.element(status).toHaveTextContent('No areas available');
  const emptyRow = status.element();
  const emptyIcon = emptyRow.querySelector('svg')!;
  expect(emptyIcon.getAttribute('aria-hidden')).toBe('true');
  const emptyPath = emptyIcon.querySelector('path')!.getAttribute('d');
  await userEvent.fill(search('Search'), 'floor');
  await expect.element(status).toHaveTextContent('No areas found for ‘floor’');
  expect(status.element()).toBe(emptyRow);
  expect(status.element().querySelector('svg path')?.getAttribute('d')).not.toBe(emptyPath);
  element.state = areaPickerState({...element.state!, labels: {...element.state!.labels, noMatches: 'Ask your administrator <b>'}});
  await expect.element(status).toHaveTextContent('Ask your administrator <b>');
  expect(status.element().querySelector('b')).toBeNull();
  await expect.element(search('Search')).toHaveValue('floor');
  expect((await axe.run(element)).violations.map(({id}) => id)).toEqual([]);
  element.state = areaPickerState({...element.state!, options: [{id: 'porch', label: 'Porch', description: 'Ground floor'}]});
  await userEvent.fill(search('Search'), 'floor');
  await expect.element(match(/Porch/)).toBeVisible();
  expect((await axe.run(element)).violations.map(({id}) => id)).toEqual([]);
  expect(getComputedStyle(document.body).overflowY).toBe('hidden');
  await page.viewport(1280, 800);
  expect(element.shadowRoot?.querySelector('dialog')).toBe(sheet);
  expect(sheet.matches(':modal')).toBe(true);
  expect(getComputedStyle(document.body).overflowY).toBe('hidden');
  await expect.element(search('Search')).toHaveValue('floor');
  await page.viewport(360, 760);
  expect(element.shadowRoot?.querySelector('dialog')).toBe(sheet);
  expect(sheet.matches(':modal')).toBe(true);
  expect(getComputedStyle(document.body).overflowY).toBe('hidden');
  await button('Close').click();
  expect(getComputedStyle(document.body).overflowY).not.toBe('hidden');
  expect(element.shadowRoot!.activeElement?.className).toBe('trigger');
  expect(observed).not.toHaveBeenCalled();

  await page.viewport(1280, 800);
  await trigger('Area').click();
  const anchored = element.shadowRoot!.querySelector('.popup')!;
  expect(anchored.matches(':popover-open')).toBe(true);
  await userEvent.fill(search('Search'), 'floor');
  await page.viewport(360, 760);
  expect(element.shadowRoot!.querySelector('.popup')).toBe(anchored);
  expect(anchored.matches(':popover-open')).toBe(true);
  await expect.element(search('Search')).toHaveValue('floor');
  await userEvent.keyboard('{Escape}');
  await expect.element(popup('Area')).not.toBeInTheDocument();
  await trigger('Area').click();
  const dialog = element.shadowRoot!.querySelector('dialog')!;
  element.remove();
  expect(dialog.open).toBe(false);
});

test.each([[390, 723], [412, 828], [412, 514]])(
  'keeps the native opening surface and search at %i × %i when crossing the breakpoint',
  async (width, height) => {
    const element = await mount(areaPickerState({
      label: 'Area', options: [{id: 'porch', label: 'Porch'}],
    }), width, height);
    await trigger('Area').click();
    const sheet = element.shadowRoot!.querySelector('dialog')!;
    await userEvent.fill(search('Search'), 'Porch');
    await page.viewport(1280, 840);
    expect(element.shadowRoot!.querySelector('dialog')).toBe(sheet);
    expect(sheet.matches(':modal')).toBe(true);
    await expect.element(search('Search')).toHaveValue('Porch');
    await button('Close').click();

    await trigger('Area').click();
    const anchored = element.shadowRoot!.querySelector('.popup')!;
    await userEvent.fill(search('Search'), 'Porch');
    await page.viewport(width, height);
    expect(element.shadowRoot!.querySelector('.popup')).toBe(anchored);
    expect(anchored.matches(':popover-open')).toBe(true);
    await expect.element(search('Search')).toHaveValue('Porch');
  },
);

test('moves by a keyboard page in short lists and skips disabled options', async () => {
  const options = Array.from({length: 12}, (_, index) => ({
    id: `item-${index}`, label: `Item ${index}`, disabled: index === 1,
  }));
  const element = await mount(genericPickerState({label: 'Item', options}));
  const root = element.shadowRoot!;
  const active = () => root.querySelector('input')!.getAttribute('aria-activedescendant');
  const documentKey = vi.fn();
  const listener = new AbortController();
  document.addEventListener('keydown', documentKey, {signal: listener.signal});
  try {
    await trigger('Item').click();
    await userEvent.keyboard('{PageUp}');
    expect(active()).toBeNull();
    await userEvent.keyboard('{PageDown}');
    expect(active()).toBe('option-11');
    await userEvent.keyboard('{PageDown}');
    expect(active()).toBe('option-12');
    await userEvent.keyboard('{PageUp}');
    expect(active()).toBe('option-1');
    expect(documentKey).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await trigger('Item').click();
    expect(active()).toBeNull();
    await userEvent.keyboard('{ArrowUp}');
    expect(active()).toBe('option-12');
    await userEvent.keyboard('{ArrowUp}');
    expect(active()).toBe('option-11');
  } finally {
    listener.abort();
  }
});

test('keeps the virtual keyboard page range when filtering and reversing direction', async () => {
  const options = Array.from({length: 72}, (_, index) => ({
    id: `item-${index}`, label: `${index % 2 === 0 ? 'Sample' : 'Other'} ${String(index).padStart(3, '0')}`,
    disabled: index === 1 || index % 13 === 4,
  }));
  const element = await mount(genericPickerState({label: 'Item', options}), 412, 514);
  const root = element.shadowRoot!;
  const input = () => root.querySelector('input')!;
  const active = () => root.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent?.trim();
  const list = () => root.querySelector<HTMLElement>('.list')!;
  await trigger('Item').click();
  await userEvent.keyboard('{PageDown}');
  expect(active()).toBe('Other 033');
  expect(list().scrollTop).toBeGreaterThan(0);
  expect(root.activeElement).toBe(input());

  const scrollList = list();
  const scrollTop = vi.spyOn(scrollList, 'scrollTop', 'get').mockReturnValue(scrollList.scrollHeight + 2000);
  input().dispatchEvent(new KeyboardEvent('keydown', {key: 'PageUp', cancelable: true}));
  scrollTop.mockRestore();
  await element.updateComplete;
  expect(active()).toBe('Sample 032');

  await userEvent.fill(search('Search'), 'Sample');
  expect(list().scrollTop).toBe(0);
  await userEvent.keyboard('{PageDown}');
  expect(active()).toBe('Sample 066');
  await userEvent.keyboard('{PageDown}');
  expect(active()).toBe('Sample 070');
  await userEvent.keyboard('{PageUp}');
  expect(active()).toBe('Sample 000');
  const requests = vi.fn();
  element.addEventListener('ha-picker-request', event => requests(event.detail));
  await userEvent.fill(search('Search'), 'Nothing matches');
  await userEvent.keyboard('{PageDown}{Enter}');
  expect(active()).toBeUndefined();
  expect(requests).not.toHaveBeenCalled();
});

test('selects a sole enabled option with Enter before any navigation', async () => {
  const primary = {id: 'one', label: 'Primary'};
  const single = genericPickerState({label: 'Item', options: [primary]});
  const element = await mount(single, 390, 723);
  const observed = vi.fn();
  element.addEventListener('ha-picker-request', event => observed(event.detail));
  const active = () => element.shadowRoot!.querySelector('input')?.getAttribute('aria-activedescendant');

  await trigger('Item').click();
  expect(active()).toBeNull();
  await userEvent.keyboard('{Enter}');
  expect(observed).toHaveBeenCalledExactlyOnceWith({kind: 'generic', reason: 'select', value: 'one'});
  await expect.element(popup('Item')).not.toBeInTheDocument();

  element.state = genericPickerState({...single, options: [{...primary, disabled: true}]});
  await trigger('Item').click();
  await userEvent.keyboard('{Enter}');
  expect(observed).toHaveBeenCalledTimes(1);
  await expect.element(popup('Item')).toBeVisible();

  element.state = genericPickerState({...single, options: [primary, {id: 'two', label: 'Secondary', disabled: true}]});
  await element.updateComplete;
  await userEvent.keyboard('{Enter}');
  expect(observed).toHaveBeenCalledTimes(1);
  await expect.element(popup('Item')).toBeVisible();

  await userEvent.keyboard('Primary');
  await expect.element(search('Search')).toHaveValue('Primary');
  await userEvent.keyboard('{Enter}');
  expect(observed).toHaveBeenCalledTimes(2);
  expect(observed).toHaveBeenLastCalledWith({kind: 'generic', reason: 'select', value: 'one'});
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
  await userEvent.keyboard('{End}');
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

test.each(['ltr', 'rtl'])('keeps compact picker controls inside physical safe areas in %s', async direction => {
  const options = Array.from({length: 32}, (_, index) => ({id: `area-${index}`, label: `Workshop ${index}`}));
  const element = await mount(areaPickerState({label: 'Area', options}), 828, 412);
  element.dir = direction;
  element.style.setProperty('--safe-area-inset-top', '57px');
  element.style.setProperty('--safe-area-inset-right', '65px');
  element.style.setProperty('--safe-area-inset-bottom', '21px');
  element.style.setProperty('--safe-area-inset-left', '39px');

  await trigger('Area').click();
  const root = element.shadowRoot!;
  const sheet = bounds('panel');
  expect([sheet.left, sheet.right, sheet.top, sheet.bottom]).toEqual([114, 714, 57, 412]);
  const field = bounds('search');
  expect([field.left, field.right, field.top]).toEqual([169, 633, 73]);
  const list = bounds('list');
  expect([list.left, list.right, list.bottom]).toEqual([153, 649, 391]);
  const clip = root.querySelector('.list-wrapper')!.getBoundingClientRect();
  expect(clip.top).toBe(field.bottom);
  expect(list.top - clip.top).toBe(12);

  await userEvent.fill(search('Search'), 'Workshop');
  await userEvent.keyboard('{End}');
  const input = root.querySelector('input')!;
  const active = root.getElementById(input.getAttribute('aria-activedescendant')!)!;
  expect(active.textContent).toContain('Workshop 31');
  expect(active.getBoundingClientRect().bottom).toBeLessThanOrEqual(list.bottom);
  expect(list.bottom - active.getBoundingClientRect().bottom).toBeLessThanOrEqual(1);

  function bounds(part: string) {
    return root.querySelector(`[part="${part}"]`)!.getBoundingClientRect();
  }
});

test('shows scroll fades only where options can be reached beyond the visible list', async () => {
  const options = Array.from({length: 16}, (_, index) => ({
    id: `example-${index}`, label: index === 3 ? 'Unique filter needle' : `Example entry ${index}`,
  }));
  const element = await mount(genericPickerState({label: 'Item', options}), 360, 800);
  element.style.setProperty('--ha-color-border-neutral-quiet', '#123456');
  const root = element.shadowRoot!;
  await button('Item').click();
  const list = root.querySelector<HTMLElement>('[part=list]')!;
  const wrapper = list.parentElement!;
  const fades = () => [wrapper.hasAttribute('data-top'), wrapper.hasAttribute('data-bottom')];
  await expect.poll(fades).toEqual([false, true]);
  const overlay = wrapper.querySelector('.fade-bottom')!;
  expect(overlay.getAttribute('aria-hidden')).toBe('true');
  expect(getComputedStyle(overlay).pointerEvents).toBe('none');
  expect(overlay.getBoundingClientRect().height).toBe(8);
  const openHeight = list.clientHeight;
  expect(getComputedStyle(list).paddingBlockEnd).toBe('32px');

  list.scrollTop = 4;
  await expect.poll(fades).toEqual([false, true]);
  expect(list.clientHeight).toBe(openHeight);
  list.scrollTop = 5;
  await expect.poll(fades).toEqual([true, true]);
  expect(list.clientHeight).toBe(openHeight - 1);
  expect(getComputedStyle(list).borderBlockStartColor).toBe('rgb(18, 52, 86)');
  list.scrollTop = list.scrollHeight;
  await expect.poll(fades).toEqual([true, false]);
  expect(lastOptionGap()).toBe(32);
  await userEvent.fill(search('Search'), 'Unique filter needle');
  await expect.element(match('Unique filter needle')).toBeVisible();
  await expect.poll(fades).toEqual([false, false]);
  expect(getComputedStyle(list).paddingBlockEnd).toBe('0px');
  await button('Clear search').click();
  await expect.poll(fades).toEqual([false, true]);
  expect(getComputedStyle(list).paddingBlockEnd).toBe('32px');

  await userEvent.keyboard('{End}');
  await expect.element(match('Example entry 15')).toBeVisible();
  await expect.poll(lastOptionGap).toBeGreaterThanOrEqual(0);
  expect(lastOptionGap()).toBeLessThanOrEqual(1);
  await userEvent.keyboard('{Home}');
  await expect.poll(fades).toEqual([false, true]);

  element.style.setProperty('--safe-area-inset-bottom', '40px');
  expect(list.getBoundingClientRect().bottom).toBe(760);
  expect(getComputedStyle(list).paddingBlockEnd).toBe('40px');
  list.scrollTop = list.scrollHeight;
  await expect.poll(lastOptionGap).toBe(40);
  await userEvent.fill(search('Search'), 'Unique filter needle');
  expect(list.getBoundingClientRect().bottom).toBe(760);
  expect(getComputedStyle(list).paddingBlockEnd).toBe('0px');
  await button('Clear search').click();

  await page.viewport(360, 980);
  await expect.poll(fades).toEqual([false, false]);
  await page.viewport(360, 800);
  await expect.poll(fades).toEqual([false, true]);

  function lastOptionGap() {
    const option = root.querySelector('[aria-posinset="16"]');
    return option ? list.getBoundingClientRect().bottom - option.getBoundingClientRect().bottom : -Infinity;
  }
});

test('retains the native lower fade when filtering a long compact icon catalog', async () => {
  const options = Array.from({length: 40}, (_, index) => ({
    id: `mdi:sample-${index}`, label: `Sample ${index}`, iconPath,
  }));
  const long = await mount(iconPickerState({label: 'Icon', options, allowCustomValue: true}), 390, 723);
  await button('Icon').click();
  const longRoot = long.shadowRoot!;
  const longFade = longRoot.querySelector<HTMLElement>('.fade-bottom')!;
  await expect.poll(() => getComputedStyle(longFade).opacity).toBe('1');
  await userEvent.fill(search('Search | Add custom item'), 'laboratory:unknown-zeta');
  await expect.element(match('laboratory:unknown-zeta')).toBeVisible();
  await expect.poll(() => getComputedStyle(longFade).opacity).toBe('1');
  longRoot.querySelector<HTMLButtonElement>('.sheet-close')!.click();
  long.remove();

  const short = await mount(iconPickerState({label: 'Icon', options: options.slice(0, 1), allowCustomValue: true}), 412, 828);
  await button('Icon').click();
  const shortRoot = short.shadowRoot!;
  await userEvent.fill(search('Search | Add custom item'), 'laboratory:unknown-zeta');
  await expect.element(match('laboratory:unknown-zeta')).toBeVisible();
  expect(getComputedStyle(shortRoot.querySelector('.fade-bottom')!).opacity).toBe('0');
});

test('keeps the native desktop icon list height and lower fade after filtering', async () => {
  const options = Array.from({length: 40}, (_, index) => ({
    id: `mdi:sample-${index}`, label: `Sample ${index}`, iconPath,
  }));
  const element = await mount(iconPickerState({label: 'Icon', options, allowCustomValue: true}), 1280, 840);
  await button('Icon').click();
  const root = element.shadowRoot!;
  const wrapper = root.querySelector<HTMLElement>('.popup .list-wrapper')!;
  const fade = root.querySelector<HTMLElement>('.popup .fade-bottom')!;
  await expect.poll(() => getComputedStyle(fade).opacity).toBe('1');
  const initialHeight = wrapper.getBoundingClientRect().height;
  await userEvent.fill(search('Search | Add custom item'), 'laboratory:unknown-zeta');
  await expect.element(match('laboratory:unknown-zeta')).toBeVisible();
  expect(wrapper.getBoundingClientRect().height).toBe(initialHeight);
  await expect.poll(() => getComputedStyle(fade).opacity).toBe('1');
  element.remove();

  const short = await mount(iconPickerState({label: 'Icon', options: options.slice(0, 1), allowCustomValue: true}), 1280, 840);
  await button('Icon').click();
  const shortFade = short.shadowRoot!.querySelector<HTMLElement>('.popup .fade-bottom')!;
  await userEvent.fill(search('Search | Add custom item'), 'laboratory:unknown-zeta');
  await expect.element(match('laboratory:unknown-zeta')).toBeVisible();
  expect(getComputedStyle(shortFade).opacity).toBe('0');
});

test('accepts a bounded custom icon as an app-owned value and preserves focus on veto', async () => {
  const config = {label: 'Icon', value: 'mdi:home', options: [
    {id: 'mdi:home', label: 'Home', iconPath},
    {id: 'mdi:unmapped', label: 'Unmapped'},
    {id: 'mdi:lock', label: 'Lock', iconPath, disabled: true},
  ]};
  const state = iconPickerState({...config, allowCustomValue: true});
  const element = await mount(state);
  const request = vi.fn();
  const fetch = vi.spyOn(window, 'fetch');
  let veto = true;
  element.addEventListener('ha-picker-request', event => {
    request(event.detail);
    if (veto) event.preventDefault();
    else element.state = {...state, value: event.detail.value};
  });
  await trigger('Icon').click();
  const input = search('Search | Add custom item');
  await userEvent.fill(input, 'mdi:<svg>');
  await expect.element(match('mdi:<svg>')).toHaveTextContent('mdi:<svg>');
  expect(match('mdi:<svg>').element().querySelector('svg')).toBeNull();
  await userEvent.fill(input, 'mdi:home');
  await expect.element(match('Home')).toHaveAttribute('aria-selected', 'true');
  expect(match('Home').element().querySelectorAll('svg')).toHaveLength(1);
  await expect.element(match('mdi:home')).toHaveAttribute('aria-selected', 'false');
  expect(match('mdi:home').element().querySelectorAll('svg')).toHaveLength(1);
  await userEvent.fill(input, 'mdi:unmapped');
  await expect.element(match('Unmapped')).toBeVisible();
  expect(match('Unmapped').element().querySelector('.icon-placeholder')).not.toBeNull();
  await userEvent.fill(input, 'mdi:lock');
  await expect.element(match('Lock')).toHaveAttribute('aria-disabled', 'true');
  expect(element.shadowRoot!.querySelectorAll('[role=option]')).toHaveLength(1);
  await userEvent.keyboard('{Enter}');
  expect(request).not.toHaveBeenCalled();

  await userEvent.fill(input, 'local:porch');
  await expect.element(match('local:porch')).toBeVisible();
  const customRow = match('local:porch').element();
  expect(customRow.querySelector('.icon-placeholder')).toBeNull();
  expect(customRow.querySelector('.copy')!.getBoundingClientRect().x - customRow.getBoundingClientRect().x).toBe(32);
  await expect.element(page.getByRole('status')).not.toBeInTheDocument();
  await userEvent.keyboard('{Enter}');
  expect(element.state!.value).toBe('mdi:home');
  expect(element.shadowRoot!.activeElement).toBe(input.element());

  element.state = iconPickerState({...config, options: state.options, allowCustomValue: false});
  await expect.element(match('local:porch')).not.toBeInTheDocument();
  element.state = state;
  await expect.element(match('local:porch')).toBeVisible();
  veto = false;
  await userEvent.keyboard('{Enter}');
  await expect.element(popup('Icon')).not.toBeInTheDocument();
  await expect.element(trigger('Icon')).toHaveAccessibleName('Icon local:porch');
  expect(trigger('Icon').element().querySelector('.icon-placeholder')).toBeNull();
  expect(trigger('Icon').element().querySelector('.copy')!.getBoundingClientRect().x - trigger('Icon').element().getBoundingClientRect().x).toBe(24);
  expect(element.shadowRoot!.activeElement).toBe(trigger('Icon').element());
  expect(request.mock.calls).toEqual(Array.from({length: 2}, () => [{kind: 'icon', reason: 'select', value: 'local:porch'}]));

  await trigger('Icon').click();
  await userEvent.fill(input, 'Back arrow');
  await expect.element(match('Back arrow')).toBeVisible();
  await userEvent.keyboard('{Enter}');
  expect(request).toHaveBeenLastCalledWith({kind: 'icon', reason: 'select', value: 'Back arrow', custom: true});
  await expect.element(trigger('Icon')).toHaveAccessibleName('Icon Back arrow');
  expect(trigger('Icon').element().querySelector('.icon-placeholder')).not.toBeNull();
  await trigger('Icon').click();
  await userEvent.fill(input, 'Back arrow');
  await expect.element(match('Back arrow')).toHaveAttribute('aria-selected', 'true');
  expect(match('Back arrow').element().querySelector('.icon-placeholder')).not.toBeNull();
  await userEvent.keyboard('{Escape}');
  expect(fetch).not.toHaveBeenCalled();
});

test('shows localized icon sections until the catalog is filtered', async () => {
  const state = iconPickerState({label: 'Icono', locale: 'es', value: 'local:porch', suggestedIcons: ['mdi:lamp', 'local:porch'], options: [
    {id: 'mdi:lamp', label: 'Lámpara', iconPath}, {id: 'mdi:lock', label: 'Cerradura'},
  ]});
  const element = await mount(state, 390, 723);
  const root = element.shadowRoot!;
  const titles = () => [...root.querySelectorAll('.group-title')].map(title => title.textContent.trim());
  const customFontMetrics = document.createElement('style');
  customFontMetrics.textContent = '.list .group-title[data-icon-section] {line-height: 20px;}';
  root.append(customFontMetrics);
  await expect.element(trigger('Icono')).toHaveAccessibleName('Icono local:porch');
  const vetoClear = vi.fn((event: CustomEvent) => event.preventDefault());
  element.addEventListener('ha-picker-request', vetoClear, {once: true});
  await button('Borrar selección').click();
  expect(vetoClear).toHaveBeenCalledOnce();
  expect(element.state?.value).toBe('local:porch');
  await trigger('Icono').click();
  expect(titles()).toEqual(['Sugeridos', 'Todos los iconos']);
  const clipTop = () => root.querySelector('.list-wrapper')!.getBoundingClientRect().top;
  const searchBottom = root.querySelector('.search')!.getBoundingClientRect().bottom;
  expect(clipTop() - searchBottom).toBe(12);
  expect(root.querySelector('[data-icon-section]')!.getBoundingClientRect().height).toBe(28);
  await expect.element(match('Lámpara')).toHaveAccessibleDescription('Sugeridos');
  await expect.element(match('Cerradura')).toHaveAccessibleDescription('Todos los iconos');
  const input = search();
  await userEvent.fill(input, 'cerradura');
  await expect.element(match('Cerradura')).toBeVisible();
  expect(clipTop()).toBe(searchBottom);
  await userEvent.fill(input, 'local');
  await expect.element(page.getByRole('status')).toHaveTextContent('No hay coincidencias');
  expect(titles()).toEqual([]);
  await button('Borrar búsqueda').click();
  await expect.element(match('local:porch')).toHaveAttribute('aria-selected', 'true');
  element.state = iconPickerState({...state, suggestedIcons: ['mdi:lock'], labels: {...state.labels, suggestedIcons: 'Favoritos'}});
  await expect.poll(titles).toEqual(['Favoritos', 'Todos los iconos']);
  await expect.element(match('local:porch')).not.toBeInTheDocument();
});

test('centers the accepted area and starts keyboard navigation from it after clearing search', async () => {
  const options = Array.from({length: 72}, (_, index) => ({id: 'area_'+index, label: 'Area '+index, disabled: index === 37}));
  const state = areaPickerState({label: 'Area', value: 'area_36', options});
  const element = await mount(state, 412, 514);
  const root = element.shadowRoot!;
  const input = search('Search');
  const currentOption = () => input.element().getAttribute('aria-activedescendant');
  const centerDifference = () => {
    const row = root.querySelector('.option[aria-selected="true"]');
    const list = root.querySelector('.list');
    if (!row || !list) return Infinity;
    const {top, bottom} = row.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    return Math.abs((top + bottom - viewport.top - viewport.bottom) / 2);
  };
  const requests = vi.fn();
  element.addEventListener('ha-picker-request', requests);
  await trigger('Area').click();
  await expect.poll(centerDifference).toBeLessThanOrEqual(1);
  expect(currentOption()).toBeNull();
  await userEvent.keyboard('{ArrowUp}');
  expect(currentOption()).toBeNull();
  await userEvent.keyboard('{ArrowDown}');
  expect(currentOption()).toBe('option-37');
  await userEvent.keyboard('{ArrowDown}');
  expect(currentOption()).toBe('option-39');
  await userEvent.fill(input, 'Area 10');
  await expect.element(match('Area 10')).toBeVisible();
  expect(currentOption()).toBe('option-1');
  await button('Clear search').click();
  await expect.poll(centerDifference).toBeLessThanOrEqual(1);
  expect(currentOption()).toBeNull();
  await userEvent.keyboard('{Enter}');
  await expect.element(input).not.toBeInTheDocument();
  expect(requests).not.toHaveBeenCalled();

  element.state = areaPickerState({...state, value: 'area_0'});
  await trigger('Area').click();
  await userEvent.keyboard('{Enter}');
  await expect.element(input).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  expect(currentOption()).toBe('option-1');
});

test('aligns a suggested icon at the end of the scroller after font metrics change and search clears', async () => {
  const options = Array.from({length: 24}, (_, index) => ({id: 'mdi:sample-'+index, label: 'Icon '+index}));
  const value = 'mdi:sample-16';
  const element = await mount(iconPickerState({label: 'Icon', value, suggestedIcons: options.slice(0, 20).map(option => option.id), options}), 412, 514);
  const root = element.shadowRoot!;
  const listBottomGap = () => {
    const row = root.querySelector('.option[aria-selected="true"]');
    const list = root.querySelector('.list');
    return row && list ? list.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom : Infinity;
  };
  const headingMetrics = document.createElement('style');
  headingMetrics.textContent = `
    .list :is(.group-title[data-icon-section], .icon-section-metrics > div) {
      line-height: var(--test-icon-heading-line-height, 20px);
    }
    .list .icon-section-metrics > div:nth-child(2) {
      line-height: var(--test-catalog-heading-line-height, 20px);
    }`;
  root.append(headingMetrics);

  await trigger('Icon').click();
  await expect.poll(listBottomGap).toBeCloseTo(0, 1);
  const list = root.querySelector<HTMLElement>('.list')!;
  const input = search('Search');
  const initialScroll = list.scrollTop;
  const heightOf = (position: number) => root.querySelector('.icon-section-metrics')?.children[position].getBoundingClientRect().height;
  const settleMetrics = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  element.style.setProperty('--test-catalog-heading-line-height', '24px');
  await expect.poll(() => heightOf(1)).toBe(32);
  await settleMetrics();
  expect(list.scrollTop).toBe(initialScroll);
  const activeId = () => input.element().getAttribute('aria-activedescendant');
  await userEvent.keyboard('{ArrowDown}');
  expect(activeId()).toBe('option-17');
  element.style.setProperty('--test-icon-heading-line-height', '16px');
  await expect.poll(() => list.scrollTop).toBe(initialScroll - 4);
  await expect.poll(listBottomGap).toBeCloseTo(0, 1);
  expect(activeId()).toBe('option-17');

  list.scrollTop -= 60;
  list.dispatchEvent(new Event('scroll'));
  await element.updateComplete;
  const manualScroll = list.scrollTop;
  element.style.setProperty('--test-icon-heading-line-height', '20px');
  await expect.poll(() => heightOf(0)).toBe(28);
  await settleMetrics();
  expect(list.scrollTop).toBe(manualScroll);
  await userEvent.fill(input, 'mdi:sample-23');
  await expect.element(match('Icon 23')).toBeVisible();
  await button('Clear search').click();
  await expect.poll(listBottomGap).toBeCloseTo(0, 1);
  expect(root.activeElement).toBe(input.element());

  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(activeId()).toBe('option-18');
  const movedScroll = list.scrollTop;
  element.style.setProperty('--test-icon-heading-line-height', '16px');
  await expect.poll(() => heightOf(0)).toBe(24);
  await settleMetrics();
  expect(list.scrollTop).toBe(movedScroll);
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
  const backdrop = () => getComputedStyle(ready(), '::backdrop');
  expect(backdrop().backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(backdrop().backdropFilter).toBe('brightness(0.68)');
  element.style.setProperty('--ha-bottom-sheet-scrim-color', '#123456');
  element.style.setProperty('--ha-bottom-sheet-scrim-backdrop-filter', 'blur(2px)');
  expect(backdrop().backgroundColor).toBe('rgb(18, 52, 86)');
  expect(backdrop().backdropFilter).toBe('blur(2px)');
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

test('selects live theme aliases and opaque custom colors in the same modal search', async () => {
  const element = await mount(colorPickerState({label: 'Color', labels: {placeholder: 'Color'}}), 360, 800);
  element.style.setProperty('--primary-color', '#00639c');
  const root = element.shadowRoot!;
  const requests = vi.fn();
  element.addEventListener('ha-picker-request', event => {
    requests(event.detail);
    if (!event.defaultPrevented) element.state = {...element.state!, value: event.detail.value};
  });
  await button('Color').click();
  const scope = page.elementLocator(element);
  const primary = scope.getByRole('option', {name: 'Primary', exact: true});
  const swatch = primary.element().querySelector('[part=color-swatch]')!;
  expect(getComputedStyle(swatch).backgroundColor).toBe('rgb(0, 99, 156)');
  expect(getComputedStyle(swatch).borderRadius).toBe('50%');
  expect(swatch.getBoundingClientRect().width).toBe(20);
  await primary.click();
  expect(requests).toHaveBeenLastCalledWith({kind: 'color', reason: 'select', value: 'primary'});
  const preview = root.querySelector('.trigger [part=color-swatch]')!;
  expect(getComputedStyle(preview).backgroundColor).toBe('rgb(0, 99, 156)');
  element.style.setProperty('--primary-color', '#aabbcc');
  expect(getComputedStyle(preview).backgroundColor).toBe('rgb(170, 187, 204)');
  await button('Color Primary').click();
  await search('Search').fill('transparent');
  const status = scope.getByRole('status');
  await expect.element(status).toHaveTextContent('No matching colors found');
  const notice = status.element();
  const icon = notice.querySelector('svg')!;
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect([notice.getBoundingClientRect().height, icon.getBoundingClientRect().width]).toEqual([48, 24]);
  await expect.element(match(/Custom color/u)).not.toBeInTheDocument();
  const clear = scope.getByRole('button', {name: 'Clear search'});
  const count = requests.mock.calls.length;
  expect(clear.element().getBoundingClientRect().width).toBe(24);
  await clear.click();
  await expect.element(search('Search')).toHaveValue('');
  expect(root.activeElement).toBe(search('Search').element());
  await search('Search').fill('transparent');
  (clear.element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(search('Search')).toHaveValue('');
  expect(root.activeElement).toBe(search('Search').element());
  expect(requests).toHaveBeenCalledTimes(count);
  await search('Search').fill('rgb(34, 51, 68)');
  await expect.element(status).toHaveTextContent('No matching colors found');
  await expect.element(match(/Custom color.*rgb/u)).toBeVisible();
  await userEvent.keyboard('{Enter}');
  expect(requests).toHaveBeenLastCalledWith({kind: 'color', reason: 'select', value: '#223344'});
  expect(element.state?.value).toBe('#223344');
  expect(root.activeElement?.className).toBe('trigger');
  await button('Color #223344').click();
  await search('Search').fill('#223344');
  await expect.element(match('#223344')).toBeVisible();
  await search('Search').fill('rgb(34, 51, 68)');
  await expect.element(match('#223344')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await button('Color #223344').click();
  (button('Close').element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Escape}');
  await expect.element(popup('Color')).not.toBeInTheDocument();
  await button('Clear selection').click();
  expect(requests).toHaveBeenLastCalledWith({kind: 'color', reason: 'clear', value: null});
});

test('color search retains delegated swatches and rejects stale or disabled choices', async () => {
  const element = await mount(colorPickerState({label: 'Color', labels: {placeholder: 'Color'}, options: [
    {id: 'picked-color', label: 'Preset', color: '#bbccdd', iconPath},
    {id: '#aabbcc', label: 'Unavailable color', disabled: true},
    {id: 'unpainted', label: 'Unpainted color'},
  ]}));
  const requests = vi.fn();
  element.addEventListener('ha-picker-request', requests);
  await button('Color').click();
  const old = match('Preset').element() as HTMLElement;
  expect(old.querySelector('svg path')?.getAttribute('d')).toBe(iconPath);
  expect(match('Unpainted color').element().querySelector('svg')).not.toBeNull();
  await search('Search').fill('#abc');
  await expect.element(match('Unavailable color')).toHaveAttribute('aria-disabled', 'true');
  old.click();
  (match('Unavailable color').element() as HTMLElement).click();
  expect(requests).not.toHaveBeenCalled();
  element.state = colorPickerState({label: 'Color', value: 'unknown', options: []});
  await element.updateComplete;
  expect(element.shadowRoot!.querySelector('[data-missing]')).not.toBeNull();
});

test('opaque CSS color conversion ignores contextual, invalid and transparent input', () => {
  expect(opaquePickerColor(document, ' #AABBCC ')).toBe('#aabbcc');
  expect(opaquePickerColor(document, '#abc')).toBe('#aabbcc');
  expect(opaquePickerColor(document, 'gold')).toBe('#ffd700');
  expect(opaquePickerColor(document, 'rgb(1 2 3)')).toBe('#010203');
  for (const value of ['', 'currentColor', 'var(--primary-color)', 'not-a-color', 'rgb(1 2 3 / .5)']) {
    expect(opaquePickerColor(document, value)).toBeUndefined();
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  expect(opaquePickerColor(document, 'lime')).toBeUndefined();
});
