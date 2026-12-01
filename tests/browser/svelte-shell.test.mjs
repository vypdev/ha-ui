import {flushSync, mount, unmount} from 'svelte';
import Consumer from './fixtures/SvelteShell.svelte';
import {shellAdapterCases,toastAdapterCases,dataTableAdapterCases} from './shell-framework-fixture.js';

shellAdapterCases(async (target, options) => {
  const instance = mount(Consumer, {target, props: {options}});
  flushSync();
  return {update: async patch => {flushSync(() => instance.update(patch));}, unmount: async () => {await unmount(instance);}};
});

toastAdapterCases(async (target,toastOptions)=>{
  const instance=mount(Consumer,{target,props:{toastOptions}});
  flushSync();
  return {update:async patch=>{flushSync(()=>instance.updateToast(patch));},unmount:async()=>{await unmount(instance);}};
});

dataTableAdapterCases(async (target,tableOptions)=>{
  const instance=mount(Consumer,{target,props:{tableOptions}});
  flushSync();
  return {update:async patch=>{flushSync(()=>instance.updateTable(patch));},unmount:async()=>{await unmount(instance);}};
});
