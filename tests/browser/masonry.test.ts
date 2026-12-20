import {afterEach, describe, expect, it, vi} from 'vitest';
import {page} from 'vitest/browser';
import {registerMasonryView, type HaMasonryView} from '../../packages/core/src/components/masonry-view.js';
import {masonryViewState} from '../../packages/core/src/masonry-contracts.js';
import {registerTile, registerTileFeatures} from '../../packages/core/src/components/dashboard.js';
import {registerSlider} from '../../packages/core/src/components/slider.js';
import {renderExample} from '../../stories/masonry.example.js';

const items = [
  {id: 'one', size: 1}, {id: 'two', size: 1}, {id: 'three', size: 2},
  {id: 'four', size: 1}, {id: 'five', size: 1},
];
registerMasonryView();
registerTile();
registerTileFeatures();
registerSlider();
afterEach(() => document.body.replaceChildren());

async function fixture(width: number) {
  const host = document.createElement('vyp-ha-masonry-view') as HaMasonryView;
  host.style.width = width + 'px';
  host.state = masonryViewState({items, label: 'Rooms'});
  for (const item of items) {
    const card = document.createElement('div');
    card.slot = item.id;
    card.style.height = (item.id === 'three' ? 110 : 56) + 'px';
    card.textContent = item.id;
    host.append(card);
  }
  document.body.append(host);
  await vi.waitFor(() => expect(host.shadowRoot!.querySelectorAll('.card').length).toBe(5));
  return host;
}

function bounds(host: HaMasonryView) {
  const origin = host.getBoundingClientRect();
  return [...host.shadowRoot!.querySelectorAll<HTMLElement>('.card')].map(wrapper => {
    const rect = wrapper.getBoundingClientRect();
    return [wrapper.dataset.cardId, rect.x - origin.x, rect.y - origin.y, rect.width, rect.height];
  });
}

describe('Masonry view in Chromium', () => {
  it.each([[390, 723], [412, 828], [412, 514], [1280, 840]])('lays out the five real kit Tiles at %i×%i', async (width, height) => {
    const previous: [number, number] = [innerWidth, innerHeight];
    const previousMargin = document.body.style.margin;
    try {
      await page.viewport(width, height);
      document.body.style.margin = '0';
      const container = renderExample({}, {globals: {locale: 'es', theme: 'light'}});
      document.body.append(container);
      const host = container.querySelector('vyp-ha-masonry-view') as HaMasonryView;
      host.style.width = (width === 1280 ? 1024 : width) + 'px';
      host.style.marginInlineStart = width === 1280 ? '256px' : '0';
      await host.updateComplete;
      await vi.waitFor(() => expect(host.shadowRoot!.querySelectorAll('.card').length).toBe(5));
      await vi.waitFor(() => expect(host.shadowRoot!.querySelectorAll('.column').length).toBe(width === 1280 ? 2 : 1));
      const actual = [...host.querySelectorAll('vyp-ha-tile')].map(tile => {
        const rect = tile.getBoundingClientRect();
        return [rect.x, rect.y, rect.width, rect.height];
      });
      expect(actual).toEqual(width === 1280
        ? [[272, 64, 492, 56], [272, 128, 492, 56], [272, 192, 492, 110], [272, 310, 492, 56], [772, 64, 492, 56]]
        : [[8, 64, width - 16, 56], [8, 128, width - 16, 56], [8, 192, width - 16, 110],
          [8, 310, width - 16, 56], [8, 374, width - 16, 56]]);
      const brightness = host.querySelector('vyp-ha-tile[slot="brightness"]')!;
      const row = brightness.shadowRoot!.querySelector('.row')!.getBoundingClientRect();
      const slider = brightness.querySelector('vyp-ha-slider')!.getBoundingClientRect();
      expect([row.y, row.height]).toEqual([192, 56]);
      expect([slider.x, slider.y, slider.width, slider.height]).toEqual([
        actual[2][0] + 12, 248, actual[2][2] - 24, 42,
      ]);
    } finally {document.body.style.margin = previousMargin; await page.viewport(...previous);}
  });
  it.each([[390, 723], [412, 828], [412, 514], [1280, 840]])('matches native tile geometry at %i×%i viewport', async (width, height) => {
    const previous: [number, number] = [innerWidth, innerHeight];
    try {
      await page.viewport(width, height);
      const desktop = width === 1280;
      const host = await fixture(desktop ? 1024 : width);
      await vi.waitFor(() => expect(host.shadowRoot!.querySelectorAll('.column').length).toBe(desktop ? 2 : 1));
      const firstWidth = width === 390 ? 374 : width === 412 ? 396 : 492;
      const x = desktop ? 16 : 8;
      const expected = [
        ['one', x, 8, firstWidth, 56], ['two', x, 72, firstWidth, 56],
        ['three', x, 136, firstWidth, 110], ['four', x, 254, firstWidth, 56],
        ['five', desktop ? 516 : x, desktop ? 8 : 318, firstWidth, 56],
      ];
      expect(bounds(host)).toEqual(expected);
    } finally {await page.viewport(...previous);}
  });

  it('preserves projected focus and state across responsive reflow and hidden cards', async () => {
    const host = await fixture(1024);
    const input = document.createElement('input');
    host.querySelector('[slot="five"]')!.append(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    host.style.width = '390px';
    await vi.waitFor(() => expect(host.shadowRoot!.querySelectorAll('.column').length).toBe(1));
    expect(document.activeElement).toBe(input);
    expect(bounds(host).at(-1)?.[2]).toBe(318);
    host.state = masonryViewState({items: [...items.slice(0, 4), {...items[4], hidden: true}]});
    await host.updateComplete;
    expect(host.shadowRoot!.querySelectorAll('.card').length).toBe(4);
    expect(registerMasonryView()).toBe(customElements.get('vyp-ha-masonry-view'));
    expect(() => registerMasonryView({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
    host.remove();
  });
});
