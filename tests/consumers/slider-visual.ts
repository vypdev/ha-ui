import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaSlider} from '@vypdev/ha-ui/slider';
import type {SliderState} from '@vypdev/ha-ui/slider-contracts';
import {transientView, transientFrames, isolatedTransientState} from './transient-visual.ts';
import {exerciseInstalledTransient, qualifyPackedTransient} from './transients.ts';

type View = {id: string; value: number; disabled?: boolean; rtl?: boolean; narrow?: boolean;
  size?: 's' | 'm'; markers?: boolean; custom?: boolean; focus?: boolean};
const views: readonly View[] = [
  {id: 'minimum', value: 0},
  {id: 'partial', value: 35},
  {id: 'maximum', value: 100},
  {id: 'disabled', value: 65, disabled: true},
  {id: 'medium', value: 45, size: 'm'},
  {id: 'marked', value: 50, markers: true},
  {id: 'rtl', value: 65, rtl: true},
  {id: 'custom-narrow', value: 50, custom: true, narrow: true, size: 'm'},
  {id: 'keyboard-focus', value: 50, focus: true},
];

async function arrange(page: Page, reference: boolean, view: View) {
  await transientView(page, view);
  const state: SliderState = {label: 'Brightness', description: '', valueText: '', min: 0, max: 100,
    step: view.markers ? 25 : 5, size: view.size ?? 's', withMarkers: view.markers ?? false, withTooltip: false};
  await page.evaluate(async ({reference, view, state}) => {
    const host = document.createElement(reference ? 'ha-slider' : 'vyp-ha-slider') as HaSlider;
    if (reference) {
      Object.assign(host, {accessibleLabel: state.label, size: state.size, step: state.step, withMarkers: state.withMarkers, withTooltip: false});
    } else {
      host.state = state;
    }
    host.value = view.value;
    host.disabled = view.disabled ?? false;
    if (view.custom) {
      host.style.width = '128px';
      host.style.setProperty('--ha-slider-track-size', '6px');
      host.style.setProperty('--ha-slider-track-color', '#a8bbac');
      host.style.setProperty('--ha-slider-indicator-color', '#176b48');
      host.style.setProperty('--ha-slider-thumb-color', '#0b4a31');
    }
    document.getElementById('fixture')!.replaceChildren(host);
    await host.updateComplete;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, {reference, view, state});
  if (view.focus) {
    await page.locator('#before').focus();
    await page.keyboard.press(process.platform === 'darwin' && page.context().browser()!.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab');
    assert.equal(await page.getByRole('slider', {name: state.label}).evaluate(element => element.matches(':focus-visible')), true);
  }
  return page.evaluate(reference => {
    const host = document.querySelector(reference ? 'ha-slider' : 'vyp-ha-slider')!;
    const track = host.shadowRoot!.querySelector('[part=track]')!;
    const thumb = host.shadowRoot!.querySelector('[part=thumb]')!;
    const indicator = host.shadowRoot!.querySelector('[part=indicator]')!;
    const box = (element: Element) => {
      const {x, y, width, height} = element.getBoundingClientRect();
      return {x, y, width, height};
    };
    const theme = getComputedStyle(track);
    const markers = [...host.shadowRoot!.querySelectorAll('[part=marker]')].filter(mark => getComputedStyle(mark).display !== 'none');
    return {
      track: box(track), thumb: box(thumb), indicator: box(indicator), markers: markers.map(box),
      trackColor: theme.backgroundColor, trackOpacity: theme.opacity, thumbColor: getComputedStyle(thumb).backgroundColor,
      fill: getComputedStyle(indicator).backgroundColor, viewport: innerWidth, scroll: document.documentElement.scrollWidth,
    };
  }, reference);
}

async function visual(original: Page, candidate: Page, output: string, engine: string, theme: string) {
  const receipts = [];
  for (const view of views) {
    receipts.push(await isolatedTransientState(original, candidate, async (reference, installed) => {
      const expected = await arrange(reference, true, view);
      const actual = await arrange(installed, false, view);
      const frames = await transientFrames(reference, installed, output, 'slider', engine, theme, view.id, {expected, actual});
      assert.deepEqual(actual, expected);
      assert.equal(actual.scroll, actual.viewport);
      return {engine, theme, state: view.id, expected, actual, ...frames};
    }));
  }
  return receipts;
}

async function behavior(page: Page, engine: string) {
  await arrange(page, false, {id: 'interactions', value: 35});
  await page.evaluate(() => {
    const host = document.querySelector('vyp-ha-slider')!;
    const form = document.createElement('form');
    document.getElementById('fixture')!.append(form);
    form.append(host);
    host.name = 'brightness';
    host.defaultValue = 15;
    host.dataset.requests = '0';
    host.addEventListener('ha-slider-request', event => {
      host.dataset.requests = String(Number(host.dataset.requests) + 1);
      if (event.detail.value === 25) event.preventDefault();
      if (!event.defaultPrevented) host.value = event.detail.value;
    });
  });
  const slider = page.getByRole('slider', {name: 'Brightness'});
  const host = page.locator('vyp-ha-slider');
  await slider.click({position: {x: 50, y: 16}});
  assert.equal(await slider.inputValue(), '35');
  assert.equal(await host.getAttribute('data-requests'), '1');
  const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + 80, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 16, {steps: 2});
  await page.mouse.up();
  assert.equal(await slider.inputValue(), '80');
  assert.equal(await host.locator('[part=control]').getAttribute('data-dragging'), null);
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '0');
  await slider.press('End');
  assert.equal(await slider.inputValue(), '100');
  await host.evaluate(element => element.setAttribute('dir', 'rtl'));
  await slider.press('ArrowRight');
  assert.equal(await slider.inputValue(), '95');
  assert.deepEqual(await host.evaluate(element => [...new FormData((element as HaSlider).form!)]), [['brightness', '95']]);
  await host.evaluate(element => (element as HaSlider).form!.reset());
  assert.equal(await slider.inputValue(), '15');
  let browserTouch = false;
  if (engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: box.x + 100, y: box.y + 16}]});
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: box.x + 110, y: box.y + 16}]});
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
      assert.equal(await slider.inputValue(), '45');
      assert.equal(await host.locator('[part=control]').getAttribute('data-dragging'), null);
      browserTouch = true;
    } finally {await cdp.detach();}
  }
  await host.evaluate(element => {(element as HaSlider).disabled = true;});
  assert.equal(await slider.isDisabled(), true);
  assert.deepEqual(await host.evaluate(element => [...new FormData((element as HaSlider).form!)]), []);
  return {controlledVeto: true, pointerDrag: true, homeEnd: true, rtl: true, reset: true, disabled: true, browserTouch};
}

export function qualifyPackedSlider(root: string) {
  return qualifyPackedTransient(root, 'slider', (root, consumer, browser, origin) =>
    exerciseInstalledTransient(root, consumer, browser, origin, 'slider', visual, behavior));
}
