<script lang="ts">
  import {untrack} from 'svelte';
  import IconButton from '../../../packages/svelte/src/IconButton.svelte';
  import type {IconButtonOptions} from '../icon-button-framework-fixture.js';
  let {options}:{options:IconButtonOptions}=$props();
  let current=$state.raw(untrack(()=>options));
  export function update(patch:Partial<IconButtonOptions>){current={...current,...patch};}
</script>
{#snippet icon()}<span>+</span>{/snippet}
<IconButton {...current} icon={current.icons?icon:undefined} id="bound-icon-button" class="action" lang="en" dir="ltr" />
