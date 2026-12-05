import {html, nothing} from 'lit';
import {dataTableState, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import {searchFiltersState, type SearchFilterIntent, type SearchFiltersState, type SearchResults} from '@vypdev/ha-ui/search-filters-contracts';
import type {DataTableEvent} from '@vypdev/ha-ui/data-table';
import type {SearchFilterEvent} from '@vypdev/ha-ui/search-filters';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

const copy = {
  en: {title: 'Integration devices', search: 'Search devices', device: 'Device', area: 'Area', hall: 'Hall', office: 'Office',
    lamp: 'Lamp', thermostat: 'Thermostat', fan: 'Fan', add: 'Add device', loading: 'Loading devices…',
    empty: 'No matching devices', error: 'Could not load devices', retry: 'Retry', action: 'Last action'},
  es: {title: 'Dispositivos de la integración', search: 'Buscar dispositivos', device: 'Dispositivo', area: 'Área', hall: 'Entrada',
    office: 'Despacho', lamp: 'Lámpara', thermostat: 'Termostato', fan: 'Ventilador', add: 'Añadir dispositivo',
    loading: 'Cargando dispositivos…', empty: 'No hay dispositivos que coincidan', error: 'No se pudieron cargar los dispositivos',
    retry: 'Reintentar', action: 'Última acción'},
};

export interface SearchFiltersArgs {
  open: boolean;
  active: boolean;
  rtl: boolean;
  phase: SearchResults['phase'];
}
export const initialArgs: SearchFiltersArgs = {open: false, active: false, rtl: false, phase: 'ready'};

interface Model {
  search: SearchFiltersState;
  sort: DataTableState['sort'];
  phase: SearchResults['phase'];
  action: string;
}

export function renderExample(args: SearchFiltersArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  const text = copy[locale];
  const rows = [
    {id: 'lamp', area: 'hall', name: text.lamp},
    {id: 'thermostat', area: 'hall', name: text.thermostat},
    {id: 'fan', area: 'office', name: text.fan},
  ] as const;
  const controls: Model = {
    search: searchFiltersState({
      label: text.title, searchLabel: text.search, locale, filtersOpen: args.open,
      groups: [{id: 'area', label: text.area, options: [{id: 'hall', label: text.hall}, {id: 'office', label: text.office}],
        selected: args.active ? ['hall'] : []}],
      actions: [{id: 'add', label: text.add}],
    }), sort: null, phase: args.phase, action: '',
  };
  return catalogExample(controls, (model, update) => {
    const filter = model.search.groups[0].selected;
    const query = model.search.query.trim().toLocaleLowerCase(locale);
    const found = rows.filter(row => (!filter.length || filter.includes(row.area)) && row.name.toLocaleLowerCase(locale).includes(query));
    const results: SearchResults = model.phase === 'loading' ? {phase: 'loading', message: text.loading}
      : model.phase === 'error' ? {phase: 'error', message: text.error, retryLabel: text.retry}
        : model.phase === 'empty' || !found.length ? {phase: 'empty', message: text.empty} : {phase: 'ready', count: found.length};
    const search = searchFiltersState({...model.search, results});
    const table = dataTableState({
      label: text.title, locale, columns: [{id: 'device', label: text.device, sortable: true}, {id: 'area', label: text.area, showNarrow: true}],
      rows: found.map(row => ({id: row.id, cells: {device: row.name, area: text[row.area]}, openable: true})),
      sort: model.sort,
    });

    const accept = (intent: SearchFilterIntent) => {
      switch (intent.kind) {
        case 'query': update({...model, search: {...search, query: intent.value}, phase: 'ready'}); break;
        case 'filter-pane': update({...model, search: {...search, filtersOpen: intent.open}}); break;
        case 'filter': update({...model, search: {...search, groups: search.groups.map(group => ({...group, selected: intent.selected}))}, phase: 'ready'}); break;
        case 'clear-filters': update({...model, search: {...search, groups: search.groups.map(group => ({...group, selected: []}))}, phase: 'ready'}); break;
        case 'retry': update({...model, phase: 'ready'}); break;
        case 'action': update({...model, action: text.add}); break;
      }
    };
    return html`<div dir=${args.rtl ? 'rtl' : nothing}>
      <vyp-ha-search-filters .state=${search} @ha-search-filters-request=${(event: SearchFilterEvent) => accept(event.detail)}>
        <vyp-ha-data-table .state=${table} @ha-data-table-request=${(event: DataTableEvent) => {
          const intent = event.detail;
          if (intent.kind === 'sort') update({...model, sort: {column: intent.column, direction: intent.direction}});
          if (intent.kind === 'open-row') update({...model, action: String(table.rows.find(row => row.id === intent.rowId)?.cells.device ?? '')});
        }}></vyp-ha-data-table>
      </vyp-ha-search-filters>
      ${model.action ? html`<output aria-label=${text.action}>${model.action}</output>` : nothing}
    </div>`;
  });
}
