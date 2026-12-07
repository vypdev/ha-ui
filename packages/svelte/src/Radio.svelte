<script lang="ts">
 import {onMount} from 'svelte';
 import {radioChangeDetail} from '@vypdev/ha-ui/radio-contracts';
 import type {HaRadio,RadioChangeEvent} from '@vypdev/ha-ui/radio';
 import type {RadioProps} from './types.js';
 let {state,checked,defaultChecked=false,value='on',name='',disabled=false,form,onCheckedRequest,onCheckedChange,id,class:className,style,dir,lang}:RadioProps=$props();
 let element:HaRadio;
 onMount(()=>{
  const handle=(event:RadioChangeEvent)=>{
    if(event.composedPath()[0]!==element)return;
    const detail=radioChangeDetail(event.detail);
    onCheckedRequest?.(event);
    if(!event.defaultPrevented)onCheckedChange?.(detail.checked);
  };
  element.addEventListener('ha-radio-request',handle);
  return ()=>element.removeEventListener('ha-radio-request',handle);
 });
 $effect(()=>{element.state=state;element.name=name;element.value=value;element.defaultChecked=defaultChecked;element.disabled=disabled;if(form===undefined)element.removeAttribute('form');else element.setAttribute('form',form);element.checked=checked;});
</script>
<vyp-ha-radio bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-radio>
