<script lang="ts">
  import type {HaMasonryView} from '@vypdev/ha-ui/masonry-view';
  import type {MasonryViewProps} from './types.js';

  let {state, cards, id, class: className, style, dir, lang}: MasonryViewProps = $props();
  let host: HaMasonryView;
  $effect(() => {host.state = state;});
</script>

<vyp-ha-masonry-view bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#each Object.entries(cards ?? {}) as [id, content] (id)}
    <div slot={id}>{@render content()}</div>
  {/each}
</vyp-ha-masonry-view>
