'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {pickerIntent, type PickerIntent, type PickerState} from '@vypdev/ha-ui/picker-contracts';
import type {AreaPickerAddEvent, HaPicker, PickerEvent} from '@vypdev/ha-ui/picker';

export interface PickerProps extends Pick<HTMLAttributes<HaPicker>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: PickerState;
  onRequest?: (event: PickerEvent) => void;
  onIntent?: (intent: PickerIntent) => void;
  onAddAreaRequest?: (event: AreaPickerAddEvent) => void;
}

export function Picker({state, onRequest, onIntent, onAddAreaRequest, ...attributes}: PickerProps) {
  const ref = useRef<HaPicker>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: PickerEvent) => {
      if (event.composedPath()[0] !== host) return;
      const intent = pickerIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(intent);
    };
    const addArea = (event: AreaPickerAddEvent) => {
      if (event.composedPath()[0] === host) onAddAreaRequest?.(event);
    };
    host.addEventListener('ha-picker-request', handle);
    host.addEventListener('ha-area-picker-add-request', addArea);
    return () => {
      host.removeEventListener('ha-picker-request', handle);
      host.removeEventListener('ha-area-picker-add-request', addArea);
    };
  }, [onRequest, onIntent, onAddAreaRequest]);
  return createElement('vyp-ha-picker', {...attributes, ref});
}
