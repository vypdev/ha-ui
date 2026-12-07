import {createApp,h,nextTick,shallowRef} from 'vue';
import {Progress} from '../../packages/vue/src/index.js';
import {progressAdapterCases} from './progress-framework-fixture.js';
progressAdapterCases(async(target,initial)=>{const options=shallowRef(initial);const app=createApp({render:()=>options.value.visible?h(Progress,{state:options.value.state,lang:options.value.lang,style:{'--vyp-ha-motion-duration':'0ms'}}):null});app.mount(target);return{update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};});
