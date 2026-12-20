import {mount,unmount,flushSync} from 'svelte';
import {test, expect} from 'vitest';
import Consumer from './fixtures/SvelteLayout.svelte';
import MasonryView from '../../packages/svelte/src/MasonryView.svelte';
import {masonryViewState} from '../../packages/core/src/masonry-contracts.js';
import {registerMasonryView} from '../../packages/core/src/components/masonry-view.js';
import {layoutAdapterCases} from './layout-framework-fixture.js';
layoutAdapterCases(async(target,options)=>{
 const instance=mount(Consumer,{target,props:{options}});flushSync();
 return{update:async patch=>{flushSync(()=>instance.update(patch));},unmount:async()=>{await unmount(instance);}};
});
test('Svelte Masonry binding permits a view without projected cards', async () => {
 registerMasonryView();
 const target=document.createElement('div'); document.body.append(target);
 const instance=mount(MasonryView,{target,props:{state:masonryViewState({})}});flushSync();
 try {expect(target.querySelector('vyp-ha-masonry-view')?.shadowRoot?.querySelectorAll('.card').length).toBe(0);}
 finally {await unmount(instance);target.remove();}
});
