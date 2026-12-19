import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {dateFieldState, type DateFieldValue} from '../../packages/core/src/date-field-contracts.js';
import {registerDialog} from '../../packages/core/src/components/dialog.js';
import {dialogState} from '../../packages/core/src/dialog-contracts.js';
import {HaDateField, registerDateField} from '../../packages/core/src/components/date-field.js';

const config = (state = {}) => dateFieldState({label: 'Start date', today: '2024-02-15', ...state});
const root = (field: HaDateField) => field.shadowRoot!;
const input = (field: HaDateField) => root(field).querySelector('input')!;
const active = (field: HaDateField) => root(field).activeElement?.getAttribute('data-date');
const day = (field: HaDateField, date: string) => root(field).querySelector<HTMLButtonElement>(`[data-date="${date}"]`)!;
const click = async (field: HaDateField, selector: string) => {
  root(field).querySelector<HTMLButtonElement>(selector)!.click();
  await field.updateComplete;
};
async function mount(state = {}, value: DateFieldValue = '2024-02-28') {
  registerDateField();
  const form = document.createElement('form');
  const field = document.createElement('vyp-ha-date-field');
  field.name = 'start';
  field.state = config(state);
  field.value = value;
  form.append(field);
  document.body.append(form);
  await field.updateComplete;
  return {field, form, trigger: input(field)};
}
function accept(field: HaDateField) {
  field.addEventListener('ha-date-value-request', event => { if (!event.defaultPrevented) field.value = event.detail.value; });
}
async function open(field: HaDateField, focusDay = true) {
  input(field).focus();
  await userEvent.keyboard('{Enter}');
  await field.updateComplete;
  expect(root(field).querySelector('dialog')?.open).toBe(true);
  if (focusDay) root(field).querySelector<HTMLElement>('.day[tabindex="0"]')!.focus();
}
afterEach(async () => {
  document.body.replaceChildren();
  await page.viewport(1280, 800);
});

test('requires explicit registration and preserves state applied before upgrade', async () => {
  const field = document.createElement('vyp-ha-date-field');
  field.value = '2024-02-29';
  field.state = config({locale: 'es-ES'});
  document.body.append(field);
  expect(customElements.get(field.localName)).toBeUndefined();
  expect(registerDateField()).toBe(HaDateField);
  expect(registerDateField()).toBe(HaDateField);
  await field.updateComplete;
  expect(input(field).value).toBe('29/2/2024');
});

test('desktop popover keeps a tentative leap date until OK and returns focus', async () => {
  await page.viewport(1280, 900);
  const {field, form, trigger} = await mount({min: '2024-02-28', max: '2024-03-03', clearable: true});
  field.style.setProperty('--ha-color-fill-primary-loud-resting', '#006fae');
  field.style.setProperty('--ha-color-on-primary-loud', '#ffffff');
  field.style.setProperty('--ha-color-fill-primary-normal-resting', '#dff3fc');
  field.style.setProperty('--ha-color-on-primary-normal', '#004156');
  field.style.setProperty('--wa-color-surface-border', '#5e5e5e');
  field.style.setProperty('--divider-color', '#e0e0e0');
  field.style.setProperty('--primary-color', '#009ac7');
  const requests = vi.fn();
  field.addEventListener('ha-date-value-request', requests);
  accept(field);
  await open(field);
  const confirmStyle = getComputedStyle(root(field).querySelector('.confirm')!);
  expect(confirmStyle.backgroundColor).toBe('rgb(0, 111, 174)');
  expect(confirmStyle.color).toBe('rgb(255, 255, 255)');
  expect(getComputedStyle(root(field).querySelector('.cancel')!).color).toBe('rgb(0, 65, 86)');
  expect(getComputedStyle(root(field).querySelector('.divider')!).borderBlockStartColor).toBe('rgb(94, 94, 94)');
  expect(trigger.getAttribute('aria-controls')).toBe('picker');
  expect(active(field)).toBe('2024-02-28');
  expect(root(field).querySelector('dialog')?.getAttribute('data-mode')).toBe('anchored');
  expect(day(field, '2024-02-27').disabled).toBe(true);
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect(active(field)).toBe('2024-02-29');
  expect(day(field, '2024-02-29').getAttribute('aria-pressed')).toBe('true');
  expect(new FormData(form).get('start')).toBe('2024-02-28');
  expect(requests).not.toHaveBeenCalled();
  await click(field, '.confirm');
  expect(requests.mock.calls[0][0].detail).toEqual({value: '2024-02-29', reason: 'select'});
  expect(new FormData(form).get('start')).toBe('2024-02-29');
  expect(root(field).activeElement).toBe(trigger);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
});

test('keeps the selected date filled when the pointer rests on it', async () => {
  const {field, form} = await mount({}, '2024-02-15');
  field.style.setProperty('--primary-color', '#009ac7');
  field.style.setProperty('--text-primary-color', '#ffffff');
  field.style.setProperty('--ha-color-fill-primary-quiet-hover', '#002e3e');
  const requests = vi.fn();
  field.addEventListener('ha-date-value-request', requests);
  await open(field);

  const selected = day(field, '2024-02-15');
  const adjacent = day(field, '2024-02-16');
  await userEvent.hover(selected);
  expect(selected.matches(':hover')).toBe(true);
  expect(getComputedStyle(selected).backgroundColor).toBe('rgb(0, 154, 199)');
  expect(getComputedStyle(selected).color).toBe('rgb(255, 255, 255)');

  await userEvent.hover(adjacent);
  expect(getComputedStyle(adjacent).backgroundColor).toBe('rgb(0, 46, 62)');
  await userEvent.click(adjacent);
  expect(adjacent.getAttribute('aria-pressed')).toBe('true');
  expect(getComputedStyle(adjacent).backgroundColor).toBe('rgb(0, 154, 199)');
  expect(new FormData(form).get('start')).toBe('2024-02-15');
  expect(requests).not.toHaveBeenCalled();
});

test('opens with dialog focus and first Tab reaches Close like Home Assistant', async () => {
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field, trigger} = await mount({locale: 'es-ES'}, '2026-12-18');
    await open(field, false);
    const dialog = root(field).querySelector('dialog')!;
    const selected = day(field, '2026-12-18');
    expect(root(field).activeElement).toBe(dialog);
    expect(selected.matches(':focus-visible')).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(root(field).activeElement).toBe(root(field).querySelector('header .icon'));
    await userEvent.keyboard('{Escape}');
    expect(root(field).activeElement).toBe(trigger);
    field.remove();
  }
});

test('keyboard moves across months and years, honors RTL and returns focus on Escape', async () => {
  const {field, trigger} = await mount({min: null, firstWeekday: 1}, '2024-01-31');
  field.dir = 'rtl';
  await open(field);
  await userEvent.keyboard('{PageDown}');
  expect(active(field)).toBe('2024-02-29');
  await userEvent.keyboard('{ArrowRight}');
  expect(active(field)).toBe('2024-02-28');
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  expect(active(field)).toBe('2024-03-01');
  await userEvent.keyboard('{Home}');
  expect(active(field)).toBe('2024-02-26');
  await userEvent.keyboard('{End}{ArrowDown}{ArrowUp}');
  expect(active(field)).toBe('2024-03-03');
  await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
  expect(active(field)).toBe('2023-03-03');
  await userEvent.keyboard('{Escape}');
  expect(root(field).querySelector('dialog')).toBeNull();
  expect(root(field).activeElement).toBe(trigger);
  expect(field.value).toBe('2024-01-31');
});

test('narrow mode uses a bottom sheet with draft, veto, cancel and clear recovery', async () => {
  await page.viewport(360, 760);
  const {field, form, trigger} = await mount({clearable: true, locale: 'es-ES'}, null);
  const veto = (event: Event) => event.preventDefault();
  field.addEventListener('ha-date-value-request', veto);
  accept(field);
  trigger.focus();
  await userEvent.keyboard(' ');
  expect(root(field).querySelector('dialog')?.getAttribute('data-mode')).toBe('sheet');
  const surface = root(field).querySelector('.surface')!.getBoundingClientRect();
  expect(surface.bottom).toBeCloseTo(root(field).querySelector('dialog')!.clientHeight);
  expect(surface.width).toBeCloseTo(root(field).querySelector('dialog')!.clientWidth);
  expect(surface.height).toBe(525);
  const handle = root(field).querySelector('.handle')!;
  expect(handle.getBoundingClientRect().top).toBe(surface.top);
  expect(root(field).querySelector('header')!.getBoundingClientRect().top).toBe(surface.top);
  expect(getComputedStyle(handle, '::before').width).toBe('40px');
  const narrowTitle = root(field).querySelector('h2')!.getBoundingClientRect();
  expect([narrowTitle.left - surface.left, surface.right - narrowTitle.right]).toEqual([56, 56]);
  expect(root(field).activeElement).toBe(root(field).querySelector('dialog'));
  expect(day(field, '2024-02-15').tabIndex).toBe(0);
  await click(field, '.confirm');
  expect(field.value).toBeNull();
  expect(root(field).querySelector('dialog')?.open).toBe(true);
  await click(field, '.cancel');
  field.removeEventListener('ha-date-value-request', veto);
  await open(field);
  await click(field, '[aria-label="Mes siguiente"]');
  expect(root(field).querySelector('#month')?.textContent?.toLowerCase()).toContain('marzo');
  await click(field, '[aria-label="Hoy"]');
  await click(field, '.confirm');
  expect(trigger.value).toBe('15/2/2024');
  expect(new FormData(form).get('start')).toBe('2024-02-15');
  await userEvent.keyboard('{Delete}');
  expect(field.value).toBeNull();
  field.value = '2024-02-29';
  await open(field);
  await click(field, '[aria-label="Borrar"]');
  expect(new FormData(form).get('start')).toBe('');
});

test('caps the Date sheet at the native height in short mobile viewports', async () => {
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field} = await mount({locale: 'es-ES'}, '2026-12-18');
    await open(field);
    const dialog = root(field).querySelector('dialog')!;
    const surface = root(field).querySelector<HTMLElement>('.surface')!;
    const bounds = surface.getBoundingClientRect();
    expect(dialog.dataset.mode).toBe('sheet');
    expect(bounds.width).toBe(width);
    expect(bounds.height).toBeCloseTo(Math.min(525, height * .9), 0);
    expect(bounds.bottom).toBeCloseTo(height, 0);
    expect(root(field).querySelector('footer')!.getBoundingClientRect().bottom).toBeCloseTo(height, 0);
    field.remove();
  }
});

test('native form validity, reset, restore, external ownership and disabled fieldsets', async () => {
  const {field, form, trigger} = await mount({min: '2024-02-01', max: '2024-02-29', required: true,
    description: 'Choose a scheduled day.'}, null);
  accept(field);
  expect(field.labels.length).toBe(0);
  expect(field.willValidate).toBe(true);
  expect(trigger.getAttribute('aria-describedby')).toBe('help');
  expect(field.checkValidity()).toBe(false);
  await field.updateComplete;
  expect(trigger.getAttribute('aria-describedby')).toBe('help error');
  expect(field.validationMessage).toBe('Select a date.');
  field.value = '2024-03-01';
  expect(field.reportValidity()).toBe(false);
  expect(field.validity.rangeOverflow).toBe(true);
  field.defaultValue = '2024-02-08';
  form.reset();
  expect(field.value).toBe('2024-02-08');
  field.formStateRestoreCallback('2024-02-29', 'restore');
  expect(new FormData(form).get('start')).toBe('2024-02-29');
  field.formStateRestoreCallback('', 'autocomplete');
  expect(field.value).toBeNull();
  expect(() => field.formStateRestoreCallback(new FormData(), 'restore')).toThrow('invalid_date_field');
  expect(() => { field.value = '2023-02-29'; }).toThrow('invalid_date_field');
  form.id = 'external-date';
  const group = document.createElement('fieldset');
  field.setAttribute('form', form.id);
  group.append(field);
  document.body.append(group);
  expect(field.form).toBe(form);
  await open(field);
  group.disabled = true;
  await field.updateComplete;
  expect(root(field).querySelector('dialog')).toBeNull();
  expect(trigger.disabled).toBe(true);
  expect(new FormData(form).get('start')).toBeNull();
  group.disabled = false;
  field.state = config({readOnly: true, error: 'Do not edit.'});
  await field.updateComplete;
  expect(field.hasAttribute('readonly')).toBe(true);
  expect(field.validity.valid).toBe(true);
  trigger.click();
  await field.updateComplete;
  expect(root(field).querySelector('dialog')).toBeNull();
  field.disabled = true;
  expect(field.hasAttribute('disabled')).toBe(true);
  field.disabled = false;
  expect(field.hasAttribute('disabled')).toBe(false);
});

test('reconciles an external update while open and closes on removal', async () => {
  const {field} = await mount({error: 'Please confirm <b>date</b>.'});
  expect(root(field).querySelector('#error')?.textContent).toBe('Please confirm <b>date</b>.');
  expect(root(field).querySelector('#error b')).toBeNull();
  await open(field);
  field.value = '2024-05-01';
  await field.updateComplete;
  expect(active(field)).toBe('2024-05-01');
  const dialog = root(field).querySelector('dialog')!;
  field.remove();
  expect(dialog.open).toBe(false);
});


test('matches the measured desktop dialog geometry when launched from a dialog', async () => {
  await page.viewport(1280, 900);
  registerDialog();
  registerDateField();
  const parent = document.createElement('vyp-ha-dialog');
  parent.state = dialogState({title: 'Add event'});
  const field = document.createElement('vyp-ha-date-field');
  field.state = config({hideLabel: true, locale: 'es-ES'});
  field.value = '2026-12-01';
  parent.append(field);
  document.body.append(parent);
  parent.open = true;
  await parent.updateComplete;
  await field.updateComplete;
  expect(root(field).querySelector('label')).toBeNull();
  expect(input(field).getAttribute('aria-label')).toBe('Start date');
  await open(field);
  const dialog = root(field).querySelector('dialog')!;
  expect(dialog.dataset.mode).toBe('centered');
  const surface = dialog.querySelector('.surface')!.getBoundingClientRect();
  expect(surface.width).toBe(320);
  expect(surface.height).toBe(525);
  expect(surface.y + surface.height / 2).toBeCloseTo(dialog.clientHeight / 2);
  const title = () => root(field).querySelector('h2')!.getBoundingClientRect();
  expect([title().left - surface.left, surface.right - title().right]).toEqual([60, 20]);
  expect(getComputedStyle(root(field).querySelector('.month-name')!).lineHeight).toBe('normal');
  const tableStyle = getComputedStyle(root(field).querySelector('table')!);
  expect([tableStyle.fontSize, tableStyle.lineHeight, tableStyle.borderCollapse]).toEqual(['12.25px', '19.6px', 'collapse']);
  const weekdayStyle = getComputedStyle(root(field).querySelector('th')!);
  expect([weekdayStyle.fontSize, weekdayStyle.lineHeight, weekdayStyle.color]).toEqual(['14px', 'normal', 'rgb(189, 189, 189)']);
  expect(weekdayStyle.boxSizing).toBe('border-box');
  expect([weekdayStyle.paddingBlockStart, weekdayStyle.paddingBlockEnd, weekdayStyle.paddingInlineStart]).toEqual(['1px', '1px', '1px']);
  expect(getComputedStyle(root(field).querySelector('td')!).paddingBlockStart).toBe('1px');
  expect(root(field).querySelector('td')!.getBoundingClientRect().height).toBe(42);
  expect(getComputedStyle(day(field, '2026-12-02')).fontSize).toBe('14px');
  expect(getComputedStyle(day(field, '2026-12-02')).fontVariantNumeric).toBe('tabular-nums');
  expect(root(field).querySelector('.confirm')?.textContent).toBe('OK');
  const actionStyle = getComputedStyle(root(field).querySelector('.confirm')!);
  expect([actionStyle.borderLeftWidth, actionStyle.paddingBlockStart, actionStyle.minInlineSize]).toEqual(['1px', '0px', '0px']);
  expect(root(field).querySelector('.month-body')!.getBoundingClientRect().height).toBe(294);
  expect(root(field).querySelector('thead')!.getBoundingClientRect().height).toBe(31.5);
  expect(root(field).querySelector('th')?.textContent).toBe('L');
  expect(day(field, '2026-11-30')).toBeNull();
  expect(day(field, '2026-12-01').getBoundingClientRect().width).toBe(40);
  expect(day(field, '2026-12-02').getBoundingClientRect().width).toBe(32);
  field.dir = 'rtl';
  expect([surface.right - title().right, title().left - surface.left]).toEqual([60, 20]);
  await click(field, '[aria-label="Cerrar"]');
  expect(parent.shadowRoot?.querySelector('dialog')?.open).toBe(true);
  expect(root(field).activeElement).toBe(input(field));
});

test('today defaults to the current local day and a pointer dismissal restores input focus', async () => {
  const {field, trigger} = await mount({min: null, today: null, clearable: true}, null);
  expect(field.defaultValue).toBeNull();
  field.removeAttribute('name');
  expect(field.name).toBe('');
  const now = new Date(), localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  trigger.click();
  trigger.click();
  await field.updateComplete;
  expect(root(field).activeElement).toBe(root(field).querySelector('dialog'));
  expect(day(field, localDate).tabIndex).toBe(0);
  expect(day(field, localDate).getAttribute('aria-current')).toBe('date');
  await click(field, '[aria-label="Close"]');
  expect(root(field).activeElement).toBe(trigger);
  await userEvent.keyboard('{Delete}{Control>}{Enter}{/Control}');
  expect(root(field).querySelector('dialog')).toBeNull();
  const fresh = document.createElement('vyp-ha-date-field');
  fresh.defaultValue = '2024-02-29';
  expect(fresh.value).toBe('2024-02-29');
});

test('keeps bounded navigation at the civil limits and responds to live constraints', async () => {
  const {field} = await mount({min: null, clearable: true}, '0001-01-01');
  accept(field);
  await open(field);
  await userEvent.keyboard('{ArrowLeft}{Shift>}{PageUp}{/Shift}{Alt>}{ArrowRight}{/Alt}');
  expect(active(field)).toBe('0001-01-01');
  field.value = '9999-12-31';
  await field.updateComplete;
  await userEvent.keyboard('{ArrowRight}{PageDown}');
  expect(active(field)).toBe('9999-12-31');
  field.state = config({max: '2024-12-31'});
  await field.updateComplete;
  expect(active(field)).toBe('2024-12-31');
  expect(root(field).querySelector<HTMLButtonElement>('.confirm')!.disabled).toBe(true);
  field.value = null;
  await field.updateComplete;
  expect(active(field)).toBe('2024-02-15');
  field.state = config({min: '2024-03-01', max: '2024-03-01'});
  await field.updateComplete;
  expect(root(field).querySelector<HTMLButtonElement>('[aria-label="Today"]')!.disabled).toBe(true);
  await click(field, '.confirm');
  expect(field.value).toBe('2024-03-01');
  await open(field);
  await click(field, '.confirm');
  expect(root(field).querySelector('dialog')).toBeNull();
});

test('repositions above a low desktop field without visual viewport or CSS zoom APIs', async () => {
  const viewportDescriptor = Object.getOwnPropertyDescriptor(window, 'visualViewport')!;
  const zoomDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'currentCSSZoom')!;
  Object.defineProperty(window, 'visualViewport', {configurable: true, value: null});
  Reflect.deleteProperty(Element.prototype, 'currentCSSZoom');
  await page.viewport(1280, 900);
  const {field, form} = await mount({firstWeekday: 1});
  form.style.cssText = 'position:fixed;inset:auto 0 24px;';
  try {
    await open(field);
    const surface = root(field).querySelector('.surface')!.getBoundingClientRect();
    const control = input(field).getBoundingClientRect();
    expect(surface.bottom).toBeLessThan(control.top);
    await click(field, '[aria-label="Previous month"]');
    expect(root(field).querySelector('#month')?.textContent).toBe('January 2024');
  } finally {
    Object.defineProperty(window, 'visualViewport', viewportDescriptor);
    Object.defineProperty(Element.prototype, 'currentCSSZoom', zoomDescriptor);
  }
});

test('honors locale week information across supported Intl API shapes', async () => {
  const prototype = Intl.Locale.prototype;
  const method = Object.getOwnPropertyDescriptor(prototype, 'getWeekInfo');
  const getter = Object.getOwnPropertyDescriptor(prototype, 'weekInfo');
  const {field} = await mount();
  try {
    Reflect.deleteProperty(prototype, 'getWeekInfo');
    Object.defineProperty(prototype, 'weekInfo', {configurable: true, get: () => ({firstDay: 6})});
    await open(field);
    expect(root(field).querySelector('th')?.getAttribute('aria-label')).toBe('Saturday');
    await click(field, '.cancel');
    Reflect.deleteProperty(prototype, 'weekInfo');
    await open(field);
    expect(root(field).querySelector('th')?.getAttribute('aria-label')).toBe('Sunday');
    await click(field, '.cancel');
    field.state = config({locale: 'es-ES'});
    await open(field);
    expect(root(field).querySelector('th')?.getAttribute('aria-label')).toBe('lunes');
  } finally {
    if (method) Object.defineProperty(prototype, 'getWeekInfo', method);
    if (getter) Object.defineProperty(prototype, 'weekInfo', getter);
  }
});

test('anchored mode crosses shadow roots and ignores calendar actions after dismissal', async () => {
  await page.viewport(1280, 900);
  const {field, form, trigger} = await mount({clearable: true}, '2024-02-28');
  const shell = document.createElement('main');
  shell.attachShadow({mode: 'open'}).append(form);
  document.body.append(shell);
  await open(field);
  expect(root(field).querySelector('dialog')?.dataset.mode).toBe('anchored');
  field.state = config({today: null, clearable: true});
  await field.updateComplete;
  const staleDay = day(field, '2024-02-29');
  const staleConfirm = root(field).querySelector<HTMLButtonElement>('.confirm')!;
  const requests = vi.fn();
  field.addEventListener('ha-date-value-request', requests);
  root(field).querySelector<HTMLButtonElement>('.cancel')!.click();
  staleDay.click();
  staleConfirm.click();
  await field.updateComplete;
  expect(requests).not.toHaveBeenCalled();
  await userEvent.keyboard('a');
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
});
