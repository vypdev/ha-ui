import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import '../../packages/core/styles/theme.css';
import {mountAppearance} from '../../packages/core/src/appearance.js';
import {type DateRangeValue, dateRangeFieldState, dateRangeFormValue, dateRangeValue} from '../../packages/core/src/date-range-field-contracts.js';
import {type HaDateRangeField, registerDateRangeField} from '../../packages/core/src/components/date-range-field.js';

const dates = (start: string, end: string) => dateRangeValue({start: {date: start}, end: {date: end}})!;
const seed = dates('2024-02-28', '2024-03-01');
const config = (state = {}) => dateRangeFieldState({label: 'Date range', locale: 'es-ES', today: '2024-02-15', ...state});
const shadow = (field: HaDateRangeField) => field.shadowRoot!;
const button = (field: HaDateRangeField, selector: string) => shadow(field).querySelector<HTMLButtonElement>(selector)!;
async function mount(state = {}, value: DateRangeValue = seed) {
  registerDateRangeField();
  const form = document.createElement('form');
  const field = document.createElement('vyp-ha-date-range-field');
  field.name = 'window';
  field.state = config(state);
  field.defaultValue = value;
  form.append(field);
  document.body.append(form);
  await field.updateComplete;
  return {field, form, trigger: button(field, '#trigger')};
}
function accept(field: HaDateRangeField) {
  field.addEventListener('ha-date-range-request', event => {if (!event.defaultPrevented) field.value = event.detail.value;});
}
async function click(field: HaDateRangeField, selector: string) {
  button(field, selector).click();
  await field.updateComplete;
}
afterEach(async () => {
  document.body.replaceChildren();
  await page.viewport(1280, 900);
});

test('uses a desktop popover and keeps a partial or vetoed leap range out of the native form', async () => {
  await page.viewport(1280, 900);
  const {field, form, trigger} = await mount({min: '2024-02-28', max: '2024-03-05', clearable: true}, null);
  const veto = vi.fn(event => event.preventDefault());
  field.addEventListener('ha-date-range-request', veto);
  accept(field);
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  expect(shadow(field).querySelector('dialog')?.dataset.mode).toBe('anchored');
  expect(shadow(field).activeElement?.getAttribute('data-date')).toBe('2024-02-28');
  expect(button(field, '[data-date="2024-02-27"]').disabled).toBe(true);
  expect(button(field, '.confirm').disabled).toBe(true);
  await click(field, '[data-date="2024-03-02"]');
  expect(button(field, '.confirm').disabled).toBe(true);
  button(field, '.confirm').dispatchEvent(new Event('click'));
  expect(veto).not.toHaveBeenCalled();
  expect(shadow(field).querySelector('[role=status]')?.textContent).toBe('Selecciona las dos fechas.');
  await click(field, '[data-date="2024-02-29"]');
  expect(button(field, '[data-date="2024-02-29"]').getAttribute('aria-pressed')).toBe('true');
  expect(button(field, '[data-date="2024-03-01"]').parentElement?.dataset.band).toBe('interior');
  expect(new FormData(form).get('window')).toBe('');
  await click(field, '.confirm');
  expect(veto).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail: {value: dates('2024-02-29', '2024-03-02'), reason: 'select'}}));
  expect(shadow(field).querySelector('dialog')?.open).toBe(true);
  field.removeEventListener('ha-date-range-request', veto);
  await click(field, '.confirm');
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(dates('2024-02-29', '2024-03-02')));
  expect(shadow(field).activeElement).toBe(trigger);
  await click(field, '#trigger');
  await click(field, 'footer .cancel');
  expect(new FormData(form).get('window')).toBe('');
});

test('uses a bottom sheet with preset chips, RTL keyboard and focus return', async () => {
  await page.viewport(360, 760);
  const {field, form, trigger} = await mount({presets: [
    {id: 'today', label: 'Hoy completo', value: dates('2024-02-15', '2024-02-15')},
    {id: 'latest', label: 'Últimos días', value: seed},
  ], timePicker: true});
  const request = vi.fn();
  field.addEventListener('ha-date-range-request', request);
  accept(field);
  field.dir = 'rtl';
  await click(field, '#trigger');
  const dialog = shadow(field).querySelector('dialog')!;
  expect(dialog.dataset.mode).toBe('sheet');
  expect(shadow(field).querySelector('.surface')?.getBoundingClientRect().width).toBe(360);
  expect(shadow(field).querySelector('table')?.getBoundingClientRect().width).toBe(280);
  expect(shadow(field).querySelectorAll('vyp-ha-time-field')).toHaveLength(2);
  await userEvent.keyboard('{ArrowRight}');
  expect(shadow(field).activeElement?.getAttribute('data-date')).toBe('2024-02-27');
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);
  await click(field, '#trigger');
  await userEvent.click(page.getByRole('button', {name: 'Hoy completo', exact: true}));
  expect(request.mock.lastCall?.[0].detail).toEqual({reason: 'preset', presetId: 'today', value: dates('2024-02-15', '2024-02-15')});
  expect(new FormData(form).get('window')).toContain('2024-02-15');
});

test('uses the History toolbar order, logical anchoring and a tablet preset column', async () => {
  const preset = {id: 'today', label: 'Hoy', value: dates('2024-02-15', '2024-02-15')};
  const {field, form, trigger} = await mount({appearance: 'toolbar', presets: [preset]});
  accept(field);
  const row = shadow(field).querySelector<HTMLElement>('.trigger-row')!;
  const [previous, middle, next] = row.querySelectorAll('button');
  expect(previous.getAttribute('aria-label')).toBe('Intervalo anterior');
  expect(middle).toBe(trigger);
  expect(next.getAttribute('aria-label')).toBe('Intervalo siguiente');
  expect(row.getBoundingClientRect().height).toBe(34);
  expect(trigger.getAttribute('aria-label')).toMatch(/^Date range: /u);
  expect(trigger.getAttribute('aria-label')).not.toContain('2024');

  form.style.cssText = 'width:800px;margin-inline: auto;color-scheme:light';
  await click(field, '#trigger');
  const surface = () => shadow(field).querySelector('.surface')!;
  const surfaceShadow = () => getComputedStyle(surface()).boxShadow;
  expect(surfaceShadow()).toContain('rgba(0, 0, 0, 0.12)');
  expect(surfaceShadow()).toContain('rgba(0, 0, 0, 0.2)');
  form.style.colorScheme = 'dark';
  expect(surfaceShadow()).toContain('rgba(0, 0, 0, 0.4)');
  expect(surfaceShadow()).toContain('rgba(0, 0, 0, 0.55)');
  form.style.setProperty('--ha-box-shadow-l', '0 0 3px rgb(1, 2, 3)');
  expect(surface().getBoundingClientRect().left).toBe(trigger.getBoundingClientRect().left);
  expect(surface().getBoundingClientRect().top).toBe(trigger.getBoundingClientRect().bottom);
  expect(surfaceShadow()).toBe('rgb(1, 2, 3) 0px 0px 3px 0px');
  const monthStyle = getComputedStyle(shadow(field).querySelector('.month-name')!);
  expect([monthStyle.lineHeight, monthStyle.whiteSpace]).toEqual(['22.4px', 'normal']);
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);

  field.dir = 'rtl';
  await click(field, '#trigger');
  expect(surface().getBoundingClientRect().right).toBe(trigger.getBoundingClientRect().right);
  const presetBorder = () => {
    const style = getComputedStyle(shadow(field).querySelector('.presets')!);
    return [style.borderLeftWidth, style.borderRightWidth, style.borderBottomWidth];
  };
  expect(presetBorder()).toEqual(['0px', '1px', '0px']);
  await userEvent.keyboard('{Escape}');
  await page.viewport(768, 900);
  await click(field, '#trigger');
  expect(shadow(field).querySelector('dialog')?.dataset.mode).toBe('sheet');
  expect(surfaceShadow()).toBe('rgb(1, 2, 3) 0px 0px 3px 0px');
  expect(getComputedStyle(shadow(field).querySelector('.preset-list')!).display).toBe('flex');
  const presetStyle = getComputedStyle(shadow(field).querySelector('.preset')!);
  expect([presetStyle.paddingInlineStart, presetStyle.paddingInlineEnd, presetStyle.letterSpacing]).toEqual(['16px', '16px', 'normal']);
  expect(getComputedStyle(shadow(field).querySelector('.preset-list')!).paddingBlockStart).toBe('0px');
  await click(field, '.preset');
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(preset.value));

  await page.viewport(360, 760);
  await click(field, '#trigger');
  expect(presetBorder()).toEqual(['0px', '1px', '1px']);
  await userEvent.keyboard('{Escape}');

  field.state = config({appearance: 'toolbar', navigation: false});
  await field.updateComplete;
  expect(row.querySelectorAll('button')).toHaveLength(1);
  await click(field, '#trigger');
  expect(getComputedStyle(shadow(field).querySelector('.picker')!).paddingBlockStart).toBe('0px');
});

test('exposes History preset rows as action buttons even when their range is current', async () => {
  const preset = {id: 'today', label: 'Hoy', value: seed};
  const {field} = await mount({appearance: 'toolbar', presets: [preset]});
  await click(field, '#trigger');
  const action = button(field, '.preset');
  expect(action.getAttribute('aria-pressed')).toBeNull();
  expect(getComputedStyle(action).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  field.parentElement?.remove();
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field: compact} = await mount({appearance: 'toolbar', presets: [preset]});
    await click(compact, '#trigger');
    expect(shadow(compact).querySelector('dialog')?.dataset.mode).toBe('sheet');
    const chip = shadow(compact).querySelector<HTMLElement & {state: {selected: boolean}}>('vyp-ha-chip');
    expect(chip?.state.selected).toBe(false);
    compact.parentElement?.remove();
  }
});

test('accepts the ten observed History presets with full values and minute-only captions at Chrome mobile widths', async () => {
  const observed = [
    ['today', 'Hoy', '2026-12-16 00:00:00.000', '2026-12-16 23:59:59.999', '16 dic, 00:00 – 16 dic, 23:59'],
    ['yesterday', 'Ayer', '2026-12-15 00:00:00.000', '2026-12-15 23:59:59.999', '15 dic, 00:00 – 15 dic, 23:59'],
    ['this_week', 'Esta semana', '2026-12-14 00:00:00.000', '2026-12-20 23:59:59.999', '14 dic, 00:00 – 20 dic, 23:59'],
    ['this_month', 'Este mes', '2026-12-01 00:00:00.000', '2026-12-31 23:59:59.999', '1 dic, 00:00 – 31 dic, 23:59'],
    ['this_year', 'Este año', '2026-01-01 00:00:00.000', '2026-12-31 23:59:59.999', '1 ene, 00:00 – 31 dic, 23:59'],
    ['now-1h', 'Última hora', '2026-12-16 15:09:29.198', '2026-12-16 16:09:29.198', '16 dic, 15:09 – 16 dic, 16:09'],
    ['now-12h', 'Últimas 12 horas', '2026-12-16 04:09:29.198', '2026-12-16 16:09:29.198', '16 dic, 04:09 – 16 dic, 16:09'],
    ['now-24h', 'Últimas 24 horas', '2026-12-15 16:09:29.198', '2026-12-16 16:09:29.198', '15 dic, 16:09 – 16 dic, 16:09'],
    ['now-7d', 'Últimos 7 días', '2026-12-09 16:09:29.198', '2026-12-16 16:09:29.198', '9 dic, 16:09 – 16 dic, 16:09'],
    ['now-30d', 'Últimos 30 días', '2026-11-16 16:09:29.198', '2026-12-16 16:09:29.198', '16 nov, 16:09 – 16 dic, 16:09'],
  ] as const;
  const point = (raw: string) => {
    const [date, time] = raw.split(' ');
    return {date, time};
  };
  const presets = observed.map(([id, label, start, end]) => ({id, label,
    value: dateRangeValue({start: point(start), end: point(end)})!}));
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field, form} = await mount({appearance: 'toolbar', timePicker: true, today: '2026-12-16', presets}, presets[0].value);
    const requests: Array<{reason: string; presetId?: string; value: DateRangeValue}> = [];
    field.addEventListener('ha-date-range-request', event => {requests.push(event.detail); field.value = event.detail.value;});
    for (const [index, [id, label, , , caption]] of observed.entries()) {
      await click(field, '#trigger');
      expect(shadow(field).querySelector('dialog')?.dataset.mode).toBe('sheet');
      expect(getComputedStyle(shadow(field).querySelector('.preset-list')!).display).toBe('none');
      const strip = shadow(field).querySelector<HTMLElement>('.preset-chips')!;
      expect(getComputedStyle(strip).display).toBe('flex');
      const chip = strip.querySelectorAll<HTMLElement>('vyp-ha-chip')[index];
      expect(chip.shadowRoot?.querySelector('.label')?.textContent).toBe(label);
      chip.scrollIntoView({block: 'nearest', inline: 'center'});
      await userEvent.click(chip.shadowRoot!.querySelector<HTMLButtonElement>('button')!);
      await field.updateComplete;
      expect(requests.at(-1)).toEqual({reason: 'preset', presetId: id, value: presets[index].value});
      expect(field.value).toEqual(presets[index].value);
      expect(new FormData(form).get('window')).toBe(dateRangeFormValue(presets[index].value));
      expect(button(field, '#trigger').textContent?.replace(/\s+/gu, ' ').trim()).toBe(caption);
    }
    form.remove();
  }
});

test('keeps the complete History sheet scrollable below a short viewport', async () => {
  const timed = dateRangeValue({start: {date: '2024-02-28', time: '08:05'}, end: {date: '2024-03-01', time: '16:50'}})!;
  const presets = Array.from({length: 10}, (_, index) => ({id: `preset-${index}`, label: `Preset ${index}`, value: timed}));
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field, form, trigger} = await mount({appearance: 'toolbar', timePicker: true, presets}, timed);
    await userEvent.click(page.getByRole('button', {name: /Date range/}));
    const dialog = shadow(field).querySelector<HTMLDialogElement>('dialog')!;
    const surface = shadow(field).querySelector<HTMLElement>('.surface')!;
    const bounds = surface.getBoundingClientRect();
    expect(dialog.dataset.mode).toBe('sheet');
    expect(bounds.left).toBe(0);
    expect(bounds.bottom).toBeCloseTo(height, 0);
    expect(bounds.height).toBeLessThanOrEqual(height * .9 + 1);
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    expect(dialog.hasAttribute('data-sheet-fade')).toBe(surface.scrollHeight > surface.clientHeight + 1);
    if (surface.scrollHeight > surface.clientHeight) {
      surface.scrollTop = surface.scrollHeight;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      expect(dialog.hasAttribute('data-sheet-fade')).toBe(false);
      expect(shadow(field).querySelector('footer')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(height + 1);
    }
    await userEvent.click(page.getByRole('button', {name: 'Cancelar', exact: true}));
    expect(shadow(field).activeElement).toBe(trigger);
    expect(new FormData(form).get('window')).toBe(dateRangeFormValue(timed));
    form.remove();
  }
});

test('updates the History clock in the caption and both inputs without changing a time draft', async () => {
  const original = dateRangeValue({start: {...seed.start, time: '08:05'}, end: {...seed.end, time: '16:50'}})!;
  const {field, form, trigger} = await mount({appearance: 'toolbar', locale: 'en-US', timePicker: true, clock: 24}, original);
  accept(field);
  expect(trigger.textContent).toContain('08:05');
  expect(trigger.textContent).toContain('16:50');
  await click(field, '#trigger');

  const times = [...shadow(field).querySelectorAll('vyp-ha-time-field')];
  await Promise.all(times.map(time => time.updateComplete));
  const hours = times.map(time => time.shadowRoot!.querySelector<HTMLInputElement>('#hour')!);
  expect(hours.map(hour => hour.max)).toEqual(['23', '23']);
  const endMinute = times[1].shadowRoot!.querySelector<HTMLInputElement>('#minute')!;
  endMinute.focus();
  endMinute.value = '51';
  endMinute.dispatchEvent(new Event('change', {bubbles: true}));
  await field.updateComplete;

  field.state = {...field.state, clock: 12};
  await field.updateComplete;
  await Promise.all(times.map(time => time.updateComplete));
  expect(hours.map(hour => hour.max)).toEqual(['12', '12']);
  expect(hours.map(hour => hour.value)).toEqual(['8', '4']);
  expect(times.map(time => time.shadowRoot!.querySelector('vyp-ha-select')!.value)).toEqual(['AM', 'PM']);
  expect(times[1].shadowRoot!.activeElement).toBe(endMinute);
  expect(endMinute.value).toBe('51');
  expect(trigger.textContent).toContain('4:50 PM');
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(original));
  await click(field, '.confirm');
  expect(field.value?.end.time).toBe('16:51');
  expect(trigger.textContent).toContain('4:51 PM');
});

test('focuses the anchored History dialog before tabbing into its presets', async () => {
  await page.viewport(1280, 900);
  const {field, trigger} = await mount({appearance: 'toolbar',
    presets: [{id: 'this-week', label: 'Esta semana', value: seed}]});
  await userEvent.click(page.getByRole('button', {name: /Date range/}));
  expect(shadow(field).activeElement?.className).toBe('surface');
  expect(shadow(field).querySelector('.day:focus-visible')).toBeNull();
  await userEvent.keyboard('{Tab}');
  expect(shadow(field).activeElement).toBe(button(field, '.preset'));
  await userEvent.keyboard('{Tab}');
  expect(shadow(field).activeElement).toBe(button(field, '.month-navigation button:not([tabindex="-1"])'));
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);

  await userEvent.keyboard('{Enter}');
  expect(shadow(field).activeElement?.className).toBe('surface');
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);
});

test('focuses the History sheet before its preset chips at mobile viewport sizes', async () => {
  await page.viewport(390, 723);
  const {field, trigger} = await mount({appearance: 'toolbar', presets: [
    {id: 'today', label: 'Hoy', value: dates('2024-02-15', '2024-02-15')},
  ]});
  for (const [width, height] of [[390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    await click(field, '#trigger');
    expect(shadow(field).querySelector('dialog')?.dataset.mode).toBe('sheet');
    expect(shadow(field).activeElement?.className).toBe('surface');
    expect(shadow(field).querySelector('.day:focus-visible')).toBeNull();
    await userEvent.keyboard('{Tab}');
    expect(shadow(field).activeElement?.tagName).toBe('VYP-HA-CHIP');
    await userEvent.keyboard('{Escape}');
    expect(shadow(field).activeElement).toBe(trigger);
  }
  await click(field, '#trigger');
  button(field, '.day[tabindex="0"]').focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(shadow(field).activeElement?.getAttribute('data-date')).toBe('2024-02-29');
});

test('moves History preset focus without accepting a range until activation', async () => {
  const presets = [
    {id: 'past', label: 'Anterior', value: dates('2024-02-01', '2024-02-01')},
    {id: 'first', label: 'Primero', value: seed},
    {id: 'unavailable', label: 'No disponible', value: dates('2024-04-02', '2024-04-03')},
    {id: 'middle', label: 'Intermedio', value: dates('2024-03-01', '2024-03-03')},
    {id: 'last', label: 'Último', value: dates('2024-03-06', '2024-03-07')},
  ];
  const state = {appearance: 'toolbar', min: '2024-02-10', max: '2024-03-15', presets};
  const {field, form, trigger} = await mount(state);
  field.dir = 'rtl';
  const request = vi.fn();
  field.addEventListener('ha-date-range-request', request);
  accept(field);
  await click(field, '#trigger');
  const buttons = [...shadow(field).querySelectorAll<HTMLButtonElement>('.preset')];
  const [, first, , middle, last] = buttons;
  expect(buttons.map(preset => preset.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
  await userEvent.keyboard('{Tab}{ArrowDown}');
  expect(shadow(field).activeElement).toBe(middle);
  expect(buttons.map(preset => preset.tabIndex)).toEqual([-1, -1, -1, 0, -1]);
  await userEvent.keyboard('{Control>}{Home}{/Control}');
  expect(shadow(field).activeElement).toBe(middle);
  middle.dispatchEvent(new KeyboardEvent('keydown', {key: 'Home', isComposing: true, bubbles: true}));
  buttons[2].dispatchEvent(new KeyboardEvent('keydown', {key: 'Home', bubbles: true}));
  expect(shadow(field).activeElement).toBe(middle);
  await userEvent.keyboard('{End}{ArrowDown}');
  expect(shadow(field).activeElement).toBe(last);
  await userEvent.keyboard('{ArrowUp}');
  expect(shadow(field).activeElement).toBe(middle);
  await userEvent.keyboard('{Home}{ArrowUp}');
  expect(shadow(field).activeElement).toBe(first);
  await userEvent.keyboard('{PageDown}');
  expect(shadow(field).activeElement).toBe(last);
  await userEvent.keyboard('{PageUp}');
  expect(shadow(field).activeElement).toBe(first);
  await userEvent.keyboard('{End}');
  expect(shadow(field).activeElement).toBe(last);
  expect(request).not.toHaveBeenCalled();
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(seed));

  field.state = config({...state, presets: [...presets].reverse()});
  await field.updateComplete;
  expect(last.tabIndex).toBe(0);
  await userEvent.keyboard('{Enter}');
  expect(request).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail: {
    reason: 'preset', presetId: 'last', value: presets[4].value,
  }}));
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(presets[4].value));
  expect(shadow(field).activeElement).toBe(trigger);
});

test('realigns the open History popover when its host changes reading direction', async () => {
  const {field, form, trigger} = await mount({appearance: 'toolbar'});
  form.style.cssText = 'width:640px;margin-inline:auto;display:flex;justify-content:center';
  const current = {version: 1, revision: 0, locale: 'en', theme: 'light', direction: 'ltr'};
  const appearance = mountAppearance(form, 'embedded', current);
  await click(field, '#trigger');
  const dialog = shadow(field).querySelector('dialog')!;
  const surface = dialog.querySelector('.surface')!;
  const active = shadow(field).activeElement;
  expect(surface.getBoundingClientRect().left).toBeCloseTo(trigger.getBoundingClientRect().left, 3);

  appearance.update({...current, revision: 1, direction: 'rtl'});
  await expect.poll(() => surface.getBoundingClientRect().right - trigger.getBoundingClientRect().right).toBeCloseTo(0, 3);
  appearance.update({...current, revision: 2});
  await expect.poll(() => surface.getBoundingClientRect().left - trigger.getBoundingClientRect().left).toBeCloseTo(0, 3);
  expect(dialog.open).toBe(true);
  expect(shadow(field).activeElement).toBe(active);
});

test('preserves an open History time draft and focus through live appearance updates', async () => {
  const original = dateRangeValue({start: {date: '2024-02-28', time: '08:05'},
    end: {date: '2024-03-01', time: '16:50'}})!;
  const current = {version: 1, revision: 0, locale: 'en-US', theme: 'light', direction: 'ltr'} as const;
  for (const [width, height] of [[1280, 900], [390, 723], [412, 828], [412, 514]]) {
    await page.viewport(width, height);
    const {field, form, trigger} = await mount({appearance: 'toolbar', locale: 'en-US', timePicker: true}, original);
    const appearance = mountAppearance(form, 'embedded', current);
    const requests = vi.fn(event => {field.value = event.detail.value;});
    field.addEventListener('ha-date-range-request', requests);
    await click(field, '#trigger');
    const dialog = shadow(field).querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.dataset.mode).toBe(width < 800 ? 'sheet' : 'anchored');
    const time = shadow(field).querySelectorAll('vyp-ha-time-field')[1];
    await time.updateComplete;
    const minute = time.shadowRoot!.querySelector<HTMLInputElement>('#minute')!;
    minute.focus();
    minute.value = '51';
    minute.dispatchEvent(new Event('change', {bubbles: true}));
    await field.updateComplete;
    expect(new FormData(form).get('window')).toBe(dateRangeFormValue(original));

    appearance.update({version: 1, revision: 1, locale: 'es-ES', theme: 'dark', direction: 'rtl',
      palette: {primary: '#0a6b80'}});
    field.state = config({appearance: 'toolbar', locale: 'es-ES', timePicker: true});
    await field.updateComplete;
    await time.updateComplete;
    expect(shadow(field).querySelector('dialog')).toBe(dialog);
    expect(dialog.open).toBe(true);
    expect(form.lang).toBe('es-ES');
    expect(getComputedStyle(dialog).direction).toBe('rtl');
    expect(getComputedStyle(field).getPropertyValue('--primary-color').trim()).toBe('#0a6b80');
    expect(shadow(field).querySelector('.confirm')?.textContent?.trim()).toBe('Seleccionar');
    expect(time.shadowRoot!.activeElement).toBe(minute);
    expect(minute.value).toBe('51');
    expect(requests).not.toHaveBeenCalled();
    expect(new FormData(form).get('window')).toBe(dateRangeFormValue(original));

    await click(field, '.confirm');
    expect(requests).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({detail: {
      reason: 'select', value: dateRangeValue({start: original.start, end: {...original.end, time: '16:51'}}),
    }}));
    expect(field.value?.end.time).toBe('16:51');
    expect(shadow(field).activeElement).toBe(trigger);
    appearance.dispose();
    form.remove();
  }
});

test('sizes the History popover from preset labels and realigns it while open', async () => {
  await page.viewport(1280, 900);
  const preset = {id: 'today', label: 'Today', value: seed};
  const {field, form, trigger} = await mount({appearance: 'toolbar', presets: [preset]});
  form.style.cssText = 'width:640px;margin-inline:auto';
  field.dir = 'rtl';
  await click(field, '#trigger');
  const bounds = () => shadow(field).querySelector('.surface')!.getBoundingClientRect();
  expect(bounds().width).toBe(467);
  expect(bounds().right).toBe(trigger.getBoundingClientRect().right);

  const label = 'Extended reporting period '.repeat(2).trim();
  field.state = config({appearance: 'toolbar', presets: [{...preset, label}]});
  await field.updateComplete;
  expect(bounds().width).toBeGreaterThan(467);
  await expect.poll(() => bounds().right).toBeCloseTo(trigger.getBoundingClientRect().right, 1);

  const wideLabel = 'W'.repeat(160);
  field.state = config({appearance: 'toolbar', presets: [{...preset, label: wideLabel}]});
  await field.updateComplete;
  await expect.poll(() => [bounds().left, bounds().right]).toEqual([16, 1264]);
  const widePreset = button(field, '.preset');
  expect(widePreset.textContent).toBe(wideLabel);
  expect(widePreset.scrollWidth).toBeGreaterThan(widePreset.clientWidth);

  field.state = config({appearance: 'toolbar', presets: [preset]});
  await field.updateComplete;
  await expect.poll(() => bounds().right).toBe(trigger.getBoundingClientRect().right);
  expect(bounds().width).toBe(467);
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(seed));
});

test('fits a long localized month in the History popover and mobile sheet', async () => {
  await page.viewport(1280, 900);
  const preset = {id: 'today', label: 'Hoy', value: seed};
  const january = dates('2027-01-02', '2027-01-06');
  const {field, form, trigger} = await mount({appearance: 'toolbar', presets: [preset]}, january);
  form.style.cssText = 'width:min(640px,100%);margin-inline:auto;--ha-font-size-m:16px;--vyp-ha-font-family:Arial,sans-serif';
  field.dir = 'rtl';
  await click(field, '#trigger');
  const surface = shadow(field).querySelector('.surface')!;
  const caption = shadow(field).querySelector<HTMLElement>('.month-name')!;
  const initialWidth = surface.getBoundingClientRect().width;
  await click(field, '.month-navigation .directional:first-child');
  expect(caption.textContent).toBe('diciembre de 2026');
  expect(caption.scrollWidth).toBe(caption.clientWidth);
  expect(surface.getBoundingClientRect().width).toBeGreaterThan(initialWidth);
  await expect.poll(() => surface.getBoundingClientRect().right).toBeCloseTo(trigger.getBoundingClientRect().right, 1);

  field.state = config({appearance: 'toolbar'});
  await field.updateComplete;
  expect(caption.scrollWidth).toBe(caption.clientWidth);
  expect(surface.getBoundingClientRect().width).toBeGreaterThan(326);
  await expect.poll(() => surface.getBoundingClientRect().right).toBeCloseTo(trigger.getBoundingClientRect().right, 1);

  field.state = config({appearance: 'toolbar', presets: [preset]});
  await field.updateComplete;
  await userEvent.keyboard('{Escape}');
  await page.viewport(360, 760);
  await click(field, '#trigger');
  expect(shadow(field).querySelector('dialog')?.dataset.mode).toBe('sheet');
  const table = shadow(field).querySelector('table')!;
  await expect.poll(() => table.getBoundingClientRect().width).toBe(280);
  await userEvent.keyboard('{Escape}');
  expect(shadow(field).activeElement).toBe(trigger);
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(january));
});

test('uses the History hover foreground for completed ranges and retains their fill', async () => {
  const {field, form} = await mount({appearance: 'toolbar'});
  field.style.setProperty('--primary-color', '#009ac7');
  field.style.setProperty('--primary-text-color', '#141414');
  field.style.setProperty('--text-primary-color', '#ffffff');
  field.style.setProperty('--ha-color-fill-primary-quiet-hover', '#002e3e');
  await click(field, '#trigger');

  const outsideDay = button(field, '[data-date="2024-03-02"]');
  const selectedOutsideDay = button(field, '[data-date="2024-03-01"]');
  expect(outsideDay.hasAttribute('data-outside')).toBe(true);
  expect(outsideDay.disabled).toBe(false);
  expect(getComputedStyle(outsideDay).color).toBe('rgb(20, 20, 20)');
  expect(getComputedStyle(outsideDay).opacity).toBe('0.5');
  expect(selectedOutsideDay.hasAttribute('data-outside')).toBe(true);
  expect(getComputedStyle(selectedOutsideDay).opacity).toBe('1');

  form.dataset.vypHaContext = 'standalone';
  form.dataset.vypHaProfile = 'accessible';
  expect(getComputedStyle(outsideDay).opacity).toBe('1');
  delete form.dataset.vypHaProfile;
  delete form.dataset.vypHaContext;

  for (const band of ['start', 'interior', 'end']) {
    const day = button(field, `td[data-band=${band}] .day`);
    await userEvent.hover(day);
    expect(getComputedStyle(day).color).toBe('rgb(20, 20, 20)');
    expect(getComputedStyle(day).backgroundColor).toBe('rgb(0, 154, 199)');
  }

  await click(field, 'footer .cancel');
  field.value = dates('2024-02-29', '2024-02-29');
  await click(field, '#trigger');
  const singleDay = button(field, '[data-date="2024-02-29"]');
  expect(getComputedStyle(singleDay).color).toBe('rgb(255, 255, 255)');
  await userEvent.hover(singleDay);
  expect(singleDay.matches(':hover')).toBe(true);
  expect(getComputedStyle(singleDay).backgroundColor).toBe('rgb(0, 154, 199)');
  expect(getComputedStyle(singleDay).color).toBe('rgb(20, 20, 20)');
  expect(getComputedStyle(singleDay).borderTopLeftRadius).toBe('50%');

  const partialDay = button(field, '[data-date="2024-02-27"]');
  await userEvent.click(partialDay);
  expect(button(field, 'footer .confirm').disabled).toBe(true);
  expect(getComputedStyle(partialDay).backgroundColor).toBe('rgb(0, 154, 199)');
  expect(getComputedStyle(partialDay).color).toBe('rgb(255, 255, 255)');
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(field.value));

  await click(field, 'footer .cancel');
  field.state = config();
  field.value = seed;
  await field.updateComplete;
  await click(field, '#trigger');
  const ordinaryBand = button(field, 'td[data-band=interior] .day');
  await userEvent.hover(ordinaryBand);
  expect(getComputedStyle(ordinaryBand).color).toBe('rgb(255, 255, 255)');
  expect(getComputedStyle(button(field, '[data-date="2024-03-02"]')).opacity).toBe('1');
});

test('corrects malformed and reversed time drafts and preserves minutes and fractional precision on submit', async () => {
  const timed = dateRangeValue({start: {date: '2024-02-29', time: '08:05:12.07'}, end: {date: '2024-02-29', time: '09:00'}})!;
  const {field, form} = await mount({timePicker: true}, timed);
  accept(field);
  await click(field, '#trigger');
  const times = shadow(field).querySelectorAll('vyp-ha-time-field');
  function edit(index: number, segment: string, raw: string) {
    const input = times[index].shadowRoot!.querySelector<HTMLInputElement>(`#${segment}`)!;
    input.value = raw;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  }
  edit(0, 'minute', '60');
  expect(times[0].validity.badInput).toBe(true);
  await click(field, '.confirm');
  expect(shadow(field).querySelector('dialog')?.open).toBe(true);
  edit(0, 'minute', '15');
  edit(1, 'hour', '7');
  await field.updateComplete;
  expect(button(field, '.confirm').disabled).toBe(true);
  expect(shadow(field).querySelector('[role=status]')?.textContent).toContain('posterior');
  expect(new FormData(form).get('window')).toBe(dateRangeFormValue(timed));
  edit(1, 'hour', '10');
  await field.updateComplete;
  await click(field, '.confirm');
  expect(field.value?.start.time).toBe('08:15:12.07');
  expect(field.value?.end.time).toBe('10:00');
  form.reset();
  expect(field.value).toEqual(timed);
});

test('exposes native form validation, restore, relative navigation and disabled fieldsets', async () => {
  const {field, form, trigger} = await mount({required: true, description: 'Choose a period.'}, null);
  accept(field);
  expect(field.form).toBe(form);
  expect(field.labels).toHaveLength(0);
  expect(field.name).toBe('window');
  expect(field.willValidate).toBe(true);
  expect(field.reportValidity()).toBe(false);
  expect(field.checkValidity()).toBe(false);
  expect(field.validity.valueMissing).toBe(true);
  expect(field.validationMessage).toContain('intervalo');
  await field.updateComplete;
  expect(trigger.getAttribute('aria-describedby')).toBe('help error');
  field.formStateRestoreCallback(dateRangeFormValue(seed), 'restore');
  expect(field.value).toEqual(seed);
  await field.updateComplete;
  await click(field, '[aria-label="Intervalo siguiente"]');
  expect(field.value).toEqual(dates('2024-03-02', '2024-03-04'));
  await click(field, '[aria-label="Intervalo anterior"]');
  expect(field.value).toEqual(seed);
  field.formStateRestoreCallback('', 'autocomplete');
  expect(field.value).toBeNull();
  const fieldset = document.createElement('fieldset');
  fieldset.append(field);
  form.append(fieldset);
  fieldset.disabled = true;
  await field.updateComplete;
  expect(trigger.disabled).toBe(true);
  expect(new FormData(form).has('window')).toBe(false);
  fieldset.disabled = false;
  field.disabled = true;
  expect(field.hasAttribute('disabled')).toBe(true);
  field.removeAttribute('disabled');
  expect(field.disabled).toBe(false);
  field.state = config({readOnly: true, navigation: false});
  await field.updateComplete;
  expect(field.hasAttribute('readonly')).toBe(true);
  await click(field, '#trigger');
  expect(shadow(field).querySelector('dialog')).toBeNull();
});

test('updates an open draft when the host changes bounds or locale and accepts a desktop preset', async () => {
  const preset = {id: 'this-week', label: 'Esta semana', value: dates('2024-03-01', '2024-03-03')};
  const {field, trigger} = await mount({presets: [preset]});
  accept(field);
  expect(document.createElement('vyp-ha-date-range-field').name).toBe('');
  await click(field, '#trigger');
  const stale = button(field, '[data-date="2024-02-28"]');
  const stalePreset = button(field, '.preset');
  field.state = config({presets: [preset], min: '2024-03-05', today: null});
  stale.dispatchEvent(new Event('click'));
  stalePreset.dispatchEvent(new Event('click'));
  await field.updateComplete;
  expect(button(field, '.confirm').disabled).toBe(true);
  expect(shadow(field).activeElement?.getAttribute('data-date')).toBe('2024-03-05');
  expect(field.value).toEqual(seed);
  field.state = config({presets: [preset]});
  field.value = preset.value;
  await field.updateComplete;
  expect(button(field, '[data-date="2024-03-01"]').getAttribute('aria-pressed')).toBe('true');
  await click(field, '[aria-label="Hoy"]');
  expect(shadow(field).activeElement?.getAttribute('data-date')).toBe('2024-02-15');
  expect(button(field, '.preset').getAttribute('aria-pressed')).toBe('true');
  await click(field, '.preset');
  expect(shadow(field).activeElement).toBe(trigger);
  expect(field.value).toEqual(preset.value);
  field.state = config({today: null, required: true});
  await field.updateComplete;
  await click(field, '#trigger');
  await click(field, '.confirm');
  expect(shadow(field).querySelector('dialog')).toBeNull();
});

test('ignores a vetoed time intent and stale actions after disconnection or disable', async () => {
  const {field} = await mount({timePicker: true});
  const request = vi.fn();
  field.addEventListener('ha-date-range-request', request);
  await click(field, '#trigger');
  const time = shadow(field).querySelector('vyp-ha-time-field')!;
  const intent = new CustomEvent('ha-time-value-request', {detail: {value: '03:00', reason: 'input'}, bubbles: true, cancelable: true});
  intent.preventDefault();
  time.dispatchEvent(intent);
  await field.updateComplete;
  expect(time.value).toBeNull();
  const day = button(field, '[data-date="2024-02-28"]');
  const confirm = button(field, '.confirm');
  const next = button(field, '[aria-label="Intervalo siguiente"]');
  field.disabled = true;
  day.dispatchEvent(new Event('click'));
  confirm.dispatchEvent(new Event('click'));
  next.dispatchEvent(new Event('click'));
  await field.updateComplete;
  field.remove();
  expect(request).not.toHaveBeenCalled();
});
