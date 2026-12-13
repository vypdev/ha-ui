import {afterEach, expect, test, vi} from 'vitest';
import {page} from 'vitest/browser';
import {HaToast, registerToast} from '../../packages/core/src/components/toast.js';
import {toastState} from '../../packages/core/src/toast-contracts.js';

const state = (overrides = {}) => toastState({message:'Settings saved', ...overrides});
const panel = (toast: HaToast) => toast.shadowRoot!.querySelector<HTMLElement>('[part=toast]')!;
const announce = (toast: HaToast, role: 'status' | 'alert') => toast.shadowRoot!.querySelector('[role=' + role + ']')!;
async function mount(overrides = {}) {
  registerToast();
  const toast = document.createElement('vyp-ha-toast');
  toast.state = state(overrides);
  document.body.append(toast);
  await toast.updateComplete;
  return toast;
}
afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

test('preserves pre-upgrade state and keeps literal text in a stable live region', async () => {
  const toast = document.createElement('vyp-ha-toast');
  toast.state = state({message:'<b>Settings saved</b>', placement:'inline'});
  document.body.append(toast);
  expect(customElements.get('vyp-ha-toast')).toBeUndefined();
  expect(registerToast()).toBe(HaToast);
  await toast.updateComplete;
  const status = announce(toast, 'status');
  expect(status.getAttribute('aria-atomic')).toBe('true');
  expect(status.textContent).toBe('');
  expect(panel(toast).hidden).toBe(true);
  toast.state = {...toast.state!, open:true, announceText:'Application saved'};
  await toast.updateComplete;
  expect(announce(toast, 'status')).toBe(status);
  expect(status.textContent).toBe('Application saved');
  expect(announce(toast, 'alert').textContent).toBe('');
  expect(panel(toast).textContent).toContain('<b>Settings saved</b>');
  expect(panel(toast).querySelector('b')).toBeNull();
  expect(() => registerToast({get:()=>HTMLElement} as unknown as CustomElementRegistry)).toThrow(/conflict/u);
  const previous = toast.state;
  expect(() => {toast.state = {...toast.state!, tone:'alert', timeoutMs:200};}).toThrow(/invalid_toast/u);
  expect(toast.state).toBe(previous);
});

test('viewport toast uses a nonmodal top layer, keeps focus and accepts explicit dismissal', async () => {
  const opener = document.createElement('button');
  opener.textContent = 'Save changes';
  document.body.append(opener);
  opener.focus();
  const toast = await mount({open:true, dismissLabel:'Dismiss notification', bottomOffset:12});
  expect(panel(toast).matches(':popover-open')).toBe(true);
  expect(document.activeElement).toBe(opener);
  const requests = vi.fn();
  toast.addEventListener('ha-toast-request', event => {
    requests(event.detail);
    if (!event.defaultPrevented) toast.state = {...toast.state!, open:false};
  });
  toast.hidden = true;
  await toast.updateComplete;
  expect(panel(toast).matches(':popover-open')).toBe(false);
  expect(announce(toast, 'status').textContent).toBe('');
  toast.hidden = false;
  await toast.updateComplete;
  await page.getByRole('button',{name:'Dismiss notification'}).click();
  await toast.updateComplete;
  expect(requests).toHaveBeenCalledExactlyOnceWith({reason:'dismiss'});
  expect(panel(toast).hidden).toBe(true);
  expect(panel(toast).matches(':popover-open')).toBe(false);
});

test('mounts empty live regions before a message is supplied',async()=>{
  registerToast();
  const toast=document.createElement('vyp-ha-toast');
  document.body.append(toast);
  await toast.updateComplete;
  expect(toast.state).toBeUndefined();
  expect(panel(toast)).toBeNull();
  expect(announce(toast,'status').textContent).toBe('');
  expect(announce(toast,'alert').textContent).toBe('');
});

test('renders supporting text and announces it once unless the app supplies a spoken message', async () => {
  const toast = await mount({open:true, placement:'inline', supportingText:'<b>Six items</b>'});
  toast.style.setProperty('--ha-color-neutral-70', 'rgb(169, 178, 186)');
  const message = panel(toast).querySelector<HTMLElement>('[part=message]')!;
  const supporting = panel(toast).querySelector<HTMLElement>('[part=supporting-text]')!;
  expect(supporting.textContent).toBe('<b>Six items</b>');
  expect(supporting.querySelector('b')).toBeNull();
  expect(supporting.getBoundingClientRect().top).toBeGreaterThanOrEqual(message.getBoundingClientRect().bottom);
  expect(getComputedStyle(message).fontWeight).toBe('500');
  expect(getComputedStyle(supporting).color).toBe('rgb(169, 178, 186)');
  expect(announce(toast, 'status').textContent).toBe('Settings saved <b>Six items</b>');
  toast.state = {...toast.state!, tone:'alert', announceText:'Six settings saved'};
  await toast.updateComplete;
  expect(announce(toast, 'alert').textContent).toBe('Six settings saved');
  expect(announce(toast, 'status').textContent).toBe('');
  toast.state = {...toast.state!, supportingText:''};
  await toast.updateComplete;
  expect(panel(toast).querySelector('[part=supporting-text]')).toBeNull();
  expect(getComputedStyle(panel(toast).querySelector('[part=message]')!).fontWeight).toBe('400');
});

test('uses the compact corner role for inline toasts at either viewport breakpoint', async () => {
  const previous = [innerWidth, innerHeight] as const;
  const toast = await mount({open:true, placement:'inline', supportingText:'Six items were updated'});
  const stack = document.createElement('section');
  stack.style.width = '256px';
  toast.before(stack);
  stack.append(toast);
  await toast.updateComplete;

  try {
    for (const [width, height] of [[450, 700], [960, 500]]) {
      await page.viewport(width, height);
      expect(getComputedStyle(panel(toast)).borderRadius).toBe('0px');
      expect(panel(toast).getBoundingClientRect().width).toBe(256);
    }

    await page.viewport(451, 501);
    expect(getComputedStyle(panel(toast)).borderRadius).toBe('4px');

    stack.style.setProperty('--ha-border-radius-square','2px');
    await page.viewport(450, 700);
    expect(getComputedStyle(panel(toast)).borderRadius).toBe('2px');
  } finally {await page.viewport(...previous);}
});

test('keeps notification regions inside an embedded root when its direction changes', async () => {
  const toast = await mount({open:true, placement:'inline'});
  const root = document.createElement('section');
  root.style.cssText = 'position:relative;inline-size:350px';
  document.body.append(root);
  root.append(toast);
  await toast.updateComplete;
  const bounds = root.getBoundingClientRect();
  const status = announce(toast, 'status');
  const alert = announce(toast, 'alert');

  for (const dir of ['ltr', 'rtl']) {
    root.dir = dir;
    for (const region of [status, alert]) {
      const {left, right} = region.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(bounds.left);
      expect(right).toBeLessThanOrEqual(bounds.right);
    }
    expect(root.scrollWidth).toBe(root.clientWidth);
    expect(announce(toast, 'status')).toBe(status);
    expect(status.textContent).toBe('Settings saved');
  }
});

test('an alert retains its recovery action when the app vetoes or delays the change', async () => {
  const toast = await mount({open:true, placement:'inline', tone:'alert', message:'Refresh failed', actionLabel:'Retry'});
  expect(announce(toast, 'alert').textContent).toBe('Refresh failed');
  expect(announce(toast, 'status').textContent).toBe('');
  const requests = vi.fn((event: Event) => event.preventDefault());
  toast.addEventListener('ha-toast-request', requests);
  await page.getByRole('button',{name:'Retry'}).click();
  expect(requests.mock.calls[0][0]).toMatchObject({detail:{reason:'action'},defaultPrevented:true});
  expect(announce(toast, 'alert').textContent).toBe('Refresh failed');
  const stale = panel(toast).querySelector<HTMLButtonElement>('[part=action]')!;
  toast.state = {...toast.state!, actionLabel:''};
  stale.click();
  toast.state = {...toast.state!, open:false};
  stale.click();
  expect(requests).toHaveBeenCalledTimes(1);
});

test('a passive timeout is deferred while reading, emitted once and cleaned up on detach', async () => {
  const outside=document.createElement('button');
  outside.textContent='Outside notification';
  outside.style.cssText='position:fixed;right:4px;bottom:4px';
  document.body.append(outside);
  await page.getByRole('button',{name:'Outside notification'}).hover();
  vi.useFakeTimers();
  const toast = await mount({open:true, placement:'inline', timeoutMs:1000, dismissLabel:'Dismiss notice'});
  const onRequest = vi.fn();
  toast.addEventListener('ha-toast-request', onRequest);
  const visible = panel(toast);
  await vi.advanceTimersByTimeAsync(500);
  visible.dispatchEvent(new PointerEvent('pointerenter'));
  await vi.advanceTimersByTimeAsync(1500);
  expect(onRequest).not.toHaveBeenCalled();
  visible.dispatchEvent(new PointerEvent('pointerleave'));
  const button = visible.querySelector<HTMLButtonElement>('button')!;
  button.focus();
  await vi.advanceTimersByTimeAsync(1000);
  expect(onRequest).not.toHaveBeenCalled();
  button.blur();
  await Promise.resolve();
  await vi.advanceTimersByTimeAsync(1000);
  expect(onRequest).toHaveBeenCalledTimes(1);
  expect(onRequest.mock.calls[0][0].detail).toEqual({reason:'timeout'});
  toast.state = {...toast.state!, bottomOffset:12};
  await toast.updateComplete;
  await vi.advanceTimersByTimeAsync(5000);
  expect(onRequest).toHaveBeenCalledTimes(1);
  toast.state = {...toast.state!, message:'Another passive notice', timeoutMs:1500};
  await toast.updateComplete;
  toast.remove();
  await vi.advanceTimersByTimeAsync(10000);
  expect(onRequest).toHaveBeenCalledTimes(1);
});

test('retains the passive timeout when the same toast moves between containers', async () => {
  const outside = document.createElement('button');
  outside.textContent = 'Outside the toast';
  outside.style.cssText = 'position:fixed;right:4px;bottom:4px';
  document.body.append(outside);
  await page.getByRole('button', {name:'Outside the toast'}).hover();
  vi.useFakeTimers();

  const destination = document.createElement('div');
  document.body.append(destination);
  const toast = await mount({open:true, placement:'inline', timeoutMs:1200});
  const requests = vi.fn();
  toast.addEventListener('ha-toast-request', requests);

  await vi.advanceTimersByTimeAsync(500);
  toast.remove();
  await vi.advanceTimersByTimeAsync(200);
  expect(requests).not.toHaveBeenCalled();
  destination.append(toast);
  await toast.updateComplete;
  await vi.advanceTimersByTimeAsync(499);
  expect(requests).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(requests).toHaveBeenCalledTimes(1);
  expect(requests.mock.calls[0][0].detail).toEqual({reason:'timeout'});

  toast.state = {...toast.state!, message:'Another passive notice'};
  await toast.updateComplete;
  toast.remove();
  await vi.advanceTimersByTimeAsync(2000);
  expect(requests).toHaveBeenCalledTimes(1);
  destination.append(toast);
  await toast.updateComplete;
  await vi.advanceTimersByTimeAsync(1);
  expect(requests).toHaveBeenCalledTimes(2);
});

test('renders a fixed viewport fallback when browser popovers are unavailable', async () => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover')!;
  Object.defineProperty(HTMLElement.prototype, 'showPopover', {...original, value:undefined});
  try {
    const toast = await mount({open:true});
    expect(panel(toast).hasAttribute('popover')).toBe(false);
    expect(panel(toast).hidden).toBe(false);
    expect(getComputedStyle(panel(toast)).position).toBe('fixed');
  } finally {Object.defineProperty(HTMLElement.prototype, 'showPopover', original);}
});
