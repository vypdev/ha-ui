<script lang="ts">
  import {untrack} from 'svelte';
  import Chip from '../../../packages/svelte/src/Chip.svelte';
  import ChipSet from '../../../packages/svelte/src/ChipSet.svelte';
  import Badge from '../../../packages/svelte/src/Badge.svelte';
  import type {ChipBadgeOptions} from '../chip-badge-framework-fixture.js';
  let {options}: {options: ChipBadgeOptions} = $props();
  let current = $state.raw(untrack(() => options));
  export function update(patch: Partial<ChipBadgeOptions>) {current = {...current, ...patch};}
</script>
{#if current.kind === 'chip'}
  <ChipSet aria-label="Bound chips">
    <Chip state={current.chip} onRequest={current.onRequest} onIntent={current.onIntent} id="bound-compact" class="compact" lang="en" dir="ltr" />
  </ChipSet>
{:else}
  <Badge state={current.badge} onPressRequest={current.onRequest} onPress={current.onIntent} id="bound-compact" class="compact" lang="en" dir="ltr" />
{/if}
