<script lang="ts">
  import {untrack} from 'svelte';
  import {ButtonToggleGroup} from '../../../packages/svelte/src/index.js';
  import type {GroupOptions} from '../button-toggle-group-framework-fixture.js';
  let {options}: {options: GroupOptions} = $props();
  let current = $state.raw(untrack(() => options));
  export function update(patch: Partial<GroupOptions>) {
    current = {...current, ...patch};
  }
</script>

<ButtonToggleGroup {...current} id="bound-toggle-group" class="choice" dir="rtl" lang="ar" />
