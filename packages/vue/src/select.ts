import {nativeHostAttributes} from './native-host-attributes.js';
import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {selectValueDetail,type SelectState,type SelectSelection} from '@vypdev/ha-ui/select-contracts';
import type {HaSelect,SelectActionEvent,SelectValueEvent} from '@vypdev/ha-ui/select';
/** Vue v-model preserves primitive/array types and the original synchronous request. */
export const Select=defineComponent({name:'HaUiSelect',inheritAttrs:false,
 props:{state:{type:Object as PropType<SelectState>,required:true},modelValue:{type:[String,Number,Boolean,Array,null] as PropType<SelectSelection>,required:true},name:{type:String,default:''},defaultValue:{type:[String,Number,Boolean,Array,null] as PropType<SelectSelection>,default:null},disabled:{type:Boolean,default:false},form:{type:String}},
 emits:{valueRequest:(_event:SelectValueEvent)=>true,actionRequest:(_event:SelectActionEvent)=>true,'update:modelValue':(_value:SelectSelection)=>true},
 setup(props,{attrs,emit}){
  const element=shallowRef<HaSelect|null>(null);
  const apply=()=>{const host=element.value!;host.state=props.state;host.name=props.name;host.defaultValue=props.defaultValue;host.disabled=props.disabled;if(props.form===undefined)host.removeAttribute('form');else host.setAttribute('form',props.form);host.value=props.modelValue;};
  const handle=(event:SelectValueEvent)=>{
    if(event.composedPath()[0]!==element.value)return;
    const detail=selectValueDetail(event.detail);
    emit('valueRequest',event);
    if(!event.defaultPrevented)emit('update:modelValue',detail.value);
  };
  const action=(event:SelectActionEvent)=>{if(event.composedPath()[0]===element.value)emit('actionRequest',event);};
  onMounted(()=>{apply();element.value!.addEventListener('ha-select-request',handle);element.value!.addEventListener('ha-select-action-request',action);});
  watch(()=>[props.state,props.modelValue,props.name,props.defaultValue,props.disabled,props.form],apply,{flush:'post'});
  onBeforeUnmount(()=>{element.value!.removeEventListener('ha-select-request',handle);element.value!.removeEventListener('ha-select-action-request',action);});
  return ()=>h('vyp-ha-select',{...nativeHostAttributes(attrs),ref:element});
 },
});
