import {createApp,h,nextTick,shallowRef} from 'vue';
import {Radio} from '../../packages/vue/src/index.js';
import {radioAdapterCases} from './radio-framework-fixture.js';
radioAdapterCases(async(target,initial)=>{const options=shallowRef(initial);const app=createApp({render:()=>{const {checked,onCheckedChange,...props}=options.value;return h(Radio,{...props,modelValue:checked,'onUpdate:modelValue':onCheckedChange,id:'bound-radio',class:'choice',dir:'ltr',lang:'en'});}});app.mount(target);return {host:target.querySelector('vyp-ha-radio')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};});
