import {createApp,h,nextTick,shallowRef} from 'vue';
import {Tooltip,Button} from '../../packages/vue/src/index.js';
import {buttonState} from '../../packages/core/src/button-contracts.js';
import {tooltipAdapterCases} from './tooltip-framework-fixture.js';
tooltipAdapterCases(async(target,initial)=>{
 const options=shallowRef(initial),app=createApp({render:()=>h(Tooltip,{...options.value,id:'bound-tooltip',class:'help',lang:'en',dir:'ltr'},options.value.trigger?{default:()=>options.value.customTrigger?h(Button,{state:buttonState({label:'More information'})}):h('button',{type:'button'},'More information')}:{})});app.mount(target);
 return{host:target.querySelector('vyp-ha-tooltip')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
