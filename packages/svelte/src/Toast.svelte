<script lang="ts">
  import {onMount} from 'svelte';
  import {toastIntent} from '@vypdev/ha-ui/toast-contracts';
  import type {HaToast, ToastRequestEvent} from '@vypdev/ha-ui/toast';
  import type {ToastProps} from './types.js';

  let {state, onRequest, onIntent, id, class: className, style, dir, lang}: ToastProps = $props();
  let host: HaToast;
  $effect(() => {host.state = state;});
  onMount(() => {
    const handle = (event: ToastRequestEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = toastIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-toast-request', handle);
    return () => host.removeEventListener('ha-toast-request', handle);
  });
</script>
<vyp-ha-toast bind:this={host} {id} class={className} {style} {dir} {lang}></vyp-ha-toast>
