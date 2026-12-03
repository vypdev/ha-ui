<script lang="ts">
  import {onMount} from 'svelte';
  import {buttonPressDetail} from '@vypdev/ha-ui/button-contracts';
  import type {HaIconButton,ButtonPressEvent} from '@vypdev/ha-ui/icon-button';
  import type {IconButtonProps} from './types.js';
  let {state,type='button',name='',value='',disabled=false,formNoValidate=false,form,onPressRequest,onPress,icon,id,class:className,style,dir,lang}:IconButtonProps=$props();
  let element:HaIconButton;
  onMount(()=>{
    const handle=(event:ButtonPressEvent)=>{if(event.composedPath()[0]!==element)return;const detail=buttonPressDetail(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};
    element.addEventListener('ha-press-request',handle);return ()=>element.removeEventListener('ha-press-request',handle);
  });
  $effect(()=>{
    element.state=state;element.type=type;element.name=name;element.value=value;element.disabled=disabled;element.formNoValidate=formNoValidate;
    if(form===undefined)element.removeAttribute('form');else element.setAttribute('form',form);
  });
</script>
<vyp-ha-icon-button bind:this={element} {id} class={className} {style} {dir} {lang}>
  {#if icon}<span slot="leading" data-vyp-ha-icon-projection="">{@render icon()}</span>{/if}
</vyp-ha-icon-button>
