import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteRadioGroup.svelte';
import {radioGroupAdapterCases} from './radio-group-framework-fixture.js';
radioGroupAdapterCases(async(target,options)=>{const instance=mount(Consumer,{target,props:{options}});flushSync();return {host:target.querySelector('vyp-ha-radio-group'),update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};});
