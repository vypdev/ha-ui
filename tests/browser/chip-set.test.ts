import '@vypdev/ha-ui/theme.css';
import {afterEach, expect, test} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {HaChipSet, registerChipSet} from '../../packages/core/src/components/chip-set.js';
import type {HaChip} from '../../packages/core/src/components/chip.js';
import {chipState} from '../../packages/core/src/chip-badge-contracts.js';

const makeChip = (id: string, patch: Record<string, unknown> = {}) => {
  const chip = document.createElement('vyp-ha-chip');
  chip.state = chipState({id, label: id, kind: 'filter', ...patch});
  return chip;
};
const primary = (chip: HaChip) => chip.shadowRoot!.querySelector<HTMLButtonElement>('.primary')!;
const remove = (chip: HaChip) => chip.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!;
const settle = () => new Promise(requestAnimationFrame);

afterEach(() => document.body.replaceChildren());

test('one Tab enters the toolbar, arrows skip inactive chips, and the trailing action stays separate', async () => {
  expect(registerChipSet()).toBe(HaChipSet);
  expect(registerChipSet()).toBe(HaChipSet);
  const group = document.createElement('vyp-ha-chip-set');
  group.setAttribute('aria-label', 'Room filters');
  const before = document.createElement('button'), after = document.createElement('button');
  const filter = makeChip('Climate'), disabled = makeChip('Lights', {disabled: true}), status = makeChip('Ready', {kind: 'status'});
  const hidden = makeChip('Hidden'); hidden.hidden = true;
  const input = makeChip('Sensor', {kind: 'input', removeLabel: 'Remove sensor'});
  const ignored = document.createElement('vyp-ha-chip');
  group.append(filter, disabled, status, hidden, ignored, input);
  document.body.append(before, group, after);
  await group.updateComplete;
  await settle();
  await expect.element(page.getByRole('toolbar', {name: 'Room filters'})).toBeVisible();
  expect(getComputedStyle(group).columnGap).toBe('8px');
  expect(getComputedStyle(group).flexWrap).toBe('wrap');
  expect([filter, disabled, status, hidden, ignored, input].map(chip => chip.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);

  before.focus(); await userEvent.keyboard('{Tab}'); expect(primary(filter).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Tab}'); expect(after.matches(':focus')).toBe(true);
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}'); expect(primary(filter).matches(':focus')).toBe(true);
  await userEvent.keyboard('{ArrowRight}'); expect(primary(input).matches(':focus')).toBe(true);
  expect([filter.tabIndex, input.tabIndex]).toEqual([-1, 0]);
  await userEvent.keyboard('{ArrowRight}'); expect(remove(input).matches(':focus')).toBe(true);
  await userEvent.keyboard('{ArrowRight}'); expect(primary(filter).matches(':focus')).toBe(true);
  await userEvent.keyboard('{ArrowLeft}'); expect(remove(input).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Home}'); expect(primary(filter).matches(':focus')).toBe(true);
  await userEvent.keyboard('{End}'); expect(remove(input).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Tab}'); expect(after.matches(':focus')).toBe(true);

  group.dir = 'rtl'; filter.focus();
  await userEvent.keyboard('{ArrowLeft}'); expect(primary(input).matches(':focus')).toBe(true);
  await userEvent.keyboard('{Home}');
  await userEvent.keyboard('{ArrowRight}'); expect(remove(input).matches(':focus')).toBe(true);
});

test('reassigns the entry stop on eligibility changes and restores authors’ tab indices on exit', async () => {
  registerChipSet();
  const group = document.createElement('vyp-ha-chip-set'), target = document.createElement('vyp-ha-chip-set');
  const first = makeChip('First'), last = makeChip('Last'); last.tabIndex = 7;
  group.append(first, last); document.body.append(group, target);
  await Promise.all([group.updateComplete, target.updateComplete]); await settle();
  expect(first.tabIndex).toBe(0);
  first.state = chipState({...first.state!, disabled: true}); await first.updateComplete; await settle();
  expect([first.tabIndex, last.tabIndex]).toEqual([-1, 0]);
  last.focus(); await userEvent.keyboard('{Home}'); expect(primary(last).matches(':focus')).toBe(true);
  first.state = chipState({...first.state!, disabled: false}); await first.updateComplete; await settle();
  expect([first.tabIndex, last.tabIndex]).toEqual([-1, 0]);
  last.blur(); last.hidden = true; await settle();
  expect([first.tabIndex, last.tabIndex]).toEqual([0, -1]);
  last.hidden = false;
  target.append(last);
  // The receiving slot can update before the former owner processes its exit.
  target.shadowRoot!.querySelector('slot')!.dispatchEvent(new Event('slotchange'));
  group.remove(); await settle();
  expect(first.hasAttribute('tabindex')).toBe(false);
  expect(last.tabIndex).toBe(0);
  target.remove(); expect(last.getAttribute('tabindex')).toBe('7');
  document.body.append(target); await settle(); expect(last.tabIndex).toBe(0);
  document.body.append(last); await settle(); expect(last.getAttribute('tabindex')).toBe('7');
});

test('keeps canceled and modified shortcuts and non-chip children outside roving navigation', async () => {
  registerChipSet();
  const group = document.createElement('vyp-ha-chip-set'), a = makeChip('Alpha'), b = makeChip('Beta');
  const other = document.createElement('button'), wrapper = document.createElement('div'); wrapper.append(other);
  group.append(a, b, wrapper); document.body.append(group); await group.updateComplete; await settle();
  const send = (target: HTMLElement, modifiers: KeyboardEventInit) => {
    const event = new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true, composed: true, ...modifiers});
    target.dispatchEvent(event); return event.defaultPrevented;
  };
  a.focus();
  for (const modifiers of [{isComposing:true},{shiftKey:true},{altKey:true},{ctrlKey:true},{metaKey:true},{key:'Escape'}]) {
    expect(send(primary(a), modifiers)).toBe(false);
    expect(primary(a).matches(':focus')).toBe(true);
  }
  primary(a).addEventListener('keydown', event => event.preventDefault(), {once: true});
  expect(send(primary(a), {})).toBe(true); expect(primary(a).matches(':focus')).toBe(true);
  other.focus(); expect(send(other, {})).toBe(false); expect(other.matches(':focus')).toBe(true);
  other.hidden = true; await settle(); expect(a.tabIndex).toBe(0);
});
