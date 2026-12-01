<script lang="ts">
  import {onMount} from 'svelte';
  import {dataTableIntent} from '@vypdev/ha-ui/data-table-contracts';
  import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
  import type {DataTableProps} from './types.js';

  let {state, onRequest, onIntent, id, class: className, style, dir, lang}: DataTableProps = $props();
  let host: HaDataTable;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: DataTableEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = dataTableIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-data-table-request', handle);
    return () => host.removeEventListener('ha-data-table-request', handle);
  });
</script>
<vyp-ha-data-table bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-data-table>
