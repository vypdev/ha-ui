import {vi} from 'vitest';
import {act, createElement, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {ButtonToggleGroup} from '../../packages/react/src/index.js';
import {buttonToggleGroupAdapterCases} from './button-toggle-group-framework-fixture.js';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
buttonToggleGroupAdapterCases(async (target, initial) => {
  const root = createRoot(target);
  let options = initial;
  const render = () => act(() => root.render(createElement(StrictMode, null, createElement(ButtonToggleGroup, {
    ...options, id: 'bound-toggle-group', className: 'choice', dir: 'rtl', lang: 'ar',
  }))));
  await render();
  return {
    host: target.querySelector('vyp-ha-button-toggle-group')!,
    update: async patch => { options = {...options, ...patch}; await render(); },
    unmount: async () => { await act(() => root.unmount()); },
  };
});
