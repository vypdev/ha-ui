<script lang="ts">
 import {untrack} from 'svelte';
 import Menu from '../../../packages/svelte/src/Menu.svelte';
 import Expansion from '../../../packages/svelte/src/Expansion.svelte';
 import type {TransientOptions} from '../transient-framework-fixture.js';
 let {options}:{options:TransientOptions}=$props();
 let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<TransientOptions>){current={...current,...patch};}
</script>
{#snippet leading()}<span>Icon</span>{/snippet}
{#snippet actions()}<button type="button" data-action>Secondary action</button>{/snippet}
{#if current.kind==='menu'}
 <Menu state={current.menu} onOpenRequest={current.onOpenRequest} onOpenChange={current.onOpenChange} onSelectRequest={current.onSelectRequest} onSelect={current.onSelect} id="bound-transient" class="transient" lang="en" dir="ltr" />
{:else}
 <Expansion state={current.expansion} onExpandedRequest={current.onExpandedRequest} onExpandedChange={current.onExpandedChange} leading={current.project?leading:undefined} actions={current.project?actions:undefined} id="bound-transient" class="transient" lang="en" dir="ltr"><input aria-label="Draft" value="Initial" /></Expansion>
{/if}
