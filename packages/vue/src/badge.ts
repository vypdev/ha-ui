import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {nativeHostAttributes} from './native-host-attributes.js';
import {badgeIntent,type BadgeState,type BadgeIntent} from '@vypdev/ha-ui/chip-badge-contracts';
import type {HaBadge,BadgeRequestEvent} from '@vypdev/ha-ui/badge';
export const Badge=defineComponent({name:'HaUiBadge',inheritAttrs:false,props:{state:{type:Object as PropType<BadgeState>,required:true}},emits:{pressRequest:(_event:BadgeRequestEvent)=>true,press:(_detail:BadgeIntent)=>true},setup(props,{attrs,emit}){
 const element=shallowRef<HaBadge|null>(null),apply=()=>{element.value!.state=props.state;},handle=(event:BadgeRequestEvent)=>{if(event.composedPath()[0]!==element.value)return;const detail=badgeIntent(event.detail);emit('pressRequest',event);if(!event.defaultPrevented)emit('press',detail);};
 onMounted(()=>{apply();element.value!.addEventListener('ha-badge-request',handle);});watch(()=>props.state,apply,{flush:'post'});onBeforeUnmount(()=>element.value!.removeEventListener('ha-badge-request',handle));return()=>h('vyp-ha-badge',{...nativeHostAttributes(attrs),ref:element});
}});
