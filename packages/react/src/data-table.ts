'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode} from 'react';
import {dataTableIntent, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';
import {searchFilterIntent, type SearchFilterIntent} from '@vypdev/ha-ui/search-filters-contracts';
import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';

export interface DataTableProps extends Pick<HTMLAttributes<HaDataTable>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: DataTableState;
  children?: ReactNode;
  searchAction?: ReactNode;
  onRequest?: (event: DataTableEvent) => void;
  onIntent?: (intent: DataTableIntent) => void;
  onSearchRequest?: (event: SearchFilterEvent) => void;
  onSearchIntent?: (intent: SearchFilterIntent) => void;
}

export function DataTable({state, children, searchAction, onRequest, onIntent, onSearchRequest, onSearchIntent, ...attributes}: DataTableProps) {
  const ref = useRef<HaDataTable>(null);
  useLayoutEffect(() => {ref.current!.state = state;}, [state]);
  useLayoutEffect(() => {
    const host = ref.current!;
    const handle = (event: DataTableEvent) => {
      if (event.composedPath()[0] !== host) return;
      const intent = dataTableIntent(event.detail);
      onRequest?.(event);
      if (!event.defaultPrevented) onIntent?.(intent);
    };
    const handleSearch = (event: SearchFilterEvent) => {
      if (event.composedPath()[0] !== host) return;
      const intent = searchFilterIntent(event.detail);
      onSearchRequest?.(event);
      if (!event.defaultPrevented) onSearchIntent?.(intent);
    };
    host.addEventListener('ha-data-table-request', handle);
    host.addEventListener('ha-search-filters-request', handleSearch);
    return () => {
      host.removeEventListener('ha-data-table-request', handle);
      host.removeEventListener('ha-search-filters-request', handleSearch);
    };
  }, [onRequest, onIntent, onSearchRequest, onSearchIntent]);
  return createElement('vyp-ha-data-table', {...attributes, ref},
    searchAction ? createElement('div', {slot: 'search-action'}, searchAction) : null, children);
}
