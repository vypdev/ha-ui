<script lang="ts">
 import {onMount} from 'svelte';
 import {tooltipRequestDetail} from '@vypdev/ha-ui/tooltip-contracts';
 import type {HaTooltip,TooltipRequestEvent} from '@vypdev/ha-ui/tooltip';
 import type {TooltipProps} from './types.js';
 let {state,anchor=null,children,onOpenRequest,onOpenChange,id,class:className,style,dir,lang}:TooltipProps=$props();
 let element:HaTooltip;
 onMount(()=>{
  const handle=(event:TooltipRequestEvent)=>{if(event.composedPath()[0]!==element)return;const detail=tooltipRequestDetail(event.detail);onOpenRequest?.(event);if(!event.defaultPrevented)onOpenChange?.(detail);};
  element.addEventListener('ha-tooltip-request',handle);return()=>element.removeEventListener('ha-tooltip-request',handle);
 });
 $effect(()=>{element.state=state;element.anchor=anchor;});
</script>
<vyp-ha-tooltip bind:this={element} {id} class={className} {style} {dir} {lang}>
 {#if children}{@render children()}{/if}
</vyp-ha-tooltip>
