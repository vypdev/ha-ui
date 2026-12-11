import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {timeFieldState, type TimeFieldValue} from '../../packages/core/src/time-field-contracts.js';
import {HaTimeField, registerTimeField, type TimeFieldEvent} from '../../packages/core/src/components/time-field.js';

const state = timeFieldState({label: 'Start time', clock: 24});
const input = (field: HaTimeField, id: string) => field.shadowRoot!.querySelector<HTMLInputElement>('#' + id)!;
function change(control: HTMLInputElement, value: string) {
  control.value = value;
  control.dispatchEvent(new Event('input'));
  control.dispatchEvent(new Event('change'));
}
async function mount(value: TimeFieldValue, options = state) {
  registerTimeField();
  const form = document.createElement('form');
  const field = document.createElement('vyp-ha-time-field');
  field.name = 'start';
  field.state = options;
  field.defaultValue = value;
  form.append(field);
  document.body.append(form);
  await field.updateComplete;
  return {field, form};
}
function accept(field: HaTimeField) {
  field.addEventListener('ha-time-value-request', (event: TimeFieldEvent) => {if (!event.defaultPrevented) field.value = event.detail.value;});
}
afterEach(() => {document.body.replaceChildren();});

test('registration preserves a literal form value and native spinbuttons', async () => {
  expect(registerTimeField()).toBe(HaTimeField);
  expect(registerTimeField()).toBe(HaTimeField);
  const detached = document.createElement('vyp-ha-time-field');
  expect(detached.name).toBe('');
  detached.focus();
  const {field, form} = await mount('08:01:02.07', timeFieldState({...state, precision: 'millisecond', step: .001, description: 'Local civil time'}));
  expect(field.name).toBe('start');
  expect(field.defaultValue).toBe('08:01:02.07');
  expect(field.labels).toHaveLength(0);
  expect(field.form).toBe(form);
  expect(field.willValidate).toBe(true);
  expect(field.checkValidity()).toBe(true);
  expect(field.reportValidity()).toBe(true);
  expect(input(field, 'hour').value).toBe('8');
  expect(input(field, 'minute').value).toBe('01');
  expect(input(field, 'second').value).toBe('02');
  expect(input(field, 'millisecond').value).toBe('070');
  expect(new FormData(form).get('start')).toBe('08:01:02.07');
  await expect.element(page.getByRole('group', {name: 'Start time'}).getByRole('spinbutton', {name: 'Hours'})).toBeVisible();
  field.focus();
  expect(field.shadowRoot?.activeElement).toBe(input(field, 'hour'));
  field.defaultValue = '13:04:05.001';
  await field.updateComplete;
  expect(input(field, 'millisecond').value).toBe('001');
});

test('matches native time field spacing and honors the form padding token', async () => {
  const {field, form} = await mount('08:01');
  const control = field.shadowRoot!.querySelector('[part=control]')!;
  const next = document.createElement('button');
  next.type = 'button';
  next.style.display = 'block';
  form.append(next);
  const gap = () => next.getBoundingClientRect().top - control.getBoundingClientRect().bottom;

  expect(getComputedStyle(field).paddingBottom).toBe('0px');
  expect(gap()).toBe(0);

  form.style.setProperty('--ha-input-padding-bottom', '12px');
  expect(getComputedStyle(field).paddingBottom).toBe('12px');
  expect(gap()).toBe(12);
});

test('commits typed edits once, corrects invalid drafts and preserves finer accepted precision', async () => {
  const {field, form} = await mount('08:01:07.04', timeFieldState({...state, step: 'any'}));
  const events = vi.fn();
  field.addEventListener('ha-time-value-request', events);
  accept(field);
  const minute = input(field, 'minute');
  change(minute, '62');
  await field.updateComplete;
  expect(minute.value).toBe('62');
  expect(field.validity.badInput).toBe(true);
  expect(field.validationMessage).toBe('Enter a valid time.');
  expect(events).not.toHaveBeenCalled();
  expect(new FormData(form).get('start')).toBe('08:01:07.04');
  change(minute, '12');
  await field.updateComplete;
  expect(field.value).toBe('08:12:07.04');
  expect(field.validity.badInput).toBe(false);
  await userEvent.click(page.getByRole('spinbutton', {name: 'Hours'}));
  await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}19{Enter}');
  await field.updateComplete;
  expect(field.value).toBe('19:12:07.04');
  expect(events).toHaveBeenCalledTimes(2);
  minute.value = '69';
  minute.dispatchEvent(new Event('input'));
  minute.focus();
  await userEvent.keyboard('{Escape}');
  await field.updateComplete;
  expect(minute.value).toBe('12');
  expect(field.checkValidity()).toBe(true);
});

test('chooses a time period before a blank hour and recovers after veto', async () => {
  const {field, form} = await mount(null, timeFieldState({...state, clock: 12, clearable: true, hideLabel: true}));
  field.style.setProperty('--card-background-color', '#242424');
  field.style.setProperty('--ha-color-text-secondary', '#bfbfbf');
  field.style.setProperty('--secondary-text-color', '#707070');
  const picker = field.shadowRoot!.querySelector('vyp-ha-select')!.shadowRoot!.querySelector('.picker')!;
  const separator = field.shadowRoot!.querySelector('.separator')!;
  expect(getComputedStyle(picker).backgroundColor).toBe('rgb(36, 36, 36)');
  expect(getComputedStyle(separator).backgroundColor).toBe('rgb(36, 36, 36)');
  expect(getComputedStyle(separator).color).toBe('rgb(191, 191, 191)');
  const period = page.getByRole('combobox', {name: 'Time period'});
  await userEvent.click(period);
  await userEvent.click(page.getByRole('option', {name: 'PM', exact: true}));
  await field.updateComplete;
  expect(field.value).toBe(null);
  change(input(field, 'hour'), '3');
  await field.updateComplete;
  expect(field.value).toBe(null);
  expect(input(field, 'hour').value).toBe('');
  const veto = (event: TimeFieldEvent) => {if (event.detail.value === '14:00') event.preventDefault();};
  field.addEventListener('ha-time-value-request', veto);
  accept(field);
  change(input(field, 'hour'), '2');
  await field.updateComplete;
  expect(field.value).toBe(null);
  change(input(field, 'hour'), '3');
  await field.updateComplete;
  expect(new FormData(form).get('start')).toBe('15:00');
  await userEvent.click(period);
  await userEvent.click(page.getByRole('option', {name: 'AM', exact: true}));
  await field.updateComplete;
  expect(field.value).toBe('03:00');
  await userEvent.click(page.getByRole('button', {name: 'Clear time'}));
  await field.updateComplete;
  expect(field.value).toBe(null);
  expect(field.shadowRoot?.activeElement).toBe(input(field, 'hour'));
  await userEvent.click(period);
  await userEvent.click(page.getByRole('option', {name: 'PM', exact: true}));
  change(input(field, 'minute'), '5');
  await field.updateComplete;
  expect(new FormData(form).get('start')).toBe('12:05');
});

test('keeps the accepted time through invalid bounds and step drafts', async () => {
  const {field, form} = await mount('22:15', timeFieldState({...state, min: '22:00', max: '06:00', step: 900, required: true}));
  const requests = vi.fn();
  field.addEventListener('ha-time-value-request', requests);
  accept(field);
  const hour = input(field, 'hour');
  const minute = input(field, 'minute');
  expect(field.shadowRoot?.querySelector('[part=label]')?.textContent?.trim()).toBe('Start time *');
  change(hour, '12');
  await field.updateComplete;
  expect(field.validity).toMatchObject({rangeUnderflow: true, rangeOverflow: true});
  expect(field.validationMessage).toBe('Enter a time within the allowed range.');
  expect(hour.value).toBe('12');
  expect(new FormData(form).get('start')).toBe('22:15');
  expect(requests).not.toHaveBeenCalled();

  change(hour, '22');
  change(minute, '17');
  await field.updateComplete;
  expect(field.validity.stepMismatch).toBe(true);
  expect(minute.value).toBe('17');
  expect(new FormData(form).get('start')).toBe('22:15');
  expect(requests).not.toHaveBeenCalled();
  minute.focus();
  await userEvent.keyboard('{Escape}');
  expect(minute.value).toBe('15');
  expect(field.checkValidity()).toBe(true);

  hour.value = '';
  change(minute, '');
  await field.updateComplete;
  expect(field.validity.valueMissing).toBe(true);
  expect(new FormData(form).get('start')).toBe('22:15');
  expect(requests).not.toHaveBeenCalled();
  hour.value = '22';
  change(minute, '30');
  expect(new FormData(form).get('start')).toBe('22:30');
  expect(field.checkValidity()).toBe(true);
  expect(requests).toHaveBeenCalledOnce();
});

test('retains the selected period while an invalid minute is corrected', async () => {
  const {field, form} = await mount('03:05', timeFieldState({...state, clock: 12}));
  const requests = vi.fn();
  field.addEventListener('ha-time-value-request', requests);
  accept(field);
  const minute = input(field, 'minute');
  change(minute, '62');
  const period = page.getByRole('combobox', {name: 'Time period'});
  await userEvent.click(period);
  await userEvent.click(page.getByRole('option', {name: 'PM'}));
  await field.updateComplete;
  expect(field.shadowRoot?.querySelector('vyp-ha-select')?.value).toBe('PM');
  expect(field.validity.badInput).toBe(true);
  expect(new FormData(form).get('start')).toBe('03:05');
  expect(requests).not.toHaveBeenCalled();
  change(minute, '50');
  await field.updateComplete;
  expect(field.value).toBe('15:50');
  expect(requests).toHaveBeenCalledOnce();
});

test('revalidates a draft when the application changes its constraints', async () => {
  const {field, form} = await mount('23:00', timeFieldState({...state, max: '23:00'}));
  accept(field);
  const minute = input(field, 'minute');
  change(minute, '15');
  expect(field.validity).toMatchObject({rangeUnderflow: false, rangeOverflow: true});
  expect(new FormData(form).get('start')).toBe('23:00');
  field.state = {...field.state, max: null, error: 'Try a different starting time.'};
  expect(field.validity.rangeOverflow).toBe(false);
  expect(field.validity.customError).toBe(true);
  expect(minute.value).toBe('15');
  expect(new FormData(form).get('start')).toBe('23:00');
  minute.focus();
  await userEvent.keyboard('{Enter}');
  expect(new FormData(form).get('start')).toBe('23:15');
});

test('centers numbers over placeholder captions and leaves the time period readable', async () => {
  const {field, form} = await mount(null, timeFieldState({...state, clock: 12, placeholderLabels: true}));
  const hour = input(field, 'hour');
  const root = field.shadowRoot!;
  expect(hour.placeholder).toBe('hh');
  expect(hour.getAttribute('aria-label')).toBe('Hours');
  expect(root.querySelector('label[for=hour]')).toBeNull();
  expect(getComputedStyle(hour).paddingBlockStart).toBe('0px');
  accept(field);
  change(hour, '8');
  await field.updateComplete;
  expect(new FormData(form).get('start')).toBe('08:00');
  const period = root.querySelector('vyp-ha-select')!.shadowRoot!.querySelector('[part=value]')!;
  expect(period.textContent).toBe('AM');
  expect(period.scrollWidth).toBeLessThanOrEqual(period.clientWidth);
});

test('bounds keyboard stepping to the displayed clock while retaining direct 24-hour entry', async () => {
  const {field, form} = await mount('12:05', timeFieldState({...state, clock: 12}));
  accept(field);
  const requests = vi.fn();
  field.addEventListener('ha-time-value-request', requests);
  const hour = input(field, 'hour');
  expect(hour.max).toBe('12');
  hour.focus();
  await userEvent.keyboard('{ArrowUp}');
  expect(hour.value).toBe('12');
  expect(new FormData(form).get('start')).toBe('12:05');
  expect(requests).not.toHaveBeenCalled();
  await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}16{Enter}');
  await field.updateComplete;
  expect(hour.value).toBe('4');
  expect(new FormData(form).get('start')).toBe('16:05');
  field.state = state;
  await field.updateComplete;
  expect(hour.max).toBe('23');
  expect(hour.value).toBe('16');
});

test('keeps both numeric segments editable beside the time period in a compact form', async () => {
  const {field, form} = await mount('21:35', timeFieldState({...state, clock: 12, hideLabel: true}));
  form.style.inlineSize = '220px';
  accept(field);
  const hour = input(field, 'hour').getBoundingClientRect();
  const minute = input(field, 'minute').getBoundingClientRect();
  const control = field.shadowRoot!.querySelector('[part=control]')!;
  const periodField = field.shadowRoot!.querySelector('vyp-ha-select')!;
  const period = periodField.getBoundingClientRect();
  const periodLabel = periodField.shadowRoot!.querySelector('[part=value]')!;
  const text = document.createRange();
  text.selectNodeContents(periodLabel);
  expect(period.width).toBeCloseTo(text.getBoundingClientRect().width + 64, 1);
  expect(control.getBoundingClientRect().width).toBeCloseTo(period.width + 119, 1);
  expect(hour.width).toBeGreaterThan(32);
  expect(minute.width).toBeGreaterThan(32);
  expect(minute.right).toBeLessThanOrEqual(period.left);
  expect(period.right).toBeLessThanOrEqual(form.getBoundingClientRect().right);

  await userEvent.click(page.getByRole('spinbutton', {name: 'Hours'}));
  await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}10{Enter}');
  expect(new FormData(form).get('start')).toBe('22:35');
  form.style.inlineSize = '180px';
  expect(control.getBoundingClientRect().width).toBe(180);
  expect(form.scrollWidth).toBe(form.clientWidth);
  expect(periodLabel.scrollWidth).toBeLessThanOrEqual(periodLabel.clientWidth);
});

test('restores, resets, handles inherited disabled and read-only state, and submits accepted values', async () => {
  const {field, form} = await mount('07:05');
  accept(field);
  field.value = '08:05';
  field.value = '08:05';
  field.defaultValue = '09:15';
  expect(field.value).toBe('08:05');
  form.reset();
  expect(field.value).toBe('09:15');
  field.formStateRestoreCallback('15:24','restore');
  expect(field.value).toBe('15:24');
  field.formStateRestoreCallback('','autocomplete');
  expect(field.value).toBe(null);
  const fieldset = document.createElement('fieldset');
  fieldset.append(field);
  form.append(fieldset);
  fieldset.disabled = true;
  await field.updateComplete;
  expect(input(field, 'hour').disabled).toBe(true);
  expect(new FormData(form).has('start')).toBe(false);
  fieldset.disabled = false;
  field.disabled = true;
  await field.updateComplete;
  expect(field.hasAttribute('disabled')).toBe(true);
  field.removeAttribute('disabled');
  expect(field.disabled).toBe(false);
  field.state = {...state, required: true, readOnly: true, locale: 'es-ES'};
  await field.updateComplete;
  expect(field.hasAttribute('readonly')).toBe(true);
  expect(field.checkValidity()).toBe(true);
  change(input(field, 'hour'), '20');
  expect(field.value).toBe(null);
  expect(new FormData(form).get('start')).toBe('');
  field.state = {...state, required: true};
  await field.updateComplete;
  expect(field.checkValidity()).toBe(false);
  await field.updateComplete;
  expect(field.shadowRoot!.querySelector('#error')?.textContent).toBe('Enter a time.');
});

test('matches the Home Assistant time group and inset native inputs', async () => {
  const {field} = await mount('08:01', timeFieldState({label: 'Hora de inicio', locale: 'es-ES', hideLabel: true}));
  const box = field.shadowRoot!.querySelector('.segments')!.getBoundingClientRect();
  expect(box.width).toBe(127);
  expect(box.height).toBe(56);
  expect(field.shadowRoot!.querySelectorAll('input')).toHaveLength(2);
  expect(field.shadowRoot!.querySelector('vyp-ha-select')).toBeNull();
  for (const id of ['hour', 'minute']) {
    const digit = input(field, id).getBoundingClientRect();
    expect([digit.width, digit.height, digit.top - box.top]).toEqual([40, 48, 4]);
  }
  field.state = timeFieldState({...field.state, placeholderLabels: true});
  await field.updateComplete;
  expect(input(field, 'minute').getBoundingClientRect().height).toBe(48);
  const minuteSegment = input(field, 'minute').parentElement!;
  await userEvent.click(minuteSegment, {position: {x: 20, y: 1}});
  expect(field.shadowRoot?.activeElement).toBe(input(field, 'minute'));
  field.dir = 'rtl';
  expect(input(field, 'hour').getBoundingClientRect().left).toBeLessThan(input(field, 'minute').getBoundingClientRect().left);
  field.state = timeFieldState({...field.state, clearable: true});
  await field.updateComplete;
  const clearableGroup = field.shadowRoot!.querySelector('.segments')!.getBoundingClientRect();
  const clear = field.shadowRoot!.querySelector('.clear')!;
  const clearBox = clear.getBoundingClientRect();
  expect([clearableGroup.width, clearBox.width, clearBox.left - clearableGroup.left]).toEqual([159, 36, 124]);
  field.dir = 'ltr';
  const ltrGroup = field.shadowRoot!.querySelector('.segments')!.getBoundingClientRect();
  expect(clear.getBoundingClientRect().left - ltrGroup.left).toBe(120);
});

test('corrects malformed native drafts and clears the accepted value when all segments are erased', async () => {
  const {field, form} = await mount('08:01:07.04', timeFieldState({...state, step: 'any'}));
  const events = vi.fn();
  field.addEventListener('ha-time-value-request', events);
  accept(field);
  const minute = input(field, 'minute');
  minute.value = '';
  minute.focus();
  await userEvent.keyboard('-');
  expect(minute.validity.badInput).toBe(true);
  expect(field.validity.badInput).toBe(true);
  await userEvent.keyboard('{Enter}');
  expect(events).not.toHaveBeenCalled();
  input(field, 'hour').value = '';
  change(minute, '');
  await field.updateComplete;
  expect(events).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail: {value: null, reason: 'clear'}}));
  expect(new FormData(form).get('start')).toBe('');
});

test('keeps the Home Assistant AM and PM labels in Arabic', async () => {
  const {field} = await mount('13:01', timeFieldState({...state, locale: 'ar', clock: 12}));
  field.dir = 'rtl';
  const select = field.shadowRoot!.querySelector('vyp-ha-select')!;
  expect(select.state.options).toMatchObject([{value: 'AM', label: 'AM'}, {value: 'PM', label: 'PM'}]);
  expect(select.shadowRoot!.querySelector('[part=value]')!.textContent).toBe('PM');
  expect(input(field, 'hour').value).toBe('1');
});

test('ignores stale clear clicks and unrelated picker requests', async () => {
  const {field} = await mount('08:01', timeFieldState({...state, clock: 12, clearable: true}));
  const select = field.shadowRoot!.querySelector('vyp-ha-select')!;
  const events = vi.fn();
  field.addEventListener('ha-time-value-request', events);
  select.dispatchEvent(new CustomEvent('ha-select-request', {detail: {value: 'unexpected', reason: 'change'}}));
  const clear = field.shadowRoot!.querySelector<HTMLButtonElement>('.clear')!;
  field.state = {...field.state, clearable: false};
  clear.click();
  expect(events).not.toHaveBeenCalled();
  expect(field.value).toBe('08:01');
});

test('surfaces unexpected DOM errors instead of turning them into validation messages', async () => {
  const {field} = await mount('08:01');
  const minute = input(field, 'minute');
  const failure = new Error('test failure reading validity');
  const errors: unknown[] = [];
  const capture = (event: ErrorEvent) => {
    if (event.error === failure) {
      errors.push(event.error);
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  Object.defineProperty(minute, 'validity', {configurable: true, get() {throw failure;}});
  window.addEventListener('error', capture, true);
  try {
    minute.dispatchEvent(new Event('input'));
    minute.dispatchEvent(new Event('change'));
    expect(errors).toEqual([failure, failure]);
    expect(field.validity.badInput).toBe(false);
  } finally {
    Reflect.deleteProperty(minute, 'validity');
    window.removeEventListener('error', capture, true);
  }
});
