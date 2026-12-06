<script lang="ts">
  import {onMount} from 'svelte';
  import {pickerIntent} from '@vypdev/ha-ui/picker-contracts';
  import type {AreaPickerAddEvent, HaPicker, PickerEvent} from '@vypdev/ha-ui/picker';
  import type {PickerProps} from './types.js';

  let {state, onRequest, onIntent, onAddAreaRequest, id, class: className, style, dir, lang}: PickerProps = $props();
  let host: HaPicker;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: PickerEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = pickerIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    const addArea = (event: AreaPickerAddEvent) => {
      if (event.composedPath()[0] === host) onAddAreaRequest?.(event);
    };
    host.addEventListener('ha-picker-request', handle);
    host.addEventListener('ha-area-picker-add-request', addArea);
    return () => {
      host.removeEventListener('ha-picker-request', handle);
      host.removeEventListener('ha-area-picker-add-request', addArea);
    };
  });
</script>
<vyp-ha-picker bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-picker>
