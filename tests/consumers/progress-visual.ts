import assert from 'node:assert/strict';
import type {Page} from 'playwright';
import type {HaProgress} from '@vypdev/ha-ui/progress';
import {transientView, transientFrames, isolatedTransientState} from './transient-visual.ts';
import {exerciseInstalledTransient, qualifyPackedTransient} from './transients.ts';

type View = {id: string; value: number | null; phase?: number; loading?: boolean; rtl?: boolean; narrow?: boolean; custom?: boolean};
const views: readonly View[] = [
  {id: 'empty', value: 0},
  {id: 'partial', value: 37.5},
  {id: 'complete', value: 100},
  {id: 'custom-narrow', value: 62.5, custom: true, narrow: true},
  {id: 'partial-rtl', value: 62.5, rtl: true},
  {id: 'indeterminate', value: null, phase: 920},
  {id: 'indeterminate-rtl', value: null, phase: 1250, rtl: true},
  {id: 'loading', value: 62.5, phase: 1200, loading: true},
];

async function arrange(page: Page, reference: boolean, view: View) {
  // Animate in normal mode. Seek both original CSS animations to the same fixed
  // local time so the comparison does not depend on which browser launched first.
  if (view.phase !== undefined) await page.emulateMedia({reducedMotion: 'no-preference'});
  await transientView(page, view);
  return page.evaluate(async ({reference, view}) => {
    const fixture = document.getElementById('fixture')!;
    fixture.style.display = 'block';
    const host = document.createElement(reference ? 'ha-progress-bar' : 'vyp-ha-progress');
    const label = 'Application progress';
    if (view.phase !== undefined) document.documentElement.dataset.vypHaMotion = 'system';
    if (view.custom) {
      host.style.setProperty('--ha-progress-bar-track-height', '8px');
      host.style.setProperty('--ha-progress-bar-border-radius', '4px');
      host.style.setProperty('--ha-progress-bar-indicator-color', '#176b48');
      host.style.setProperty('--ha-progress-bar-track-color', '#d8e8df');
    }
    const value = view.value ?? 0;
    if (reference) {
      Object.assign(host, {label, value, indeterminate: view.value === null, loading: view.loading === true});
    } else {
      (host as HaProgress).state = {label, value: view.value, max: 100, valueText: '', loading: view.loading === true};
    }
    fixture.replaceChildren(host);
    await (host as HaProgress).updateComplete;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const track = host.shadowRoot!.querySelector<HTMLElement>('.progress-bar')!;
    const indicator = host.shadowRoot!.querySelector<HTMLElement>('.indicator')!;
    const animations = track.getAnimations({subtree: true});
    if (view.phase !== undefined) {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = view.phase;
      }
    }
    const box = (element: HTMLElement) => {
      const {x, y, width, height} = element.getBoundingClientRect();
      return {x, y, width, height};
    };
    return {
      track: box(track), indicator: box(indicator), radius: getComputedStyle(track).borderRadius,
      fill: getComputedStyle(indicator).backgroundColor, background: getComputedStyle(track).backgroundColor,
      animations: animations.map(animation => Number(animation.currentTime)),
      viewport: innerWidth, scroll: document.documentElement.scrollWidth,
    };
  }, {reference, view});
}

async function visual(original: Page, candidate: Page, output: string, engine: string, theme: string) {
  const receipts = [];
  for (const view of views) {
    receipts.push(await isolatedTransientState(original, candidate, async (reference, installed) => {
      const expected = await arrange(reference, true, view);
      const actual = await arrange(installed, false, view);
      const frames = await transientFrames(reference, installed, output, 'progress', engine, theme, view.id, {expected, actual});
      assert.deepEqual(actual, expected);
      assert.equal(actual.scroll, actual.viewport);
      assert.deepEqual(actual.animations, view.phase === undefined ? [] : [view.phase]);
      return {engine, theme, state: view.id, expected, actual, ...frames};
    }));
  }
  return receipts;
}

async function behavior(page: Page) {
  await arrange(page, false, {id: 'reduced', value: null});
  const bar = page.getByRole('progressbar', {name: 'Application progress'});
  assert.equal(await bar.getAttribute('aria-valuenow'), null);
  const reduced = await bar.evaluate(track => {
    const fill = track.querySelector<HTMLElement>('.indicator')!;
    const style = getComputedStyle(fill);
    return {fullStaticStripe: fill.offsetWidth === (track as HTMLElement).offsetWidth && style.backgroundImage.includes('repeating-linear-gradient'), animation: style.animationName};
  });
  assert.deepEqual(reduced, {fullStaticStripe: true, animation: 'none'});
  await bar.evaluate(async track => {
    const host = (track.getRootNode() as ShadowRoot).host as HaProgress;
    host.state = {...host.state!, value: 6, max: 8, valueText: 'Six of eight'};
    await host.updateComplete;
  });
  assert.equal(await bar.getAttribute('aria-valuenow'), '6');
  assert.equal(await bar.getAttribute('aria-valuemax'), '8');
  assert.equal(await bar.getAttribute('aria-valuetext'), 'Six of eight');
  return {staticReduced: true, unknownValueAbsent: true, realMaximumAndValue: true};
}

export function qualifyPackedProgress(root: string) {
  return qualifyPackedTransient(root, 'progress', (root, consumer, browser, origin) =>
    exerciseInstalledTransient(root, consumer, browser, origin, 'progress', visual, behavior));
}
