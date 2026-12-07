<script lang="ts">
 import {onMount} from 'svelte';
 import {badgeIntent} from '@vypdev/ha-ui/chip-badge-contracts';
 import type {HaBadge,BadgeRequestEvent} from '@vypdev/ha-ui/badge';
 import type {BadgeProps} from './types.js';
 let {state,onPressRequest,onPress,id,class:className,style,dir,lang}:BadgeProps=$props();let element:HaBadge;
 onMount(()=>{const handle=(event:BadgeRequestEvent)=>{if(event.composedPath()[0]!==element)return;const detail=badgeIntent(event.detail);onPressRequest?.(event);if(!event.defaultPrevented)onPress?.(detail);};element.addEventListener('ha-badge-request',handle);return()=>element.removeEventListener('ha-badge-request',handle);});
 $effect(()=>{element.state=state;});
</script>
<vyp-ha-badge bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-badge>
