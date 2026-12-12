import {afterEach, describe, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSections, registerSectionsView} from '../../packages/core/src/components/sections.js';
import {scrollSections} from '../../packages/core/src/components/sections-autoscroll.js';
import {sectionsState, sectionsViewState} from '../../packages/core/src/sections-contracts.js';
import {initialArgs, renderDashboardSidebar} from '../../stories/sections.example.js';
import {registerAppShell} from '../../packages/core/src/components/shell.js';
import {registerList} from '../../packages/core/src/components/list.js';
import {registerHeading, registerTile} from '../../packages/core/src/components/dashboard.js';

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

  it('lets mixed row tracks collapse and grows oversized cards without moving focus', async () => {
    const cards = [
      {id: 'fixed', columns: 7, rows: 1, height: 56}, {id: 'auto', columns: 5, height: 140},
      {id: 'short', columns: 4, height: 52}, {id: 'growing', columns: 8, height: 96},
      {id: 'two-rows', columns: 12, rows: 2, height: 120}, {id: 'beside', columns: 6, height: 78},
      {id: 'full', columns: 48, height: 60},
    ];
    const host = document.createElement('vyp-ha-sections');
    host.style.inlineSize = '1408px';
    host.state = sectionsState({columns: 48, items: cards.map(({id,columns,rows}) => ({id,columns,rows}))});
    const input = document.createElement('input');
    for (const {id,height} of cards) {
      const card = document.createElement('div');
      card.slot = id;
      card.style.blockSize = height + 'px';
      if (id === 'growing') card.append(input);
      host.append(card);
    }
    document.body.append(host);
    await host.updateComplete;
    const surface = host.shadowRoot!.querySelector<HTMLElement>('[part=sections]')!;
    const fullTop = () => position(host).at(-1)!.y;
    for (const direction of ['ltr','rtl']) {
      host.dir = direction;
      expect(getComputedStyle(surface).gridTemplateRows).toBe('140px 0px 60px');
      expect(fullTop()).toBe(156);
    }

    input.focus();
    input.value = 'Draft';
    (input.parentElement as HTMLElement).style.blockSize = '232px';
    expect(fullTop()).toBe(248);

    (input.parentElement as HTMLElement).style.blockSize = '96px';
    host.style.inlineSize = '344px';
    const before = fullTop();
    host.querySelector<HTMLElement>('[slot=fixed]')!.style.blockSize = '160px';
    expect(position(host)[0].height).toBe(160);
    expect(fullTop() - before).toBe(20);
    expect(host.querySelector('input')).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('Draft');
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

  function drag(source: HTMLButtonElement) {
    const capture = vi.spyOn(source, 'setPointerCapture').mockImplementation(() => {});
    const point = (element: Element) => {
      const {x, y, width, height} = element.getBoundingClientRect();
      return {clientX: x + width / 2, clientY: y + height / 2};
    };
    const start = point(source);
    const emit = (type: string, coordinates: PointerEventInit = start) => source.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, ...coordinates,
    }));
    return {capture, emit, point};
  }

  it.each(['grid', 'masonry'] as const)('reflows %s cards while the pointer is held and preserves their reading order', async layout => {
    const host = await dashboard(layout);
    host.dir = layout === 'masonry' ? 'rtl' : 'ltr';
    host.style.setProperty('--vyp-ha-motion-duration', '0ms');
    host.state = sectionsState({items: reorderable, layout});
    await host.updateComplete;
    const root = host.shadowRoot!;
    const handle = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const three = root.querySelector('[aria-label="Move three"]')!;
    const {emit, point, capture} = drag(handle);
    const target = point(three);
    const original = position(host);
    const slots = [...root.querySelectorAll('slot')];
    const draft = document.createElement('input');
    draft.value = 'Draft';
    host.querySelector('[slot=one]')!.append(draft);
    const request = vi.fn<(event: HTMLElementEventMap['ha-section-cards-reorder-request']) => void>();
    host.addEventListener('ha-section-cards-reorder-request', request);
    handle.focus();
    emit('pointerdown');
    handle.blur();
    emit('pointerdown', {...target, pointerId: 8});
    expect(capture).toHaveBeenCalledTimes(1);
    emit('pointermove', target);
    await host.updateComplete;
    const preview = position(host);
    expect(preview[0]).not.toEqual(original[0]);
    expect(preview[1].x).toBe(original[0].x);
    expect(preview[1].y).toBe(original[0].y);
    expect([...root.querySelectorAll('slot')]).toEqual(slots);
    expect(host.state.items.map(item => item.id)).toEqual(items.map(item => item.id));
    expect(request).not.toHaveBeenCalled();
    expect(root.querySelector('[data-order-dragged]')?.getAttribute('data-order-id')).toBe('one');
    expect(root.activeElement).toBe(handle);

    // Holding over the same original slot must not retarget the moved card now underneath it.
    emit('pointermove', target);
    await host.updateComplete;
    expect(position(host)).toEqual(preview);
    await userEvent.keyboard('{Escape}');
    expect(position(host)).toEqual(original);
    expect(root.querySelector('[data-order-dragged]')).toBeNull();
    expect(request).not.toHaveBeenCalled();
    expect(root.activeElement).toBe(handle);

    emit('pointerdown');
    emit('pointermove', target);
    await host.updateComplete;
    emit('pointerup', target);
    await host.updateComplete;
    expect(request.mock.calls.map(([event]) => event.detail.items.map(item => item.id))).toEqual([['two', 'three', 'one', 'four']]);
    expect(position(host)).toEqual(original);
    expect(draft.isConnected && draft.value === 'Draft').toBe(true);
  });

  it('previews complete RTL sections in reduced motion and preserves the trailing creation target', async () => {
    const view = document.createElement('vyp-ha-sections-view');
    view.dir = 'rtl';
    view.style.width = '800px';
    view.state = sectionsViewState({layout:'dense', maxColumns:2, items:reorderable.slice(0, 3).map(({id, reorderLabel})=>({id, reorderLabel})),
      createSection:{label:'Create section', dropLabel:'Move to a new section'}});
    document.body.append(view);
    await view.updateComplete;
    const root = view.shadowRoot!;
    const handle = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const two = root.querySelector<HTMLElement>('[data-order-id=two]')!;
    const button = root.querySelector('[part=create-section]')!;
    await expect.poll(() => getComputedStyle(root.querySelector('.grid')!).gridTemplateColumns.split(' ').length).toBe(2);
    const {emit, point} = drag(handle);
    const origin = point(handle), target = point(two), creation = point(button);
    const originalPanel = point(handle.closest('[data-order-id]')!);
    const motion = vi.spyOn(window,'matchMedia').mockReturnValue({matches:true} as MediaQueryList);
    try {
      emit('pointerdown');
      emit('pointermove', target);
      await view.updateComplete;
      expect(point(two)).toEqual(originalPanel);
      expect(point(handle.closest('[data-order-id]')!)).toEqual(target);
      expect(point(button)).toEqual(creation);
      expect(two.getAnimations()).toHaveLength(0);
      emit('pointercancel');
      await view.updateComplete;
      expect(point(handle)).toEqual(origin);
      expect(point(button)).toEqual(creation);
    } finally {motion.mockRestore();}
  });

  it('animates moved cards with theme timing and drops animations for discarded or hidden cards', async () => {
    const host = await dashboard('grid');
    host.style.setProperty('--vyp-ha-motion-duration', '.2s');
    host.state = sectionsState({items: reorderable});
    await host.updateComplete;
    const root = host.shadowRoot!;
    const source = root.querySelector<HTMLElement>('[data-order-id=one]')!;
    const handle = source.querySelector<HTMLButtonElement>('button')!;
    const two = root.querySelector<HTMLElement>('[data-order-id=two]')!;
    const three = root.querySelector<HTMLElement>('[data-order-id=three]')!;
    const four = root.querySelector<HTMLElement>('[data-order-id=four]')!;
    const {emit, point} = drag(handle);
    const moving = vi.spyOn(source,'animate');
    const hidden = vi.spyOn(two,'animate');
    const discarded = vi.spyOn(four,'animate');
    emit('pointerdown');
    emit('pointermove', point(three));
    await host.updateComplete;
    await Promise.resolve();
    expect(moving).toHaveBeenCalledWith(expect.any(Array), {duration:200,easing:'ease-out'});
    expect(source.getAnimations()).toHaveLength(1);
    hidden.mockClear();
    discarded.mockClear();
    host.state = sectionsState({items: [reorderable[0], {...reorderable[1], hidden:true}, reorderable[2]]});
    await host.updateComplete;
    await Promise.resolve();
    expect(two.hidden).toBe(true);
    expect(hidden).not.toHaveBeenCalled();
    expect(four.isConnected).toBe(false);
    expect(discarded).not.toHaveBeenCalled();
    expect(root.querySelector('[data-order-dragged]')).toBeNull();
  });

  it('abandons the gesture if focusing the dragged handle changes the accepted layout', async () => {
    const host = await dashboard('grid');
    host.state = sectionsState({items: reorderable});
    await host.updateComplete;
    const root = host.shadowRoot!;
    const handle = root.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const target = root.querySelector('[data-order-id=three]')!;
    const {emit, point} = drag(handle);
    const request = vi.fn();
    host.addEventListener('ha-section-cards-reorder-request', request);
    handle.addEventListener('focus', () => {
      host.state = sectionsState({items: reorderable.slice(0, 3)});
    }, {once: true});
    emit('pointerdown');
    const destination = point(target);
    emit('pointermove', destination);
    emit('pointerup', destination);
    await host.updateComplete;
    expect(root.querySelector('[data-order-dragged]')).toBeNull();
    expect(root.activeElement).toBe(handle);
    expect(host.state.items.map(item => item.id)).toEqual(['one', 'two', 'three']);
    expect(request).not.toHaveBeenCalled();
  });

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
    expect(root.querySelector(':popover-open')).toBeNull();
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

  it('keeps projected content in place and shows only the slot on touch, then clears the drag on an app update', async () => {
    const host = await dashboard('grid');
    host.state = sectionsState({items: reorderable});
    await host.updateComplete;
    const shadow = host.shadowRoot!;
    const handle = shadow.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const content = handle.closest<HTMLElement>('.order-content')!;
    const first = host.querySelector('[slot=one]')!;
    const {x,y} = handle.getBoundingClientRect();
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    const emit = (type: string, clientX: number) => handle.dispatchEvent(new PointerEvent(type,{
      pointerId: 7, isPrimary:true, pointerType:'touch', clientX, clientY:y+8,
    }));
    emit('pointerdown',x+8);
    emit('pointermove',x+25);
    await host.updateComplete;
    expect(content.matches(':popover-open')).toBe(true);
    expect(getComputedStyle(content).opacity).toBe('0');
    expect(content.querySelector('slot')!.assignedElements()).toEqual([first]);
    expect(shadow.activeElement).toBe(handle);
    host.state = sectionsState({...host.state, label:'Updated while dragging'});
    await host.updateComplete;
    expect(content.matches(':popover-open')).toBe(false);
    expect(content.hasAttribute('data-order-touch')).toBe(false);
    expect(shadow.activeElement).toBe(handle);
    expect(host.querySelector('[slot=one]')).toBe(first);
  });

  it('cancels the drag if an app updates while the preview is opening', async () => {
    const host = await dashboard('grid');
    host.state = sectionsState({items: reorderable});
    await host.updateComplete;
    const shadow = host.shadowRoot!;
    const handle = shadow.querySelector<HTMLButtonElement>('[aria-label="Move one"]')!;
    const content = handle.closest<HTMLElement>('.order-content')!;
    content.addEventListener('beforetoggle', () => {
      host.state = sectionsState({...host.state, label:'Updated before painting'});
    }, {once:true});
    const {x,y} = handle.getBoundingClientRect();
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    const emit = (type: string, clientX: number) => handle.dispatchEvent(new PointerEvent(type,{
      pointerId: 7, isPrimary:true, clientX, clientY:y+8,
    }));
    emit('pointerdown',x+8);
    emit('pointermove',x+25);
    await host.updateComplete;
    expect(content.matches(':popover-open')).toBe(false);
    expect(content.style.getPropertyValue('--_order-drag-position')).toBe('');
    expect(handle.getAttribute('aria-pressed')).toBe('false');
    expect(shadow.activeElement).toBe(handle);
  });
});

describe('Dashboard card transfer', () => {
  const viewItems = [
    {id: 'living', transferLabel: 'Move to living room'},
    {id: 'kitchen', transferLabel: 'Move to kitchen'},
    {id: 'garden', transferLabel: 'Move to garden'},
  ];
  const hero = {id: 'climate', reorderLabel: 'Move climate', rows: 1};
  const lights = {id: 'lights', reorderLabel: 'Move lights', rows: 1};

  async function setup() {
    const view = document.createElement('vyp-ha-sections-view');
    view.style.width = '680px';
    view.dir = 'rtl';
    view.state = sectionsViewState({items: viewItems});
    const a = document.createElement('vyp-ha-sections');
    const b = document.createElement('vyp-ha-sections');
    const wrap = document.createElement('div');
    a.slot = 'living';
    a.state = sectionsState({items: [hero]});
    b.state = sectionsState({layout: 'masonry', items: [{id: 'fixed', rows: 1}, lights]});
    wrap.slot = 'kitchen';
    wrap.append(b);
    view.append(a, wrap);
    document.body.append(view);
    await view.updateComplete;
    await Promise.all([a.updateComplete, b.updateComplete]);
    return {view, a, b, wrap};
  }

  it('updates the destination while a captured pointer scrolls a shadow pane and stops on Escape', async () => {
    const {view, a, b} = await setup();
    const shell = document.createElement('div');
    const pane = document.createElement('div');
    pane.style.cssText = 'width:360px; height:220px; overflow:auto; scrollbar-width:none';
    pane.append(document.createElement('slot'));
    shell.attachShadow({mode:'open'}).append(pane);
    shell.append(view);
    document.body.append(shell);
    view.style.width = '360px';
    view.style.setProperty('--vyp-ha-motion-duration', '0ms');
    a.state = sectionsState({items: [hero, {id:'spacer', rows:6}]});
    b.state = sectionsState({items: [{...lights, rows:3}]});
    await Promise.all([view.updateComplete, a.updateComplete, b.updateComplete]);
    const handle = a.shadowRoot!.querySelector('button')!;
    const before = b.shadowRoot!.querySelector('.cell')!.getBoundingClientRect();
    const viewport = pane.getBoundingClientRect();
    const transfer = vi.fn();
    view.addEventListener('ha-section-card-transfer-request', transfer);
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    const emit = (type: string, clientX: number, clientY: number) => handle.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, clientX, clientY,
    }));
    const origin = handle.getBoundingClientRect();
    const x = viewport.x + viewport.width / 2, y = viewport.bottom - 28;
    expect(before.top).toBeGreaterThan(viewport.bottom);
    emit('pointerdown', origin.x + 8, origin.y + 8);
    emit('pointermove', x, y);
    emit('pointermove', x, y + 1);
    await expect.poll(() => b.shadowRoot!.querySelector('.transfer-placeholder'), {interval:10}).not.toBeNull();
    expect(pane.scrollTop).toBeGreaterThan(0);
    expect(a.shadowRoot!.activeElement).toBe(handle);
    expect(b.state.items.map(item => item.id)).toEqual(['lights']);
    expect(transfer).not.toHaveBeenCalled();

    handle.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
    await Promise.all([a.updateComplete, b.updateComplete]);
    const releasedScrollTop = pane.scrollTop;
    await new Promise(resolve => setTimeout(resolve, 70));
    expect(pane.scrollTop).toBe(releasedScrollTop);
    expect(b.shadowRoot!.querySelector('.transfer-placeholder')).toBeNull();
    expect(handle.getAttribute('aria-pressed')).toBe('false');
    expect(transfer).not.toHaveBeenCalled();
  });

  it('accepts a keyboard transfer into an empty section and moves focus and the existing draft', async () => {
    const {view, a, b} = await setup();
    b.state = sectionsState({layout:'masonry'});
    const input = document.createElement('input');
    input.slot = 'climate';
    input.value = 'Draft';
    a.append(input);
    const transfer = vi.fn<(event: HTMLElementEventMap['ha-section-card-transfer-request']) => void>();
    view.addEventListener('ha-section-card-transfer-request', event => {
      transfer(event);
      b.append(input);
      a.state = sectionsState({});
      b.state = sectionsState({...b.state, items: [hero]});
    });
    const source = a.shadowRoot!.querySelector('button')!;
    expect(a.shadowRoot!.querySelector('#reorder-instructions')?.textContent).toContain('another section');
    source.focus();
    await userEvent.keyboard('{Enter}{Tab}{Tab}');
    expect(view.shadowRoot!.activeElement?.textContent?.trim()).toBe('Move to kitchen');
    await userEvent.keyboard('{Escape}');
    expect(a.shadowRoot!.activeElement).toBe(source);
    expect(transfer).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}{Tab}{Tab}{Space}');
    expect(transfer).toHaveBeenCalledTimes(1);
    const [event] = transfer.mock.lastCall!;
    expect(event.target).toBe(view);
    expect(event.bubbles && event.composed && event.cancelable && Object.isFrozen(event.detail)).toBe(true);
    expect(event.detail).toEqual({cardId: 'climate', fromSectionId: 'living', toSectionId: 'kitchen', beforeCardId: null});
    await expect.poll(() => b.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Move climate');
    expect(b.querySelector('input')).toBe(input);
    expect(input.value).toBe('Draft');
  });

  it('allows a second activation to propose insertion and keeps the layout after a refusal', async () => {
    const {view, a, b} = await setup();
    const transfer = vi.fn((event: Event) => event.preventDefault());
    const reorder = vi.fn();
    view.addEventListener('ha-section-card-transfer-request', transfer);
    view.addEventListener('ha-section-cards-reorder-request', reorder);
    const origin = page.getByRole('button', {name: 'Move climate'});
    const anchor = page.getByRole('button', {name: 'Move lights'});
    await origin.click();
    await anchor.click();
    expect(transfer).toHaveBeenCalledWith(expect.objectContaining({defaultPrevented: true, detail: {
      cardId: 'climate', fromSectionId: 'living', toSectionId: 'kitchen', beforeCardId: 'lights',
    }}));
    expect(reorder).not.toHaveBeenCalled();
    expect(a.state.items.map(item => item.id)).toEqual(['climate']);
    expect(b.state.items.map(item => item.id)).toEqual(['fixed', 'lights']);
    await expect.element(origin).toHaveAttribute('aria-pressed', 'false');
    await expect.element(page.getByRole('button', {name: 'Move to kitchen'})).not.toBeInTheDocument();
  });

  it.each(['grid', 'masonry'] as const)('closes the origin gap in %s without moving the card node', async layout => {
    const viewport = [window.innerWidth, window.innerHeight] as const;
    await page.viewport(1120, 820);
    try {
      const {view, a, b} = await setup();
      view.style.width = '1000px';
      view.style.setProperty('--vyp-ha-motion-duration', '0ms');
      a.state = sectionsState({layout, items: [hero, {id:'weather', rows:1}]});
      const card = document.createElement('input');
      card.slot = hero.id;
      card.value = 'Draft';
      a.append(card);
      await expect.poll(() => getComputedStyle(view.shadowRoot!.querySelector('.view')!).getPropertyValue('--columns').trim()).toBe('2');
      const surface = a.shadowRoot!.querySelector<HTMLElement>('.sections')!;
      const handle = a.shadowRoot!.querySelector<HTMLButtonElement>('.reorder-handle')!;
      const holder = handle.closest('.cell')!;
      const remaining = surface.querySelector('.cell:not([data-order-id])')!;
      const baseline = surface.getBoundingClientRect();
      const before = remaining.getBoundingClientRect();
      const at = (element:Element) => {
        const {x,y,width,height} = element.getBoundingClientRect();
        return {clientX:x+width/2,clientY:y+height/2};
      };
      const start = at(handle);
      const to = at(b.shadowRoot!.querySelector('[data-order-id=lights]')!);
      const transfer = vi.fn();
      view.addEventListener('ha-section-card-transfer-request',transfer);
      vi.spyOn(handle,'setPointerCapture').mockImplementation(() => {});
      const emit = (type:string, point:PointerEventInit) => handle.dispatchEvent(new PointerEvent(type,{pointerId:7,isPrimary:true,...point}));

      emit('pointerdown',start);
      emit('pointermove',to);
      await Promise.all([a.updateComplete,b.updateComplete]);
      expect(holder.getBoundingClientRect().height).toBe(0);
      expect(remaining.getBoundingClientRect().top).toBeCloseTo(baseline.top,1);
      expect(surface.getBoundingClientRect().height).toBeLessThan(baseline.height);
      expect(a.querySelector('input')).toBe(card);
      expect(card.value).toBe('Draft');
      expect(a.shadowRoot!.activeElement).toBe(handle);
      expect(b.shadowRoot!.querySelector('.transfer-placeholder')).not.toBeNull();
      expect(transfer).not.toHaveBeenCalled();

      emit('pointermove',start);
      await Promise.all([a.updateComplete,b.updateComplete]);
      expect(remaining.getBoundingClientRect().top).toBeCloseTo(before.top,1);
      expect(surface.getBoundingClientRect().height).toBeCloseTo(baseline.height,1);
      expect(b.shadowRoot!.querySelector('.transfer-placeholder')).toBeNull();
      handle.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
      await a.updateComplete;
      expect(handle.getAttribute('aria-pressed')).toBe('false');
      expect(a.shadowRoot!.activeElement).toBe(handle);
      expect(transfer).not.toHaveBeenCalled();
    } finally {await page.viewport(...viewport);}
  });

  it('retargets a captured drag before a card, appends in a panel gap and cancels outside the view', async () => {
    const {view, a, b} = await setup();
    b.style.setProperty('--vyp-ha-motion-duration', '0ms');
    await expect.poll(() => Number.parseInt(getComputedStyle(view.shadowRoot!.querySelector('.view')!).getPropertyValue('--columns'))).toBe(1);
    const transfer = vi.fn<(event: HTMLElementEventMap['ha-section-card-transfer-request']) => void>();
    view.addEventListener('ha-section-card-transfer-request', transfer);
    const source = a.shadowRoot!.querySelector('button')!;
    vi.spyOn(source, 'setPointerCapture').mockImplementation(() => {});
    const at = (element: Element) => {
      const {x, y} = element.getBoundingClientRect();
      return {clientX: x + 8, clientY: y + 8};
    };
    const emit = (type: string, point = at(source)) => source.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, ...point,
    }));
    const before = b.shadowRoot!.querySelector('[data-order-id="lights"]')!;
    const fixed = b.shadowRoot!.querySelector('.cell')!;
    const original = position(b);
    const anchor = at(before);
    const origin = at(source);
    const dragSurface = a.shadowRoot!.querySelector<HTMLElement>('.order-content')!;
    const holder = source.closest('[data-order-id]')!;
    const heldBounds = holder.getBoundingClientRect();
    const placeholder = () => b.shadowRoot!.querySelector<HTMLElement>('.transfer-placeholder');
    source.click();
    emit('pointerdown');
    emit('pointermove', anchor);
    await Promise.all([view.updateComplete, b.updateComplete]);
    expect(dragSurface.matches(':popover-open')).toBe(true);
    expect(dragSurface.getBoundingClientRect().top).toBeCloseTo(heldBounds.top + anchor.clientY - origin.clientY, 1);
    expect(dragSurface.getBoundingClientRect().height).toBeCloseTo(heldBounds.height, 1);
    expect(holder.getBoundingClientRect().height).toBe(0);
    expect(getComputedStyle(holder).boxShadow).toBe('none');
    expect(a.shadowRoot!.activeElement).toBe(source);
    expect(placeholder()?.getAttribute('aria-hidden')).toBe('true');
    expect(before.getBoundingClientRect().top).toBeGreaterThan(anchor.clientY);
    expect(b.state.items.map(item => item.id)).toEqual(['fixed', 'lights']);
    expect(transfer).not.toHaveBeenCalled();
    expect(view.shadowRoot!.querySelector('.transfer-destination')).toBeNull();
    emit('pointermove', anchor);
    await b.updateComplete;
    expect(placeholder()!.getBoundingClientRect().top).toBeLessThan(before.getBoundingClientRect().top);
    emit('pointermove', at(fixed));
    await b.updateComplete;
    expect(placeholder()!.getBoundingClientRect().top).toBeGreaterThan(before.getBoundingClientRect().top);
    emit('pointermove', anchor);
    await b.updateComplete;
    expect(placeholder()!.getBoundingClientRect().top).toBeLessThan(before.getBoundingClientRect().top);
    emit('pointermove', origin);
    await b.updateComplete;
    expect(placeholder()).toBeNull();
    expect(getComputedStyle(holder).boxShadow).not.toBe('none');
    expect(position(b)).toEqual(original);
    emit('pointermove', at(fixed));
    await b.updateComplete;
    expect(placeholder()!.getBoundingClientRect().top).toBeGreaterThan(before.getBoundingClientRect().top);
    emit('pointerup', at(fixed));
    expect(transfer.mock.lastCall?.[0].detail.beforeCardId).toBeNull();
    expect(dragSurface.matches(':popover-open')).toBe(false);
    expect(dragSurface.style.getPropertyValue('--_order-drag-position')).toBe('');
    expect(holder.hasAttribute('data-order-transfer')).toBe(false);
    await b.updateComplete;
    emit('pointerdown');
    emit('pointermove', anchor);
    await b.updateComplete;
    emit('pointerup', anchor);
    expect(transfer.mock.lastCall?.[0].detail.beforeCardId).toBe('lights');
    await b.updateComplete;
    emit('pointerdown');
    emit('pointermove', anchor);
    emit('pointermove', {clientX:-10, clientY:-10});
    emit('pointerup', {clientX:-10, clientY:-10});
    expect(transfer).toHaveBeenCalledTimes(2);
    await b.updateComplete;
    expect(placeholder()).toBeNull();
    expect(position(b)).toEqual(original);
    const overlay = document.createElement('div');
    const {clientX, clientY} = at(before);
    overlay.style.cssText = `position:fixed; z-index:10; left:${clientX - 2}px; top:${clientY - 2}px; width:12px; height:12px;`;
    document.body.append(overlay);
    emit('pointerdown');
    emit('pointermove', at(before));
    emit('pointerup', at(before));
    expect(transfer).toHaveBeenCalledTimes(2);
  });

  it('invalidates selection when participation, visibility or accepted card state changes', async () => {
    const {view, a, b, wrap} = await setup();
    const origin = page.getByRole('button', {name:'Move climate', exact:true});
    const destination = page.getByRole('button', {name:'Move to kitchen'});
    const transfer = vi.fn();
    view.addEventListener('ha-section-card-transfer-request', transfer);
    await origin.click();
    await expect.element(destination).toBeVisible();
    b.state = sectionsState({items:[hero, lights]});
    await expect.element(destination).not.toBeInTheDocument();
    await expect.element(origin.first()).toHaveAttribute('aria-pressed', 'false');
    await origin.first().click();
    await expect.element(destination).not.toBeInTheDocument();
    b.state = sectionsState({items:Array.from({length:128}, (_, index) => ({id:'card-' + index}))});
    await origin.click();
    await expect.element(destination).not.toBeInTheDocument();
    b.state = sectionsState({});
    b.style.display = 'none';
    await origin.click();
    await expect.element(destination).not.toBeInTheDocument();
    b.style.removeProperty('display');
    const extra = document.createElement('vyp-ha-sections');
    wrap.append(extra);
    await expect.element(origin).not.toBeInTheDocument();
    extra.hidden = true;
    await expect.element(origin).toBeVisible();
    await origin.click();
    view.state = sectionsViewState({items: [viewItems[0], {...viewItems[1], hidden: true}]});
    await expect.element(origin).not.toBeInTheDocument();
    view.state = sectionsViewState({items:viewItems});
    await origin.click();
    const nestedView = document.createElement('vyp-ha-sections-view');
    wrap.append(nestedView);
    await expect.element(destination).toBeVisible();
    const detached = document.createElement('div');
    detached.append(view);
    document.body.append(detached);
    await expect.element(origin).toHaveAttribute('aria-pressed', 'false');
    expect(transfer).not.toHaveBeenCalled();
  });

  it.each(['grid', 'masonry'] as const)('reserves the compact size of an automatic card in an empty %s section', async layout => {
    const {view, a, b} = await setup();
    view.style.width = '360px';
    a.state = sectionsState({items: [{...hero, rows: 0, columns: 8, compactColumns: 6}]});
    b.state = sectionsState({layout});
    const content = document.createElement('div');
    content.slot = hero.id;
    content.style.blockSize = '67.5px';
    a.append(content);
    await Promise.all([view.updateComplete, a.updateComplete, b.updateComplete]);
    const handle = a.shadowRoot!.querySelector('button')!;
    const source = handle.closest('.cell')!.getBoundingClientRect();
    const panel = view.shadowRoot!.querySelector('[data-transfer-panel=kitchen]')!.getBoundingClientRect();
    const transfer = vi.fn();
    view.addEventListener('ha-section-card-transfer-request', transfer);
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    handle.dispatchEvent(new PointerEvent('pointerdown', {pointerId: 7, isPrimary: true,
      clientX: source.x + 8, clientY: source.y + 8}));
    handle.dispatchEvent(new PointerEvent('pointermove', {pointerId: 7, isPrimary: true,
      clientX: panel.x + 8, clientY: panel.y + 8}));
    await b.updateComplete;
    const placeholder = b.shadowRoot!.querySelector('.transfer-placeholder')!;
    const bounds = placeholder.getBoundingClientRect();
    expect(bounds.width).toBeCloseTo(source.width, 1);
    expect(bounds.height).toBeCloseTo(source.height, 1);
    expect(b.state.items).toEqual([]);
    b.state = sectionsState({layout, items: [lights]});
    await Promise.all([b.updateComplete, a.updateComplete]);
    expect(placeholder.isConnected).toBe(false);
    expect(handle.getAttribute('aria-pressed')).toBe('false');
    expect(a.shadowRoot!.activeElement).toBe(handle);
    expect(transfer).not.toHaveBeenCalled();
  });

  it('restores a local preview before committing a transfer to another section', async () => {
    const {view, a, b} = await setup();
    a.style.setProperty('--vyp-ha-motion-duration','0ms');
    a.state = sectionsState({items: [hero, {id:'weather',reorderLabel:'Move weather',rows:1}]});
    await a.updateComplete;
    const handle = a.shadowRoot!.querySelector<HTMLButtonElement>('[aria-label="Move climate"]')!;
    const ownTarget = a.shadowRoot!.querySelector('[data-order-id=weather]')!;
    const otherTarget = b.shadowRoot!.querySelector('[data-order-id=lights]')!;
    const original = position(a);
    const at = (element: Element) => {
      const {x,y,width,height} = element.getBoundingClientRect();
      return {clientX:x+width/2,clientY:y+height/2};
    };
    vi.spyOn(handle,'setPointerCapture').mockImplementation(() => {});
    const emit = (type: string, coordinates: PointerEventInit) => handle.dispatchEvent(new PointerEvent(type,{
      pointerId: 7, isPrimary: true, ...coordinates,
    }));
    const local = vi.fn(), transfer = vi.fn();
    a.addEventListener('ha-section-cards-reorder-request',local);
    view.addEventListener('ha-section-card-transfer-request',transfer);
    emit('pointerdown',at(handle));
    emit('pointermove',at(ownTarget));
    await a.updateComplete;
    expect(position(a)[0].y).toBeGreaterThan(original[0].y);
    const outside = at(otherTarget);
    emit('pointermove',outside);
    await Promise.all([a.updateComplete, b.updateComplete]);
    expect(position(a)[1].y).toBeCloseTo(original[0].y,1);
    expect(b.shadowRoot!.querySelector('.transfer-placeholder')).not.toBeNull();
    emit('pointerup',outside);
    expect(local).not.toHaveBeenCalled();
    expect(transfer).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail:{
      cardId:'climate',fromSectionId:'living',toSectionId:'kitchen',beforeCardId:'lights',
    }}));
  });

  it('uses the shown insertion if the receiving section moves before release', async () => {
    const {view,a,b} = await setup();
    view.style.width = '360px';
    a.state = sectionsState({items:[{...hero,rows:4}]});
    await Promise.all([view.updateComplete,a.updateComplete,b.updateComplete]);
    const handle = a.shadowRoot!.querySelector('button')!;
    const anchor = b.shadowRoot!.querySelector('[data-order-id=lights]')!;
    const at = (element:Element) => {
      const {x,y,width,height} = element.getBoundingClientRect();
      return {clientX:x+width/2,clientY:y+height/2};
    };
    vi.spyOn(handle,'setPointerCapture').mockImplementation(() => {});
    const emit = (type:string,point:PointerEventInit) => handle.dispatchEvent(new PointerEvent(type,{pointerId:7,isPrimary:true,...point}));
    const transfer = vi.fn();
    view.addEventListener('ha-section-card-transfer-request',transfer);
    const target = at(anchor);
    const panelTop = b.getBoundingClientRect().top;
    emit('pointerdown',at(handle));
    emit('pointermove',target);
    await Promise.all([a.updateComplete,b.updateComplete]);
    expect(b.shadowRoot!.querySelector('.transfer-placeholder')).not.toBeNull();
    expect(panelTop - b.getBoundingClientRect().top).toBeGreaterThan(100);
    emit('pointerup',target);
    expect(transfer).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail:{
      cardId:'climate',fromSectionId:'living',toSectionId:'kitchen',beforeCardId:'lights',
    }}));
    await Promise.all([view.updateComplete,a.updateComplete,b.updateComplete]);
    emit('pointerdown',at(handle));
    emit('pointermove',target);
    emit('pointerup',{...target,clientY:-10});
    expect(transfer).toHaveBeenCalledTimes(1);
    await Promise.all([view.updateComplete,a.updateComplete,b.updateComplete]);
    emit('pointerdown',at(handle));
    emit('pointermove',target);
    await Promise.all([a.updateComplete,b.updateComplete]);
    expect(b.shadowRoot!.querySelector('.transfer-placeholder')).not.toBeNull();
    b.style.display = 'none';
    emit('pointerup',target);
    await b.updateComplete;
    expect(transfer).toHaveBeenCalledTimes(1);
    expect(b.shadowRoot!.querySelector('.transfer-placeholder')).toBeNull();
  });

  it('updates projected groups while preserving surviving groups and scopes moves to the new view', async () => {
    const nextView = document.createElement('vyp-ha-sections-view');
    const nextHome = document.createElement('vyp-ha-sections');
    nextHome.slot = 'next-home';
    nextView.state = sectionsViewState({items:[{id:'landing',transferLabel:'Add to landing'}, {id:'next-home',transferLabel:'Add to new home'}]});
    nextView.append(nextHome);
    document.body.append(nextView);
    await nextView.updateComplete;
    const {view, a} = await setup();
    const extra = document.createElement('vyp-ha-sections');
    extra.slot = 'garden';
    view.append(extra);
    const source = page.getByRole('button', {name:'Move climate', exact:true});
    await source.click();
    await expect.element(page.getByRole('button', {name:'Move to garden'})).toBeVisible();
    extra.remove();
    await expect.element(source).toHaveAttribute('aria-pressed','false');
    a.slot = 'landing';
    nextView.append(a);
    await source.click();
    const transfer = vi.fn<(event: HTMLElementEventMap['ha-section-card-transfer-request']) => void>();
    nextView.addEventListener('ha-section-card-transfer-request', transfer);
    await page.getByRole('button', {name:'Add to new home'}).click();
    expect(transfer.mock.lastCall?.[0].detail).toEqual({cardId:'climate',fromSectionId:'landing',toSectionId:'next-home',beforeCardId:null});
  });
});

describe('Dashboard drag edge scrolling', () => {
  function panes() {
    const outer = document.createElement('div');
    const inner = document.createElement('div');
    outer.style.cssText = inner.style.cssText = 'width:240px; height:180px; overflow:auto; scrollbar-width:none';
    const scope = document.createElement('div');
    scope.style.cssText = 'width:500px; height:420px';
    const spacer = scope.cloneNode();
    inner.append(scope);
    outer.append(inner, spacer);
    document.body.append(outer);
    const bounds = inner.getBoundingClientRect();
    return {outer, inner, scope, bounds, edge: {clientX: bounds.right - 8, clientY: bounds.bottom - 8}};
  }

  it('scrolls both visible axes and honors per-axis containment in a nested pane', () => {
    const {inner, outer, scope, bounds, edge} = panes();
    inner.style.overscrollBehaviorY = 'contain';
    inner.style.scrollBehavior = 'smooth';
    expect(scrollSections(scope, {clientX: bounds.x + 80, clientY: bounds.y + 80})).toBe(false);
    expect(scrollSections(scope, edge)).toBe(true);
    expect([inner.scrollLeft, inner.scrollTop]).toEqual([20, 20]);
    expect([outer.scrollLeft, outer.scrollTop]).toEqual([20, 0]);

    outer.scrollTo({left:0, top:0, behavior:'instant'});
    inner.style.overscrollBehaviorX = 'contain';
    expect(scrollSections(scope, {clientX: bounds.x + 8, clientY: bounds.y + 8})).toBe(true);
    expect([inner.scrollLeft, inner.scrollTop, outer.scrollLeft]).toEqual([0, 0, 0]);
    expect(scrollSections(scope, {clientX: bounds.x + 8, clientY: bounds.y + 8})).toBe(false);
  });

  it('keeps horizontal dragging physical in RTL and ignores a separate pane above the board', () => {
    const {inner, scope, bounds, edge} = panes();
    inner.dir = 'rtl';
    const leftEdge = {clientX: bounds.x + 8, clientY: bounds.y + 80};
    expect(scrollSections(scope, leftEdge)).toBe(true);
    expect(inner.scrollLeft).toBe(-20);
    expect(scrollSections(scope, {clientX: edge.clientX, clientY: bounds.y + 80})).toBe(true);
    expect(inner.scrollLeft).toBe(0);
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; z-index:10';
    document.body.append(overlay);
    expect(scrollSections(scope, leftEdge)).toBe(false);
    expect(inner.scrollLeft).toBe(0);
  });

  it('updates a standalone card reorder after scrolling beyond its first visible row', async () => {
    const {inner, scope, bounds, edge} = panes();
    inner.style.overscrollBehaviorY = 'contain';
    const section = document.createElement('vyp-ha-sections');
    section.style.setProperty('--vyp-ha-motion-duration', '0ms');
    section.state = sectionsState({items: ['first','middle','last'].map(id=>({id, rows:3, reorderLabel:'Move '+id}))});
    scope.append(section);
    await section.updateComplete;
    const handle = section.shadowRoot!.querySelector('button')!;
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    const {x,y} = handle.getBoundingClientRect();
    const emit = (type: string, clientX: number, clientY: number) => handle.dispatchEvent(new PointerEvent(type,{
      pointerId: 7, isPrimary:true, clientX, clientY,
    }));
    emit('pointerdown',x+8,y+8);
    emit('pointermove',bounds.x+90,bounds.y+90);
    await new Promise(resolve=>setTimeout(resolve,70));
    expect(inner.scrollTop).toBe(0);
    emit('pointermove',bounds.x+90,edge.clientY);
    await expect.poll(() => section.shadowRoot!.querySelector('[data-order-target]')?.getAttribute('data-order-id')).toBe('last');
    const scrolled = inner.scrollTop;
    expect(scrolled).toBeGreaterThan(0);
    emit('pointercancel',bounds.x+90,edge.clientY);
    await new Promise(resolve=>setTimeout(resolve,70));
    expect(inner.scrollTop).toBe(scrolled);
    expect(section.shadowRoot!.querySelector('[data-order-target]')).toBeNull();
  });

  it('uses the enclosing pane when a hit lands on a host with an empty shadow tree', () => {
    const {inner, scope, edge} = panes();
    const leaf = document.createElement('div');
    leaf.style.cssText = 'height:100%; width:100%; background:#fff';
    leaf.attachShadow({mode:'open'});
    scope.append(leaf);
    expect(scrollSections(scope, edge)).toBe(true);
    expect([inner.scrollLeft, inner.scrollTop]).toEqual([20,20]);
  });

  it('scrolls the document at both viewport edges when a visual viewport is unavailable', () => {
    const scope = document.createElement('div');
    scope.style.cssText = 'width:200vw; height:200vh';
    document.body.append(scope);
    const root = document.scrollingElement!;
    const fakeViewport = vi.spyOn(window, 'visualViewport', 'get').mockReturnValue(null);
    try {
      expect(scrollSections(scope, {clientX: document.documentElement.clientWidth - 8,
        clientY: document.documentElement.clientHeight - 8})).toBe(true);
      expect([root.scrollLeft, root.scrollTop]).toEqual([20, 20]);
      expect(scrollSections(scope, {clientX: 8, clientY: 8})).toBe(true);
      expect([root.scrollLeft, root.scrollTop]).toEqual([0, 0]);
    } finally { fakeViewport.mockRestore(); }
  });

  it('respects page scroll locked through the body', () => {
    const scope = document.createElement('div');
    scope.style.cssText = 'width:200vw; height:200vh';
    document.body.append(scope);
    const root = document.scrollingElement!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    try {
      expect(scrollSections(scope,{clientX:document.documentElement.clientWidth-8,
        clientY:document.documentElement.clientHeight-8})).toBe(false);
      expect([root.scrollLeft,root.scrollTop]).toEqual([0,0]);
    } finally { document.body.style.overflow = previous; }
  });
});

describe('Dashboard section creation', () => {
  const createSection = {label: 'Crear sección', dropLabel: 'Mover tarjeta a una sección nueva'};
  const climate = {id: 'climate', reorderLabel: 'Mover clima', rows: 1};
  const group = {id: 'living', transferLabel: 'Mover al salón'};

  async function setup() {
    const view = document.createElement('vyp-ha-sections-view');
    view.dir = 'rtl';
    view.style.width = '360px';
    view.state = sectionsViewState({createSection, items: [group]});
    const section = document.createElement('vyp-ha-sections');
    const input = document.createElement('input');
    input.slot = climate.id;
    input.value = 'Draft';
    section.slot = group.id;
    section.state = sectionsState({layout: 'masonry', items: [climate]});
    section.append(input);
    view.append(section);
    document.body.append(view);
    await view.updateComplete;
    await section.updateComplete;
    const button = view.shadowRoot!.querySelector<HTMLButtonElement>('.create-section')!;
    const handle = section.shadowRoot!.querySelector<HTMLButtonElement>('.reorder-handle')!;
    return {view, section, input, button, handle};
  }

  it('requests a new section without a card and hides the control at capacity', async () => {
    const view = document.createElement('vyp-ha-sections-view');
    view.state = sectionsViewState({createSection});
    document.body.append(view);
    await view.updateComplete;
    const create = vi.fn<(event: HTMLElementEventMap['ha-section-create-request']) => void>();
    view.addEventListener('ha-section-create-request', create);
    const button = view.shadowRoot!.querySelector<HTMLButtonElement>('.create-section')!;
    expect(button.getBoundingClientRect().height).toBe(108);
    expect(getComputedStyle(button).borderBlockStartStyle).toBe('dashed');
    view.style.setProperty('--ha-view-sections-row-height', '72px');
    view.style.setProperty('--ha-view-sections-row-gap', '20px');
    expect(button.getBoundingClientRect().height).toBe(116);
    button.focus();
    expect(getComputedStyle(button).borderBlockStartStyle).toBe('solid');
    await page.getByRole('button', {name: createSection.label}).click();
    expect(create.mock.calls.map(([event]) => event.detail)).toEqual([{type: 'empty'}]);
    const [[event]] = create.mock.calls;
    expect(event.target).toBe(view);
    expect(event.bubbles && event.composed && event.cancelable && Object.isFrozen(event.detail)).toBe(true);
    expect(view.state.items).toHaveLength(0);
    view.state = sectionsViewState({createSection, items: Array.from({length: 128}, (_, index) => ({id: 'room-' + index}))});
    button.click();
    await expect.element(page.getByRole('button', {name: createSection.label})).not.toBeInTheDocument();
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('creates a new destination from a single card by keyboard and preserves the draft and focus', async () => {
    const {view, section, input, handle} = await setup();
    const create = vi.fn<(event: HTMLElementEventMap['ha-section-create-request']) => void>();
    const destination = document.createElement('vyp-ha-sections');
    destination.slot = 'new-room';
    view.addEventListener('ha-section-create-request', event => {
      create(event);
      destination.state = sectionsState({items: [climate]});
      destination.append(input);
      section.state = sectionsState({});
      view.append(destination);
      view.state = sectionsViewState({...view.state, items: [group, {id: 'new-room', transferLabel: 'Mover aquí'}]});
    });
    handle.focus();
    await userEvent.keyboard('{Enter}{Tab}{Tab}');
    expect(view.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe(createSection.dropLabel);
    await userEvent.keyboard('{Escape}');
    expect(section.shadowRoot!.activeElement).toBe(handle);
    expect(create).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}{Tab}{Tab}{Space}');
    expect(create.mock.calls.map(([event]) => event.detail)).toEqual([{type: 'card', cardId: 'climate', fromSectionId: 'living'}]);
    await expect.poll(() => destination.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Mover clima');
    expect(destination.querySelector('input')).toBe(input);
    expect(input.value).toBe('Draft');
  });

  it('previews the drop zone, cancels outside it and leaves a vetoed card in place', async () => {
    const {view, section, button, handle} = await setup();
    vi.spyOn(handle, 'setPointerCapture').mockImplementation(() => {});
    const create = vi.fn((event: Event) => event.preventDefault());
    const transfer = vi.fn();
    view.addEventListener('ha-section-create-request', create);
    view.addEventListener('ha-section-card-transfer-request', transfer);
    const at = (element: Element) => {
      const {x, y, width, height} = element.getBoundingClientRect();
      return {clientX: x + width / 2, clientY: y + height / 2};
    };
    const emit = (type: string, point = at(handle)) => handle.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, ...point,
    }));
    emit('pointerdown');
    emit('pointermove', at(button));
    expect(button.hasAttribute('data-transfer-target')).toBe(true);
    expect(getComputedStyle(button.querySelector('span')!).display).toBe('block');
    emit('pointermove', {clientX: -10, clientY: -10});
    emit('pointerup', {clientX: -10, clientY: -10});
    expect(button.hasAttribute('data-transfer-target')).toBe(false);
    expect(create).not.toHaveBeenCalled();
    emit('pointerdown');
    emit('pointermove', at(button));
    emit('pointerup', at(button));
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({defaultPrevented: true,
      detail: {type: 'card', cardId: 'climate', fromSectionId: 'living'}}));
    expect(transfer).not.toHaveBeenCalled();
    expect(button.hasAttribute('data-transfer-target')).toBe(false);
    expect(section.state.items.map(item => item.id)).toEqual(['climate']);
    expect(section.shadowRoot!.activeElement).toBe(handle);
    await Promise.all([view.updateComplete,section.updateComplete]);
    emit('pointerdown');
    emit('pointermove',{clientX:-10,clientY:-10});
    emit('pointerup',at(button));
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('keeps the creation preview if closing the origin gap moves the create button', async () => {
    const {view,section,button,handle} = await setup();
    section.state = sectionsState({...section.state,items:[{...climate,rows:4}]});
    await section.updateComplete;
    vi.spyOn(handle,'setPointerCapture').mockImplementation(() => {});
    const at = (element:Element) => {
      const {x,y,width,height} = element.getBoundingClientRect();
      return {clientX:x+width/2,clientY:y+height/2};
    };
    const emit = (type:string,point:PointerEventInit) => handle.dispatchEvent(new PointerEvent(type,{pointerId:7,isPrimary:true,...point}));
    const create = vi.fn();
    view.addEventListener('ha-section-create-request',create);
    const target = at(button);
    emit('pointerdown',at(handle));
    emit('pointermove',target);
    await section.updateComplete;
    expect(button.hasAttribute('data-transfer-target')).toBe(true);
    expect(button.getBoundingClientRect().bottom).toBeLessThan(target.clientY);
    emit('pointerup',target);
    expect(create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail:{
      type:'card',cardId:'climate',fromSectionId:'living',
    }}));
  });

  it('respects focus deliberately assigned by the app when it creates a section', async () => {
    const {view, section, input, button, handle} = await setup();
    const action = document.createElement('button');
    document.body.append(action);
    view.addEventListener('ha-section-create-request', () => {
      const destination = document.createElement('vyp-ha-sections');
      destination.slot = 'new-room';
      destination.state = sectionsState({items: [climate]});
      destination.append(input);
      section.state = sectionsState({});
      view.append(destination);
      view.state = sectionsViewState({...view.state, items: [group, {id: 'new-room', transferLabel: 'Mover aquí'}]});
      action.focus();
    });
    handle.click();
    button.click();
    await view.updateComplete;
    await expect.element(page.getByRole('button', {name: 'Mover clima'})).toBeVisible();
    expect(document.activeElement).toBe(action);
  });
});

async function sidebarDashboard(width: number, labels = true) {
  const view = document.createElement('vyp-ha-sections-view');
  view.style.inlineSize = `${width}px`;
  view.state = sectionsViewState({label: 'Dashboard', maxColumns: 3, items: [{id: 'main', columns: 2}],
    sidebar: {slot: 'side', contentLabel: 'Main', sidebarLabel: labels ? 'Side cards' : ''}});
  function panel(slot: string) {
    const section = document.createElement('vyp-ha-sections');
    section.slot = slot;
    section.state = sectionsState({columns: 24, layout: 'masonry', items: [{id: 'draft', columns: 24}]});
    const input = document.createElement('input');
    input.slot = 'draft';
    input.setAttribute('aria-label', `${slot} draft`);
    section.append(input);
    view.append(section);
    return {section, input};
  }
  const main = panel('main'), side = panel('side');
  document.body.append(view);
  await Promise.all([view.updateComplete, main.section.updateComplete, side.section.updateComplete]);
  const root = view.shadowRoot!;
  return {view, root, main, side, content: root.querySelector<HTMLElement>('[part=grid]')!, sidebar: root.querySelector<HTMLElement>('[part=sidebar]')!};
}

function box(node: Element) {return node.getBoundingClientRect();}

describe('Dashboard sidebar', () => {
  it('docks in the final logical column and constrains sidebar cards to 12 tracks (HAUI-SectionsSidebar-I93-C002)', async () => {
    const {view, root, main, side, content, sidebar} = await sidebarDashboard(1088);
    await expect.poll(() => box(sidebar).width).toBe(320);
    expect(box(content).width).toBe(672);
    expect(box(sidebar).left - box(content).right).toBe(32);
    expect(getComputedStyle(main.section).getPropertyValue('--_sections-view-track-limit').trim()).toBe('24');
    expect(getComputedStyle(side.section).getPropertyValue('--_sections-view-track-limit').trim()).toBe('12');
    expect(position(main.section)[0].width).toBe(672);
    expect(position(side.section)[0].width).toBe(320);
    expect(root.querySelector('[role=radiogroup]')).toBeNull();
    view.dir = 'rtl';
    expect(box(content).left - box(sidebar).right).toBe(32);
    view.style.inlineSize = '736px';
    await expect.poll(() => box(content).width).toBe(320);
    expect(box(sidebar).width).toBe(320);
    expect(getComputedStyle(main.section).getPropertyValue('--_sections-view-track-limit').trim()).toBe('12');
  });

  it('stacks without both labels, and hiding restores the ordinary main span (HAUI-SectionsSidebar-I93-C003)', async () => {
    const {view, root, content, sidebar} = await sidebarDashboard(735, false);
    expect(box(content).width).toBe(500);
    expect(box(sidebar).width).toBe(500);
    expect(box(sidebar).top - box(content).bottom).toBe(24);
    expect(root.querySelector('[role=radiogroup]')).toBeNull();
    view.style.inlineSize = '390px';
    expect(box(sidebar).width).toBe(374);
    view.style.inlineSize = '1024px';
    await expect.poll(() => box(content).width).toBe(464);
    view.state = {...view.state, sidebar: {...view.state.sidebar!, hidden: true}};
    await view.updateComplete;
    expect(sidebar.hidden).toBe(true);
    expect(box(sidebar).width).toBe(0);
    expect(box(content).width).toBe(960);
    view.style.inlineSize = '390px';
    await expect.poll(() => box(content).width).toBe(374);
    expect(box(sidebar).height).toBe(0);
  });

  it('uses a named compact radio group, safe-area clearance and controlled keyboard activation (HAUI-SectionsSidebar-I93-C004)', async () => {
    const {view, root, content, sidebar} = await sidebarDashboard(390);
    view.style.setProperty('--safe-area-inset-bottom', '21px');
    const group = root.querySelector<HTMLElement>('[role=radiogroup]')!;
    const [mainOption, sideOption] = group.querySelectorAll('button');
    expect(group.getAttribute('aria-label')).toBe('Dashboard');
    expect([box(group).width, box(group).height]).toEqual([280, 56]);
    expect(innerHeight - box(group).bottom).toBe(33);
    expect([box(sideOption).width, box(sideOption).height]).toEqual([131, 44]);
    const onChange = vi.fn<(event: HTMLElementEventMap['ha-sections-view-panel-change']) => void>();
    document.body.addEventListener('ha-sections-view-panel-change', onChange);
    try {
      mainOption.focus();
      mainOption.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'ArrowRight', isComposing: true}));
      expect(root.activeElement).toBe(mainOption);
      await userEvent.keyboard('{ArrowRight}');
      expect(root.activeElement).toBe(sideOption);
      expect([mainOption.tabIndex, sideOption.tabIndex]).toEqual([-1, 0]);
      expect(onChange).not.toHaveBeenCalled();
      await userEvent.keyboard('{Home}{End}{ArrowDown}{ArrowUp}');
      expect(root.activeElement).toBe(sideOption);
      await userEvent.keyboard(' ');
      expect(onChange).toHaveBeenCalledTimes(1);
      const event = onChange.mock.calls[0][0];
      expect(event.detail).toEqual({panel: 'sidebar'});
      expect(Object.isFrozen(event.detail)).toBe(true);
      expect(event.bubbles && event.composed).toBe(true);
      expect(sidebar.hidden).toBe(true);
      view.state = {...view.state, sidebar: {...view.state.sidebar!, activePanel: event.detail.panel}};
      await view.updateComplete;
      expect(sidebar.hidden).toBe(false);
      expect(content.hidden).toBe(true);
      expect(sideOption.getAttribute('aria-checked')).toBe('true');
      await userEvent.keyboard('{Enter}');
      expect(onChange).toHaveBeenCalledTimes(1);
      await userEvent.keyboard('{ArrowLeft}{Enter}');
      expect(onChange.mock.calls.at(-1)?.[0].detail.panel).toBe('content');
      view.state = {...view.state, label: ''};
      await view.updateComplete;
      expect(group.getAttribute('aria-label')).toBe('Main, Side cards');
      view.state = {...view.state, sidebar: {...view.state.sidebar!, hidden: true}};
      mainOption.click();
      view.state = {...view.state, sidebar: undefined};
      mainOption.click();
      expect(onChange).toHaveBeenCalledTimes(2);
      await view.updateComplete;
    } finally {document.body.removeEventListener('ha-sections-view-panel-change', onChange);}
  });

  it('preserves both drafts and recovers focus when a panel or its selector hides (HAUI-SectionsSidebar-I93-C005)', async () => {
    const {view, root, main, side, sidebar} = await sidebarDashboard(1024);
    const onChange = vi.fn();
    view.addEventListener('ha-sections-view-panel-change', onChange);
    await expect.poll(() => box(sidebar).width).toBe(464);
    const originalHistory = [location.href, history.length];
    main.input.value = 'Main draft';
    side.input.value = 'Sidebar draft';
    side.input.focus();
    view.style.inlineSize = '390px';
    await expect.poll(() => root.activeElement?.getAttribute('aria-checked')).toBe('true');
    expect(root.activeElement?.textContent).toBe('Main');
    expect(sidebar.hidden).toBe(true);
    view.state = {...view.state, sidebar: {...view.state.sidebar!, activePanel: 'sidebar'}};
    await view.updateComplete;
    side.input.focus();
    view.style.inlineSize = '1024px';
    await expect.poll(() => root.querySelector('[role=radiogroup]')).toBeNull();
    expect(document.activeElement).toBe(side.input);
    view.state = {...view.state, sidebar: {...view.state.sidebar!, hidden: true}};
    await view.updateComplete;
    expect(root.activeElement?.getAttribute('part')).toBe('grid');
    expect(side.section.querySelector('input')).toBe(side.input);
    expect(main.section.querySelector('input')).toBe(main.input);
    expect([main.input.value, side.input.value]).toEqual(['Main draft', 'Sidebar draft']);
    expect([location.href, history.length]).toEqual(originalHistory);
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('composes the real catalog dashboard sidebar with app-owned navigation and compact state', async () => {
  registerAppShell(); registerList(); registerHeading(); registerTile();
  const example = renderDashboardSidebar({...initialArgs, sidebarMode:'switch', sidebarLanguage:'ar', masonry:true}, {globals:{theme:'dark'}});
  document.body.append(example);
  const shell = example.querySelector('vyp-ha-app-shell')!;
  shell.style.inlineSize = '390px';
  shell.style.marginInline = '0';
  const view = example.querySelector('vyp-ha-sections-view')!;
  await expect.element(page.getByRole('radio',{name:'رئيسي'})).toHaveAttribute('aria-checked','true');
  expect(shell.dir).toBe('rtl');
  await page.getByRole('button',{name:'فتح القائمة'}).click();
  await expect.poll(() => shell.state?.drawerOpen).toBe(true);
  await page.getByRole('button',{name:'إغلاق القائمة'}).click();
  await expect.poll(() => shell.state?.drawerOpen).toBe(false);
  await page.getByRole('radio',{name:'بطاقات جانبية'}).click();
  await expect.poll(() => view.state.sidebar?.activePanel).toBe('sidebar');
  expect(view.querySelector('vyp-ha-sections')!.state.layout).toBe('masonry');
  example.remove();

  const stacked = renderDashboardSidebar({...initialArgs, sidebarMode:'stack', rtl:true}, {globals:{locale:'es'}});
  const stackedShell = stacked.querySelector('vyp-ha-app-shell')!;
  stackedShell.style.inlineSize = '390px';
  stackedShell.style.marginInline = '0';
  document.body.append(stacked);
  const stackedView = stacked.querySelector('vyp-ha-sections-view')!;
  await stackedView.updateComplete;
  expect(stackedShell.dir).toBe('rtl');
  expect(stackedView.state.sidebar?.contentLabel).toBe('');
  expect(stackedView.querySelector('vyp-ha-sections')!.state.layout).toBe('grid');
  expect(stackedView.shadowRoot!.querySelector('[role=radiogroup]')).toBeNull();
  stacked.remove();

  const hidden = renderDashboardSidebar({...initialArgs, sidebarMode:'hidden'}, {globals:{}});
  document.body.append(hidden);
  const hiddenView = hidden.querySelector('vyp-ha-sections-view')!;
  await hiddenView.updateComplete;
  expect(hidden.querySelector('vyp-ha-app-shell')!.dir).toBe('ltr');
  expect(hiddenView.state.sidebar?.hidden).toBe(true);
});
