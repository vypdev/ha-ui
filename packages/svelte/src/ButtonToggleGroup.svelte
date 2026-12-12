<script lang="ts">
  import {onMount} from 'svelte';
  import {buttonToggleGroupRequest} from '@vypdev/ha-ui/button-toggle-group-contracts';
  import type {ButtonToggleGroupEvent, HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';
  import type {ButtonToggleGroupProps} from './types.js';

  let {state, value, onValueRequest, onValueChange, id, class: className, style, dir, lang}: ButtonToggleGroupProps = $props();
  let element: HaButtonToggleGroup;

  onMount(() => {
    const handle = (event: ButtonToggleGroupEvent) => {
      if (event.composedPath()[0] !== element) return;
      const request = buttonToggleGroupRequest(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(request.value);
    };
    element.addEventListener('ha-button-toggle-request', handle);
    return () => element.removeEventListener('ha-button-toggle-request', handle);
  });

  $effect(() => {
    element.state = state;
    element.value = value;
  });
</script>

<vyp-ha-button-toggle-group bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-button-toggle-group>
