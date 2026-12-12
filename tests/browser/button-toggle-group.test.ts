import {afterEach, expect, test} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {buttonToggleGroupState} from '../../packages/core/src/button-toggle-group-contracts.js';
import {registerButtonToggleGroup, type HaButtonToggleGroup, type ButtonToggleGroupEvent} from '../../packages/core/src/components/button-toggle-group.js';
import type {ButtonPressEvent} from '../../packages/core/src/components/button.js';
import type {ButtonToggleGroupRequest} from '../../packages/core/src/button-toggle-group-contracts.js';
import {initialArgs, renderExample} from '../../stories/button-toggle-group.example.js';

const options = [
  {value: 'first', label: 'First', iconPath: 'M1 1h20v20H1Z'},
  {value: 'second', label: 'Second', iconPath: 'M2 2h10v10H2Z'},
  {value: 'third', label: 'Third', disabled: true},
];

async function mount(state: Record<string, unknown> = {}) {
  registerButtonToggleGroup();
  const group = document.createElement('vyp-ha-button-toggle-group');
  group.state = buttonToggleGroupState({label: 'View', options, ...state});
  document.body.append(group);
  await group.updateComplete;
  await Promise.all([...group.shadowRoot!.querySelectorAll('vyp-ha-button')].map(button => button.updateComplete));
  return group;
}

function segments(group: HaButtonToggleGroup) {
  return [...group.shadowRoot!.querySelectorAll('vyp-ha-button')];
}

function press(group: HaButtonToggleGroup, index: number, canceled = false) {
  const event: ButtonPressEvent = new CustomEvent('ha-press-request', {
    detail: {type: 'button'}, bubbles: true, composed: true, cancelable: true,
  });
  if (canceled) event.preventDefault();
  return segments(group)[index].dispatchEvent(event);
}

afterEach(() => document.body.replaceChildren());

test('keeps selection controlled and announces the pressed and unavailable options', async () => {
  const group = await mount();
  const requests: ButtonToggleGroupRequest[] = [];
  group.addEventListener('ha-button-toggle-request', event => requests.push(event.detail));
  const scope = page.getByRole('group', {name: 'View', exact: true});
  const first = scope.getByRole('button', {name: 'First', exact: true});
  const second = scope.getByRole('button', {name: 'Second', exact: true});
  const third = scope.getByRole('button', {name: 'Third', exact: true});
  await expect.element(first).toHaveAttribute('aria-pressed', 'false');
  await expect.element(third).toBeDisabled();

  group.value = 'first';
  await expect.element(first).toHaveAttribute('aria-pressed', 'true');
  await second.click();
  expect(requests).toEqual([{value: 'second'}]);
  expect(Object.isFrozen(requests[0])).toBe(true);
  await expect.element(second).toHaveAttribute('aria-pressed', 'false');

  group.addEventListener('ha-button-toggle-request', event => { group.value = event.detail.value; });
  await userEvent.keyboard('{Enter}');
  await expect.element(second).toHaveAttribute('aria-pressed', 'true');
  await expect.element(first).toHaveAttribute('aria-pressed', 'false');
  expect(group.value).toBe('second');
});

test('rejects canceled, disabled, stale and detached presses', async () => {
  const group = await mount();
  const requests: ButtonToggleGroupEvent[] = [];
  group.addEventListener('ha-button-toggle-request', event => { requests.push(event); event.preventDefault(); });
  expect(press(group, 0, true)).toBe(false);
  expect(press(group, 2)).toBe(true);
  expect(press(group, 0)).toBe(false);
  expect(requests).toHaveLength(1);
  expect(group.value).toBeNull();

  group.state = buttonToggleGroupState({...group.state, disabled: true});
  expect(press(group, 0)).toBe(true);
  await group.updateComplete;
  expect(press(group, 0)).toBe(true);

  group.state = buttonToggleGroupState({...group.state, disabled: false});
  await group.updateComplete;
  group.remove();
  expect(press(group, 0)).toBe(true);
  expect(requests).toHaveLength(1);
});

test('connects rounded segments with a 32 px paint and a native touch target', async () => {
  const group = await mount({options: options.slice(0, 2), size: 'small', variant: 'neutral', activeVariant: 'success'});
  group.value = 'first';
  await group.updateComplete;
  const [first, second] = segments(group);
  await Promise.all([first.updateComplete, second.updateComplete]);
  const firstSurface = first.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!;
  const secondSurface = second.shadowRoot!.querySelector<HTMLElement>('[part=surface]')!;
  const firstTarget = first.shadowRoot!.querySelector('button')!;
  expect(firstSurface.getBoundingClientRect().width).toBe(46);
  expect(firstSurface.getBoundingClientRect().height).toBe(32);
  expect(firstTarget.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(secondSurface.getBoundingClientRect().left - firstSurface.getBoundingClientRect().right).toBe(1);
  expect(getComputedStyle(firstSurface).borderStartStartRadius).toBe('9999px');
  expect(getComputedStyle(firstSurface).borderStartEndRadius).toBe('0px');
  expect(getComputedStyle(secondSurface).borderStartEndRadius).toBe('9999px');
  expect(first.style.getPropertyValue('--_segment-resting')).toContain('--ha-color-fill-success-loud-resting');
  expect(second.style.getPropertyValue('--_segment-resting')).toContain('--ha-color-fill-neutral-normal-resting');

  group.dir = 'rtl';
  expect(getComputedStyle(firstSurface).borderTopRightRadius).toBe('9999px');
  expect(getComputedStyle(secondSurface).borderTopLeftRadius).toBe('9999px');
});

test('reuses its buttons after a keyed reorder and contains no-wrap overflow', async () => {
  const group = await mount({fullWidth: true, nowrap: true});
  group.style.inlineSize = '100px';
  const original = segments(group)[0];
  group.state = buttonToggleGroupState({...group.state, options: [...options].reverse()});
  await group.updateComplete;
  const container = group.shadowRoot!.querySelector<HTMLElement>('[part=group]')!;
  expect(segments(group)[2]).toBe(original);
  expect(getComputedStyle(container).flexWrap).toBe('nowrap');
  expect(container.scrollWidth).toBeGreaterThan(container.clientWidth);
  expect(container.clientWidth).toBe(100);
});

test('reuses its own registered constructor and rejects a conflicting one', () => {
  expect(registerButtonToggleGroup()).toBe(registerButtonToggleGroup(customElements));
  class ForeignGroup extends HTMLElement {}
  expect(() => registerButtonToggleGroup({get: () => ForeignGroup} as unknown as CustomElementRegistry))
    .toThrow(/registration conflict/u);
});

test('the catalog example supports localized icons, controlled selection and full-width RTL labels', async () => {
  registerButtonToggleGroup();
  const spanish = renderExample(initialArgs, {globals: {locale: 'es', theme: 'dark'}});
  document.body.append(spanish);
  const scope = page.getByRole('group', {name: 'Vista del calendario', exact: true});
  await expect.element(scope.getByRole('button', {name: 'Lista'})).toHaveAttribute('aria-pressed', 'true');
  await scope.getByRole('button', {name: 'Día'}).click();
  await expect.element(scope.getByRole('button', {name: 'Día'})).toHaveAttribute('aria-pressed', 'true');
  expect(spanish.querySelector('[data-vyp-ha-theme=dark]')?.getAttribute('lang')).toBe('es');

  const arabic = renderExample({...initialArgs, rtl: true, icons: false, fullWidth: true, nowrap: false}, {globals: {}});
  spanish.replaceWith(arabic);
  const group = arabic.querySelector('vyp-ha-button-toggle-group')!;
  await group.updateComplete;
  expect(group.state.fullWidth).toBe(true);
  expect(arabic.querySelector('[data-vyp-ha-profile=accessible]')).not.toBeNull();
  expect(group.state.options.every(option => option.iconPath === undefined)).toBe(true);
  expect(getComputedStyle(group).direction).toBe('rtl');
  await expect.element(page.getByRole('button', {name: 'القائمة'})).toHaveAttribute('aria-pressed', 'true');
});
