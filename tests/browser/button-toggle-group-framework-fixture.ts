import {afterEach, expect, test, vi} from 'vitest';
import {ButtonToggleGroupInputError, buttonToggleGroupState, type ButtonToggleGroupRequest, type ButtonToggleGroupState, type ButtonToggleGroupValue} from '../../packages/core/src/button-toggle-group-contracts.js';
import {registerButtonToggleGroup, type ButtonToggleGroupEvent, type HaButtonToggleGroup} from '../../packages/core/src/components/button-toggle-group.js';

export interface GroupOptions {
  state: ButtonToggleGroupState;
  value: ButtonToggleGroupValue;
  onValueRequest?: (event: ButtonToggleGroupEvent) => void;
  onValueChange?: (value: ButtonToggleGroupRequest['value']) => void;
}

interface GroupMount {
  host: HaButtonToggleGroup;
  update(patch: Partial<GroupOptions>): Promise<void>;
  unmount(): Promise<void>;
}

export const groupState = (patch: Record<string, unknown> = {}) => buttonToggleGroupState({
  label: 'Calendar view',
  options: [{value: 1, label: 'Month'}, {value: '1', label: 'Week'}, {value: false, label: 'Day'}, {value: 'list', label: 'List', disabled: true}],
  ...patch,
});

async function settle(host: HaButtonToggleGroup) {
  await host.updateComplete;
  const segments = [...host.shadowRoot!.querySelectorAll('vyp-ha-button')];
  await Promise.all(segments.map(segment => segment.updateComplete));
  return segments.map(segment => segment.shadowRoot!.querySelector('button')!);
}

export function buttonToggleGroupAdapterCases(mount: (target: HTMLElement, options: GroupOptions) => Promise<GroupMount>) {
  let view: GroupMount | undefined;
  async function attach(patch: Partial<GroupOptions> = {}) {
    const target = document.createElement('div');
    document.body.append(target);
    view = await mount(target, {state: groupState(), value: null, ...patch});
    return view;
  }

  afterEach(async () => {
    await view?.unmount();
    view = undefined;
    document.body.replaceChildren();
  });

  test('hydrates pre-registration properties without stringifying state or value', async () => {
    expect(customElements.get('vyp-ha-button-toggle-group')).toBeUndefined();
    const {host} = await attach({value: false});
    registerButtonToggleGroup();
    const [month, week, day] = await settle(host);
    expect([month, week, day].map(control => control.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(host.value).toBe(false);
    expect(host.hasAttribute('state')).toBe(false);
    expect(host.hasAttribute('value')).toBe(false);
    expect(host.id).toBe('bound-toggle-group');
    expect(host.className).toBe('choice');
    expect(host.dir).toBe('rtl');
    expect(host.lang).toBe('ar');
  });

  test('reports the original request before proposing a typed scalar to the model', async () => {
    registerButtonToggleGroup();
    const order: string[] = [];
    const observe = vi.fn((event: ButtonToggleGroupEvent) => {
      expect(event.target).toBe(view!.host);
      expect(event.cancelable && Object.isFrozen(event.detail)).toBe(true);
      order.push('request');
    });
    const commit = vi.fn(() => order.push('model'));
    const {host, update} = await attach({value: 1, onValueRequest: observe, onValueChange: commit});
    const [, week, day, list] = await settle(host);
    expect(list.disabled).toBe(true);
    list.click();
    expect(commit).not.toHaveBeenCalled();
    week.click();
    expect(host.value).toBe(1);
    expect(commit).toHaveBeenCalledExactlyOnceWith('1');
    expect(observe).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['request', 'model']);
    await update({value: '1'});
    await settle(host);
    expect(week.getAttribute('aria-pressed')).toBe('true');
    day.click();
    expect(commit).toHaveBeenLastCalledWith(false);
    expect(host.value).toBe('1');
  });

  test('handles callback replacement, synchronous cancellation and disabled state without stale requests', async () => {
    registerButtonToggleGroup();
    const previous = vi.fn();
    const cancel = vi.fn((event: ButtonToggleGroupEvent) => event.preventDefault());
    const commit = vi.fn();
    const {host, update} = await attach({value: 1, onValueRequest: previous, onValueChange: commit});
    await settle(host);
    await update({onValueRequest: cancel});
    (await settle(host))[1].click();
    expect(previous).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(commit).not.toHaveBeenCalled();
    await update({onValueRequest: undefined, onValueChange: undefined, value: null});
    (await settle(host))[1].click();
    expect(host.value).toBeNull();
    await update({state: groupState({disabled: true}), onValueRequest: cancel, onValueChange: commit});
    const [month] = await settle(host);
    expect(month.disabled).toBe(true);
    month.click();
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(commit).not.toHaveBeenCalled();
  });

  test('validates foreign payloads while isolating nested requests and cleaning up retained hosts', async () => {
    registerButtonToggleGroup();
    const observe = vi.fn((event: ButtonToggleGroupEvent) => Reflect.set(event.detail, 'value', 'changed'));
    const commit = vi.fn();
    const {host, unmount} = await attach({onValueRequest: observe, onValueChange: commit});
    await settle(host);
    const child = document.createElement('span');
    host.append(child);
    const dispatch = (target: HTMLElement, value: unknown) => target.dispatchEvent(
      new CustomEvent('ha-button-toggle-request', {detail: {value}, bubbles: true, composed: true, cancelable: true}),
    );
    dispatch(child, 1);
    expect(observe).not.toHaveBeenCalled();
    const errors: unknown[] = [];
    const capture = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener('error', capture);
    try {
      dispatch(host, [1]);
    } finally {
      window.removeEventListener('error', capture);
    }
    expect(errors).toEqual([expect.any(ButtonToggleGroupInputError)]);
    expect(observe).not.toHaveBeenCalled();
    dispatch(host, false);
    expect(commit).toHaveBeenCalledExactlyOnceWith(false);
    await unmount();
    view = undefined;
    dispatch(host, 1);
    expect(observe).toHaveBeenCalledTimes(1);
    const second = await attach({onValueRequest: observe, onValueChange: commit});
    (await settle(second.host))[0].click();
    expect(commit).toHaveBeenLastCalledWith(1);
    expect(observe).toHaveBeenCalledTimes(2);
  });
}
