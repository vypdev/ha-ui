'use client';
import {createElement, useLayoutEffect, useRef, type HTMLAttributes} from 'react';
import {dataTableIntent, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {HaDataTable, DataTableEvent} from '@vypdev/ha-ui/data-table';

export interface DataTableProps extends Pick<HTMLAttributes<HaDataTable>, 'id' | 'className' | 'style' | 'dir' | 'lang'> {
  state: DataTableState;
  onRequest?: (event: DataTableEvent) => void;
  onIntent?: (intent: DataTableIntent) => void;
}

export function DataTable({state, onRequest, onIntent, ...attributes}: DataTableProps) {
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
    host.addEventListener('ha-data-table-request', handle);
    return () => host.removeEventListener('ha-data-table-request', handle);
  }, [onRequest, onIntent]);
  return createElement('vyp-ha-data-table', {...attributes, ref});
}
