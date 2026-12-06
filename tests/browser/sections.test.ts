import {afterEach, describe, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSections, registerSectionsView} from '../../packages/core/src/components/sections.js';
import {sectionsState, sectionsViewState} from '../../packages/core/src/sections-contracts.js';

const items = ['one', 'two', 'three', 'four'].map(id => ({id, columns: 6, compactColumns: 12}));
registerSections();
registerSectionsView();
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

  it.each(['grid', 'masonry'] as const)('removes hidden cards from %s while retaining their controls and state', async layout => {
    const host = await dashboard(layout);
    const surface = host.shadowRoot!.querySelector('.sections')!;
    const savedSlot = surface.querySelector('slot[name=one]');
    const savedButton = host.querySelector<HTMLButtonElement>('[slot=one] button')!;
    const focused = host.querySelector<HTMLButtonElement>('[slot=two] button')!;
    savedButton.value = 'Draft';
    focused.focus();
    const setVisibility = async (...hidden: string[]) => {
      host.state = sectionsState({layout, items: items.map(item => ({...item, hidden: hidden.includes(item.id)}))});
      await host.updateComplete;
    };

    await setVisibility('one');
    const visible = () => position(host).filter(cell => cell.width > 0);
    expect(visible().map(({x,y})=>[x,y])).toEqual([[0,0],[304,0],[0,48]]);
    await expect.element(page.getByRole('button', {name:'one', exact:true})).not.toBeInTheDocument();
    expect(savedButton.isConnected).toBe(true);
    expect(document.activeElement).toBe(focused);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('three');

    host.dir = 'rtl';
    host.style.width = '320px';
    await expect.poll(()=>visible().map(({y})=>y)).toEqual([0,48,96]);
    await setVisibility(...items.map(item=>item.id));
    expect(visible()).toEqual([]);
    expect(surface.getBoundingClientRect().height).toBe(0);
    await setVisibility();
    expect(surface.querySelector('slot[name=one]')).toBe(savedSlot);
    expect(host.querySelector('[slot=one] button')).toBe(savedButton);
    expect(savedButton.value).toBe('Draft');
    await expect.element(page.getByRole('button',{name:'one',exact:true})).toBeVisible();
  });
});

describe('Dashboard Sections view', () => {
  it('fits sections to the available size and preserves focus and reading order in dense placement', async () => {
    const view = document.createElement('vyp-ha-sections-view');
    view.style.inlineSize = '735px';
    const items = [{id: 'first'}, {id: 'wide', columns: 2}, {id: 'last'}];
    view.state = sectionsViewState({items, label: 'Complete dashboard'});
    for (const [slot, size] of [['header', 24], ['first', 50], ['wide', 70], ['last', 30], ['footer', 24]] as const) {
      const content = document.createElement('button');
      content.slot = slot;
      content.style.blockSize = size + 'px';
      content.textContent = slot;
      view.append(content);
    }
    document.body.append(view);
    await view.updateComplete;
    const region = page.getByRole('region', {name: 'Complete dashboard'});
    await expect.element(region).toBeVisible();
    expect([...view.shadowRoot!.querySelectorAll('slot')].map(slot => slot.name)).toEqual(['header', 'first', 'wide', 'last', 'footer']);
    const grid = view.shadowRoot!.querySelector('.grid')!;
    const bounds = () => [...grid.children].map(element => {
      const box = element.getBoundingClientRect();
      const origin = grid.getBoundingClientRect();
      return [box.x - origin.x, box.y - origin.y, box.width, box.height];
    });
    expect(bounds()).toEqual([[0, 24, 500, 50], [0, 98, 500, 70], [0, 192, 500, 30]]);

    const wide = view.querySelector<HTMLButtonElement>('[slot=wide]')!;
    wide.focus();
    view.style.inlineSize = '736px';
    await expect.poll(bounds).toEqual([[0, 24, 320, 50], [0, 98, 672, 70], [0, 192, 320, 30]]);
    view.state = sectionsViewState({items, layout: 'dense'});
    await view.updateComplete;
    expect(bounds()).toEqual([[0, 24, 320, 50], [0, 98, 672, 70], [352, 24, 320, 30]]);
    expect(document.activeElement).toBe(wide);
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('last');

    view.dir = 'rtl';
    expect(bounds().map(([x]) => x)).toEqual([352, 0, 0]);
    view.style.setProperty('--ha-view-sections-column-min-width', '321px');
    await expect.poll(bounds).toEqual([[0, 24, 500, 50], [0, 98, 500, 70], [0, 192, 500, 30]]);
    view.remove();
    view.state = sectionsViewState({items, maxColumns: 1});
    await view.updateComplete;
    view.style.inlineSize = '500px';
    document.body.append(view);
    await view.updateComplete;
    expect(grid.getBoundingClientRect().width).toBe(484);
    view.style.inlineSize = '300px';
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    expect(grid.getBoundingClientRect().width).toBe(284);
    expect(view.scrollWidth).toBe(300);
    expect(registerSectionsView()).toBe(customElements.get('vyp-ha-sections-view'));
    expect(() => registerSectionsView({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
  });

  it.each(['grid', 'masonry'] as const)('uses twelve tracks per available view column in %s without replacing focused cards', async layout => {
    const view = document.createElement('vyp-ha-sections-view');
    view.state = sectionsViewState({items: [{id: 'wide', columns: 4}]});
    const section = document.createElement('vyp-ha-sections');
    section.slot = 'wide';
    const items = ['one', 'two', 'three', 'four'].map(id => ({id, columns: 12}));
    const cards = items.map(({id}) => {
      const card = document.createElement('input');
      card.slot = id;
      card.value = id;
      card.style.blockSize = '40px';
      return card;
    });
    section.append(...cards);
    section.state = sectionsState({columns: 48, items, layout});
    view.append(section);
    view.style.inlineSize = '1672px';
    document.body.append(view);
    await section.updateComplete;
    await expect.poll(() => position(section).map(({y}) => y)).toEqual([0, 0, 0, 0]);
    cards[1].focus();
    cards[1].value = 'Draft';
    const firstRow = () => position(section).filter(({y}) => y === 0).length;
    for (const [width, count, sectionWidth] of [[1672, 4, 1608], [1224, 3, 1160], [968, 2, 904], [768, 2, 704], [600, 1, 500], [360, 1, 344]]) {
      view.style.inlineSize = `${width}px`;
      await expect.poll(firstRow).toBe(count);
      await expect.poll(() => section.getBoundingClientRect().width).toBeCloseTo(sectionWidth);
      expect(position(section)[0].width).toBeCloseTo((sectionWidth + 8) / count - 8, 1);
      expect(document.activeElement).toBe(cards[1]);
    }
    view.dir = 'rtl';
    view.style.inlineSize = '1672px';
    await expect.poll(() => position(section).map(({x}) => x)).toEqual([1212, 808, 404, 0]);
    expect(section.querySelector('[slot="two"]')).toBe(cards[1]);
    expect(cards[1].value).toBe('Draft');
    expect(document.activeElement).toBe(cards[1]);

    section.state = sectionsState({columns: 24, items, layout});
    await section.updateComplete;
    await expect.poll(firstRow).toBe(2);

    view.state = sectionsViewState({maxColumns: 5, items: [{id: 'wide', columns: 5}]});
    section.state = sectionsState({columns: 60, items, layout});
    view.style.inlineSize = '1800px';
    await expect.poll(() => position(section)[0].width).toBeCloseTo((1736 + 8) / 5 - 8, 1);
    expect(document.activeElement).toBe(cards[1]);
  });

  it('counts only visible sections when fitting columns and keeps the remaining section focused', async () => {
    const view = document.createElement('vyp-ha-sections-view');
    view.style.inlineSize = '800px';
    const panels = [{id:'first'}, {id:'wide',columns:2,rows:2}];
    const first = document.createElement('button'), wide = document.createElement('input');
    first.slot='first';first.textContent='First panel';wide.slot='wide';wide.value='Draft';
    view.append(first,wide); document.body.append(view);
    const show = async (hidden:boolean) => {
      view.state=sectionsViewState({layout:'dense',items:[panels[0],{...panels[1],hidden}]});
      await view.updateComplete;
    };
    await show(false);
    const grid=view.shadowRoot!.querySelector('[part=grid]')!;
    const columns=()=>getComputedStyle(grid).gridTemplateColumns.split(' ').map(value=>Number.parseFloat(value));
    await expect.poll(columns).toEqual([352,352]);
    const projection=grid.querySelector('slot[name=wide]');
    first.focus();
    await show(true);
    expect(columns()).toEqual([500]);
    expect(grid.getBoundingClientRect().height).toBeCloseTo(first.getBoundingClientRect().height+48,5);
    expect(document.activeElement).toBe(first);
    expect(wide.isConnected).toBe(true);
    await show(false);
    expect(columns()).toEqual([352,352]);
    expect(grid.querySelector('slot[name=wide]')).toBe(projection);
    expect(wide.value).toBe('Draft');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(wide);
  });
});

describe('Dashboard reorder', () => {
  const reorderable = items.map(item => ({...item, reorderLabel: 'Move ' + item.id}));

  it('previews keyboard moves in RTL and applies only an accepted app order', async () => {
    const host = await dashboard('masonry');
    host.dir = 'rtl';
    const fixed = {id: 'fixed', columns: 12};
    host.state = sectionsState({layout: 'masonry', reorderInstructions: 'Use the arrows',
      items: [reorderable[0], fixed, {...reorderable[1], hidden: true}, reorderable[2], reorderable[3]]});
    await host.updateComplete;
    const root = host.shadowRoot!;
    const first = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const input = document.createElement('input');
    input.value = 'Draft';
    input.slot = 'one';
    host.append(input);
    const events = vi.fn<(event: HTMLElementEventMap['ha-section-cards-reorder-request']) => void>();
    host.addEventListener('ha-section-cards-reorder-request', events);
    first.focus();
    expect(root.querySelector('#reorder-instructions')?.textContent).toBe('Use the arrows');
    await userEvent.keyboard('{ArrowLeft}{Enter}{ArrowLeft}');
    expect(root.querySelector('[data-order-target]')?.getAttribute('data-order-id')).toBe('three');
    expect(root.querySelector('[role=status]')?.textContent).toBe('Move three');
    await userEvent.keyboard('{Control>}{End}{/Control}');
    first.dispatchEvent(new KeyboardEvent('keydown', {key: 'End', isComposing: true}));
    await userEvent.keyboard('{Tab}');
    expect(host.state.items.map(item => item.id)).toEqual(['one', 'fixed', 'two', 'three', 'four']);
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Escape}');
    expect(events).not.toHaveBeenCalled();
    expect(root.querySelector('[data-order-target]')).toBeNull();
    expect(first.getAttribute('aria-pressed')).toBe('false');

    await userEvent.keyboard('{Enter}{ArrowRight}{End}{ArrowDown}{ArrowUp}{Home}{ArrowDown}{End}{Enter}');
    const request = events.mock.lastCall![0];
    expect(request.bubbles && request.composed && request.cancelable).toBe(true);
    expect(Object.isFrozen(request.detail.items)).toBe(true);
    expect(request.detail.id).toBe('one');
    expect(request.detail.items.map(item => item.id)).toEqual(['three', 'fixed', 'two', 'four', 'one']);
    expect(host.state.items[0].id).toBe('one');
    host.state = sectionsState({...host.state, items: request.detail.items});
    await host.updateComplete;
    expect(root.activeElement).toBe(first);
    expect([...root.querySelectorAll('slot')].map(slot => slot.name)).toEqual(['three', 'fixed', 'two', 'four', 'one']);
    expect(input.value).toBe('Draft');
    expect(input.isConnected).toBe(true);
  });

  it('moves complete sections via two activations and hides controls when no destination remains', async () => {
    const view = document.createElement('vyp-ha-sections-view');
    const items = ['one', 'two', 'three'].map(id => ({id, reorderLabel: 'Move ' + id}));
    view.state = sectionsViewState({layout: 'dense', items});
    document.body.append(view);
    await view.updateComplete;
    const root = view.shadowRoot!;
    const one = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const three = root.querySelector<HTMLButtonElement>('[aria-label="Move three"]')!;
    const request = vi.fn<(event: HTMLElementEventMap['ha-sections-reorder-request']) => void>();
    view.addEventListener('ha-sections-reorder-request', event => {
      request(event);
      view.state = sectionsViewState({...view.state, items: event.detail.items});
    });
    one.click();
    one.click();
    expect(request).not.toHaveBeenCalled();
    one.click();
    three.click();
    await view.updateComplete;
    expect(request).toHaveBeenCalledTimes(1);
    expect(view.state.items.map(item => item.id)).toEqual(['two', 'three', 'one']);
    expect(root.querySelector('#reorder-instructions')?.textContent).toContain('Activate');
    one.focus();
    await userEvent.keyboard('{Enter}{Home}');
    view.state = sectionsViewState({items: items.slice(0, 1)});
    await view.updateComplete;
    expect(root.querySelector('.reorder-handle')).toBeNull();
    expect(root.querySelector('[data-order-target]')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('previews captured pointer movement and cancels outside drops, lost capture and disconnection', async () => {
    const host = await dashboard('grid');
    host.state = sectionsState({items: reorderable});
    await host.updateComplete;
    const root = host.shadowRoot!;
    const one = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const three = root.querySelector<HTMLButtonElement>('[aria-label="Move three"]')!;
    const capture = vi.spyOn(one, 'setPointerCapture').mockImplementation(() => {});
    const hasCapture = vi.spyOn(one, 'hasPointerCapture').mockReturnValue(true);
    const release = vi.spyOn(one, 'releasePointerCapture').mockImplementation(() => {});
    const request = vi.fn();
    host.addEventListener('ha-section-cards-reorder-request', request);
    const start = one.getBoundingClientRect();
    const target = three.getBoundingClientRect();
    const emit = (type: string, patch: PointerEventInit = {}) => one.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, clientX: start.x + 8, clientY: start.y + 8, ...patch,
    }));
    const toTarget = {clientX: target.x + 8, clientY: target.y + 8};

    emit('pointerdown', {button: 2});
    emit('pointerdown', {isPrimary: false});
    expect(capture).not.toHaveBeenCalled();
    emit('pointermove');
    emit('pointerup');
    emit('pointercancel');
    emit('pointerdown');
    emit('pointermove');
    expect(one.getAttribute('aria-pressed')).toBe('false');
    emit('pointerup');
    expect(request).not.toHaveBeenCalled();

    emit('pointerdown');
    emit('pointermove', toTarget);
    await host.updateComplete;
    expect(root.querySelector('[data-order-target]')?.getAttribute('data-order-id')).toBe('three');
    emit('pointermove', {clientX: -20});
    await host.updateComplete;
    expect(root.querySelector('[data-order-target]')).toBeNull();
    emit('pointerup', {clientX: -20});
    one.dispatchEvent(new MouseEvent('click', {detail: 1}));
    expect(request).not.toHaveBeenCalled();
    await host.updateComplete;
    expect(one.getAttribute('aria-pressed')).toBe('false');

    emit('pointerdown');
    emit('pointermove', toTarget);
    emit('lostpointercapture');
    await host.updateComplete;
    expect(root.querySelector('[data-order-target]')).toBeNull();
    emit('pointerdown');
    emit('pointermove', toTarget);
    emit('pointerup', toTarget);
    one.dispatchEvent(new MouseEvent('click', {detail: 1}));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.lastCall![0].detail.items.map((item: {id: string}) => item.id)).toEqual(['two', 'three', 'one', 'four']);
    expect(host.state.items[0].id).toBe('one');

    emit('pointerdown');
    emit('pointermove', toTarget);
    hasCapture.mockReturnValue(false);
    host.remove();
    document.body.append(host);
    await host.updateComplete;
    expect(root.querySelector('[data-order-target]')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalled();
  });
});
