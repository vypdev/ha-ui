import {createApp, h, nextTick, shallowRef} from 'vue';
import {FavoriteColors} from '../../packages/vue/src/index.js';
import {favoriteColorsAdapterCases, type FavoriteColorsMount} from './favorite-colors-framework-fixture.js';

favoriteColorsAdapterCases(async (target, initial) => {
  const options = shallowRef(initial);
  const app = createApp({render: () => h(FavoriteColors, {...options.value,
    id: 'bound-favorites', class: 'favorites', lang: 'en', dir: 'ltr'})});
  app.mount(target);
  return {host: target.querySelector<FavoriteColorsMount['host']>('vyp-ha-favorite-colors')!,
    update: async patch => {options.value = {...options.value, ...patch}; await nextTick();},
    unmount: async () => {app.unmount();}};
});
