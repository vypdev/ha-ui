import {createApp,h,nextTick,shallowRef} from 'vue';
import {RadioGroup} from '../../packages/vue/src/index.js';
import {radioGroupAdapterCases} from './radio-group-framework-fixture.js';
radioGroupAdapterCases(async(target,initial)=>{const options=shallowRef(initial);const app=createApp({render:()=>{const {value,onValueChange,...props}=options.value;return h(RadioGroup,{...props,modelValue:value,'onUpdate:modelValue':onValueChange,id:'bound-radio-group',class:'choice',dir:'ltr',lang:'en'});}});app.mount(target);return {host:target.querySelector('vyp-ha-radio-group')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};});
