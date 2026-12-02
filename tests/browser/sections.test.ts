import {afterEach, describe, expect, it} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSections} from '../../packages/core/src/components/sections.js';
import {sectionsState} from '../../packages/core/src/sections-contracts.js';

const items = ['one', 'two', 'three', 'four'].map(id => ({id, columns: 6, compactColumns: 12}));
registerSections();
afterEach(() => document.body.replaceChildren());

async function dashboard(layout: 'grid' | 'masonry') {
  const host = document.createElement('vyp-ha-sections');
  host.style.width = '600px';
  host.state = sectionsState({items, layout, label: 'Dashboard'});
  for (const [index, item] of items.entries()) {
    const card = document.createElement('div');
    card.slot = item.id;
    card.style.height = [120, 40, 40, 30][index] + 'px';
    const button = document.createElement('button');
    button.textContent = item.id;
    card.append(button);
    host.append(card);
  }
  document.body.append(host);
  await host.updateComplete;
  return host;
}

function position(host: HTMLElement) {
  const surface = host.shadowRoot!.querySelector<HTMLElement>('.sections')!;
  const origin = surface.getBoundingClientRect();
  return [...surface.querySelectorAll('.cell')].map(cell => {
    const rect = cell.getBoundingClientRect();
    return {x: rect.x - origin.x, y: rect.y - origin.y, width: rect.width, height: rect.height};
  });
}

describe('Dashboard Sections', () => {
  it('uses 12 tracks and configured spans at desktop and compact widths', async () => {
    const host = await dashboard('grid');
    await expect.element(page.getByRole('region', {name: 'Dashboard'})).toBeVisible();
    expect(position(host).map(cell => [cell.x, cell.width])).toEqual([[0, 296], [304, 296], [0, 296], [304, 296]]);
    host.style.width = '320px';
    expect(position(host).map(cell => [cell.x, cell.width])).toEqual([[0, 320], [0, 320], [0, 320], [0, 320]]);
    host.state = sectionsState({items: [{...items[0], rows: 3}]});
    await host.updateComplete;
    expect(position(host)[0].height).toBe(184);
    const surface = host.shadowRoot!.querySelector('.sections')!;
    expect(surface.getAttribute('role')).toBeNull();
    expect(registerSections()).toBe(customElements.get('vyp-ha-sections'));
    expect(() => registerSections({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
  });

  it('lets short cards sit beside a two-row card in either reading direction', async () => {
    const host = await dashboard('grid');
    const cards = items.map((item, index) => ({
      ...item, columns: index === 3 ? 12 : 6, rows: index === 0 ? 2 : 1,
    }));
    host.state = sectionsState({items: cards});
    await host.updateComplete;
    const bounds = () => position(host).map(({x, y, height}) => [x, y, height]);
    expect(bounds()).toEqual([[0, 0, 120], [304, 0, 56], [304, 64, 56], [0, 128, 56]]);

    host.dir = 'rtl';
    expect(bounds()).toEqual([[304, 0, 120], [0, 0, 56], [0, 64, 56], [0, 128, 56]]);

    host.style.width = '320px';
    expect(bounds()).toEqual([[0, 0, 120], [0, 128, 56], [0, 192, 56], [0, 256, 56]]);
  });

  it('repacks changed content and width while leaving keyboard order and focus in place', async () => {
    const host = await dashboard('masonry');
    expect(position(host).map(cell => [cell.x, cell.y])).toEqual([[0, 0], [304, 0], [304, 48], [304, 96]]);
    const third = host.querySelector<HTMLButtonElement>('[slot="three"] button')!;
    third.focus();
    (host.firstElementChild as HTMLElement).style.height = '30px';
    await expect.poll(() => position(host)[2].x).toBe(0);
    expect(document.activeElement).toBe(third);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('four');

    host.dir = 'rtl';
    expect(position(host)[0].x).toBe(304);
    host.style.width = '320px';
    await expect.poll(() => position(host).map(cell => cell.y)).toEqual([0, 38, 86, 134]);

    host.hidden = true;
    host.state = sectionsState({items, layout: 'masonry', label: 'Dashboard'});
    await host.updateComplete;
    host.hidden = false;
    await expect.poll(() => position(host).map(cell => cell.y)).toEqual([0, 38, 86, 134]);

    host.style.setProperty('--ha-section-grid-row-gap', '0px');
    await expect.poll(() => position(host).map(cell => cell.y)).toEqual([0, 30, 70, 110]);
    host.style.removeProperty('--ha-section-grid-row-gap');

    host.remove();
    document.body.append(host);
    await host.updateComplete;
    expect(position(host).map(cell => cell.y)).toEqual([0, 38, 86, 134]);
    host.state = sectionsState({items});
    await host.updateComplete;
    expect(position(host).map(cell => cell.y)).toEqual([0, 38, 86, 134]);
  });

  it('contains 24 desktop tracks and repacks the same nodes into 12 compact tracks in both modes', async () => {
    const host = await dashboard('grid');
    const double = [12, 6, 6, 24].map((columns, index) => ({...items[index], columns}));
    const root = host.shadowRoot!.querySelector<HTMLElement>('.sections')!;
    const scales = (trackCount: number) => getComputedStyle(root).gridTemplateColumns.split(' ').length === trackCount;
    const focused = host.querySelector<HTMLButtonElement>('[slot="four"] button')!;
    focused.focus();
    host.state = sectionsState({columns: 24, items: double});
    await host.updateComplete;
    expect(scales(24)).toBe(true);
    expect(position(host).map(({x, width}) => [x, width])).toEqual([[0, 296], [304, 144], [456, 144], [0, 600]]);
    host.style.width = '320px';
    expect(scales(12)).toBe(true);
    expect(position(host).map(({x, y, width}) => [x, y, width])).toEqual([[0, 0, 320], [0, 128, 320], [0, 176, 320], [0, 224, 320]]);
    host.state = sectionsState({columns: 24, items: double, layout: 'masonry'});
    await host.updateComplete;
    expect(position(host).map(({y}) => y)).toEqual([0, 128, 176, 224]);
    host.dir = 'rtl';
    host.style.width = '600px';
    await expect.poll(() => position(host).map(({x, y, width}) => [x, y, width]))
      .toEqual([[304, 0, 296], [152, 0, 144], [0, 0, 144], [0, 128, 600]]);
    expect(document.activeElement).toBe(focused);
    expect(host.querySelector('[slot="four"] button')).toBe(focused);
  });
});
