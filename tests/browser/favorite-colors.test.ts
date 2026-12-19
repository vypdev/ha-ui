import {afterEach, expect, test, vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {favoriteColorsState} from '../../packages/core/src/favorite-colors-contracts.js';
import {registerFavoriteColors, type FavoriteColorEvent, type HaFavoriteColors} from '../../packages/core/src/components/favorite-colors.js';

registerFavoriteColors();
afterEach(() => document.body.replaceChildren());

const colors = ['#000000', '#ffffff', '#ff890e', '#ffc18d', '#ffe4cf', '#eeeeee', '#80b9ff', '#7fe0d1'];
const model = (disabled = false) => favoriteColorsState({colors, label: 'Favorite colors',
  actionLabel: 'Set favorite color', disabled});

test('renders only the colors that fit as the Tile feature changes width', async () => {
  const host = document.createElement('vyp-ha-favorite-colors') as HaFavoriteColors;
  host.style.width = '151px'; host.state = model(); document.body.append(host);
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(3);
  await expect.element(host.shadowRoot!.querySelectorAll('button')[2]!).toHaveAccessibleName('Set favorite color 2');
  expect(host.shadowRoot!.querySelectorAll('button')).toHaveLength(3);
  const first = host.shadowRoot!.querySelector('button')!;
  expect(first.getBoundingClientRect().width).toBe(45);
  expect(first.getBoundingClientRect().height).toBe(42);
  host.style.width = '162px';
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(4);
  expect(host.shadowRoot!.querySelector('button')!.getBoundingClientRect().width).toBe(34.5);
  host.style.width = '334px';
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(8);
  expect(host.shadowRoot!.querySelector('button')!.getBoundingClientRect().width).toBe(34.75);
  expect(host.shadowRoot!.querySelector('[role=group]')!.getAttribute('aria-label')).toBe('Favorite colors');
  host.style.width = '10px';
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(0);
  host.remove();
});

test('requests one frozen indexed intent on keyboard without changing controlled state', async () => {
  const parent = document.createElement('div'), host = document.createElement('vyp-ha-favorite-colors') as HaFavoriteColors;
  host.style.width = '334px'; host.state = model(); parent.append(host); document.body.append(parent);
  const spy = vi.fn(), parentClick = vi.fn();
  host.addEventListener('ha-favorite-color-request', spy); parent.addEventListener('click', parentClick);
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(8);
  const button = host.shadowRoot!.querySelectorAll('button')[7]!;
  button.focus(); await userEvent.keyboard('{Enter}');
  expect(spy).toHaveBeenCalledOnce();
  expect((spy.mock.calls[0]![0] as FavoriteColorEvent).detail).toEqual({index: 7, color: '#7fe0d1'});
  expect(Object.isFrozen((spy.mock.calls[0]![0] as FavoriteColorEvent).detail)).toBe(true);
  expect(parentClick).not.toHaveBeenCalled();
  expect(host.state.colors).toHaveLength(8);
  host.state = model(true); await host.updateComplete;
  expect(button.disabled).toBe(true); button.click(); expect(spy).toHaveBeenCalledOnce();
});

test('keeps focus and cancellable requests when colors update', async () => {
  const host = document.createElement('vyp-ha-favorite-colors') as HaFavoriteColors;
  host.style.width = '334px'; host.state = model(); document.body.append(host);
  await expect.poll(() => host.shadowRoot!.querySelectorAll('button').length).toBe(8);
  const button = host.shadowRoot!.querySelectorAll('button')[1]!;
  button.focus();
  const reject = vi.fn((event: FavoriteColorEvent) => event.preventDefault());
  host.addEventListener('ha-favorite-color-request', reject);
  host.state = favoriteColorsState({colors: ['#000000', '#ffffff'], label: 'Favorite colors',
    actionLabel: 'Set favorite color'});
  await host.updateComplete;
  expect(host.shadowRoot!.querySelectorAll('button')).toHaveLength(2);
  expect(host.shadowRoot!.querySelectorAll('button')[1]).toBe(button);
  expect(host.shadowRoot!.activeElement).toBe(button);
  button.click(); expect(reject).toHaveBeenCalledOnce();
  expect((reject.mock.calls[0]![0] as FavoriteColorEvent).defaultPrevented).toBe(true);
});
