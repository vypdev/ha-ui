<script lang="ts">
 import {untrack} from 'svelte';
 import {InteractiveRow,List} from '../../../packages/svelte/src/index.js';
 import type {InteractiveRowState,ListState} from '../../../packages/core/src/interactive-row-contracts.js';
 import type {InteractiveMode,InteractiveOptions} from '../interactive-list-framework-fixture.js';
 let {mode,options}:{mode:InteractiveMode;options:InteractiveOptions}=$props();let current=$state(untrack(()=>options));
 export function update(patch:Partial<InteractiveOptions>){current={...current,...patch};}
</script>
{#snippet leading()}<span>+</span>{/snippet}
{#snippet trailing()}<span>Meta</span>{/snippet}
{#snippet secondary()}<button type="button" data-secondary onclick={()=>current.onSecondary?.()}>More actions</button>{/snippet}
{#if mode==='row'}
 <InteractiveRow state={current.state as InteractiveRowState} onPressRequest={current.onPressRequest} onPress={current.onPress} leading={current.icons?leading:undefined} trailing={current.icons?trailing:undefined} secondary={current.secondary?secondary:undefined} id="bound-interactive" class="action" lang="en" dir="ltr" />
{:else}
 <List state={current.state as ListState} onPressRequest={current.onPressRequest} onPress={current.onPress} leading={current.icons?{general:leading}:undefined} trailing={current.icons?{general:trailing}:undefined} secondary={current.secondary?{general:secondary}:undefined} id="bound-interactive" class="action" lang="en" dir="ltr" />
{/if}
