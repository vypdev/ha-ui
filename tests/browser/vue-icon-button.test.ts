import {createApp,h,nextTick,shallowRef} from 'vue';
import {IconButton} from '../../packages/vue/src/index.js';
import {iconButtonAdapterCases} from './icon-button-framework-fixture.js';
iconButtonAdapterCases(async(target,initial)=>{
  const options=shallowRef(initial);const app=createApp({render:()=>h(IconButton,{...options.value,id:'bound-icon-button',class:'action',lang:'en',dir:'ltr'},options.value.icons?{icon:()=>h('span','+')}:{} )});app.mount(target);
  return {host:target.querySelector('vyp-ha-icon-button')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
