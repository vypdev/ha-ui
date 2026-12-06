import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {nativeHostAttributes} from './native-host-attributes.js';
import {chipIntent,type ChipState,type ChipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {HaChip,ChipRequestEvent} from '@vypdev/ha-ui/chip';
export const Chip=defineComponent({name:'HaUiChip',inheritAttrs:false,props:{state:{type:Object as PropType<ChipState>,required:true}},emits:{request:(_event:ChipRequestEvent)=>true,intent:(_detail:ChipIntent)=>true},setup(props,{attrs,emit}){
 const element=shallowRef<HaChip|null>(null),apply=()=>{element.value!.state=props.state;},handle=(event:ChipRequestEvent)=>{if(event.composedPath()[0]!==element.value)return;const detail=chipIntent(event.detail);emit('request',event);if(!event.defaultPrevented)emit('intent',detail);};
 onMounted(()=>{apply();element.value!.addEventListener('ha-chip-request',handle);});watch(()=>props.state,apply,{flush:'post'});onBeforeUnmount(()=>element.value!.removeEventListener('ha-chip-request',handle));return()=>h('vyp-ha-chip',{...nativeHostAttributes(attrs),ref:element});
}});

export const ChipSet=defineComponent({name:'HaUiChipSet',inheritAttrs:false,setup(_, {attrs,slots}){
 return()=>h('vyp-ha-chip-set',nativeHostAttributes(attrs),slots.default?.());
}});
