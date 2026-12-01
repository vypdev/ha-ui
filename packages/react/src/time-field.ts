'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {timeFieldIntent, type TimeFieldState, type TimeFieldValue} from '@vypdev/ha-ui/time-field-contracts';
import type {HaTimeField, TimeFieldEvent} from '@vypdev/ha-ui/time-field';

export interface TimeFieldProps extends Pick<HTMLAttributes<HaTimeField>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: TimeFieldState;
  value: TimeFieldValue;
  defaultValue?: TimeFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: TimeFieldEvent) => void;
  onValueChange?: (value: TimeFieldValue) => void;
}

export function TimeField({state, value, defaultValue = null, name = '', disabled = false, form,
  onValueRequest, onValueChange, id, className, style, dir, lang}: TimeFieldProps) {
  const ref = useRef<HaTimeField>(null);
  useLayoutEffect(() => {
    const host = ref.current!;
    host.state = state;
    host.defaultValue = defaultValue;
    host.name = name;
    host.disabled = disabled;
    if (form === undefined) host.removeAttribute('form');
    else host.setAttribute('form', form);
    host.value = value;
  }, [state, value, defaultValue, name, disabled, form]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: TimeFieldEvent) => {
      if (event.composedPath()[0] !== host) return;
      const {value} = timeFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    host.addEventListener('ha-time-value-request', handle);
    return () => host.removeEventListener('ha-time-value-request', handle);
  }, [onValueRequest, onValueChange]);
  return createElement('vyp-ha-time-field', {ref, id, className, style, dir, lang});
}
