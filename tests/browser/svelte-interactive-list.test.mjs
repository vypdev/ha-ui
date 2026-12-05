import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteInteractiveList.svelte';
import {interactiveAdapterCases} from './interactive-list-framework-fixture.js';
interactiveAdapterCases(async(target,mode,options)=>{
 const instance=mount(Consumer,{target,props:{mode,options}});flushSync();return{host:target.querySelector(mode==='row'?'vyp-ha-interactive-row':'vyp-ha-list'),update:async patch=>flushSync(()=>instance.update(patch)),unmount:async()=>{await unmount(instance);}};
});
