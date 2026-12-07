<script lang="ts">
 import {untrack} from 'svelte';
 import SettingsSection from '../../../packages/svelte/src/SettingsSection.svelte';
 import FormRow from '../../../packages/svelte/src/FormRow.svelte';
 import PageActions from '../../../packages/svelte/src/PageActions.svelte';
 import type {SettingsOptions} from '../settings-framework-fixture.js';
 let {options}:{options:SettingsOptions}=$props();let current=$state.raw(untrack(()=>options));
 export function update(patch:Partial<SettingsOptions>){current={...current,...patch};}
</script>
{#snippet prefix()}<span>Prefix</span>{/snippet}
<SettingsSection state={current.section}>
 <FormRow state={current.row} prefix={current.project?prefix:undefined}>{#if current.project}<input aria-label="App name" />{/if}</FormRow>
 <PageActions state={current.actions}>{#if current.project}<button onclick={current.onSave}>Save</button>{/if}</PageActions>
</SettingsSection>
