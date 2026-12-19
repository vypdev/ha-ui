import {mount, unmount, flushSync} from 'svelte';
import Consumer from './fixtures/SvelteFavoriteColors.svelte';
import {favoriteColorsAdapterCases} from './favorite-colors-framework-fixture.js';

favoriteColorsAdapterCases(async (target, options) => {
  const instance = mount(Consumer, {target, props: {options}}); flushSync();
  return {host: target.querySelector('vyp-ha-favorite-colors'),
    update: async patch => flushSync(() => instance.update(patch)),
    unmount: async () => {await unmount(instance);}};
});
