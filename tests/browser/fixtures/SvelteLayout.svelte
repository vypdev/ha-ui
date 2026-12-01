<script lang="ts">
 import {untrack} from 'svelte';
 import Grid from '../../../packages/svelte/src/Grid.svelte';
 import Sections from '../../../packages/svelte/src/Sections.svelte';
 import {sectionsState} from '../../../packages/core/src/sections-contracts.js';
 import {dashboard} from '../layout-framework-fixture.js';
 import Row from '../../../packages/svelte/src/Row.svelte';
 import type {LayoutOptions} from '../layout-framework-fixture.js';
 const emptyDashboard=sectionsState({});
 let {options}:{options:LayoutOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<LayoutOptions>){current={...current,...patch};}
</script>
{#snippet leading()}<span>Prep</span>{/snippet}
{#snippet trailing()}<button onclick={current.onReview}>Review row</button>{/snippet}
{#snippet main()}
<Grid state={current.grid}><div role="list">
 <Row state={current.row} leading={current.project?leading:undefined} trailing={current.project?trailing:undefined} />
</div></Grid>
{/snippet}
<Sections state={current.dashboard??dashboard} cards={{main}}/>

<Sections id="empty-sections" state={emptyDashboard}></Sections>
