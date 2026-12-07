<script lang="ts">
 import {onMount} from 'svelte';
 import {expansionRequestDetail} from '@vypdev/ha-ui/expansion-contracts';
 import type {HaExpansion,ExpansionRequestEvent} from '@vypdev/ha-ui/expansion';
 import type {ExpansionProps} from './types.js';
 let {state,children,leading,actions,onExpandedRequest,onExpandedChange,id,class:className,style,dir,lang}:ExpansionProps=$props();let element:HaExpansion;
 onMount(()=>{const handle=(event:ExpansionRequestEvent)=>{if(event.composedPath()[0]!==element)return;const detail=expansionRequestDetail(event.detail);onExpandedRequest?.(event);if(!event.defaultPrevented)onExpandedChange?.(detail);};element.addEventListener('ha-expansion-request',handle);return()=>element.removeEventListener('ha-expansion-request',handle);});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-expansion bind:this={element} {id} class={className} {style} {dir} {lang}>
 {#if leading}<span slot="leading-icon" data-vyp-ha-projection>{@render leading()}</span>{/if}
 {#if children}{@render children()}{/if}
 {#if actions}<span slot="actions" data-vyp-ha-projection>{@render actions()}</span>{/if}
</vyp-ha-expansion>
