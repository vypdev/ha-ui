'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {dateFieldIntent, type DateFieldState, type DateFieldValue} from '@vypdev/ha-ui/date-field-contracts';
import type {HaDateField, DateFieldEvent} from '@vypdev/ha-ui/date-field';

export interface DateFieldProps extends Pick<HTMLAttributes<HaDateField>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: DateFieldState;
  value: DateFieldValue;
  defaultValue?: DateFieldValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: DateFieldEvent) => void;
  onValueChange?: (value: DateFieldValue) => void;
}

export function DateField({state, value, defaultValue = null, name = '', disabled = false, form,
  onValueRequest, onValueChange, id, className, style, dir, lang}: DateFieldProps) {
  const ref = useRef<HaDateField>(null);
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
    const handle = (event: DateFieldEvent) => {
      if (event.composedPath()[0] !== host) return;
      const {value} = dateFieldIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    host.addEventListener('ha-date-value-request', handle);
    return () => host.removeEventListener('ha-date-value-request', handle);
  }, [onValueRequest, onValueChange]);
  return createElement('vyp-ha-date-field', {ref, id, className, style, dir, lang});
}
