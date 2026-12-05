<script lang="ts">
  import {onMount} from 'svelte';
  import {searchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
  import type {HaSearchFilters, SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
  import type {SearchFiltersProps} from './types.js';
  let {state, children, actions, onRequest, onIntent, id, class: className, style, dir, lang}: SearchFiltersProps = $props();
  let host: HaSearchFilters;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = searchFilterIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-search-filters-request', handle);
    return () => host.removeEventListener('ha-search-filters-request', handle);
  });
</script>

<vyp-ha-search-filters bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if actions}<div slot="actions">{@render actions()}</div>{/if}
  {@render children?.()}
</vyp-ha-search-filters>
