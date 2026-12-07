import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteIconButton.svelte';
import {iconButtonAdapterCases} from './icon-button-framework-fixture.js';
iconButtonAdapterCases(async(target,options)=>{
  const instance=mount(Consumer,{target,props:{options}});flushSync();
  return {host:target.querySelector('vyp-ha-icon-button'),update:async patch=>flushSync(()=>instance.update(patch)),unmount:async()=>{await unmount(instance);}};
});
