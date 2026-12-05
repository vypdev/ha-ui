<script lang="ts">
  import {onMount} from 'svelte';
  import {numberFieldIntent} from '@vypdev/ha-ui/number-field-contracts';
  import type {HaNumberField, NumberFieldEvent} from '@vypdev/ha-ui/number-field';
  import type {NumberFieldProps} from './types.js';

  let {state, value, defaultValue = null, name = '', disabled = false, form,
    onValueRequest, onValueChange, id, class: className, style, dir, lang}: NumberFieldProps = $props();
  let element: HaNumberField;

  onMount(() => {
    const handle = (event: NumberFieldEvent) => {
      if (event.composedPath()[0] !== element) return;
      const {value} = numberFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    element.addEventListener('ha-number-value-request', handle);
    return () => element.removeEventListener('ha-number-value-request', handle);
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
<vyp-ha-number-field bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-number-field>
