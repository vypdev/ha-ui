import {mount,unmount,flushSync} from 'svelte';
import Consumer from './fixtures/SvelteProgress.svelte';
import {progressAdapterCases} from './progress-framework-fixture.js';
progressAdapterCases(async(target,options)=>{const instance=mount(Consumer,{target,props:{options}});flushSync();return{update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};});
