import '@vypdev/ha-ui/theme.css';
import {afterEach, expect, test, vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {numberFieldState, type NumberFieldValue} from '../../packages/core/src/number-field-contracts.js';
import {HaNumberField, registerNumberField} from '../../packages/core/src/components/number-field.js';
import {registerField} from '../../packages/core/src/components/field.js';

const state = (overrides = {}) => numberFieldState({label: 'Setpoint', step: 0.25, ...overrides});
const input = (field: HaNumberField) => field.shadowRoot!.querySelector('input')!;
const edit = (field: HaNumberField, value: string) => {
  input(field).value = value;
  input(field).dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
};
async function mount(overrides = {}) {
  registerNumberField();
  const form = document.createElement('form');
  const field = document.createElement('vyp-ha-number-field');
  field.name = 'temperature';
  field.state = state(overrides);
  form.append(field);
  document.body.append(form);
  await field.updateComplete;
  return {field, form, control: input(field)};
}
function accept(field: HaNumberField) {
  field.addEventListener('ha-number-value-request', event => { if (!event.defaultPrevented) field.value = event.detail.value; });
}
afterEach(() => document.body.replaceChildren());

test('explicit registration preserves numeric model written before upgrade', async () => {
  const field = document.createElement('vyp-ha-number-field');
  field.value = -2.25;
  field.state = state({unit: '°C'});
  field.setAttribute('form', 'future-form');
  document.body.append(field);
  expect(customElements.get('vyp-ha-number-field')).toBeUndefined();
  expect(registerNumberField()).toBe(HaNumberField);
  await field.updateComplete;
  expect(input(field).valueAsNumber).toBe(-2.25);
  expect(field.shadowRoot?.getElementById('unit')?.textContent).toBe('°C');
  expect(field.name).toBe('');
  expect(field.querySelector('input')?.getAttribute('form')).toBe('future-form');
  expect(field.getAttribute('value')).toBeNull();
  expect(() => registerNumberField({get: () => HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
});

test('real keyboard preserves an unfinished negative draft and commits a finite number', async () => {
  const {field, form, control} = await mount();
  const requests = vi.fn();
  field.addEventListener('ha-number-value-request', requests);
  accept(field);
  field.focus();
  expect(field.shadowRoot?.activeElement).toBe(control);
  expect(control.hasAttribute('inputmode')).toBe(false);
  await userEvent.keyboard('-');
  expect(control.validity.badInput).toBe(true);
  expect(field.validity.badInput).toBe(true);
  expect(field.value).toBeNull();
  expect(requests).not.toHaveBeenCalled();
  expect(new FormData(form).get(field.name)).toBe('');
  await userEvent.keyboard('2.25');
  expect(field.value).toBe(-2.25);
  expect(control.value).toBe('-2.25');
  expect(field.validity.valid).toBe(true);
  expect(new FormData(form).get(field.name)).toBe('-2.25');
  expect(requests.mock.calls.at(-1)?.[0].detail).toEqual({value: -2.25, reason: 'input'});
  await userEvent.keyboard('{ArrowUp}');
  expect(field.value).toBe(-2);
  field.blur();
  expect(field.shadowRoot?.activeElement).toBeNull();
});

test('recovers a decimal keypad comma only when the native editor drops it', async () => {
  const {field, form, control} = await mount({min: 0});
  accept(field);
  field.focus();
  const key = (isComposing = false) => control.dispatchEvent(new KeyboardEvent('keydown', {key: ',', isComposing}));
  const before = (data = '', inputType = 'insertText', cancelable = true) =>
    control.dispatchEvent(new InputEvent('beforeinput', {data, inputType, cancelable}));
  const insert = vi.spyOn(document, 'execCommand');
  try {
    expect(before()).toBe(true);
    key(true);
    expect(before()).toBe(true);
    control.inputMode = 'numeric';
    key();
    expect(before()).toBe(true);
    control.inputMode = 'decimal';
    key();
    expect(before(',')).toBe(true);
    key();
    expect(before('', 'deleteContentBackward')).toBe(true);
    key();
    expect(before('', 'insertText', false)).toBe(true);
    expect(insert).not.toHaveBeenCalled();

    key();
    insert.mockReturnValueOnce(false);
    expect(before()).toBe(true);
    expect(before()).toBe(true);
    expect(insert).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('14');
    key();
    expect(before()).toBe(false);
    expect(insert).toHaveBeenLastCalledWith('insertText', false, '.');
    await userEvent.keyboard('5');
    expect(control.type).toBe('number');
    expect(field.value).toBe(14.5);
    expect(new FormData(form).get(field.name)).toBe('14.5');
  } finally {
    insert.mockRestore();
  }
});

test('vetoed and unhandled intents preserve model and native submitted value', async () => {
  const {field, form, control} = await mount();
  field.value = 2.25;
  const unchanged = vi.fn();
  field.addEventListener('ha-number-value-request', unchanged, {once: true});
  edit(field, '2.25');
  expect(unchanged).not.toHaveBeenCalled();
  field.removeEventListener('ha-number-value-request', unchanged);
  edit(field, '4.5');
  expect(control.value).toBe('2.25');
  const veto = (event: Event) => event.preventDefault();
  field.addEventListener('ha-number-value-request', veto);
  accept(field);
  edit(field, '');
  expect(new FormData(form).get(field.name)).toBe('2.25');
  field.removeEventListener('ha-number-value-request', veto);
  edit(field, '');
  expect(field.value).toBeNull();
  expect(new FormData(form).get(field.name)).toBe('');
});

test('native validity covers bounds and step and reveals text after invalid submission', async () => {
  const {field, form, control} = await mount({min: 0.15, max: 1, step: 0.2, required: true,
    description: 'Choose an increment', placeholder: '0.35', unit: '°C', hideSpinButtons: true});
  expect(control.inputMode).toBe('decimal');
  expect(control.placeholder).toBe('0.35');
  expect(control.hasAttribute('data-hide-spinners')).toBe(true);
  expect(control.getAttribute('aria-describedby')).toBe('help unit');
  expect(field.validity.valueMissing).toBe(true);
  expect(form.checkValidity()).toBe(false);
  await field.updateComplete;
  expect(control.getAttribute('aria-invalid')).toBe('true');
  for (const [value, flag] of [[0.1, 'rangeUnderflow'], [1.01, 'rangeOverflow'], [0.2, 'stepMismatch']] as const) {
    field.value = value;
    expect(field.validity[flag]).toBe(true);
    expect(field.reportValidity()).toBe(false);
    expect(field.validationMessage.length).toBeGreaterThan(0);
  }
  field.value = 0.35;
  field.state = state({min: 0, step: 'any'});
  expect(field.checkValidity()).toBe(true);
  field.state = state({min: 0, step: 1, error: 'Review <b>this</b>'});
  await field.updateComplete;
  expect(control.inputMode).toBe('numeric');
  expect(field.validationMessage).toBe('Review <b>this</b>');
  expect(field.shadowRoot?.querySelector('#error')?.textContent).toBe('Review <b>this</b>');
  expect(field.shadowRoot?.querySelector('#error b')).toBeNull();
  const previous = field.state;
  expect(() => {field.state = {...field.state, min: 3, max: 1};}).toThrow(/invalid_number_field/u);
  expect(() => {field.value = Infinity;}).toThrow(/invalid_number_field/u);
  expect(field.state).toBe(previous);
  expect(field.value).toBe(0.35);
});

test('validation reuses the help row and restores the hint after correction', async () => {
  const {field, form, control} = await mount({min: 0, max: 35, description: 'Choose a temperature', unit: '°C'});
  form.dataset.vypHaContext = 'standalone';
  form.dataset.vypHaTheme = 'light';
  const root = field.shadowRoot!;
  const hint = root.querySelector('.hint')!;
  const help = root.querySelector<HTMLElement>('#help')!;
  const initialHeight = hint.getBoundingClientRect().height;
  const unit = root.querySelector('#unit')!;
  expect(unit.getBoundingClientRect().left - control.getBoundingClientRect().right).toBe(12);

  field.value = 40;
  expect(field.checkValidity()).toBe(false);
  await field.updateComplete;
  expect(help.hidden).toBe(true);
  expect(root.querySelector('#error')?.textContent).toBe(field.validationMessage);
  expect(hint.getBoundingClientRect().height).toBe(initialHeight);
  expect(control.getAttribute('aria-describedby')).toBe('help unit error');

  field.dir = 'rtl';
  expect(control.getBoundingClientRect().left - unit.getBoundingClientRect().right).toBe(12);
  expect(field.getBoundingClientRect().right - hint.getBoundingClientRect().right).toBe(12);
  form.dataset.vypHaTheme = 'dark';
  expect(control.getBoundingClientRect().left - unit.getBoundingClientRect().right).toBe(0);
  expect(getComputedStyle(unit).color).toBe('rgb(204, 204, 204)');
  field.value = 20;
  await field.updateComplete;
  expect(help.hidden).toBe(false);
  expect(root.querySelector('#error')).toBeNull();
  expect(control.getAttribute('aria-describedby')).toBe('help unit');
});

test('form reset, restore, ownership, disabled fieldset and read-only state preserve submission', async () => {
  const {field, form, control} = await mount();
  field.defaultValue = 1.25;
  expect(field.value).toBe(1.25);
  field.value = 3;
  field.defaultValue = 2;
  expect(field.value).toBe(3);
  const intents = vi.fn();
  field.addEventListener('ha-number-value-request', intents);
  accept(field);
  form.reset();
  expect(field.value).toBe(2);
  field.defaultValue = 2.5;
  expect(field.value).toBe(2.5);
  field.formStateRestoreCallback('4.25', 'restore');
  field.formStateRestoreCallback('', 'autocomplete');
  expect(intents.mock.calls.map(([event]) => event.detail)).toEqual([
    {reason: 'reset', value: 2}, {reason: 'restore', value: 4.25}, {reason: 'autocomplete', value: null},
  ]);
  expect(() => field.formStateRestoreCallback(new FormData(), 'restore')).toThrow(/invalid_number_field/u);
  form.id = 'external-number';
  document.body.append(field);
  field.setAttribute('form', form.id);
  expect(field.form).toBe(form);
  expect(field.querySelector('input')?.getAttribute('form')).toBe(form.id);
  expect(new FormData(form).get(field.name)).toBe('');
  field.removeAttribute('form');
  expect(field.form).toBeNull();
  const group = document.createElement('fieldset');
  group.append(field);
  form.append(group);
  group.disabled = true;
  await field.updateComplete;
  expect(control.disabled).toBe(true);
  edit(field, '8');
  expect(field.value).toBeNull();
  expect(new FormData(form).has(field.name)).toBe(false);
  group.disabled = false;
  field.state = state({readOnly: true, required: true});
  expect(field.willValidate).toBe(false);
  expect(control.readOnly).toBe(true);
  edit(field, '5');
  expect(field.value).toBeNull();
  expect(new FormData(form).get(field.name)).toBe('');
  const label = document.createElement('label');
  label.htmlFor = field.id = 'setpoint';
  form.append(label);
  expect([...field.labels]).toEqual([label]);
});

test('keyboard submission counts existing text and number fields once and honors application cancellation', async () => {
  const {field, form} = await mount();
  const submit = vi.fn((event: Event) => event.preventDefault());
  form.addEventListener('submit', submit);
  registerField();
  const sibling = document.createElement('vyp-ha-field');
  form.append(sibling);
  await sibling.updateComplete;
  field.focus();
  await userEvent.keyboard('{Enter}');
  expect(submit).not.toHaveBeenCalled();
  sibling.remove();
  await userEvent.keyboard('{Enter}');
  await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
  field.addEventListener('keydown', event => event.preventDefault(), {once: true});
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
  expect(submit).toHaveBeenCalledTimes(1);
});

test('discards an unfinished draft on blur or an externally accepted update', async () => {
  const {field, control, form} = await mount();
  (field.shadowRoot!.querySelector('.control') as HTMLElement).click();
  expect(field.shadowRoot?.activeElement).toBe(control);
  await userEvent.keyboard('-');
  field.blur();
  expect(control.validity.badInput).toBe(false);
  field.focus();
  await userEvent.keyboard('-');
  const external: NumberFieldValue = 2.25;
  field.value = external;
  expect(control.value).toBe('2.25');
  expect(field.validity.badInput).toBe(false);
  field.remove();
  form.append(field);
  await field.updateComplete;
  expect(field.querySelectorAll('input')).toHaveLength(1);
});
