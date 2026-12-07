import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteRadio.svelte';
import {radioAdapterCases} from './radio-framework-fixture.js';
radioAdapterCases(async(target,options)=>{const instance=mount(Consumer,{target,props:{options}});flushSync();return {host:target.querySelector('vyp-ha-radio'),update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};});
