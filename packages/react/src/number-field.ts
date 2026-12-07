'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {numberFieldIntent, type NumberFieldState, type NumberFieldValue} from '@vypdev/ha-ui/number-field-contracts';
import type {HaNumberField, NumberFieldEvent} from '@vypdev/ha-ui/number-field';

export interface NumberFieldProps extends Pick<HTMLAttributes<HaNumberField>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: NumberFieldState;
  value: NumberFieldValue;
  defaultValue?: NumberFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: NumberFieldEvent) => void;
  onValueChange?: (value: NumberFieldValue) => void;
}

export function NumberField({state, value, defaultValue = null, name = '', disabled = false, form,
  onValueRequest, onValueChange, id, className, style, dir, lang}: NumberFieldProps) {
  const ref = useRef<HaNumberField>(null);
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
    const handle = (event: NumberFieldEvent) => {
      if (event.composedPath()[0] !== host) return;
      const {value} = numberFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    host.addEventListener('ha-number-value-request', handle);
    return () => host.removeEventListener('ha-number-value-request', handle);
  }, [onValueRequest, onValueChange]);
  return createElement('vyp-ha-number-field', {ref, id, className, style, dir, lang});
}
