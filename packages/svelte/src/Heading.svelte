<script lang="ts">
  import {onMount} from 'svelte';
  import {headingIntent} from '@vypdev/ha-ui/dashboard-contracts';
  import type {HaHeading, HeadingEvent} from '@vypdev/ha-ui/dashboard';
  import type {HeadingProps} from './types.js';
  let {state, children, onRequest, onIntent, id, class: className, style, dir, lang}: HeadingProps = $props();
  let host: HaHeading;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: HeadingEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = headingIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-heading-request', handle);
    return () => host.removeEventListener('ha-heading-request', handle);
  });
</script>

<vyp-ha-heading bind:this={host} {id} class={className} {style} {dir} {lang}>
  {@render children?.()}
</vyp-ha-heading>
