<script lang="ts">
 import {untrack} from 'svelte';
 import RadioGroup from '../../../packages/svelte/src/RadioGroup.svelte';
 import type {RadioGroupOptions} from '../radio-group-framework-fixture.js';
 let {options}:{options:RadioGroupOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<RadioGroupOptions>){current={...current,...patch};}
</script>
<RadioGroup {...current} id="bound-radio-group" class="choice" dir="ltr" lang="en" />
