import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {nativeHostAttributes} from './native-host-attributes.js';
import {tooltipRequestDetail,type TooltipState,type TooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
import type {HaTooltip,TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
export const Tooltip=defineComponent({
 name:'HaUiTooltip',inheritAttrs:false,
 props:{state:{type:Object as PropType<TooltipState>,required:true},anchor:{type:Object as PropType<HTMLElement|null>,default:null}},
 emits:{openRequest:(_event:TooltipRequestEvent)=>true,openChange:(_detail:TooltipRequestDetail)=>true},
 setup(props,{attrs,slots,emit}){
  const element=shallowRef<HaTooltip|null>(null),apply=()=>{element.value!.state=props.state;element.value!.anchor=props.anchor;};
  const handle=(event:TooltipRequestEvent)=>{if(event.composedPath()[0]!==element.value)return;const detail=tooltipRequestDetail(event.detail);emit('openRequest',event);if(!event.defaultPrevented)emit('openChange',detail);};
  onMounted(()=>{apply();element.value!.addEventListener('ha-tooltip-request',handle);});watch(()=>[props.state,props.anchor],apply,{flush:'post'});
  onBeforeUnmount(()=>element.value!.removeEventListener('ha-tooltip-request',handle));
  return()=>h('vyp-ha-tooltip',{...nativeHostAttributes(attrs),ref:element},slots.default?.());
 },
});
