<script lang="ts">
  import type {HaSectionsView} from '@vypdev/ha-ui/sections';
  import type {SectionsViewProps} from './types.js';

  let {state, sections, header, footer, id, class: className, style, dir, lang}: SectionsViewProps = $props();
  let host: HaSectionsView;
  $effect(() => {host.state = state;});
</script>

<vyp-ha-sections-view bind:this={host} {id} class={className} {style} {dir} {lang}>
  {#if header}<div slot="header">{@render header()}</div>{/if}
  {#each Object.entries(sections ?? {}) as [id, content] (id)}
    <div slot={id}>{@render content()}</div>
  {/each}
  {#if footer}<div slot="footer">{@render footer()}</div>{/if}
</vyp-ha-sections-view>
