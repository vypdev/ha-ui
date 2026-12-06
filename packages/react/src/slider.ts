'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {sliderIntent, type SliderState} from '@vypdev/ha-ui/slider-contracts';
import type {HaSlider, SliderEvent} from '@vypdev/ha-ui/slider';

export interface SliderProps extends Pick<HTMLAttributes<HaSlider>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: SliderState;
  value: number;
  defaultValue?: number;
  disabled?: boolean;
  name?: string;
  form?: string;
  onValueRequest?: (event: SliderEvent) => void;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
}

export function Slider({state, value, defaultValue, disabled = false, name = '', form,
  onValueRequest, onValueChange, onValueCommit, id, className, style, dir, lang}: SliderProps) {
  const ref = useRef<HaSlider>(null);
  useLayoutEffect(() => {
    const host = ref.current!;
    host.state = state;
    host.defaultValue = defaultValue ?? state.min;
    host.disabled = disabled;
    host.name = name;
    if (form === undefined) host.removeAttribute('form');
    else host.setAttribute('form', form);
    host.value = value;
  }, [state, value, defaultValue, disabled, name, form]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const request = (event: SliderEvent) => {
      if (event.composedPath()[0] !== host) return;
      const {value} = sliderIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    const commit = (event: SliderEvent) => {
      if (event.composedPath()[0] === host) onValueCommit?.(sliderIntent(event.detail).value);
    };
    host.addEventListener('ha-slider-request', request);
    host.addEventListener('ha-slider-commit', commit);
    return () => {
      host.removeEventListener('ha-slider-request', request);
      host.removeEventListener('ha-slider-commit', commit);
    };
  }, [onValueRequest, onValueChange, onValueCommit]);
  return createElement('vyp-ha-slider', {ref, id, className, style, dir, lang});
}
