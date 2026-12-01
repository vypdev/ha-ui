import {afterEach, describe, expect, it} from 'vitest';
import {mountAppearance, type AppearanceContext} from '../../packages/core/src/appearance.js';
import '../../packages/core/styles/theme.css';

const base = {version: 1, revision: 0, locale: 'en-US'};
afterEach(() => document.body.replaceChildren());

describe('application appearance', () => {
  it('isolates same-document, standalone and iframe palettes through updates and disposal', () => {
    const parent = document.createElement('main');
    const first = document.createElement('section');
    const second = document.createElement('section');
    const frame = document.createElement('iframe');
    parent.style.setProperty('--primary-text-color', '#789abc');
    first.lang = 'fr';
    first.style.setProperty('--divider-color', '#112233', 'important');
    first.style.setProperty('--ha-font-size-scale', '1.1');
    parent.append(first, second, frame);
    document.body.append(parent);
    const embedded = mountAppearance(first, 'embedded', base);
    const standalone = mountAppearance(second, 'standalone', {...base, theme: 'light'});
    const frameRoot = frame.contentDocument!.body;
    const ingress = mountAppearance(frameRoot, 'ingress', {...base, theme: 'dark'});
    expect(getComputedStyle(first).getPropertyValue('--primary-text-color').trim()).toBe('#789abc');
    expect(second.dataset.vypHaContext).toBe('standalone');
    expect(frameRoot.dataset.vypHaTheme).toBe('dark');

    const current = embedded.update({...base, revision: 7, locale: 'ar', direction: 'rtl', theme: 'dark',
      fontScale: 1.25, profile: 'accessible', motion: 'reduced', palette: {primary: '#0a6b80', divider: '#042010'}});
    expect(embedded.current).toBe(current);
    expect(first.dir).toBe('rtl');
    expect(first.lang).toBe('ar');
    expect(first.dataset.vypHaProfile).toBe('accessible');
    expect(getComputedStyle(first).getPropertyValue('--vyp-ha-motion-duration').trim()).toBe('0ms');
    expect(first.style.getPropertyValue('--scale-direction')).toBe('-1');
    expect(first.style.getPropertyValue('--vyp-ha-primary')).toBe('#0a6b80');
    expect(first.style.getPropertyValue('--ha-font-size-scale')).toBe('1.25');
    expect(second.lang).toBe('en-US');
    expect(frameRoot.getAttribute('dir')).toBe('ltr');

    for (const bad of [base, {...base, version: 2, revision: 8}, {...base, revision: 8, locale: 'bad_locale'}]) {
      expect(() => embedded.update(bad)).toThrow();
      expect(embedded.current).toBe(current);
      expect(first.lang).toBe('ar');
    }
    expect(() => embedded.update({...base, revision: 7})).toThrow('stale_appearance');
    embedded.update({...base, revision: 8});
    expect(first.style.getPropertyValue('--vyp-ha-primary')).toBe('');
    expect(first.style.getPropertyValue('--divider-color')).toBe('#112233');
    expect(first.style.getPropertyPriority('--divider-color')).toBe('important');
    expect(first.style.getPropertyValue('--ha-font-size-scale')).toBe('1.1');

    embedded.dispose();
    embedded.dispose();
    expect(first.lang).toBe('fr');
    expect(first.getAttribute('data-vyp-ha-context')).toBeNull();
    expect(first.style.getPropertyValue('--direction')).toBe('');
    expect(() => embedded.update({...base, revision: 9})).toThrow('invalid_appearance');
    standalone.dispose();
    frame.remove();
    ingress.dispose();
    expect(frameRoot.dataset.vypHaTheme).toBeUndefined();
  });

  it('validates the whole initial snapshot before changing the root', () => {
    const root = document.createElement('div');
    expect(() => mountAppearance(root, 'popup' as AppearanceContext, base)).toThrow('invalid_appearance');
    expect(() => mountAppearance(root, 'embedded', {...base, direction: 'auto'})).toThrow('invalid_appearance');
    expect(root.getAttributeNames()).toEqual([]);
  });
});
