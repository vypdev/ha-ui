<script lang="ts">
  import {onMount} from 'svelte';
  import type {HaSectionsView, SectionsReorderEvent, SectionCardTransferEvent, SectionCreateEvent} from '@vypdev/ha-ui/sections';
  import type {SectionsViewProps} from './types.js';

  let {state, sections, header, footer, onReorderRequest, onTransferRequest, onCreateRequest, id, class: className, style, dir, lang}: SectionsViewProps = $props();
  let host: HaSectionsView;
  onMount(() => {
    const handle = (event: SectionsReorderEvent) => {
      if (event.composedPath()[0] === host) onReorderRequest?.(event);
    };
    const transfer = (event: SectionCardTransferEvent) => {
      if (event.composedPath()[0] === host) onTransferRequest?.(event);
    };
    const create = (event: SectionCreateEvent) => {
      if (event.composedPath()[0] === host) onCreateRequest?.(event);
    };
    host.addEventListener('ha-sections-reorder-request', handle);
    host.addEventListener('ha-section-card-transfer-request', transfer);
    host.addEventListener('ha-section-create-request', create);
    return () => {
      host.removeEventListener('ha-sections-reorder-request', handle);
      host.removeEventListener('ha-section-card-transfer-request', transfer);
      host.removeEventListener('ha-section-create-request', create);
    };
  });
  $effect(() => {host.state = state;});
</script>

<vyp-ha-sections-view bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if header}<div slot="header">{@render header()}</div>{/if}
  {#each Object.entries(sections ?? {}) as [id, content] (id)}
    <div slot={id}>{@render content()}</div>
  {/each}
  {#if footer}<div slot="footer">{@render footer()}</div>{/if}
</vyp-ha-sections-view>
