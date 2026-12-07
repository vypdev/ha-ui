import {createApp,h,nextTick,shallowRef} from 'vue';
import {Switch} from '../../packages/vue/src/index.js';
import {switchAdapterCases} from './switch-framework-fixture.js';
switchAdapterCases(async(target,initial)=>{const options=shallowRef(initial);const app=createApp({render:()=>{const {checked,onCheckedChange,...props}=options.value;return h(Switch,{...props,modelValue:checked,'onUpdate:modelValue':onCheckedChange,id:'bound-switch',class:'choice',dir:'ltr',lang:'en'});}});app.mount(target);return {host:target.querySelector('vyp-ha-switch')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};});
