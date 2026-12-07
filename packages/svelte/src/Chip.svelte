<script lang="ts">
 import {onMount} from 'svelte';
 import {chipIntent} from '@vypdev/ha-ui/chip-badge-contracts';
 import type {HaChip,ChipRequestEvent} from '@vypdev/ha-ui/chip';
 import type {ChipProps} from './types.js';
 let {state,onRequest,onIntent,id,class:className,style,dir,lang}:ChipProps=$props();let element:HaChip;
 onMount(()=>{const handle=(event:ChipRequestEvent)=>{if(event.composedPath()[0]!==element)return;const detail=chipIntent(event.detail);onRequest?.(event);if(!event.defaultPrevented)onIntent?.(detail);};element.addEventListener('ha-chip-request',handle);return()=>element.removeEventListener('ha-chip-request',handle);});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-chip bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-chip>
