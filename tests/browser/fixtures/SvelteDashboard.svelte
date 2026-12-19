<script lang="ts">
  import {untrack} from 'svelte';
  import {Heading, StateDisplay, Tile, TileFeatures} from '../../../packages/svelte/src/index.js';
  import type {DashboardOptions} from '../dashboard-framework-fixture.js';
  let {options}: {options: DashboardOptions} = $props();
  let current = $state.raw(untrack(() => options));
  export function update(patch: Partial<DashboardOptions>) {current = {...current, ...patch};}
</script>
{#snippet badge()}<span>Projected badge</span>{/snippet}
{#snippet features()}<TileFeatures position="inline"><p>Feature settings</p><p>Extra settings</p></TileFeatures>{/snippet}
{#snippet inline()}<span>Inline adjustment</span>{/snippet}
<Heading state={current.heading} onRequest={current.onHeadingRequest} onIntent={current.onHeadingIntent} children={current.project ? badge : undefined}/>
<Tile state={current.tile} onRequest={current.onTileRequest} onIntent={current.onTileIntent}
  children={current.project ? features : undefined} inlineFeatures={current.project ? inline : undefined}/>
<StateDisplay state={current.display}/>
