<script lang="ts">
  import type {TileFeaturesProps} from './types.js';
  let {position = 'bottom', children, id, class: className, style, dir, lang}: TileFeaturesProps = $props();
</script>

<vyp-ha-tile-features {position} {id} class={className} {style} {dir} {lang}>
  {@render children?.()}
</vyp-ha-tile-features>
