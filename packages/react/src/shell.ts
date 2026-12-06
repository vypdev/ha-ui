'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode} from 'react';
import {shellIntent, type ShellIntent, type ShellState} from '@vypdev/ha-ui/shell-contracts';
import type {HaAppShell, ShellRequestEvent} from '@vypdev/ha-ui/shell';

export interface AppShellProps extends Pick<HTMLAttributes<HaAppShell>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: ShellState;
  children?: ReactNode;
  sidebar?: ReactNode;
  sidebarControl?: ReactNode;
  sidebarFooter?: ReactNode;
  leading?: ReactNode;
  sectionNavigation?: ReactNode;
  actions?: ReactNode;
  floatingActions?: ReactNode;
  onRequest?: (event: ShellRequestEvent) => void;
  onIntent?: (intent: ShellIntent) => void;
}

export function AppShell({state, children, sidebar, sidebarControl, sidebarFooter, leading, sectionNavigation, actions, floatingActions, onRequest, onIntent, ...attributes}: AppShellProps) {
  const ref = useRef<HaAppShell>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: ShellRequestEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = shellIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-shell-request', handle);
    return () => host.removeEventListener('ha-shell-request', handle);
  }, [onRequest, onIntent]);
  const slot = (name: string, value: ReactNode) => value === undefined ? null : createElement('div', {slot: name}, value);
  return createElement('vyp-ha-app-shell', {...attributes, ref},
    slot('sidebar', sidebar), slot('sidebar-control', sidebarControl), slot('sidebar-footer', sidebarFooter),
    slot('leading', leading), slot('section-navigation', sectionNavigation), slot('actions', actions),
    slot('floating-actions', floatingActions), children);
}
