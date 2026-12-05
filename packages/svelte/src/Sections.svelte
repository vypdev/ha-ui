<script lang="ts">
  import type {HaSections} from '@vypdev/ha-ui/sections';
  import type {SectionsProps} from './types.js';
  let {state, cards, id, class: className, style, dir, lang}: SectionsProps = $props();
  let host: HaSections;
  $effect(() => {host.state = state;});
</script>

<vyp-ha-sections bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#each Object.entries(cards ?? {}) as [id, content] (id)}
    <div slot={id}>{@render content()}</div>
  {/each}
</vyp-ha-sections>
