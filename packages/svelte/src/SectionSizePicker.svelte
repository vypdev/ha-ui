<script lang="ts">
  import {onMount} from 'svelte';
  import type {HaSectionSizePicker, SectionSizeEvent} from '@vypdev/ha-ui/sections';
  import type {SectionSizePickerProps} from './types.js';

  let {state, onRequest, id, class: className, style, dir, lang}: SectionSizePickerProps = $props();
  let host: HaSectionSizePicker;
  onMount(() => {
    const handle = (event: SectionSizeEvent) => {
      if (event.composedPath()[0] === host) onRequest?.(event);
    };
    host.addEventListener('ha-section-size-request', handle);
    return () => host.removeEventListener('ha-section-size-request', handle);
  });
  $effect(() => {host.state = state;});
</script>

<vyp-ha-section-size-picker bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-section-size-picker>
