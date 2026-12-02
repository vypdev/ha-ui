<script lang="ts">
  import {onMount} from 'svelte';
  import {dataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
  import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
  import {searchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
  import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
  import type {DataTableProps} from './types.js';

  let {state, children, searchAction, onRequest, onIntent, onSearchRequest, onSearchIntent, id, class: className, style, dir, lang}: DataTableProps = $props();
  let host: HaDataTable;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: DataTableEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = dataTableIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    const handleSearch = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = searchFilterIntent(event.detail);
      onSearchRequest?.(event);
      if (!event.defaultPrevented) onSearchIntent?.(detail);
    };
    host.addEventListener('ha-data-table-request', handle);
    host.addEventListener('ha-search-filters-request', handleSearch);
    return () => {
      host.removeEventListener('ha-data-table-request', handle);
      host.removeEventListener('ha-search-filters-request', handleSearch);
    };
  });
</script>
<vyp-ha-data-table bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if searchAction}<div slot="search-action">{@render searchAction()}</div>{/if}
  {@render children?.()}
</vyp-ha-data-table>
