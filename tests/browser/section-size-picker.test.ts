import {afterEach, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerSectionSizePicker, type SectionSizeEvent} from '../../packages/core/src/components/sections.js';
import {registerSwitch} from '../../packages/core/src/components/switch.js';
import {sectionSizePickerState} from '../../packages/core/src/sections-contracts.js';
import {initialArgs, renderSizeEditor} from '../../stories/sections.example.js';

registerSectionSizePicker();
registerSwitch();
afterEach(() => document.body.replaceChildren());

async function mount(options: object = {}) {
  const host = document.createElement('vyp-ha-section-size-picker');
  host.style.width = '490px';
  host.state = sectionSizePickerState(options);
  document.body.append(host);
  await host.updateComplete;
  return host;
}

it('matches the measured picker and axis geometry at native editor widths', async () => {
  const host = await mount();
  const rect = (part: string) => {
    const {width, height} = host.shadowRoot!.querySelector(`[part=${part}]`)!.getBoundingClientRect();
    return [width, height];
  };
  for (const width of [490, 362, 292]) {
    host.style.width = width + 'px';
    expect(rect('picker')).toEqual([width - 16, 286]);
    expect(rect('precision')).toEqual([36, 36]);
    expect(rect('columns')).toEqual([width - 60, 36]);
    expect(rect('rows')).toEqual([36, 242]);
    expect(rect('preview')).toEqual([width - 60, 242]);
    expect(rect('selection')).toEqual([(width - 60) / 2, 60]);
  }
  expect(registerSectionSizePicker()).toBe(customElements.get(host.localName));
  expect(() => registerSectionSizePicker({get: () => class extends HTMLElement {}} as unknown as CustomElementRegistry)).toThrow();
});

it('exposes controlled, cancelable changes through keyboard and precision controls', async () => {
  const host = await mount({size: {columns: 7, rows: 2}});
  const events: SectionSizeEvent[] = [];
  host.addEventListener('ha-section-size-request', event => {
    events.push(event);
    if (events.length === 1) event.preventDefault();
    else host.state = sectionSizePickerState({...host.state, size: event.detail.size, precise: event.detail.precise});
  });
  const columns = page.getByRole('slider', {name: 'Columns'});
  const rows = page.getByRole('slider', {name: 'Rows'});
  await userEvent.tab();
  expect(host.shadowRoot!.activeElement?.getAttribute('part')).toBe('precision');
  await userEvent.tab();
  expect(host.shadowRoot!.activeElement?.getAttribute('part')).toBe('columns');
  await userEvent.keyboard('{ArrowRight}');
  expect(events[0].detail).toEqual({size: {columns: 9, rows: 2}, precise: false, reason: 'columns'});
  expect(events[0].defaultPrevented && events[0].cancelable && events[0].bubbles && events[0].composed).toBe(true);
  expect(Object.isFrozen(events[0].detail) && Object.isFrozen(events[0].detail.size)).toBe(true);
  await expect.element(columns).toHaveAttribute('aria-valuenow', '7');
  await userEvent.keyboard('{ArrowLeft}{Home}{End}{PageDown}{PageUp}');
  expect(events.slice(1).map(event => event.detail.size.columns)).toEqual([6, 3, 12, 9, 12]);
  await userEvent.keyboard('{End}');
  expect(events).toHaveLength(6);
  await userEvent.keyboard('{Control>}{Home}{/Control}{a}');
  await expect.element(columns).toHaveAttribute('aria-valuenow', '12');
  await page.getByRole('button', {name: 'Precise sizing'}).click();
  expect(events.at(-1)?.detail).toEqual({size: {columns: 12, rows: 2}, precise: true, reason: 'precision'});
  await expect.element(page.getByRole('button', {name: 'Precise sizing'})).toHaveAttribute('aria-pressed', 'true');
  host.dir = 'rtl';
  host.shadowRoot!.querySelector<HTMLElement>('[part=columns]')!.focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(columns).toHaveAttribute('aria-valuenow', '11');
  await userEvent.tab();
  expect(host.shadowRoot!.activeElement?.getAttribute('part')).toBe('rows');
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(rows).toHaveAttribute('aria-valuenow', '3');
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(rows).toHaveAttribute('aria-valuenow', '2');
  await expect.element(rows).toHaveAttribute('aria-orientation', 'vertical');
});

it('previews drag locally, commits once on release and cancels abandoned gestures', async () => {
  const host = await mount();
  const request = vi.fn<(event: SectionSizeEvent) => void>();
  const columns = host.shadowRoot!.querySelector<HTMLElement>('[part=columns]')!;
  const rows = host.shadowRoot!.querySelector<HTMLElement>('[part=rows]')!;
  vi.spyOn(columns, 'setPointerCapture').mockImplementation(() => {});
  vi.spyOn(rows, 'setPointerCapture').mockImplementation(() => {});
  host.addEventListener('ha-section-size-request', request);
  const pointer = (axis: HTMLElement, type: string, fraction: number, patch: PointerEventInit = {}) => {
    const rect = axis.getBoundingClientRect();
    axis.dispatchEvent(new PointerEvent(type, {clientX: rect.left + rect.width * fraction,
      clientY: rect.top + rect.height * fraction, pointerId: 7, isPrimary: true, ...patch}));
  };
  pointer(columns, 'pointerdown', .2, {button: 1});
  pointer(columns, 'pointermove', .9);
  pointer(columns, 'pointerup', .9);
  expect(request).not.toHaveBeenCalled();
  pointer(columns, 'pointerdown', .25);
  pointer(columns, 'pointerdown', .9);
  pointer(columns, 'pointermove', .75);
  await host.updateComplete;
  expect(columns.getAttribute('aria-valuenow')).toBe('9');
  expect(host.state.size.columns).toBe(6);
  expect(request).not.toHaveBeenCalled();
  pointer(columns, 'pointerup', .75);
  pointer(columns, 'lostpointercapture', .75);
  await host.updateComplete;
  expect(columns.getAttribute('aria-valuenow')).toBe('6');
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0].detail.size.columns).toBe(9);
  for (const event of ['pointercancel', 'lostpointercapture']) {
    pointer(rows, 'pointerdown', .75);
    pointer(rows, event, .75);
    await host.updateComplete;
    expect(rows.getAttribute('aria-valuenow')).toBe('2');
  }
  pointer(rows, 'pointerdown', .75);
  host.hidden = true;
  pointer(rows, 'pointermove', .8);
  host.hidden = false;
  await host.updateComplete;
  expect(rows.getAttribute('aria-valuenow')).toBe('6');
  pointer(rows, 'pointerup', .75);
  expect(request.mock.calls.at(-1)?.[0].detail).toMatchObject({reason: 'rows', size: {rows: 6}});
  host.dir = 'rtl';
  pointer(columns, 'pointerdown', .25);
  pointer(columns, 'pointerup', .25);
  expect(request.mock.calls.at(-1)?.[0].detail).toMatchObject({reason: 'columns', size: {columns: 9}});
  pointer(rows, 'pointerdown', .75);
  host.state = sectionSizePickerState({size: {columns: 'full', rows: 'auto'}});
  await host.updateComplete;
  pointer(rows, 'pointermove', .5);
  pointer(rows, 'pointerup', .5);
  await host.updateComplete;
  expect(request).toHaveBeenCalledTimes(3);
  expect(rows.getAttribute('aria-disabled')).toBe('true');
  expect(rows.getAttribute('aria-valuetext')).toBe('Fit to content');
  expect(columns.getAttribute('aria-valuetext')).toBe('Full width');
});

it('resizes both axes from a visible preview cell using logical direction', async () => {
  const host = await mount({columnCount: 24, size: {columns: 'full', rows: 'auto'}, autoRows: 4});
  const preview = host.shadowRoot!.querySelector<HTMLElement>('[part=preview]')!;
  const request = vi.fn<(event: SectionSizeEvent) => void>();
  host.addEventListener('ha-section-size-request', request);
  const click = (x: number, y: number) => {
    const rect = preview.getBoundingClientRect();
    preview.dispatchEvent(new MouseEvent('click', {clientX: rect.left + rect.width * x, clientY: rect.top + rect.height * y}));
  };
  expect(preview.querySelector('[data-auto]')).not.toBeNull();
  expect(preview.querySelectorAll('td').length).toBe(64);
  click(.97, .35);
  expect(request.mock.lastCall?.[0].detail).toMatchObject({reason: 'preview', size: {columns: 'full', rows: 3}});
  host.dir = 'rtl';
  click(.76, .35);
  expect(request.mock.lastCall?.[0].detail.size.columns).toBe(6);
  host.hidden = true;
  click(.5, .5);
  expect(request).toHaveBeenCalledTimes(2);
});

it('composes recommended sizing, auto height and full width with localized switches', async () => {
  document.body.append(renderSizeEditor({...initialArgs, rtl: true}, {globals: {locale: 'es', theme: 'dark'}}));
  const host = document.querySelector('vyp-ha-section-size-picker')!;
  const recommended = page.getByRole('switch', {name: 'Tamaño recomendado'});
  await expect.element(recommended).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('switch', {name: 'Ancho completo'}).click();
  host.shadowRoot!.querySelector<HTMLElement>('[part=rows]')!.focus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.poll(() => host.state.size).toEqual({columns: 'full', rows: 3});
  await page.getByRole('switch', {name: 'Ajustar al contenido'}).click();
  await expect.element(page.getByRole('slider', {name: 'Filas'})).toHaveAttribute('aria-valuetext', 'Ajustar al contenido');
  await expect.element(page.getByRole('slider', {name: 'Columnas'})).toHaveAttribute('aria-valuetext', 'Ancho completo');
  await recommended.click();
  await expect.poll(() => host.state.size).toEqual({columns: 6, rows: 2});
  await recommended.click();
  await expect.poll(() => host.state.size).toEqual({columns: 'full', rows: 'auto'});
  await page.getByRole('switch', {name: 'Ancho completo'}).click();
  await page.getByRole('button', {name: 'Ajuste preciso'}).click();
  host.shadowRoot!.querySelector<HTMLElement>('[part=columns]')!.focus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.poll(() => host.state.size).toEqual({columns: 7, rows: 'auto'});
});
