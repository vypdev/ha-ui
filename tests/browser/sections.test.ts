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
});
