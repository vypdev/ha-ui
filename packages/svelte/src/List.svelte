<script lang="ts">
 import {onMount} from 'svelte';
 import {rowPressDetail} from '@vypdev/ha-ui/interactive-row-contracts';
 import type {HaList,ListPressEvent} from '@vypdev/ha-ui/list';
 import type {ListProps} from './types.js';
 let {state,onPressRequest,onPress,leading,trailing,secondary,id,class:className,style,dir,lang}:ListProps=$props();let element:HaList;
 onMount(()=>{const handle=(event:ListPressEvent)=>{if(event.composedPath()[0]!==element)return;const detail=rowPressDetail(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};element.addEventListener('ha-list-request',handle);return()=>element.removeEventListener('ha-list-request',handle);});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-list bind:this={element} {id} class={className} {style} {dir} {lang}>
 {#each Object.entries(leading??{}) as [key,snippet] (key)}<span slot={'leading-'+key} data-vyp-ha-row-projection>{@render snippet()}</span>{/each}
 {#each Object.entries(trailing??{}) as [key,snippet] (key)}<span slot={'trailing-'+key} data-vyp-ha-row-projection>{@render snippet()}</span>{/each}
 {#each Object.entries(secondary??{}) as [key,snippet] (key)}<span slot={'secondary-'+key} data-vyp-ha-row-projection>{@render snippet()}</span>{/each}
</vyp-ha-list>
