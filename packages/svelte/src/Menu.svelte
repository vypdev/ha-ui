<script lang="ts">
 import {onMount} from 'svelte';
 import {menuRequestDetail,menuSelectDetail} from '@vypdev/ha-ui/menu-contracts';
 import type {HaMenu,MenuRequestEvent,MenuSelectEvent} from '@vypdev/ha-ui/menu';
 import type {MenuProps} from './types.js';
 let {state,onOpenRequest,onOpenChange,onSelectRequest,onSelect,id,class:className,style,dir,lang}:MenuProps=$props();let element:HaMenu;
 onMount(()=>{const open=(event:MenuRequestEvent)=>{if(event.composedPath()[0]!==element)return;const detail=menuRequestDetail(event.detail);onOpenRequest?.(event);if(!event.defaultPrevented)onOpenChange?.(detail);},select=(event:MenuSelectEvent)=>{if(event.composedPath()[0]!==element)return;const detail=menuSelectDetail(event.detail);onSelectRequest?.(event);if(!event.defaultPrevented)onSelect?.(detail);};element.addEventListener('ha-menu-request',open);element.addEventListener('ha-menu-select',select);return()=>{element.removeEventListener('ha-menu-request',open);element.removeEventListener('ha-menu-select',select);};});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-menu bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-menu>
