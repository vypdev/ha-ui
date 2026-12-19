import {vi} from 'vitest';
import {act, createElement, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {FavoriteColors} from '../../packages/react/src/index.js';
import {favoriteColorsAdapterCases, type FavoriteColorsMount} from './favorite-colors-framework-fixture.js';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
favoriteColorsAdapterCases(async (target, initial) => {
  const root = createRoot(target); let options = initial;
  const render = () => act(() => root.render(createElement(StrictMode, null, createElement(FavoriteColors, {
    ...options, id: 'bound-favorites', className: 'favorites', lang: 'en', dir: 'ltr',
  }))));
  await render();
  return {host: target.querySelector<FavoriteColorsMount['host']>('vyp-ha-favorite-colors')!,
    update: async patch => {options = {...options, ...patch}; await render();},
    unmount: async () => {await act(() => root.unmount());}};
});
