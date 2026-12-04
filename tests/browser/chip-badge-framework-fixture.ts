import '@vypdev/ha-ui/theme.css';
import {afterEach, describe, expect, test, vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {chipState, badgeState, type ChipState, type BadgeState, type ChipIntent, type BadgeIntent} from '../../packages/core/src/chip-badge-contracts.js';
import type {HaChip, ChipRequestEvent} from '../../packages/core/src/components/chip.js';
import {registerChipSet} from '../../packages/core/src/components/chip-set.js';
import {registerBadge, type HaBadge, type BadgeRequestEvent} from '../../packages/core/src/components/badge.js';
export interface ChipBadgeOptions {
  kind: 'chip' | 'badge'; chip: ChipState; badge: BadgeState;
  onRequest?: (event: ChipRequestEvent | BadgeRequestEvent) => void;
  onIntent?: (detail: ChipIntent | BadgeIntent) => void;
}
export interface ChipBadgeMount {
  host: HaChip | HaBadge;
  update(patch: Partial<ChipBadgeOptions>): Promise<void>;
  unmount(): Promise<void>;
}
export const chipModel = (patch: Record<string, unknown> = {}) => chipState({id: 'room', label: 'Living room', kind: 'filter', ...patch});
export const badgeModel = (patch: Record<string, unknown> = {}) => badgeState({id: 'climate', value: '21 °C', label: 'Climate', kind: 'action', ...patch});
export function chipBadgeAdapterCases(mount: (target: HTMLElement, options: ChipBadgeOptions) => Promise<ChipBadgeMount>) {
  for (const kind of ['chip', 'badge'] as const) describe(kind, () => {
    let view: ChipBadgeMount | undefined;
    const register = () => kind === 'chip' ? registerChipSet() : registerBadge();
    const eventName = kind === 'chip' ? 'ha-chip-request' : 'ha-badge-request';
    const expected = kind === 'chip' ? {id: 'room', kind: 'select', selected: true} : {id: 'climate'};
    async function attach(patch: Partial<ChipBadgeOptions> = {}) {
      const target = document.createElement('div'); document.body.append(target);
      view = await mount(target, {kind, chip: chipModel(), badge: badgeModel(), ...patch}); return view;
    }
    const ready = async () => {await view!.host.updateComplete;};
    const native = () => view!.host.shadowRoot!.querySelector<HTMLButtonElement>(kind === 'chip' ? '.primary' : 'button.badge')!;
    afterEach(async () => {await view?.unmount(); view = undefined; document.body.replaceChildren();});
    test('pre-registration properties upgrade and supported attributes stay on the actual host', async () => {
      expect(customElements.get('vyp-ha-' + kind)).toBeUndefined(); const {host} = await attach(); register(); await ready();
      expect(host.state).toEqual(kind === 'chip' ? chipModel() : badgeModel());
      expect(host.id).toBe('bound-compact'); expect(host.classList.contains('compact')).toBe(true); expect(host.lang).toBe('en'); expect(host.dir).toBe('ltr');
      await expect.element(native()).toHaveAccessibleName(kind === 'chip' ? 'Living room' : 'Climate 21 °C');
      if (kind === 'chip') {
        const group = host.parentElement as HTMLElement;
        await expect.element(group).toHaveAccessibleName('Bound chips');
        expect(group.getAttribute('role')).toBe('toolbar');
        expect(host.tabIndex).toBe(0);
      }
    });
    test('native activation observes then accepts exactly one frozen intent without optimistic state', async () => {
      register(); const order: string[] = [], observe = vi.fn(() => order.push('observe')), accept = vi.fn((_detail: ChipIntent | BadgeIntent) => order.push('accept'));
      await attach({onRequest: observe, onIntent: accept}); await ready(); native().focus(); await userEvent.keyboard('{Enter}');
      expect(observe).toHaveBeenCalledOnce(); expect(accept).toHaveBeenCalledExactlyOnceWith(expected); expect(order).toEqual(['observe', 'accept']); expect(Object.isFrozen(accept.mock.calls[0][0])).toBe(true);
      if (kind === 'chip') expect((view!.host as HaChip).state!.selected).toBe(false); else expect((view!.host as HaBadge).state!.value).toBe('21 °C');
    });
    test('accepted updates retain native nodes and disabled controls cannot request', async () => {
      register(); const observe = vi.fn(), accept = vi.fn(), {update} = await attach({onRequest: observe, onIntent: accept}); await ready(); const button = native();
      await update(kind === 'chip' ? {chip: chipModel({selected: true})} : {badge: badgeModel({value: '22 °C'})}); await ready(); expect(native()).toBe(button);
      if (kind === 'chip') expect(button.ariaPressed).toBe('true'); else expect(button.textContent).toContain('22 °C');
      await update(kind === 'chip' ? {chip: chipModel({disabled: true})} : {badge: badgeModel({disabled: true})}); await ready(); expect(native().disabled).toBe(true); native().click(); expect(observe).not.toHaveBeenCalled(); expect(accept).not.toHaveBeenCalled();
    });
    test('callback replacement, synchronous cancellation and optional callback removal release old observers', async () => {
      register(); const former = vi.fn(), reject = vi.fn((event: Event) => event.preventDefault()), accept = vi.fn(), {host, update} = await attach({onRequest: former, onIntent: accept}); await ready();
      await update({onRequest: reject}); native().click(); expect(reject).toHaveBeenCalledOnce(); expect(former).not.toHaveBeenCalled(); expect(accept).not.toHaveBeenCalled();
      await update({onRequest: undefined, onIntent: undefined}); host.dispatchEvent(new CustomEvent(eventName, {detail: expected, cancelable: true})); expect(reject).toHaveBeenCalledOnce(); expect(accept).not.toHaveBeenCalled();
    });
    test('descendant requests do not invoke the outer binding', async () => {
      register(); const observe = vi.fn(), accept = vi.fn(), {host} = await attach({onRequest: observe, onIntent: accept}); await ready(); const child = document.createElement('span'); host.append(child);
      child.dispatchEvent(new CustomEvent(eventName, {detail: expected, bubbles: true, composed: true, cancelable: true})); expect(observe).not.toHaveBeenCalled(); expect(accept).not.toHaveBeenCalled();
    });
    test('external detail is snapshotted before application observers mutate it', async () => {
      register(); const observe = vi.fn((event: CustomEvent) => Reflect.set(event.detail, 'id', 'mutated')), accept = vi.fn(), {host} = await attach({onRequest: observe, onIntent: accept}); await ready();
      host.dispatchEvent(new CustomEvent(eventName, {detail: {...expected}, cancelable: true})); expect(observe).toHaveBeenCalledOnce(); expect(accept).toHaveBeenCalledExactlyOnceWith(expected); expect(Object.isFrozen(accept.mock.calls[0][0])).toBe(true);
    });
    test('unmount removes subscriptions and remount restores singular callbacks', async () => {
      register(); const observe = vi.fn(), accept = vi.fn(), first = await attach({onRequest: observe, onIntent: accept}); await ready(); await first.unmount(); view = undefined;
      first.host.dispatchEvent(new CustomEvent(eventName, {detail: expected, cancelable: true})); expect(observe).not.toHaveBeenCalled(); expect(accept).not.toHaveBeenCalled();
      await attach({onRequest: observe, onIntent: accept}); await ready(); native().click(); expect(observe).toHaveBeenCalledOnce(); expect(accept).toHaveBeenCalledOnce();
    });
    if (kind === 'chip') test('input removal stays a separate named controlled intent', async () => {
      register(); const observe = vi.fn((event: Event) => event.preventDefault()), accept = vi.fn(), {host, update} = await attach({chip: chipModel({kind: 'input', removeLabel: 'Remove Living room'}), onRequest: observe, onIntent: accept}); await ready();
      const remove = host.shadowRoot!.querySelector<HTMLButtonElement>('.remove')!; await expect.element(remove).toHaveAccessibleName('Remove Living room'); expect(native().contains(remove)).toBe(false);
      remove.click(); expect(observe).toHaveBeenCalledOnce(); expect(accept).not.toHaveBeenCalled(); expect(host.isConnected).toBe(true);
      await update({onRequest: undefined}); remove.click(); expect(accept).toHaveBeenCalledExactlyOnceWith({id: 'room', kind: 'remove'}); expect(host.isConnected).toBe(true);
    });
  });
}
