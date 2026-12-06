<script lang="ts">
  import {onMount} from 'svelte';
  import {dateFieldIntent} from '@vypdev/ha-ui/date-field-contracts';
  import type {HaDateField, DateFieldEvent} from '@vypdev/ha-ui/date-field';
  import type {DateFieldProps} from './types.js';

  let {state, value, defaultValue = null, name = '', disabled = false, form,
    onValueRequest, onValueChange, id, class: className, style, dir, lang}: DateFieldProps = $props();
  let element: HaDateField;

  onMount(() => {
    const handle = (event: DateFieldEvent) => {
      if (event.composedPath()[0] !== element) return;
      const {value} = dateFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    element.addEventListener('ha-date-value-request', handle);
    return () => element.removeEventListener('ha-date-value-request', handle);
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
<vyp-ha-date-field bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-date-field>
