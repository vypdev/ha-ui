'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {toastIntent, type ToastIntent, type ToastState} from '@vypdev/ha-ui/toast-contracts';
import type {HaToast, ToastRequestEvent} from '@vypdev/ha-ui/toast';

export interface ToastProps extends Pick<HTMLAttributes<HaToast>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: ToastState;
  onRequest?: (event: ToastRequestEvent) => void;
  onIntent?: (intent: ToastIntent) => void;
}

export function Toast({state, onRequest, onIntent, ...attributes}: ToastProps) {
  const ref = useRef<HaToast>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: ToastRequestEvent) => {
      if (event.composedPath()[0] !== host) return;
      const intent = toastIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(intent);
    };
    host.addEventListener('ha-toast-request', handle);
    return () => host.removeEventListener('ha-toast-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-toast', {...attributes, ref});
}
