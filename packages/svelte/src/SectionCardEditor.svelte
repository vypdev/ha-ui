<script lang="ts">
  import {onMount} from 'svelte';
  import type {HaSectionCardEditor, SectionCardEditorEvent} from '@vypdev/ha-ui/sections';
  import type {SectionCardEditorProps} from './types.js';

  let {state, open, configuration, visibility, preview, code, help, onRequest,
    id, class: className, style, dir, lang}: SectionCardEditorProps = $props();
  let host: HaSectionCardEditor;
  onMount(() => {
    const handle = (event: SectionCardEditorEvent) => {
      if (event.composedPath()[0] === host) onRequest?.(event);
    };
    host.addEventListener('ha-section-card-editor-request', handle);
    return () => host.removeEventListener('ha-section-card-editor-request', handle);
  });
  $effect(() => {host.state = state; host.open = open;});
</script>

<vyp-ha-section-card-editor bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#each Object.entries({configuration, visibility, preview, code, help}) as [slot, content] (slot)}
    {#if content}<div {slot}>{@render content()}</div>{/if}
  {/each}
</vyp-ha-section-card-editor>
