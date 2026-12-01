import {defineComponent,h,onMounted,shallowRef,watch,type PropType} from 'vue';
import type {ProgressState} from '@vypdev/ha-ui/progress-contracts';
import type {HaProgress} from '@vypdev/ha-ui/progress';
import {nativeHostAttributes} from './native-host-attributes.js';
export const Progress=defineComponent({name:'HaUiProgress',inheritAttrs:false,props:{state:{type:Object as PropType<ProgressState>,required:true}},setup(props,{attrs}){const ref=shallowRef<HaProgress|null>(null),apply=()=>{ref.value!.state=props.state;};onMounted(apply);watch(()=>props.state,apply,{flush:'post'});return()=>h('vyp-ha-progress',{...nativeHostAttributes(attrs),ref});}});
