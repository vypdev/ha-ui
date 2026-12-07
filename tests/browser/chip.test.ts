import '@vypdev/ha-ui/theme.css';
import {afterEach, expect, test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {registerChip, type HaChip, type ChipRequestEvent} from '../../packages/core/src/components/chip.js';
import {chipState, ChipBadgeInputError} from '../../packages/core/src/chip-badge-contracts.js';
const state = (patch: Record<string, unknown> = {}) => chipState({id: 'room', label: 'Salón <b>literal</b> 🧹', ...patch});
async function mount(patch: Record<string, unknown> = {}) {
  registerChip(); const chip = document.createElement('vyp-ha-chip'), requests: ChipRequestEvent[] = [];
  chip.state = state(patch); chip.addEventListener('ha-chip-request', event => requests.push(event));
  document.body.append(chip); await chip.updateComplete; return {chip, requests};
}
const primary = (chip: HaChip) => chip.shadowRoot!.querySelector<HTMLButtonElement>('.primary')!;
const remove = (chip: HaChip) => chip.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!;
afterEach(() => document.body.replaceChildren());

test('uninitialized and inert status chips have no interactive role or native control', async () => {
  registerChip(); const blank = document.createElement('vyp-ha-chip'); document.body.append(blank); await blank.updateComplete;
  blank.focus(); blank.blur(); blank.click(); expect(blank.shadowRoot!.textContent).toBe('');
  const {chip, requests} = await mount({iconPath: 'M3 3H21V21H3Z'});
  expect(chip.shadowRoot!.querySelector('button,[tabindex],[role=button]')).toBeNull();
  expect(chip.shadowRoot!.querySelector('b')).toBeNull(); expect(chip.shadowRoot!.querySelector('.label')!.textContent).toBe('Salón <b>literal</b> 🧹');
  expect(chip.shadowRoot!.querySelector('.icon')!.getAttribute('aria-hidden')).toBe('true');
  chip.focus(); chip.blur(); chip.click(); expect(requests).toEqual([]);
});
test('filter Enter and Space request accepted selection without optimistic mutation', async () => {
  const {chip, requests} = await mount({kind: 'filter'}); HTMLElement.prototype.focus.call(chip);
  expect(primary(chip).matches(':focus')).toBe(true); chip.focus();
  await userEvent.keyboard('{Enter}'); await chip.updateComplete;
  await userEvent.keyboard(' '); await chip.updateComplete;
  expect(requests.map(event => event.detail)).toEqual([{id: 'room', kind: 'select', selected: true}, {id: 'room', kind: 'select', selected: true}]);
  expect(requests.every(event => event.bubbles && event.composed && event.cancelable && Object.isFrozen(event.detail))).toBe(true);
  expect(chip.state!.selected).toBe(false); expect(primary(chip).getAttribute('aria-pressed')).toBe('false');
  chip.state = state({kind: 'filter', selected: true}); await chip.updateComplete;
  expect(primary(chip).getAttribute('aria-pressed')).toBe('true'); expect(chip.shadowRoot!.querySelector('.icon svg')).not.toBeNull();
  chip.click(); expect(requests.at(-1)!.detail).toEqual({id: 'room', kind: 'select', selected: false}); expect(chip.state!.selected).toBe(true);
});
test('input primary/removal are sibling buttons and neither accepts removal nor submits its form', async () => {
  const {chip, requests} = await mount({kind: 'input', removeLabel: 'Quitar Salón'}), form = document.createElement('form');
  let submissions = 0; form.addEventListener('submit', event => {event.preventDefault(); submissions++;}); document.body.append(form); form.append(chip); await chip.updateComplete;
  expect(primary(chip).type).toBe('button'); expect(remove(chip).type).toBe('button'); expect(primary(chip).contains(remove(chip))).toBe(false);
  await expect.element(remove(chip)).toHaveAccessibleName('Quitar Salón');
  primary(chip).click(); remove(chip).click();
  expect(requests.map(event => event.detail)).toEqual([{id: 'room', kind: 'press'}, {id: 'room', kind: 'remove'}]);
  expect(chip.isConnected).toBe(true); expect(submissions).toBe(0); expect(chip.state!.selected).toBe(false);
  chip.addEventListener('ha-chip-request', event => event.preventDefault(), {once: true, capture: true});
  const click = new MouseEvent('click', {bubbles: true, cancelable: true}); remove(chip).dispatchEvent(click);
  expect(click.defaultPrevented).toBe(true); expect(requests.at(-1)!.defaultPrevented).toBe(true); expect(chip.isConnected).toBe(true);
});
test('logical arrows reach the separate remove action and Tab exits without trapping focus', async () => {
  const {chip, requests} = await mount({kind: 'input', removeLabel: 'Quitar Salón'}), outside = document.createElement('button'); outside.textContent = 'Outside'; document.body.append(outside);
  let boundaryAvailable = false; chip.addEventListener('keydown', event => {boundaryAvailable = !event.defaultPrevented;}, {once: true});
  chip.focus(); await userEvent.keyboard('{ArrowLeft}'); expect(primary(chip).matches(':focus')).toBe(true); expect(boundaryAvailable).toBe(true);
  await userEvent.keyboard('{ArrowRight}'); expect(remove(chip).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter}'); expect(requests.at(-1)!.detail.kind).toBe('remove');
  await userEvent.keyboard('{ArrowLeft}'); expect(primary(chip).matches(':focus')).toBe(true);
  chip.dir = 'rtl'; await userEvent.keyboard('{ArrowLeft}'); expect(remove(chip).matches(':focus')).toBe(true);
  await userEvent.keyboard('{ArrowRight}'); expect(primary(chip).matches(':focus')).toBe(true);
  chip.focus({trailing: true, preventScroll: true}); expect(remove(chip).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Tab}'); expect(outside.matches(':focus')).toBe(true);
  chip.focus(); chip.blur(); expect(primary(chip).matches(':focus')).toBe(false);
});
test('remove-only input exposes its explicit localized button without a primary command', async () => {
  const {chip, requests} = await mount({kind: 'input', removeOnly: true, removeLabel: 'Quitar Salón'});
  expect(chip.shadowRoot!.querySelector('.primary')).toBeNull(); expect(remove(chip).tabIndex).toBe(0); chip.focus(); expect(remove(chip).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter}'); expect(requests.at(-1)!.detail).toEqual({id: 'room', kind: 'remove'}); chip.click(); expect(requests).toHaveLength(2);
  remove(chip).dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true})); expect(remove(chip).matches(':focus')).toBe(true);
});
test('the primary command stays in the tab order when accepted state removes the focused trailing button', async () => {
  const {chip} = await mount({kind: 'input', removeLabel: 'Quitar Salón'});
  const before = document.createElement('button');
  chip.before(before);
  chip.focus({trailing: true});
  await chip.updateComplete;
  expect(remove(chip).matches(':focus')).toBe(true);
  expect(primary(chip).tabIndex).toBe(-1);

  chip.state = state({kind: 'assist'});
  await chip.updateComplete;
  expect(chip.shadowRoot!.querySelector('.remove')).toBeNull();
  expect(primary(chip).tabIndex).toBe(0);
  before.focus();
  await userEvent.keyboard('{Tab}');
  expect(primary(chip).matches(':focus')).toBe(true);
});
test('disabled and superseded native targets cannot emit stale intents before rendering', async () => {
  const {chip, requests} = await mount({kind: 'assist'}), native = primary(chip), previous = chip.state;
  expect(() => {chip.state = {...chip.state!, label: ''};}).toThrow(ChipBadgeInputError); expect(chip.state).toBe(previous);
  chip.state = state({kind: 'assist', disabled: true}); expect(native.disabled).toBe(true); native.click(); native.dispatchEvent(new MouseEvent('click', {bubbles: true})); expect(requests).toEqual([]);
  await chip.updateComplete; chip.state = state({kind: 'assist'}); native.dispatchEvent(new MouseEvent('click', {bubbles: true})); expect(requests).toEqual([]); await chip.updateComplete;
  native.dispatchEvent(new MouseEvent('click', {button: 1, bubbles: true}));
  const prevented = new MouseEvent('click', {bubbles: true, cancelable: true}); prevented.preventDefault(); native.dispatchEvent(prevented); expect(requests).toEqual([]);
  chip.focus({trailing: true}); await userEvent.keyboard('{Enter}'); expect(requests).toHaveLength(1);
});
test('retained native targets stay silent after detach and remount restores singular callbacks', async () => {
  const {chip, requests} = await mount({kind: 'input', removeLabel: 'Quitar Salón'}), native = primary(chip), trailing = remove(chip);
  chip.remove(); native.click(); trailing.click(); expect(requests).toEqual([]);
  document.body.append(chip); await chip.updateComplete; chip.click(); expect(requests).toHaveLength(1); chip.focus({trailing: true}); chip.blur(); expect(trailing.matches(':focus')).toBe(false);
  chip.focus(); for (const props of [{key: 'Escape'}, {key: 'ArrowRight', ctrlKey: true}, {key: 'ArrowRight', altKey: true}, {key: 'ArrowRight', metaKey: true}, {key: 'ArrowRight', isComposing: true}]) native.dispatchEvent(new KeyboardEvent('keydown', {...props, bubbles: true}));
  expect(native.matches(':focus')).toBe(true); const canceled = new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}); canceled.preventDefault(); native.dispatchEvent(canceled); expect(native.matches(':focus')).toBe(true);
});
