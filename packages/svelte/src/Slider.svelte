<script lang="ts">
  import {onMount} from 'svelte';
  import {sliderIntent} from '@vypdev/ha-ui/slider-contracts';
  import type {HaSlider, SliderEvent} from '@vypdev/ha-ui/slider';
  import type {SliderProps} from './types.js';

  let {state, value, defaultValue, disabled = false, name = '', form,
    onValueRequest, onValueChange, onValueCommit, id, class: className, style, dir, lang}: SliderProps = $props();
  let element: HaSlider;

  onMount(() => {
    const request = (event: SliderEvent) => {
      if (event.composedPath()[0] !== element) return;
      const {value} = sliderIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    const commit = (event: SliderEvent) => {
      if (event.composedPath()[0] === element) onValueCommit?.(sliderIntent(event.detail).value);
    };
    element.addEventListener('ha-slider-request', request);
    element.addEventListener('ha-slider-commit', commit);
    const host = element;
    return () => {
      host.removeEventListener('ha-slider-request', request);
      host.removeEventListener('ha-slider-commit', commit);
    };
  });

  $effect(() => {
    element.state = state;
    element.defaultValue = defaultValue ?? state.min;
    element.disabled = disabled;
    element.name = name;
    if (form === undefined) element.removeAttribute('form');
    else element.setAttribute('form', form);
    element.value = value;
  });
</script>
<vyp-ha-slider bind:this={element} {id} class={className} {style} {dir} {lang}></vyp-ha-slider>
