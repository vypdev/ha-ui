import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteTransients.svelte';
import {transientAdapterCases} from './transient-framework-fixture.js';
transientAdapterCases(async(target,options)=>{
 const instance=mount(Consumer,{target,props:{options}});flushSync();
 return{host:target.querySelector('vyp-ha-'+options.kind),update:async patch=>flushSync(()=>instance.update(patch)),unmount:async()=>{await unmount(instance);}};
});
