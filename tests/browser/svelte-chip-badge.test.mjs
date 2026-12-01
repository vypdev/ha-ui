import {mount, unmount, flushSync} from 'svelte';
import Consumer from './fixtures/SvelteChipsBadges.svelte';
import {chipBadgeAdapterCases} from './chip-badge-framework-fixture.js';
chipBadgeAdapterCases(async (target, options) => {
  const instance = mount(Consumer, {target, props: {options}}); flushSync();
  return {host: target.querySelector('vyp-ha-' + options.kind), update: async patch => flushSync(() => instance.update(patch)), unmount: async () => {await unmount(instance);}};
});
