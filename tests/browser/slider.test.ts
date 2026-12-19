import {afterEach, expect, test, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {registerTile} from '../../packages/core/src/components/dashboard.js';
import {tileState} from '../../packages/core/src/dashboard-contracts.js';
import {HaSlider, registerSlider} from '../../packages/core/src/components/slider.js';
import {sliderState} from '../../packages/core/src/slider-contracts.js';

const state = (overrides = {}) => sliderState({label: 'Brightness', ...overrides});
const input = (slider: HaSlider) => slider.shadowRoot!.querySelector('input')!;
const control = () => page.getByRole('slider', {name: 'Brightness'});
async function mount(overrides = {}, dir = 'ltr') {
  registerSlider();
  const form = document.createElement('form');
  form.dir = dir;
  const slider = document.createElement('vyp-ha-slider');
  slider.state = state(overrides);
  slider.name = 'brightness';
  form.append(slider);
  document.body.append(form);
  await slider.updateComplete;
  return {slider, form};
}
const accept = (slider: HaSlider) => slider.addEventListener('ha-slider-request', event => {
  if (!event.defaultPrevented) slider.value = event.detail.value;
});
const edit = (slider: HaSlider, value: number) => {
  input(slider).valueAsNumber = value;
  input(slider).dispatchEvent(new InputEvent('input', {bubbles: true, composed: true}));
};
afterEach(() => document.body.replaceChildren());

test('preserves pre-upgrade properties and exposes native semantics with no serialized state', async () => {
  const slider = document.createElement('vyp-ha-slider');
  slider.state = state({description: 'Adjust room brightness', valueText: '35 percent', withTooltip: false});
  slider.value = 35;
  document.body.append(slider);
  expect(customElements.get('vyp-ha-slider')).toBeUndefined();
  expect(registerSlider()).toBe(HaSlider);
  await slider.updateComplete;
  expect(input(slider).valueAsNumber).toBe(35);
  expect(input(slider).getAttribute('aria-valuetext')).toBe('35 percent');
  expect(input(slider).getAttribute('aria-describedby')).toBe('hint');
  expect(slider.name).toBe('');
  expect(slider.getAttribute('value')).toBeNull();
  expect(slider.shadowRoot?.querySelector('[part=tooltip]')).toBeNull();
  expect(() => registerSlider({get: () => HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
  expect(() => {slider.value = NaN;}).toThrow(/invalid_slider/u);
  expect(() => {slider.state = {...slider.state, step: 0};}).toThrow(/invalid_slider/u);
  expect(() => {slider.disabled = 'false' as unknown as boolean;}).toThrow(/invalid_slider/u);
  expect(slider.value).toBe(35);
});

test('real keyboard uses native Home, End, arrows and RTL direction', async () => {
  const {slider, form} = await mount({min: -1, max: 1.1, step: 0.5});
  const requests = vi.fn();
  slider.addEventListener('ha-slider-request', requests);
  accept(slider);
  slider.value = 0;
  slider.focus();
  expect(slider.shadowRoot!.activeElement).toBe(input(slider));
  await userEvent.keyboard('{ArrowRight}');
  expect(slider.value).toBe(0.5);
  form.dir = 'rtl';
  await userEvent.keyboard('{ArrowRight}');
  expect(slider.value).toBe(0);
  await userEvent.keyboard('{Home}');
  expect(slider.value).toBe(-1);
  await userEvent.keyboard('{End}');
  expect(slider.value).toBe(1);
  expect(new FormData(form).get('brightness')).toBe('1');
  expect(requests.mock.calls.map(([event]) => event.detail.value)).toEqual([0.5, 0, -1, 1]);
  await userEvent.keyboard('{End}');
  expect(requests).toHaveBeenCalledTimes(4);
  await userEvent.keyboard('{PageDown}');
  expect(slider.value).toBe(0.5);
  await userEvent.keyboard('{PageUp}');
  expect(slider.value).toBe(1);
  await userEvent.keyboard('{ArrowDown}');
  expect(slider.value).toBe(0.5);
  await userEvent.keyboard('{ArrowUp}');
  expect(slider.value).toBe(1);
  form.dir = 'ltr';
  await userEvent.keyboard('{ArrowLeft}');
  expect(slider.value).toBe(0.5);
  await userEvent.keyboard('{ArrowRight}');
  expect(slider.value).toBe(1);
  input(slider).addEventListener('keydown', event => event.preventDefault(), {capture: true, once: true});
  await userEvent.keyboard('{ArrowDown}');
  expect(slider.value).toBe(1);
  for (const modifiers of [{isComposing:true},{altKey:true},{metaKey:true},{ctrlKey:true}]) {
    input(slider).dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowDown', cancelable:true, ...modifiers}));
  }
  input(slider).dispatchEvent(new KeyboardEvent('keydown', {key:'Tab', cancelable:true}));
  expect(slider.value).toBe(1);
  slider.blur();
  expect(slider.shadowRoot!.activeElement).toBeNull();
});

test('maps pointer coordinates across the full track and preserves canceled requests', async () => {
  const {slider, form} = await mount({step: 25, size: 'm', withMarkers: true});
  const requests = vi.fn();
  slider.addEventListener('ha-slider-request', requests);
  const veto = (event: Event) => event.preventDefault();
  slider.addEventListener('ha-slider-request', veto);
  accept(slider);
  await control().click({position: {x: 50, y: 16}});
  expect(slider.value).toBe(0);
  expect(requests).toHaveBeenCalledTimes(1);
  slider.removeEventListener('ha-slider-request', veto);
  await control().click({position: {x: 50, y: 16}});
  expect(slider.value).toBe(25);
  await control().click({position: {x: 50, y: 16}});
  expect(requests).toHaveBeenCalledTimes(2);
  form.dir = 'rtl';
  await control().click({position: {x: 50, y: 16}});
  expect(slider.value).toBe(75);
  expect(requests).toHaveBeenCalledTimes(3);
  const root = slider.shadowRoot!;
  expect(root.querySelectorAll('[part=marker]')).toHaveLength(3);
  expect(root.querySelector('[part=thumb]')!.getBoundingClientRect().width).toBe(20);
  expect(root.querySelector('[part=track]')!.getBoundingClientRect().height).toBe(4);
});

test('external form, reset, disabled state and rejected edits retain the accepted value', async () => {
  const {slider, form} = await mount({min: 20, max: 50, step: 5});
  expect(slider.value).toBe(20);
  slider.defaultValue = 30;
  expect(slider.value).toBe(30);
  slider.value = 40;
  edit(slider, 45);
  expect(input(slider).valueAsNumber).toBe(40);
  const requests = vi.fn();
  slider.addEventListener('ha-slider-request', requests);
  accept(slider);
  form.reset();
  expect(slider.value).toBe(30);
  slider.formStateRestoreCallback('47.5', 'restore');
  expect(slider.value).toBe(50);
  slider.formStateRestoreCallback('33', 'autocomplete');
  expect(slider.value).toBe(35);
  expect(requests.mock.calls.map(([event]) => event.detail)).toEqual([
    {value: 30, reason: 'reset'}, {value: 50, reason: 'restore'}, {value: 35, reason: 'autocomplete'},
  ]);
  expect(() => slider.formStateRestoreCallback(new FormData(), 'restore')).toThrow(/invalid_slider/u);
  slider.disabled = true;
  input(slider).dispatchEvent(new PointerEvent('pointerdown', {pointerId: 17, isPrimary: true}));
  input(slider).dispatchEvent(new KeyboardEvent('keydown', {key:'Home', cancelable:true}));
  edit(slider, 50);
  expect(slider.value).toBe(35);
  expect(input(slider).disabled).toBe(true);
  expect(new FormData(form).has('brightness')).toBe(false);
  slider.removeAttribute('disabled');
  expect(slider.disabled).toBe(false);
  const fieldset = document.createElement('fieldset');
  fieldset.append(slider);
  form.append(fieldset);
  fieldset.disabled = true;
  expect(input(slider).disabled).toBe(true);
  fieldset.disabled = false;
  form.id = 'external-slider-form';
  document.body.append(slider);
  slider.setAttribute('form', form.id);
  const label = document.createElement('label');
  label.htmlFor = slider.id = 'labelled-slider';
  document.body.append(label);
  expect([...slider.labels]).toEqual([label]);
  expect(slider.form).toBe(form);
  expect(new FormData(form).get('brightness')).toBe('35');
});

test('lost capture and cancellation end a drag without committing another value', async () => {
  const {slider} = await mount();
  accept(slider);
  const native = input(slider);
  native.addEventListener('pointerdown', event => {
    native.releasePointerCapture(event.pointerId);
    native.dispatchEvent(new PointerEvent('pointercancel', {pointerId: event.pointerId}));
  }, {once: true});
  await control().click({position: {x: 80, y: 16}});
  expect(slider.value).toBe(40);
  expect(slider.shadowRoot?.querySelector('[data-dragging]')).toBeNull();
  await control().click({position: {x: 195, y: 16}});
  expect(slider.value).toBe(98);

  native.addEventListener('pointerdown', event => {
    vi.spyOn(native, 'getBoundingClientRect').mockReturnValue(new DOMRect());
    native.dispatchEvent(new PointerEvent('pointermove', {pointerId: event.pointerId, clientX: 333}));
    vi.restoreAllMocks();
    native.dispatchEvent(new PointerEvent('pointermove', {pointerId: event.pointerId, clientX: 9999}));
    native.dispatchEvent(new PointerEvent('pointercancel', {pointerId: event.pointerId}));
  }, {once: true});
  await control().click({position: {x: 180, y: 16}});
  expect(slider.value).toBe(100);
});

test('card slider announces an unknown value and previews keyboard changes until commit', async () => {
  const {slider, form} = await mount({appearance: 'control', min: 1, max: 9, step: 2, showHandle: true,
    valueKnown: false, unknownValueText: 'Desconocido', withMarkers: true});
  const requests = vi.fn(), commits = vi.fn();
  slider.addEventListener('ha-slider-request', requests);
  slider.addEventListener('ha-slider-commit', commits);
  const root = slider.shadowRoot!;
  expect(root.querySelector('[part=track]')!.getBoundingClientRect().height).toBe(40);
  expect(root.querySelector('[part=indicator]')).toBeNull();
  expect(root.querySelector('[part=marker]')).toBeNull();
  expect(root.querySelector('[part=thumb]')).toBeNull();
  expect(input(slider).getAttribute('aria-valuetext')).toBe('Desconocido');
  expect(new FormData(form).has('brightness')).toBe(false);

  slider.focus();
  await userEvent.keyboard('{ArrowRight>2}');
  expect(slider.value).toBe(1);
  expect(input(slider).valueAsNumber).toBe(5);
  expect(root.querySelector('[part=indicator]')!.hasAttribute('data-handle')).toBe(true);
  expect(input(slider).getAttribute('aria-valuetext')).toBe('5');
  expect(requests.mock.calls.map(([event]) => event.detail.value)).toEqual([3, 5]);
  expect(commits).not.toHaveBeenCalled();
  input(slider).dispatchEvent(new KeyboardEvent('keyup', {key: 'Shift'}));
  expect(commits).not.toHaveBeenCalled();
  slider.blur();
  await userEvent.keyboard('{/ArrowRight}');
  expect(commits).toHaveBeenCalledTimes(1);
  expect(commits.mock.calls[0][0]).toMatchObject({detail: {value: 5, reason: 'input'}, cancelable: false});
  expect(input(slider).valueAsNumber).toBe(1);
  expect(input(slider).getAttribute('aria-valuetext')).toBe('Desconocido');

  slider.state = state({appearance: 'control', valueKnown: false, min: 1, max: 9, step: 2});
  await slider.updateComplete;
  expect(input(slider).getAttribute('aria-valuetext')).toBe('Unknown');
  slider.addEventListener('ha-slider-commit', event => {
    slider.value = event.detail.value;
    slider.state = {...slider.state, valueKnown: true};
  });
  slider.focus();
  await userEvent.keyboard('{Home}');
  expect(commits).toHaveBeenCalledTimes(2);
  expect(commits.mock.calls[1][0].detail.value).toBe(1);
  expect(new FormData(form).get('brightness')).toBe('1');
  await userEvent.keyboard('{End}');
  expect(commits).toHaveBeenCalledTimes(3);
  expect(commits.mock.calls[2][0].detail.value).toBe(9);
  expect(new FormData(form).get('brightness')).toBe('9');

  slider.state = {...slider.state, locale: 'de-DE', unit: '%'};
  await slider.updateComplete;
  expect(input(slider).getAttribute('aria-valuetext')).toBe('9\u00a0%');
  slider.state = {...slider.state, locale: 'es', valueKnown: false};
  await slider.updateComplete;
  expect(input(slider).getAttribute('aria-valuetext')).toBe('Desconocido');
  slider.state = {...slider.state, appearance: 'form', valueKnown: true};
  await slider.updateComplete;
  expect(input(slider).getAttribute('aria-valuetext')).toBe('9%');
});

test('the card slider fits the feature slot in both directions', async () => {
  const {slider, form} = await mount({appearance: 'control'});
  registerTile();
  const tile = document.createElement('vyp-ha-tile');
  tile.state = tileState({id: 'living-room', label: 'Living room'});
  tile.style.inlineSize = '320px';
  tile.append(slider);
  form.append(tile);
  await Promise.all([tile.updateComplete, slider.updateComplete]);
  for (const dir of ['ltr', 'rtl']) {
    form.dir = dir;
    const hostRect = tile.getBoundingClientRect();
    const sliderRect = input(slider).getBoundingClientRect();
    expect(sliderRect.left - hostRect.left).toBe(13);
    expect(hostRect.right - sliderRect.right).toBe(13);
    expect(sliderRect.width).toBe(294);
  }
});

test('an inverted control mirrors the painted grip and pointer while retaining semantic keyboard and form values', async () => {
  const {slider, form} = await mount({appearance: 'control', inverted: true, showHandle: true, unit: '%'});
  slider.style.inlineSize = '200px';
  const commits = vi.fn();
  slider.addEventListener('ha-slider-commit', event => {commits(event.detail.value); slider.value = event.detail.value;});
  const track = slider.shadowRoot!.querySelector<HTMLElement>('[part=track]')!;
  const indicator = track.querySelector<HTMLElement>('[part=indicator]')!;
  const tooltip = slider.shadowRoot!.querySelector<HTMLElement>('[part=tooltip]')!;
  indicator.style.transition = 'none';
  for (const dir of ['ltr', 'rtl']) {
    form.dir = dir;
    for (const [value, shift] of [[0, 0], [25, 46.5], [100, 186]]) {
      slider.value = value;
      await slider.updateComplete;
      expect(indicator.getBoundingClientRect().left - track.getBoundingClientRect().left)
        .toBeCloseTo(dir === 'ltr' ? -shift : shift, 2);
      const tooltipBox = tooltip.getBoundingClientRect();
      expect(tooltipBox.left + tooltipBox.width / 2 - track.getBoundingClientRect().left)
        .toBeCloseTo(dir === 'ltr' ? Math.max(0, 179 - shift) : 7 + shift, 2);
      expect(new FormData(form).get('brightness')).toBe(String(value));
      expect(input(slider).getAttribute('aria-valuetext')).toBe(`${value}%`);
    }
    await control().click({position: {x: dir === 'ltr' ? 50 : 150, y: 20}});
    await userEvent.keyboard(dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
    await userEvent.keyboard('{Home}');
    await userEvent.keyboard('{End}');
  }
  expect(commits.mock.calls.flat()).toEqual([75, 76, 0, 100, 75, 76, 0, 100]);

  // A change in the control's coordinate system cancels an uncommitted proposal.
  input(slider).addEventListener('pointerdown', () => {slider.state = {...slider.state, inverted: false};}, {once: true});
  await control().click({position: {x: 150, y: 20}});
  expect(commits).toHaveBeenCalledTimes(8);
  expect(slider.value).toBe(100);
});

test('hue scrubber keeps a centered window and wraps relative pointer motion', async () => {
  const {slider, form} = await mount({appearance: 'scrubber', max: 360, unit: '°', withTooltip: false});
  slider.style.inlineSize = '162px';
  slider.style.setProperty('--control-slider-thickness', '42px');
  slider.style.setProperty('--control-slider-border-radius', '12px');
  slider.value = 28;
  const requests = vi.fn(), commits = vi.fn();
  slider.addEventListener('ha-slider-request', requests);
  slider.addEventListener('ha-slider-commit', commits);
  accept(slider);
  await slider.updateComplete;
  const root = slider.shadowRoot!;
  const track = root.querySelector<HTMLElement>('[part=track]')!;
  const color = root.querySelector<HTMLElement>('[part=scrubber-track]')!;
  const window = root.querySelector<HTMLElement>('[part=scrubber-window]')!;
  expect(track.getBoundingClientRect().height).toBe(42);
  expect(color.getBoundingClientRect().width).toBe(486);
  expect(color.getBoundingClientRect().left - track.getBoundingClientRect().left).toBeCloseTo(-93.6, 0);
  expect(window.getBoundingClientRect().width).toBeCloseTo(16.8, 1);
  expect(window.getBoundingClientRect().x + window.getBoundingClientRect().width / 2)
    .toBeCloseTo(track.getBoundingClientRect().x + 81, 1);
  expect(getComputedStyle(color).backgroundSize).toBe('33.3333% 100%');
  expect(root.querySelector('[part=indicator]')).toBeNull();
  expect(input(slider).getAttribute('aria-valuetext')).toBe('28°');
  expect(new FormData(form).get('brightness')).toBe('28');

  await control().click({position: {x: 81, y: 21}});
  expect(requests).not.toHaveBeenCalled();
  slider.value = 360;
  await control().click({position: {x: 81, y: 21}});
  expect(slider.value).toBe(360);
  expect(requests).not.toHaveBeenCalled();
  slider.value = 28;
  const drag = (distance: number) => input(slider).addEventListener('pointerdown', event => {
    input(slider).dispatchEvent(new PointerEvent('pointermove', {pointerId: event.pointerId, clientX: event.clientX + distance}));
    input(slider).dispatchEvent(new PointerEvent('pointerup', {pointerId: event.pointerId, clientX: event.clientX + distance}));
  }, {once: true});
  drag(18);
  await control().click({position: {x: 81, y: 21}});
  expect(slider.value).toBe(348);
  expect(commits.mock.calls.at(-1)?.[0].detail.value).toBe(348);
  form.dir = 'rtl';
  slider.value = 28;
  drag(18);
  await control().click({position: {x: 81, y: 21}});
  expect(slider.value).toBe(68);
  slider.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(slider.value).toBe(67);
  expect(new FormData(form).get('brightness')).toBe('67');
  slider.state = state({appearance: 'form'});
  await slider.updateComplete;
  expect(slider.hasAttribute('data-scrubber')).toBe(false);
  expect(root.querySelector('[part=scrubber-track]')).toBeNull();
});

test('color cursor follows the accepted value over a full-height gradient', async () => {
  const {slider, form} = await mount({appearance: 'cursor', unit: '%'});
  slider.style.inlineSize = '162px';
  slider.style.setProperty('--control-slider-thickness', '42px');
  slider.style.setProperty('--control-slider-background', 'linear-gradient(to right, white, red)');
  slider.value = 84;
  accept(slider);
  await slider.updateComplete;
  const root = slider.shadowRoot!;
  const track = root.querySelector<HTMLElement>('[part=track]')!;
  const cursor = root.querySelector<HTMLElement>('[part=cursor-thumb]')!;
  expect(track.getBoundingClientRect().height).toBe(42);
  expect(getComputedStyle(track, '::before').opacity).toBe('1');
  expect(cursor.getBoundingClientRect().width).toBe(10.5);
  expect(cursor.getBoundingClientRect().left - track.getBoundingClientRect().left).toBeCloseTo(127.26, 1);
  expect(input(slider).getAttribute('aria-valuetext')).toBe('84%');
  expect(new FormData(form).get('brightness')).toBe('84');
  await control().click({position: {x: 81, y: 21}});
  expect(slider.value).toBe(50);
  slider.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(slider.value).toBe(51);
  form.dir = 'rtl';
  slider.value = 84;
  await slider.updateComplete;
  expect(cursor.getBoundingClientRect().left - track.getBoundingClientRect().left).toBeCloseTo(24.24, 1);
  expect(getComputedStyle(track, '::before').transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  await control().click({position: {x: 20, y: 21}});
  expect(slider.value).toBe(88);
  slider.state = state({appearance: 'cursor', valueKnown: false});
  await slider.updateComplete;
  expect(root.querySelector('[part=cursor-thumb]')).toBeNull();
  slider.state = state({appearance: 'form'});
  await slider.updateComplete;
  expect(slider.hasAttribute('data-cursor')).toBe(false);
  expect(root.querySelector('[part=cursor-thumb]')).toBeNull();
});

test('commits completed pointer and native input, while veto and interrupted gestures preserve the model', async () => {
  const {slider} = await mount({appearance: 'control', step: 25});
  const commits = vi.fn();
  slider.addEventListener('ha-slider-commit', commits);
  slider.addEventListener('ha-slider-request', event => {
    if (event.detail.value === 25) event.preventDefault();
  });
  slider.style.inlineSize = '200px';
  await control().click({position: {x: 50, y: 20}});
  expect(commits).not.toHaveBeenCalled();
  await control().click({position: {x: 150, y: 20}});
  expect(commits).toHaveBeenCalledTimes(1);
  expect(commits.mock.calls[0][0].detail.value).toBe(75);
  expect(slider.value).toBe(0);

  input(slider).addEventListener('pointerdown', event => {
    input(slider).dispatchEvent(new FocusEvent('blur'));
    input(slider).dispatchEvent(new PointerEvent('pointercancel', {pointerId: event.pointerId}));
  }, {once: true});
  await control().click({position: {x: 150, y: 20}});
  expect(commits).toHaveBeenCalledTimes(1);

  edit(slider, 50);
  input(slider).dispatchEvent(new Event('change', {bubbles: true}));
  expect(commits).toHaveBeenCalledTimes(2);
  expect(commits.mock.calls[1][0].detail.value).toBe(50);
  edit(slider, 75);
  slider.state = {...slider.state, max: 150};
  input(slider).dispatchEvent(new Event('change'));
  edit(slider, 75);
  slider.disabled = true;
  slider.disabled = false;
  input(slider).dispatchEvent(new Event('change'));
  expect(commits).toHaveBeenCalledTimes(2);

  slider.addEventListener('ha-slider-request', event => {
    if (event.detail.value === 150) slider.disabled = true;
  });
  input(slider).addEventListener('pointerdown', event => {
    const {right} = input(slider).getBoundingClientRect();
    input(slider).dispatchEvent(new PointerEvent('pointerup', {pointerId: event.pointerId, clientX: right}));
  }, {once: true});
  await control().click({position: {x: 150, y: 20}});
  expect(slider.disabled).toBe(true);
  expect(commits).toHaveBeenCalledTimes(2);
});
