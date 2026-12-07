import {afterEach, expect, test, vi} from 'vitest';
import {observeFrameClipping, visibleFrameInlineRange} from '../../packages/core/src/components/frame-viewport.js';

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

test('projects a scrolled, same-origin clip through a slotted frame with borders and padding', () => {
  const host = document.createElement('div');
  const shadow = host.attachShadow({mode: 'open'});
  const clip = document.createElement('div');
  const passing = document.createElement('div');
  const slot = document.createElement('slot');
  const frame = document.createElement('iframe');
  clip.style.cssText = 'width:195px;overflow:auto;border:3px solid transparent';
  passing.style.display = 'contents';
  frame.style.cssText = 'display:block;width:400px;border:4px solid transparent;padding:6px';
  passing.append(slot);
  clip.append(passing);
  shadow.append(clip);
  host.append(frame);
  document.body.append(host);
  clip.scrollLeft = 112;
  const view = frame.contentWindow!;
  expect(frame.assignedSlot).toBe(slot);
  expect(visibleFrameInlineRange(view)).toEqual({left: 102, right: 297});

  const listener = vi.fn();
  const stop = new AbortController();
  const resize = new ResizeObserver(vi.fn());
  const observe = vi.spyOn(resize, 'observe');
  observeFrameClipping(view, listener, stop.signal, resize);
  expect(observe.mock.calls.slice(0, 2).map(([element]) => element)).toEqual([frame, clip]);
  clip.dispatchEvent(new Event('scroll'));
  window.dispatchEvent(new Event('resize'));
  window.visualViewport!.dispatchEvent(new Event('scroll'));
  expect(listener).toHaveBeenCalledTimes(3);
  stop.abort();
  resize.disconnect();
  clip.dispatchEvent(new Event('scroll'));
  expect(listener).toHaveBeenCalledTimes(3);
});

test('falls back to the local viewport when there is no measurable embedding frame', () => {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const view = frame.contentWindow!;
  const range = visibleFrameInlineRange(view);
  frame.style.display = 'none';
  expect(visibleFrameInlineRange(view)).toEqual(range);
  const local = {location: {}, innerWidth: 250} as Window;
  expect(visibleFrameInlineRange(local)).toEqual({left: 0, right: 250});
});

test('handles frame boundaries outside an HTML scroll container or without a parent window', () => {
  const clip = document.createElement('div');
  const frame = document.createElement('iframe');
  clip.style.cssText = 'width:195px;overflow:auto';
  frame.style.cssText = 'display:block;width:400px;border:0';
  clip.append(frame);
  document.body.append(clip);
  const listener = vi.fn();
  const stop = new AbortController();
  const resize = new ResizeObserver(vi.fn());
  observeFrameClipping(frame.contentWindow!, listener, stop.signal, resize);
  clip.dispatchEvent(new Event('scroll'));
  expect(listener).toHaveBeenCalledTimes(1);
  stop.abort();
  resize.disconnect();

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const foreign = document.createElementNS(svg.namespaceURI!, 'foreignObject');
  foreign.setAttribute('width', '405');
  foreign.setAttribute('height', '180');
  foreign.append(frame);
  svg.append(foreign);
  document.body.replaceChildren(svg);
  expect(visibleFrameInlineRange(frame.contentWindow!)).toEqual({left:0, right:400});

  const withoutWindow = document.implementation.createHTMLDocument().createElement('iframe');
  const disconnected = {location: {}, frameElement: withoutWindow} as unknown as Window;
  observeFrameClipping(disconnected, listener, new AbortController().signal, resize);
  expect(listener).toHaveBeenCalledTimes(1);
});
