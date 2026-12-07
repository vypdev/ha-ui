import {afterEach, expect, it} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {coverControlsState, type CoverPhase} from '../../packages/core/src/dashboard-contracts.js';
import {HaCoverControls, registerCoverControls, type CoverEvent} from '../../packages/core/src/components/cover-controls.js';
import {registerTile} from '../../packages/core/src/components/dashboard.js';

registerCoverControls();
registerTile();
afterEach(() => document.body.replaceChildren());

const state = (patch: Record<string, unknown> = {}) => coverControlsState({id: 'cover.study', phase: 'closed', ...patch});

it('registers idempotently and renders only supported cover commands when at least one direction is present', async () => {
  expect(registerCoverControls()).toBe(HaCoverControls);
  const control = document.createElement('vyp-ha-cover-controls');
  document.body.append(control);
  await control.updateComplete;
  expect(control.shadowRoot!.querySelector('button')).toBeNull();
  control.state = state({actions: {open: false, close: false}});
  await control.updateComplete;
  expect(control.shadowRoot!.querySelector('button')).toBeNull();
  control.state = state({phase: 'unknown', actions: {open: false, stop: false}});
  await control.updateComplete;
  expect(Array.from(control.shadowRoot!.querySelectorAll('button'), button => button.ariaLabel)).toEqual(['Close']);
  control.state = state({actions: {close: false}, labels: {group: 'Persiana', open: 'Abrir', stop: 'Detener', close: 'Cerrar'}});
  const group = page.getByRole('group', {name: 'Persiana'});
  await expect.element(group.getByRole('button', {name: 'Abrir'})).toBeEnabled();
  await expect.element(group.getByRole('button', {name: 'Detener'})).toBeEnabled();
  await expect.element(group.getByRole('button', {name: 'Cerrar'})).not.toBeInTheDocument();
});

it('follows Home Assistant limits, motion, assumed states and availability', async () => {
  const control = document.createElement('vyp-ha-cover-controls');
  document.body.append(control);
  const cases: Array<[CoverPhase, number | null, boolean, string[]]> = [
    ['closed', null, false, ['Close']],
    ['closed', 25, false, []],
    ['opening', 25, false, ['Open']],
    ['opening', 25, true, []],
    ['closing', 25, false, ['Close']],
    ['open', 100, false, ['Open']],
    ['open', null, false, []],
    ['unknown', 0, false, ['Close']],
    ['unavailable', 0, true, ['Open', 'Stop', 'Close']],
  ];
  for (const [phase, position, assumed, disabled] of cases) {
    control.state = state({phase, position, assumed});
    await control.updateComplete;
    expect(Array.from(control.shadowRoot!.querySelectorAll('button:disabled'), button => button.getAttribute('aria-label'))).toEqual(disabled);
  }
});

it('emits an independent, cancelable command from the tile slot and ignores inactive presses', async () => {
  const tile = document.createElement('vyp-ha-tile');
  tile.slot = 'test';
  tile.state = {id: 'cover.study', label: 'Shutter', display: null, iconPath: null, iconLabel: '',
    layout: 'horizontal', active: true, selected: null, actionable: true, disabled: false};
  const control = document.createElement('vyp-ha-cover-controls');
  control.slot = 'inline-features';
  control.state = state();
  tile.append(control);
  const boundary = document.createElement('div');
  const root = boundary.attachShadow({mode: 'open'});
  root.append(tile);
  document.body.append(boundary);
  const commands: CoverEvent[] = [];
  boundary.addEventListener('ha-cover-request', event => {
    event.preventDefault();
    commands.push(event as CoverEvent);
  });
  let parentClicks = 0;
  let tileCommands = 0;
  tile.addEventListener('click', () => parentClicks++);
  tile.addEventListener('ha-tile-request', () => tileCommands++);

  const group = page.getByRole('group', {name: 'Cover controls'});
  const open = group.getByRole('button', {name: 'Open'});
  await expect.element(open).toBeEnabled();
  (open.element() as HTMLButtonElement).focus();
  await userEvent.keyboard('{Enter}');
  await group.getByRole('button', {name: 'Stop'}).click();
  group.getByRole('button', {name: 'Close'}).element().dispatchEvent(new MouseEvent('click', {bubbles: true, composed: true}));
  control.state = state({actions: {open: false}});
  open.element().dispatchEvent(new MouseEvent('click', {bubbles: true, composed: true}));
  expect(commands.map(event => event.detail)).toEqual([{id: 'cover.study', action: 'open'}, {id: 'cover.study', action: 'stop'}]);
  expect(commands.every(event => event.defaultPrevented && event.cancelable && Object.isFrozen(event.detail))).toBe(true);
  expect(control.state?.phase).toBe('closed');
  expect(parentClicks).toBe(0);
  expect(tileCommands).toBe(0);
});

it('keeps focus and honors role labels and theme geometry when the cover changes class', async () => {
  const control = document.createElement('vyp-ha-cover-controls');
  control.dir = 'rtl';
  control.style.cssText = '--feature-height: 36px; --feature-border-radius: 6px; --feature-button-spacing: 8px; width: 140px;';
  control.state = state({phase: 'unknown', deviceClass: 'awning'});
  document.body.append(control);
  const open = page.getByRole('button', {name: 'Open', exact: true});
  const close = page.getByRole('button', {name: 'Close', exact: true});
  await expect.element(open).toBeEnabled();
  const button = open.element() as HTMLButtonElement;
  const path = button.querySelector('path')?.getAttribute('d');
  button.focus();
  for (const deviceClass of ['curtain', 'door', 'gate', 'other']) {
    control.state = state({phase: 'unknown', deviceClass});
    await control.updateComplete;
    expect(button.querySelector('path')?.getAttribute('d')).not.toBe(path);
    expect(control.shadowRoot!.activeElement).toBe(button);
  }
  expect(button.getBoundingClientRect().height).toBe(36);
  expect(button.getBoundingClientRect().left).toBeGreaterThan(close.element().getBoundingClientRect().left);
  expect(getComputedStyle(button).borderRadius).toBe('6px');
});
