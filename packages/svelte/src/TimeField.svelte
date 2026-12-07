<script lang="ts">
  import {onMount} from 'svelte';
  import {timeFieldIntent} from '@vypdev/ha-ui/time-field-contracts';
  import type {HaTimeField, TimeFieldEvent} from '@vypdev/ha-ui/time-field';
  import type {TimeFieldProps} from './types.js';

  let {state, value, defaultValue = null, name = '', disabled = false, form,
    onValueRequest, onValueChange, id, class: className, style, dir, lang}: TimeFieldProps = $props();
  let element: HaTimeField;

  onMount(() => {
    const handle = (event: TimeFieldEvent) => {
      if (event.composedPath()[0] !== element) return;
      const {value} = timeFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    element.addEventListener('ha-time-value-request', handle);
    return () => element.removeEventListener('ha-time-value-request', handle);
  });

  $effect(() => {
    element.state = state;
    element.defaultValue = defaultValue;
    element.name = name;
    element.disabled = disabled;
    if (form === undefined) element.removeAttribute('form');
    else element.setAttribute('form', form);
    element.value = value;
  });
</script>
<vyp-ha-time-field bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-time-field>
