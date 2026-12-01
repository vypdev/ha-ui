import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {rowPressDetail,type InteractiveRowState,type ListState,type RowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
import type {HaInteractiveRow,RowPressEvent} from '@vypdev/ha-ui/interactive-row';
import type {HaList} from '@vypdev/ha-ui/list';
import {nativeHostAttributes} from './native-host-attributes.js';
const events={pressRequest:(_event:RowPressEvent)=>true,press:(_detail:RowPressDetail)=>true};
function useCommand<T extends HTMLElement&{state:S|undefined},S>(state:()=>S,eventName:'ha-row-request'|'ha-list-request',observe:(event:RowPressEvent)=>void,accept:(detail:RowPressDetail)=>void){
 const element=shallowRef<T|null>(null),apply=()=>{element.value!.state=state();},handle=(event:RowPressEvent)=>{if(event.composedPath()[0]!==element.value)return;const detail=rowPressDetail(event.detail);observe(event);if(!event.defaultPrevented)accept(detail);};
 onMounted(()=>{apply();element.value!.addEventListener(eventName,handle);});watch(state,apply,{flush:'post'});onBeforeUnmount(()=>element.value!.removeEventListener(eventName,handle));return element;
}
export const InteractiveRow=defineComponent({name:'HaUiInteractiveRow',inheritAttrs:false,props:{state:{type:Object as PropType<InteractiveRowState>,required:true}},emits:events,
 setup(props,{attrs,slots,emit}){
  const ref=useCommand<HaInteractiveRow,InteractiveRowState>(()=>props.state,'ha-row-request',event=>emit('pressRequest',event),detail=>emit('press',detail));
  return()=>h('vyp-ha-interactive-row',{...nativeHostAttributes(attrs),ref},['leading','trailing','secondary'].map(name=>slots[name]?h('span',{slot:name,'data-vyp-ha-row-projection':''},slots[name]!()):null));
 },
});
export const List=defineComponent({name:'HaUiList',inheritAttrs:false,props:{state:{type:Object as PropType<ListState>,required:true}},emits:events,
 setup(props,{attrs,slots,emit}){
  const ref=useCommand<HaList,ListState>(()=>props.state,'ha-list-request',event=>emit('pressRequest',event),detail=>emit('press',detail));
  return()=>h('vyp-ha-list',{...nativeHostAttributes(attrs),ref},[...Object.entries(slots).filter(([name])=>/^(leading|trailing|secondary)-/u.test(name)).map(([name,content])=>h('span',{key:name,slot:name,'data-vyp-ha-row-projection':''},content!())),slots.default?.()]);
 },
});
