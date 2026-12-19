import {afterEach, expect, test, vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {favoriteColorsState, type FavoriteColorIntent, type FavoriteColorsState} from '../../packages/core/src/favorite-colors-contracts.js';
import {registerFavoriteColors, type FavoriteColorEvent, type HaFavoriteColors} from '../../packages/core/src/components/favorite-colors.js';

export interface FavoriteColorsOptions {
  state: FavoriteColorsState;
  onRequest?: (event: FavoriteColorEvent) => void;
  onIntent?: (intent: FavoriteColorIntent) => void;
}
export interface FavoriteColorsMount {
  host: HaFavoriteColors;
  update(patch: Partial<FavoriteColorsOptions>): Promise<void>;
  unmount(): Promise<void>;
}
export const initialFavoriteColors = favoriteColorsState({
  colors: ['#000000', '#ffffff', '#ff890e', '#ffc18d', '#ffe4cf', '#eeeeee', '#80b9ff', '#7fe0d1'],
  label: 'Favorite colors', actionLabel: 'Set favorite color',
});

export function favoriteColorsAdapterCases(mount: (target: HTMLElement, options: FavoriteColorsOptions) => Promise<FavoriteColorsMount>) {
  let app: FavoriteColorsMount | undefined;
  afterEach(async () => {await app?.unmount(); app = undefined; document.body.replaceChildren();});

  test('binds responsive color requests, veto, updates and teardown through the native host', async () => {
    registerFavoriteColors();
    const target = document.createElement('div'); target.style.width = '334px'; document.body.append(target);
    const observed = vi.fn(), accepted = vi.fn(), rejected = vi.fn((event: FavoriteColorEvent) => event.preventDefault());
    app = await mount(target, {state: initialFavoriteColors, onRequest: observed, onIntent: accepted});
    const host = app.host;
    expect([host.id, host.className, host.lang, host.dir]).toEqual(['bound-favorites', 'favorites', 'en', 'ltr']);
    await expect.poll(() => host.shadowRoot?.querySelectorAll('button').length).toBe(8);
    const button = host.shadowRoot!.querySelectorAll('button')[7]!;
    button.focus(); await userEvent.keyboard('{Enter}');
    expect(observed).toHaveBeenCalledOnce();
    expect(accepted).toHaveBeenCalledExactlyOnceWith({index: 7, color: '#7fe0d1'});
    expect(Object.isFrozen(accepted.mock.calls[0]![0])).toBe(true);
    expect(host.state).toEqual(initialFavoriteColors);

    await app.update({onRequest: rejected});
    button.click(); expect(rejected).toHaveBeenCalledOnce(); expect(accepted).toHaveBeenCalledOnce();
    await app.update({onRequest: undefined, onIntent: undefined});
    button.click(); expect(rejected).toHaveBeenCalledOnce(); expect(accepted).toHaveBeenCalledOnce();

    await app.update({state: favoriteColorsState({...initialFavoriteColors, disabled: true})});
    await host.updateComplete; expect(button.disabled).toBe(true); button.click();
    expect(observed).toHaveBeenCalledOnce();

    await app.update({state: initialFavoriteColors, onRequest: observed, onIntent: accepted});
    await host.updateComplete;
    const child = document.createElement('span'); host.append(child);
    child.dispatchEvent(new CustomEvent('ha-favorite-color-request', {
      detail: {index: 1, color: '#ffffff'}, bubbles: true, composed: true, cancelable: true}));
    expect(observed).toHaveBeenCalledOnce();
    const mutable = {index: 1, color: '#ffffff'};
    await app.update({onRequest: event => {observed(event); mutable.color = '#000000';}});
    host.dispatchEvent(new CustomEvent('ha-favorite-color-request', {detail: mutable, cancelable: true}));
    expect(accepted).toHaveBeenLastCalledWith({index: 1, color: '#ffffff'});

    await app.unmount(); app = undefined;
    host.dispatchEvent(new CustomEvent('ha-favorite-color-request', {detail: {index: 1, color: '#ffffff'}, cancelable: true}));
    expect(accepted).toHaveBeenCalledTimes(2);
  });
}
