<script lang="ts">
  import {onMount} from 'svelte';
  import type {HaSections, SectionCardsReorderEvent} from '@vypdev/ha-ui/sections';
  import type {SectionsProps} from './types.js';
  let {state, cards, onReorderRequest, id, class: className, style, dir, lang}: SectionsProps = $props();
  let host: HaSections;
  onMount(() => {
    const handle = (event: SectionCardsReorderEvent) => {
      if (event.composedPath()[0] === host) onReorderRequest?.(event);
    };
    host.addEventListener('ha-section-cards-reorder-request', handle);
    return () => host.removeEventListener('ha-section-cards-reorder-request', handle);
  });
  $effect(() => {host.state = state;});
</script>

<vyp-ha-sections bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#each Object.entries(cards ?? {}) as [id, content] (id)}
    <div slot={id}>{@render content()}</div>
  {/each}
</vyp-ha-sections>
