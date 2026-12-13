'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {buttonToggleGroupRequest, type ButtonToggleGroupRequest, type ButtonToggleGroupState, type ButtonToggleGroupValue} from '@vypdev/ha-ui/button-toggle-group-contracts';
import type {ButtonToggleGroupEvent, HaButtonToggleGroup} from '@vypdev/ha-ui/button-toggle-group';

export interface ButtonToggleGroupProps extends Pick<HTMLAttributes<HaButtonToggleGroup>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: ButtonToggleGroupState;
  value: ButtonToggleGroupValue;
  onValueRequest?: (event: ButtonToggleGroupEvent) => void;
  onValueChange?: (value: ButtonToggleGroupRequest['value']) => void;
}

export function ButtonToggleGroup({state, value, onValueRequest, onValueChange, id, className, style, dir, lang}: ButtonToggleGroupProps) {
  const element = useRef<HaButtonToggleGroup | null>(null);
  useLayoutEffect(() => {
    const host = element.current!;
    host.state = state;
    host.value = value;
  }, [state, value]);
  useLayoutEffect(() => {
    const host = element.current!;
    const handle = (event: ButtonToggleGroupEvent) => {
      if (event.composedPath()[0] !== host) return;
      const request = buttonToggleGroupRequest(event.detail);
      onValueRequest?.(event);
      if (!event.defaultPrevented) onValueChange?.(request.value);
    };
    host.addEventListener('ha-button-toggle-request', handle);
    return () => host.removeEventListener('ha-button-toggle-request', handle);
  }, [onValueRequest, onValueChange]);
  return createElement('vyp-ha-button-toggle-group', {ref: element, id, className, style, dir, lang});
}
