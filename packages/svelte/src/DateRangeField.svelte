<script lang="ts">
  import {onMount} from 'svelte';
  import {dateRangeIntent} from '@vypdev/ha-ui/date-range-field-contracts';
  import type {HaDateRangeField, DateRangeEvent} from '@vypdev/ha-ui/date-range-field';
  import type {DateRangeFieldProps} from './types.js';

  let {state, value, defaultValue = null, name = '', disabled = false, form,
    onValueRequest, onValueChange, id, class: className, style, dir, lang}: DateRangeFieldProps = $props();
  let element: HaDateRangeField;

  onMount(() => {
    const handle = (event: DateRangeEvent) => {
      if (event.composedPath()[0] !== element) return;
      const {value} = dateRangeIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    element.addEventListener('ha-date-range-request', handle);
    return () => element.removeEventListener('ha-date-range-request', handle);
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
<vyp-ha-date-range-field bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-date-range-field>
