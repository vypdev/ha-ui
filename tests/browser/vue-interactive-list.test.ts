import {createApp,h,nextTick,shallowRef} from 'vue';
import {InteractiveRow,List} from '../../packages/vue/src/index.js';
import type {InteractiveRowState,ListState} from '../../packages/core/src/interactive-row-contracts.js';
import {interactiveAdapterCases} from './interactive-list-framework-fixture.js';
interactiveAdapterCases(async(target,mode,initial)=>{
 const options=shallowRef(initial);const app=createApp({render:()=>{const value=options.value,slots:Record<string,()=>ReturnType<typeof h>>={};if(value.icons){slots[mode==='row'?'leading':'leading-general']=()=>h('span','+');slots[mode==='row'?'trailing':'trailing-general']=()=>h('span','Meta');}if(value.secondary)slots[mode==='row'?'secondary':'secondary-general']=()=>h('button',{type:'button','data-secondary':'',onClick:value.onSecondary},'More actions');const props={onPressRequest:value.onPressRequest,onPress:value.onPress,id:'bound-interactive',class:'action',lang:'en',dir:'ltr'};return mode==='row'?h(InteractiveRow,{...props,state:value.state as InteractiveRowState},slots):h(List,{...props,state:value.state as ListState},slots);}});app.mount(target);
 return{host:target.querySelector(mode==='row'?'vyp-ha-interactive-row':'vyp-ha-list')!,update:async patch=>{options.value={...options.value,...patch};await nextTick();},unmount:async()=>{app.unmount();}};
});
