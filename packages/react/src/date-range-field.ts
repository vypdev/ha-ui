'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {dateRangeIntent, type DateRangeFieldState, type DateRangeValue} from '@vypdev/ha-ui/date-range-field-contracts';
import type {HaDateRangeField, DateRangeEvent} from '@vypdev/ha-ui/date-range-field';

export interface DateRangeFieldProps extends Pick<HTMLAttributes<HaDateRangeField>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: DateRangeFieldState;
  value: DateRangeValue;
  defaultValue?: DateRangeValue;
  name?: string;
  disabled?: boolean;
  form?: string;
  onValueRequest?: (event: DateRangeEvent) => void;
  onValueChange?: (value: DateRangeValue) => void;
}

export function DateRangeField({state, value, defaultValue = null, name = '', disabled = false, form,
  onValueRequest, onValueChange, id, className, style, dir, lang}: DateRangeFieldProps) {
  const ref = useRef<HaDateRangeField>(null);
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
    const handle = (event: DateRangeEvent) => {
      if (event.composedPath()[0] !== host) return;
      const {value} = dateRangeIntent(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(value);
    };
    host.addEventListener('ha-date-range-request', handle);
    return () => host.removeEventListener('ha-date-range-request', handle);
  }, [onValueRequest, onValueChange]);
  return createElement('vyp-ha-date-range-field', {ref, id, className, style, dir, lang});
}
