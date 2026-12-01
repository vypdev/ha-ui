<script lang="ts">
 import {onMount} from 'svelte';
 import {radioValueDetail} from '@vypdev/ha-ui/radio-contracts';
 import type {HaRadioGroup,RadioValueEvent} from '@vypdev/ha-ui/radio-group';
 import type {RadioGroupProps} from './types.js';
 let {state,value,name='',defaultValue=null,disabled=false,form,onValueRequest,onValueChange,id,class:className,style,dir,lang}:RadioGroupProps=$props();
 let element:HaRadioGroup;
 onMount(()=>{
  const handle=(event:RadioValueEvent)=>{
    if(event.composedPath()[0]!==element)return;
    const detail=radioValueDetail(event.detail);
    onValueRequest?.(event);
    if(!event.defaultPrevented)onValueChange?.(detail.value);
  };
  element.addEventListener('ha-radio-group-request',handle);
  return ()=>element.removeEventListener('ha-radio-group-request',handle);
 });
 $effect(()=>{element.state=state;element.name=name;element.defaultValue=defaultValue;element.disabled=disabled;if(form===undefined)element.removeAttribute('form');else element.setAttribute('form',form);element.value=value;});
</script>
<vyp-ha-radio-group bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-radio-group>
