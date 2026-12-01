<script lang="ts">
 import {untrack} from 'svelte';
 import Progress from '../../../packages/svelte/src/Progress.svelte';
 import type {ProgressOptions} from '../progress-framework-fixture.js';
 let {options}:{options:ProgressOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<ProgressOptions>){current={...current,...patch};}
</script>
{#if current.visible}<Progress state={current.state} lang={current.lang} style="--vyp-ha-motion-duration:0ms" />{/if}
