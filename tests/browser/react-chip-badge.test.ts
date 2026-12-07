import {vi} from 'vitest';
import {act, createElement, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Chip, ChipSet, Badge} from '../../packages/react/src/index.js';
import {chipBadgeAdapterCases, type ChipBadgeMount} from './chip-badge-framework-fixture.js';
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
chipBadgeAdapterCases(async (target, initial) => {
  const root = createRoot(target); let options = initial;
  const render = () => act(() => root.render(createElement(StrictMode, null, options.kind === 'chip'
    ? createElement(ChipSet, {'aria-label':'Bound chips'}, createElement(Chip, {state: options.chip, onRequest: options.onRequest, onIntent: options.onIntent, id: 'bound-compact', className: 'compact', lang: 'en', dir: 'ltr'}))
    : createElement(Badge, {state: options.badge, onPressRequest: options.onRequest, onPress: options.onIntent, id: 'bound-compact', className: 'compact', lang: 'en', dir: 'ltr'}))));
  await render(); return {host: target.querySelector<ChipBadgeMount['host']>('vyp-ha-' + options.kind)!, update: async patch => {options = {...options, ...patch}; await render();}, unmount: async () => {await act(() => root.unmount());}};
});
