import {nativeHostAttributes} from './native-host-attributes.js';
import {defineComponent,h,onMounted,onBeforeUnmount,shallowRef,watch,type PropType} from 'vue';
import {buttonPressDetail,type ButtonType,type ButtonPressDetail} from '@vypdev/ha-ui/button-contracts';
import type {HaIconButton,ButtonPressEvent} from '@vypdev/ha-ui/icon-button';
/** Vue slots and synchronous events bind the one registered native-form renderer. */
import type {IconButtonState} from '@vypdev/ha-ui/icon-button-contracts';
export const IconButton=defineComponent({
  name:'HaUiIconButton',inheritAttrs:false,
  props:{state:{type:Object as PropType<IconButtonState>,required:true},type:{type:String as PropType<ButtonType>,default:'button'},
    name:{type:String,default:''},value:{type:String,default:''},disabled:{type:Boolean,default:false},formNoValidate:{type:Boolean,default:false},form:{type:String}},
  emits:{pressRequest:(_event:ButtonPressEvent)=>true,press:(_detail:ButtonPressDetail)=>true},
  setup(props,{attrs,slots,emit}){
    const element=shallowRef<HaIconButton|null>(null);
    const apply=()=>{
      const host=element.value!;host.state=props.state;host.type=props.type;host.name=props.name;host.value=props.value;host.disabled=props.disabled;host.formNoValidate=props.formNoValidate;
      if(props.form===undefined)host.removeAttribute('form');else host.setAttribute('form',props.form);
    };
    const handle=(event:ButtonPressEvent)=>{if(event.composedPath()[0]!==element.value)return;const detail=buttonPressDetail(event.detail);emit('pressRequest',event);if(!event.defaultPrevented)emit('press',detail);};
    onMounted(()=>{apply();element.value!.addEventListener('ha-press-request',handle);});
    watch(()=>[props.state,props.type,props.name,props.value,props.disabled,props.formNoValidate,props.form],apply,{flush:'post'});
    onBeforeUnmount(()=>element.value!.removeEventListener('ha-press-request',handle));
    return ()=>h('vyp-ha-icon-button',{...nativeHostAttributes(attrs),ref:element},[slots.icon?h('span',{slot:'leading','data-vyp-ha-icon-projection':''},slots.icon()):null]);
  },
});
