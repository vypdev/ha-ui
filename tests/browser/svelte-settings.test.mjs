import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteSettings.svelte';
import {settingsAdapterCases} from './settings-framework-fixture.js';
settingsAdapterCases(async(target,options)=>{const instance=mount(Consumer,{target,props:{options}});flushSync();return{update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};});
