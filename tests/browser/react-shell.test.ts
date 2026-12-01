import {vi} from 'vitest';
import {act, createElement as h, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {AppShell, Toast, DataTable} from '../../packages/react/src/index.js';
import {shellAdapterCases,toastAdapterCases,dataTableAdapterCases} from './shell-framework-fixture.js';

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
shellAdapterCases(async (target, initial) => {
  const root = createRoot(target);
  let options = initial;
  const draw = () => act(() => root.render(h(StrictMode, null, h(AppShell, {
    state: options.state, onRequest: options.onRequest, onIntent: options.onIntent,
    ...(options.project ? {
      leading: h('span', null, 'Before'), actions: h('button', null, 'Save'), sidebar: h('a', {href: '#overview'}, 'Overview'),
    } : {}),
  }, h('p', null, 'Settings content')))));
  await draw();
  return {update: async patch => {options = {...options, ...patch}; await draw();},
    unmount: async () => {await act(() => root.unmount());}};
});

toastAdapterCases(async (target, initial)=>{
  const root=createRoot(target);
  let options=initial;
  const render=()=>act(()=>root.render(h(Toast,options)));
  await render();
  return {update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});

dataTableAdapterCases(async (target, initial)=>{
  const root=createRoot(target);
  let options=initial;
  const render=()=>act(()=>root.render(h(DataTable,options)));
  await render();
  return {update:async patch=>{options={...options,...patch};await render();},unmount:async()=>{await act(()=>root.unmount());}};
});
