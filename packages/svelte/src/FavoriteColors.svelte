<script lang="ts">
  import {onMount} from 'svelte';
  import {favoriteColorIntent} from '@vypdev/ha-ui/favorite-colors-contracts';
  import type {FavoriteColorEvent, HaFavoriteColors} from '@vypdev/ha-ui/favorite-colors';
  import type {FavoriteColorsProps} from './types.js';
  let {state, onRequest, onIntent, id, class: className, style, dir, lang}: FavoriteColorsProps = $props();
  let host: HaFavoriteColors;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: FavoriteColorEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = favoriteColorIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-favorite-color-request', handle);
    return () => host.removeEventListener('ha-favorite-color-request', handle);
  });
</script>

<vyp-ha-favorite-colors bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-favorite-colors>
