import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  mountAppearance, observeDocumentAppearance, publishFrameAppearance, receiveFrameAppearance, type AppearanceContext,
} from '../../packages/core/src/appearance.js';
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

  it('publishes the latest valid snapshot only to the configured frame', () => {
    const origin = window.location.origin;
    const detachedDocument = document.implementation.createHTMLDocument();
    const frame = document.createElement('iframe');
    expect(() => publishFrameAppearance(frame, '*')).toThrow('invalid_appearance');
    expect(() => publishFrameAppearance(frame, origin + '/')).toThrow('invalid_appearance');
    expect(() => publishFrameAppearance(detachedDocument.createElement('iframe'), origin)).toThrow('invalid_appearance');
    const publisher = publishFrameAppearance(frame, origin);
    // The host can publish before the iframe has a browsing context or listener.
    publisher.publish({...base, revision: 1});
    document.body.append(frame);
    const target = frame.contentWindow!;
    const send = vi.spyOn(target, 'postMessage').mockImplementation(() => {});
    const ready = (messageOrigin = origin, source: Window = target, data: unknown = {type: 'ha-ui:appearance-ready'}) => {
      window.dispatchEvent(new MessageEvent('message', {origin: messageOrigin, source, data}));
    };
    ready('https://another.example');
    ready(origin, window);
    ready(origin, target, null);
    expect(send).not.toHaveBeenCalled();
    ready();
    expect(send).toHaveBeenLastCalledWith({type: 'ha-ui:appearance', snapshot: expect.objectContaining({revision: 1})}, origin);
    expect(() => publisher.publish({...base, revision: 1})).toThrow('stale_appearance');
    expect(publisher.publish({...base, revision: 2}).revision).toBe(2);
    expect(send).toHaveBeenLastCalledWith({type: 'ha-ui:appearance', snapshot: expect.objectContaining({revision: 2})}, origin);
    const emptyPublisher = publishFrameAppearance(frame, origin);
    ready();
    expect(send).toHaveBeenCalledTimes(3);
    emptyPublisher.dispose();
    publisher.dispose();
    ready();
    expect(send).toHaveBeenCalledTimes(3);
    expect(() => publisher.publish({...base, revision: 3})).toThrow('invalid_appearance');
  });

  it('binds the receiver to the configured parent and preserves the last accepted revision', () => {
    const origin = 'https://parent.example';
    expect(() => receiveFrameAppearance(window.top!, origin, vi.fn())).toThrow('invalid_appearance');
    const parent = {postMessage: vi.fn()};
    const target = {parent, addEventListener: vi.fn(), removeEventListener: vi.fn()};
    const accept = vi.fn(), onError = vi.fn();
    const stop = receiveFrameAppearance(target as unknown as Window, origin, accept, onError);
    const receive = target.addEventListener.mock.calls[0][1] as EventListener;
    expect(parent.postMessage).toHaveBeenCalledWith({type: 'ha-ui:appearance-ready'}, origin);
    const message = (snapshot: unknown, source = parent, host = origin, type = 'ha-ui:appearance') =>
      receive({origin: host, source, data: {type, snapshot}} as unknown as Event);
    message(base, {postMessage: vi.fn()});
    message(base, parent, 'https://sibling.example');
    message(base, parent, origin, 'another-topic');
    receive({origin, source: parent, data: null} as unknown as Event);
    expect(accept).not.toHaveBeenCalled();
    message({...base, revision: 2});
    message({...base, revision: 2});
    message({...base, revision: 2, locale: 'es'});
    message({...base, revision: 1});
    message({...base, revision: 3, version: 2});
    expect(accept).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls).toEqual([['stale_appearance'], ['stale_appearance'], ['unsupported_appearance_version']]);
    accept.mockImplementationOnce(() => {throw new Error('application failure');});
    expect(() => message({...base, revision: 3})).toThrow('application failure');
    message({...base, revision: 3});
    expect(accept).toHaveBeenLastCalledWith(expect.objectContaining({revision: 3}));
    stop();
    expect(target.removeEventListener).toHaveBeenCalledWith('message', receive);
    receiveFrameAppearance(target as unknown as Window, origin, accept)();
    const withoutError = target.addEventListener.mock.calls.at(-1)![1] as EventListener;
    expect(() => withoutError({origin, source: parent, data: {type: 'ha-ui:appearance'}} as unknown as Event)).not.toThrow();
  });

  it('observes only document appearance and coalesces identical snapshots', async () => {
    expect(() => observeDocumentAppearance(document.implementation.createHTMLDocument(), vi.fn())).toThrow('invalid_appearance');
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const host = frame.contentDocument!;
    const root = host.documentElement;
    const media = [new EventTarget(), new EventTarget()].map(target => Object.assign(target, {matches: false}));
    vi.spyOn(host.defaultView!, 'matchMedia').mockImplementation(query => media[query.includes('dark') ? 0 : 1] as unknown as MediaQueryList);
    // The Ingress editor remained interactive while Safari withheld animation frames.
    vi.spyOn(host.defaultView!, 'requestAnimationFrame').mockReturnValue(1);
    const announce = vi.fn();
    root.lang = 'en-US';
    root.style.setProperty('--primary-text-color', '#abc');
    root.style.setProperty('--error-color', 'rgba(0, 0, 0, .3)');
    root.style.setProperty('--ha-font-size-scale', '1.2');
    const stop = observeDocumentAppearance(host, announce);
    expect(announce).toHaveBeenLastCalledWith(expect.objectContaining({revision: 1, theme: 'light', locale: 'en-US',
      direction: 'ltr', motion: 'system', fontScale: 1.2, palette: {text: '#aabbcc'}}));

    const meta = host.createElement('meta');
    meta.name = 'color-scheme';
    meta.content = 'dark';
    host.head.append(meta);
    root.lang = 'es';
    root.dir = 'rtl';
    root.style.direction = 'ltr';
    media[1].matches = true;
    media[1].dispatchEvent(new Event('change'));
    await expect.poll(() => announce.mock.calls.length).toBe(2);
    expect(announce).toHaveBeenLastCalledWith(expect.objectContaining({revision: 2, theme: 'dark', locale: 'es', direction: 'rtl', motion: 'reduced'}));

    const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    root.lang = 'invalid_locale';
    root.className = 'unrelated';
    await nextFrame();
    expect(announce).toHaveBeenCalledTimes(2);
    meta.remove();
    root.lang = 'x'.repeat(49);
    root.style.setProperty('--ha-font-size-scale', '3');
    root.style.removeProperty('--primary-text-color');
    media[0].matches = true;
    media[0].dispatchEvent(new Event('change'));
    await expect.poll(() => announce.mock.calls.length).toBe(3);
    expect(announce).toHaveBeenLastCalledWith(expect.objectContaining({revision: 3, theme: 'dark', locale: 'es', fontScale: undefined, palette: {}}));
    root.dataset.vypHaTheme = 'light';
    root.dataset.vypHaMotion = 'reduced';
    root.dir = 'ltr';
    media[1].matches = false;
    await expect.poll(() => announce.mock.calls.length).toBe(4);
    expect(announce).toHaveBeenLastCalledWith(expect.objectContaining({revision: 4, theme: 'light', direction: 'ltr', motion: 'reduced'}));
    root.removeAttribute('dir');
    root.style.direction = 'rtl';
    await expect.poll(() => announce.mock.calls.length).toBe(5);
    expect(announce).toHaveBeenLastCalledWith(expect.objectContaining({revision: 5, direction: 'rtl'}));
    root.lang = 'fr';
    await Promise.resolve();
    stop();
    await nextFrame();
    expect(announce).toHaveBeenCalledTimes(5);
  });

  it('resolves explicit, computed and metadata color schemes against the host preference', async () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const host = frame.contentDocument!;
    const preference = Object.assign(new EventTarget(), {matches: false});
    vi.spyOn(host.defaultView!, 'matchMedia').mockImplementation(query => (query.includes('dark') ? preference :
      Object.assign(new EventTarget(), {matches: false})) as unknown as MediaQueryList);
    const meta = host.createElement('meta');
    meta.name = 'Color-Scheme';
    meta.content = 'only light';
    const sheet = host.createElement('style');
    const rules = host.createTextNode(':root { color-scheme: only dark; }');
    sheet.append(rules);
    host.head.append(meta, sheet);
    const root = host.documentElement;
    const announce = vi.fn();
    const stop = observeDocumentAppearance(host, announce);
    const currentTheme = () => announce.mock.lastCall?.[0].theme;
    try {
      expect(currentTheme()).toBe('dark');
      root.dataset.vypHaTheme = 'light';
      await expect.poll(currentTheme).toBe('light');
      root.dataset.vypHaTheme = 'system';
      preference.matches = true;
      preference.dispatchEvent(new Event('change'));
      await expect.poll(currentTheme).toBe('dark');
      preference.matches = false;
      preference.dispatchEvent(new Event('change'));
      await expect.poll(currentTheme).toBe('light');
      delete root.dataset.vypHaTheme;
      await expect.poll(currentTheme).toBe('dark');

      rules.data = ':root { color-scheme: dark light; }';
      await expect.poll(currentTheme).toBe('light');
      preference.matches = true;
      preference.dispatchEvent(new Event('change'));
      await expect.poll(currentTheme).toBe('dark');

      sheet.media = 'not all';
      await expect.poll(currentTheme).toBe('light');
      meta.content = 'light dark';
      await expect.poll(currentTheme).toBe('dark');

      const link = host.createElement('link');
      const stylesheetUrl = URL.createObjectURL(new Blob([':root { color-scheme: only light; }'], {type: 'text/css'}));
      try {
        // Capture runs for other resource events in the head as well.
        meta.dispatchEvent(new Event('load'));
        host.head.append(link);
        link.dispatchEvent(new Event('load'));
        link.rel = 'stylesheet';
        link.href = stylesheetUrl;
        await expect.poll(currentTheme).toBe('light');
        root.dataset.vypHaTheme = 'dark';
        await expect.poll(currentTheme).toBe('dark');
      } finally {
        URL.revokeObjectURL(stylesheetUrl);
      }
    } finally {
      stop();
    }
  });
});
