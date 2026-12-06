import '@vypdev/ha-ui/theme.css';
import {afterEach, expect, test} from 'vitest';
import {userEvent} from 'vitest/browser';
import {registerBadge, type HaBadge, type BadgeRequestEvent} from '../../packages/core/src/components/badge.js';
import {badgeState, ChipBadgeInputError} from '../../packages/core/src/chip-badge-contracts.js';
const state = (patch: Record<string, unknown> = {}) => badgeState({id: 'climate', value: '21 °C', label: 'Clima', ...patch});
const button = (badge: HaBadge) => badge.shadowRoot!.querySelector<HTMLButtonElement>('button')!;
async function mount(patch: Record<string, unknown> = {}) {
  registerBadge(); const badge = document.createElement('vyp-ha-badge'), requests: BadgeRequestEvent[] = [];
  badge.state = state(patch); badge.addEventListener('ha-badge-request', event => requests.push(event)); document.body.append(badge); await badge.updateComplete; return {badge, requests};
}
afterEach(() => document.body.replaceChildren());
test('inert and uninitialized badges introduce no command role or tab stop', async () => {
  registerBadge(); const blank = document.createElement('vyp-ha-badge'); document.body.append(blank); await blank.updateComplete; blank.focus(); blank.blur(); blank.click(); expect(blank.shadowRoot!.textContent).toBe('');
  const {badge, requests} = await mount({value: '<b>literal</b> 🧹'});
  expect(badge.shadowRoot!.querySelector('button,[tabindex],[role=button]')).toBeNull(); expect(badge.shadowRoot!.querySelector('b')).toBeNull(); expect(badge.shadowRoot!.querySelector('.value')!.textContent).toBe('<b>literal</b> 🧹');
  badge.focus(); badge.blur(); badge.click(); expect(requests).toEqual([]);
});
test('native Enter and Space each request once without submitting or accepting application state', async () => {
  const {badge, requests} = await mount({kind: 'action'}), form = document.createElement('form'); let submissions = 0;
  form.addEventListener('submit', event => {event.preventDefault(); submissions++;}); document.body.append(form); form.append(badge); await badge.updateComplete;
  expect(button(badge).type).toBe('button'); await expect.element(button(badge)).toHaveAccessibleName('Clima 21 °C');
  badge.focus(); await userEvent.keyboard('{Enter}'); await userEvent.keyboard(' '); expect(requests).toHaveLength(2);
  expect(requests.every(event => event.bubbles && event.composed && event.cancelable && Object.isFrozen(event.detail))).toBe(true); expect(requests.map(event => event.detail)).toEqual([{id: 'climate'}, {id: 'climate'}]);
  expect(submissions).toBe(0); expect(badge.state!.value).toBe('21 °C'); badge.blur(); expect(button(badge).matches(':focus')).toBe(false);
});
test('icon-only status and commands retain explicit accessible names and decorative SVG', async () => {
  const props = {iconOnly: true, accessibleLabel: 'Estado del clima', iconPath: 'M3 3H21V21H3Z'}, inert = await mount(props);
  const surface = inert.badge.shadowRoot!.querySelector<HTMLElement>('.badge')!; expect(surface.getAttribute('role')).toBe('img'); await expect.element(surface).toHaveAccessibleName('Estado del clima'); expect(inert.badge.shadowRoot!.querySelector('.info')).toBeNull();
  const {badge} = await mount({...props, kind: 'action'}); await expect.element(button(badge)).toHaveAccessibleName('Estado del clima'); expect(badge.shadowRoot!.querySelector('.icon')!.getAttribute('aria-hidden')).toBe('true');
  const plain = await mount({label: ''}); expect(plain.badge.shadowRoot!.querySelector('.label')).toBeNull();
});
test('heading badges keep inline status and independently named compact commands', async () => {
  const {badge} = await mount({appearance: 'heading', iconPath: 'M3 3H21V21H3Z'});
  const surface = badge.shadowRoot!.querySelector<HTMLElement>('.badge')!;
  expect(surface.getBoundingClientRect().height).toBe(20);
  expect(getComputedStyle(surface).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(getComputedStyle(badge.shadowRoot!.querySelector('.info')!).flexDirection).toBe('row');
  const inlineAction = await mount({appearance: 'heading', kind: 'action'});
  expect(inlineAction.badge.shadowRoot!.querySelector('.ripple')).toBeNull();
  inlineAction.badge.click();
  expect(inlineAction.requests).toHaveLength(1);
  const command = await mount({appearance: 'heading-button', kind: 'action', iconOnly: true,
    accessibleLabel: 'Turn off', iconPath: 'M3 3H21V21H3Z'});
  expect(button(command.badge).getBoundingClientRect().width).toBe(26);
  expect(button(command.badge).getBoundingClientRect().height).toBe(26);
  await expect.element(button(command.badge)).toHaveAccessibleName('Turn off');
  command.badge.focus();
  await userEvent.keyboard('{Enter}');
  expect(command.requests).toHaveLength(1);
});
test('cancellation and nonprimary or already-prevented clicks never trigger an implicit operation', async () => {
  const {badge, requests} = await mount({kind: 'action'}), native = button(badge);
  badge.addEventListener('ha-badge-request', event => event.preventDefault(), {once: true, capture: true});
  const canceled = new MouseEvent('click', {bubbles: true, cancelable: true}); native.dispatchEvent(canceled); expect(canceled.defaultPrevented).toBe(true); expect(requests).toHaveLength(1); expect(requests[0].defaultPrevented).toBe(true);
  native.dispatchEvent(new MouseEvent('click', {button: 1, bubbles: true})); const prevented = new MouseEvent('click', {bubbles: true, cancelable: true}); prevented.preventDefault(); native.dispatchEvent(prevented); expect(requests).toHaveLength(1);
});
test('disabled and pending replacements preserve accepted state and reject stale activation', async () => {
  const {badge, requests} = await mount({kind: 'action'}), native = button(badge), previous = badge.state;
  expect(() => {badge.state = {...badge.state!, value: ''};}).toThrow(ChipBadgeInputError); expect(badge.state).toBe(previous);
  badge.state = state({kind: 'action', disabled: true}); expect(native.disabled).toBe(true); native.click(); native.dispatchEvent(new MouseEvent('click', {bubbles: true})); expect(requests).toEqual([]);
  await badge.updateComplete; badge.state = state({kind: 'action'}); native.dispatchEvent(new MouseEvent('click', {bubbles: true})); expect(requests).toEqual([]); await badge.updateComplete; badge.click(); expect(requests).toHaveLength(1);
  badge.state = state(); expect(native.disabled).toBe(true); native.dispatchEvent(new MouseEvent('click', {bubbles: true})); await badge.updateComplete; expect(requests).toHaveLength(1); expect(badge.focusTarget).toBeNull();
});
test('retained controls cannot emit after teardown and reconnect restores one listener', async () => {
  const {badge, requests} = await mount({kind: 'action'}), native = button(badge); badge.remove(); native.click(); expect(requests).toEqual([]);
  document.body.append(badge); await badge.updateComplete; badge.focus(); badge.click(); expect(requests).toHaveLength(1); badge.blur(); expect(button(badge).matches(':focus')).toBe(false);
});
