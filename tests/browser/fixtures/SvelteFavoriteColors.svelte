<script lang="ts">
  import {untrack} from 'svelte';
  import FavoriteColors from '../../../packages/svelte/src/FavoriteColors.svelte';
  import type {FavoriteColorsOptions} from '../favorite-colors-framework-fixture.js';
  let {options}: {options: FavoriteColorsOptions} = $props();
  let current = $state.raw(untrack(() => options));
  export function update(patch: Partial<FavoriteColorsOptions>) {current = {...current, ...patch};}
</script>

<FavoriteColors state={current.state} onRequest={current.onRequest} onIntent={current.onIntent}
  id="bound-favorites" class="favorites" lang="en" dir="ltr" />
