<script lang="ts">
 import {untrack} from 'svelte';
 import Radio from '../../../packages/svelte/src/Radio.svelte';
 import type {RadioOptions} from '../radio-framework-fixture.js';
 let {options}:{options:RadioOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<RadioOptions>){current={...current,...patch};}
</script>
<Radio {...current} id="bound-radio" class="choice" dir="ltr" lang="en" />
