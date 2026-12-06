<script lang="ts">
  import type {HaStateDisplay} from '@vypdev/ha-ui/dashboard';
  import type {StateDisplayProps} from './types.js';
  let {state, id, class: className, style, dir, lang}: StateDisplayProps = $props();
  let host: HaStateDisplay;
  $effect(() => {host.state = state;});
</script>

<vyp-ha-state-display bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-state-display>
