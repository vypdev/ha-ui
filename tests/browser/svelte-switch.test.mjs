import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteSwitch.svelte';
import {switchAdapterCases} from './switch-framework-fixture.js';
switchAdapterCases(async(target,options)=>{const instance=mount(Consumer,{target,props:{options}});flushSync();return {host:target.querySelector('vyp-ha-switch'),update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};});
