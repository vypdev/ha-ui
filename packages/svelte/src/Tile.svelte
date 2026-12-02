<script lang="ts">
  import {onMount} from 'svelte';
  import {tileIntent} from '@vypdev/ha-ui/dashboard-contracts';
  import type {HaTile, TileEvent} from '@vypdev/ha-ui/dashboard';
  import type {TileProps} from './types.js';
  let {state, children, inlineFeatures, onRequest, onIntent, id, class: className, style, dir, lang}: TileProps = $props();
  let host: HaTile;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: TileEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = tileIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-tile-request', handle);
    return () => host.removeEventListener('ha-tile-request', handle);
  });
</script>

<vyp-ha-tile bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if inlineFeatures}<div slot="inline-features">{@render inlineFeatures()}</div>{/if}
  {@render children?.()}
</vyp-ha-tile>
