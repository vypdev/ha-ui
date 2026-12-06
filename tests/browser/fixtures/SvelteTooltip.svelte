<script lang="ts">
 import {untrack} from 'svelte';
 import Tooltip from '../../../packages/svelte/src/Tooltip.svelte';
 import Button from '../../../packages/svelte/src/Button.svelte';
 import {buttonState} from '../../../packages/core/src/button-contracts.js';
 import type {TooltipOptions} from '../tooltip-framework-fixture.js';
 let {options}:{options:TooltipOptions}=$props();
 let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<TooltipOptions>){current={...current,...patch};}
</script>
{#snippet trigger()}{#if current.customTrigger}<Button state={buttonState({label:'More information'})} />{:else}<button type="button">More information</button>{/if}{/snippet}
<Tooltip {...current} children={current.trigger?trigger:undefined} id="bound-tooltip" class="help" lang="en" dir="ltr" />
