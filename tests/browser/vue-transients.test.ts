import {createApp,h,nextTick,shallowRef} from 'vue';
import {Menu,Expansion} from '../../packages/vue/src/index.js';
import {transientAdapterCases,type TransientMount} from './transient-framework-fixture.js';
transientAdapterCases(async(target,initial)=>{
 const options=shallowRef(initial),app=createApp({render:()=>{const value=options.value,attrs={id:'bound-transient',class:'transient',lang:'en',dir:'ltr'};return value.kind==='menu'?h(Menu,{...attrs,state:value.menu,onOpenRequest:value.onOpenRequest,onOpenChange:value.onOpenChange,onSelectRequest:value.onSelectRequest,onSelect:value.onSelect}):h(Expansion,{...attrs,state:value.expansion,onExpandedRequest:value.onExpandedRequest,onExpandedChange:value.onExpandedChange},{default:()=>h('input',{'aria-label':'Draft',defaultValue:'Initial'}),...(value.project?{leading:()=>h('span','Icon'),actions:()=>h('button',{'data-action':'',type:'button'},'Secondary action')}:{})});}});app.mount(target);
 return{host:target.querySelector<TransientMount['host']>('vyp-ha-'+initial.kind)!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
