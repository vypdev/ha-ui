import {nativeHostAttributes} from './native-host-attributes.js';
import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {radioValueDetail,type RadioGroupState,type RadioSelection} from '@vypdev/ha-ui/radio-contracts';
import type {HaRadioGroup,RadioValueEvent} from '@vypdev/ha-ui/radio-group';
/** Vue v-model preserves primitive/array types and the original synchronous request. */
export const RadioGroup=defineComponent({name:'HaUiRadioGroup',inheritAttrs:false,
 props:{state:{type:Object as PropType<RadioGroupState>,required:true},modelValue:{type:[String,Number,Boolean,null] as PropType<RadioSelection>,required:true},name:{type:String,default:''},defaultValue:{type:[String,Number,Boolean,null] as PropType<RadioSelection>,default:null},disabled:{type:Boolean,default:false},form:{type:String}},
 emits:{valueRequest:(_event:RadioValueEvent)=>true,'update:modelValue':(_value:RadioSelection)=>true},
 setup(props,{attrs,emit}){
  const element=shallowRef<HaRadioGroup|null>(null);
  const apply=()=>{const host=element.value!;host.state=props.state;host.name=props.name;host.defaultValue=props.defaultValue;host.disabled=props.disabled;if(props.form===undefined)host.removeAttribute('form');else host.setAttribute('form',props.form);host.value=props.modelValue;};
  const handle=(event:RadioValueEvent)=>{
    if(event.composedPath()[0]!==element.value)return;
    const detail=radioValueDetail(event.detail);
    emit('valueRequest',event);
    if(!event.defaultPrevented)emit('update:modelValue',detail.value);
  };
  onMounted(()=>{apply();element.value!.addEventListener('ha-radio-group-request',handle);});watch(()=>[props.state,props.modelValue,props.name,props.defaultValue,props.disabled,props.form],apply,{flush:'post'});onBeforeUnmount(()=>element.value!.removeEventListener('ha-radio-group-request',handle));
  return ()=>h('vyp-ha-radio-group',{...nativeHostAttributes(attrs),ref:element});
 },
});
