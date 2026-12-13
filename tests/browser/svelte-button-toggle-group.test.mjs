import {flushSync, mount, unmount} from 'svelte';
import Consumer from './fixtures/SvelteButtonToggleGroup.svelte';
import {buttonToggleGroupAdapterCases} from './button-toggle-group-framework-fixture.js';

buttonToggleGroupAdapterCases(async (target, options) => {
  const instance = mount(Consumer, {target, props: {options}});
  flushSync();
  return {
    host: target.querySelector('vyp-ha-button-toggle-group'),
    update: async patch => { flushSync(() => instance.update(patch)); },
    unmount: async () => { await unmount(instance); },
  };
});
