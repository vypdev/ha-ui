<script lang="ts">
 import {onMount} from 'svelte';
 import {switchChangeDetail} from '@vypdev/ha-ui/switch-contracts';
 import type {HaSwitch,SwitchChangeEvent} from '@vypdev/ha-ui/switch';
 import type {SwitchProps} from './types.js';
 let {state,checked,defaultChecked=false,value='on',name='',disabled=false,form,onCheckedRequest,onCheckedChange,id,class:className,style,dir,lang}:SwitchProps=$props();
 let element:HaSwitch;
 onMount(()=>{
  const handle=(event:SwitchChangeEvent)=>{
    if(event.composedPath()[0]!==element)return;
    const detail=switchChangeDetail(event.detail);
    onCheckedRequest?.(event);
    if(!event.defaultPrevented)onCheckedChange?.(detail.checked);
  };
  element.addEventListener('ha-switch-request',handle);
  return ()=>element.removeEventListener('ha-switch-request',handle);
 });
 $effect(()=>{element.state=state;element.name=name;element.value=value;element.defaultChecked=defaultChecked;element.disabled=disabled;if(form===undefined)element.removeAttribute('form');else element.setAttribute('form',form);element.checked=checked;});
</script>
<vyp-ha-switch bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-switch>
