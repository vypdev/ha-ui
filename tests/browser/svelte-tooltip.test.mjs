import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteTooltip.svelte';
import {tooltipAdapterCases} from './tooltip-framework-fixture.js';
tooltipAdapterCases(async(target,options)=>{
 const instance=mount(Consumer,{target,props:{options}});flushSync();
 return{host:target.querySelector('vyp-ha-tooltip'),update:async patch=>flushSync(()=>instance.update(patch)),unmount:async()=>{await unmount(instance);}};
});
