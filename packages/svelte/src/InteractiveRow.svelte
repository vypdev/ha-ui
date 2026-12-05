<script lang="ts">
 import {onMount} from 'svelte';
 import {rowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
 import type {HaInteractiveRow,RowPressEvent} from '@vypdev/ha-ui/interactive-row';
 import type {InteractiveRowProps} from './types.js';
 let {state,onPressRequest,onPress,leading,trailing,secondary,id,class:className,style,dir,lang}:InteractiveRowProps=$props();let element:HaInteractiveRow;
 onMount(()=>{const handle=(event:RowPressEvent)=>{if(event.composedPath()[0]!==element)return;const detail=rowPressDetail(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};element.addEventListener('ha-row-request',handle);return()=>element.removeEventListener('ha-row-request',handle);});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-interactive-row bind:this={element} {id} class={className} {style} {dir} {lang}>
 {#if leading}<span slot="leading" data-vyp-ha-row-projection>{@render leading()}</span>{/if}
 {#if trailing}<span slot="trailing" data-vyp-ha-row-projection>{@render trailing()}</span>{/if}
 {#if secondary}<span slot="secondary" data-vyp-ha-row-projection>{@render secondary()}</span>{/if}
</vyp-ha-interactive-row>
