<script lang="ts">
 import {untrack} from 'svelte';
 import Switch from '../../../packages/svelte/src/Switch.svelte';
 import type {SwitchOptions} from '../switch-framework-fixture.js';
 let {options}:{options:SwitchOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<SwitchOptions>){current={...current,...patch};}
</script>
<Switch {...current} id="bound-switch" class="choice" dir="ltr" lang="en" />
