'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode} from 'react';
import {searchFilterIntent, type SearchFilterIntent, type SearchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import type {HaSearchFilters, SearchFilterEvent} from '@vypdev/ha-ui/search-filters';

export interface SearchFiltersProps extends Pick<HTMLAttributes<HaSearchFilters>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: SearchFiltersState;
  children?: ReactNode;
  actions?: ReactNode;
  onRequest?: (event: SearchFilterEvent) => void;
  onIntent?: (intent: SearchFilterIntent) => void;
}

export function SearchFilters({state, children, actions, onRequest, onIntent, ...attributes}: SearchFiltersProps) {
  const ref = useRef<HaSearchFilters>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== host) return;
      const detail = searchFilterIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(detail);
    };
    host.addEventListener('ha-search-filters-request', handle);
    return () => host.removeEventListener('ha-search-filters-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-search-filters', {...attributes, ref},
    actions === undefined ? null : createElement('div', {slot: 'actions'}, actions), children);
}
