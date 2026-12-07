import {html, nothing} from 'lit';
import {dataTableState, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';
import type {DataTableEvent} from '@vypdev/ha-ui/data-table';
import {catalogExample} from './catalog-example.js';
import {catalogSettings} from './catalog-state.js';

export interface DataTableArgs {
  grouped: boolean;
  selection: boolean;
  narrow: boolean;
  rtl: boolean;
  disabled: boolean;
  empty: boolean;
  current: DataTableState | null;
  command: string;
}

export const initialArgs: DataTableArgs = {grouped: false, selection: false, narrow: false, rtl: false, disabled: false, empty: false, current: null, command: ''};

const labels = {
  en: {entities: 'Integration devices', entity: 'Entity', device: 'Device', area: 'Area', integration: 'Integration', state: 'State',
    details: 'Details', edit: 'Edit', lastAction: 'Last action', kitchen: 'Kitchen', utility: 'Utility room', lounge: 'Living room'},
  es: {entities: 'Dispositivos de la integración', entity: 'Entidad', device: 'Dispositivo', area: 'Área', integration: 'Integración', state: 'Estado',
    details: 'Detalles', edit: 'Editar', lastAction: 'Última acción', kitchen: 'Cocina', utility: 'Lavadero', lounge: 'Salón'},
};
const devicePath = 'M3 5H21V19H3ZM5 7V17H19V7ZM7 9H12V15H7ZM14 10H17V14H14Z';

function initialState(args: DataTableArgs, locale: keyof typeof labels): DataTableState {
  const t = labels[locale];
  const columns = [
    {id: 'entity', label: t.entity, sortable: true}, {id: 'device', label: t.device, sortable: true, groupable: true},
    {id: 'area', label: t.area, sortable: true, groupable: true}, {id: 'integration', label: t.integration, sortable: true, groupable: true},
    {id: 'enabled', label: t.state, sortable: true, showNarrow: true},
  ];
  const rows = [
    {id: 'light-2', cells: {entity: 'Lamp 2', device: 'Lights', area: t.lounge, integration: 'Matter', enabled: true}},
    {id: 'light-10', cells: {entity: 'Lamp 10', device: 'Lights', area: t.lounge, integration: 'Matter', enabled: false}},
    {id: 'heating', cells: {entity: 'Thermostat', device: 'Climate', area: t.utility, integration: 'Zigbee', enabled: true}},
    {id: 'meter', cells: {entity: 'Energy meter', device: 'Meter', area: t.utility, integration: 'Modbus', enabled: true}},
    {id: 'motion', cells: {entity: 'Motion sensor', device: 'Sensors', area: t.kitchen, integration: 'Zigbee', enabled: false}},
    {id: 'plug', cells: {entity: 'Smart plug', device: 'Outlets', area: t.kitchen, integration: 'Matter', enabled: true}},
  ].map(item => ({...item, openable: true, iconPath: devicePath, selectable: item.id !== 'motion', actions: [
    {id: 'details', label: t.details}, {id: 'edit', label: t.edit, disabled: item.id === 'motion'},
  ]}));
  return dataTableState({label: t.entities, locale, columns, rows: args.empty ? [] : rows, pageSize: 4, selectable: true, columnLayout: {},
    selectionMode: args.selection, selected: args.selection ? ['light-2'] : [], groupBy: args.grouped ? 'area' : null, disabled: args.disabled});
}

function accept(state: DataTableState, intent: Exclude<DataTableIntent, {kind: 'open-row' | 'row-action'}>): Partial<DataTableState> {
  switch (intent.kind) {
    case 'sort': return {sort: {column: intent.column, direction: intent.direction}, page: 0};
    case 'group': return {groupBy: intent.column, collapsed: [], page: 0};
    case 'column-layout': return {columnLayout: intent.layout};
    case 'group-toggle': return {collapsed: intent.expanded ? state.collapsed.filter(key => key !== intent.group) : [...state.collapsed, intent.group]};
    case 'groups-toggle': return {collapsed: intent.expanded ? [] : intent.groups, page: 0};
    case 'selection-mode': return {selectionMode: intent.enabled};
    case 'selection': return {selected: intent.checked ? [...new Set([...state.selected, ...intent.rows])] : state.selected.filter(id => !intent.rows.includes(id))};
    case 'page': return {page: intent.page};
  }
}

export function renderExample(controls: DataTableArgs, context: {globals: Record<string, unknown>}) {
  const {locale} = catalogSettings(context.globals);
  return catalogExample(controls, (args, update) => {
    const state = args.current ?? initialState(args, locale);
    return html`<div dir=${args.rtl ? 'rtl' : nothing} style=${args.narrow ? 'inline-size:min(100%,360px)' : nothing}>
      <vyp-ha-data-table .state=${state} @ha-data-table-request=${(event: DataTableEvent) => {
        const detail = event.detail;
        if (detail.kind === 'open-row' || detail.kind === 'row-action') {
          update({...args, command: detail.kind === 'open-row' ? detail.rowId : `${detail.rowId} · ${detail.actionId}`});
        } else update({...args, current: dataTableState({...state, ...accept(state, detail)})});
      }}></vyp-ha-data-table>
      ${args.command ? html`<output aria-label=${labels[locale].lastAction}>${args.command}</output>` : nothing}
    </div>`;
  });
}
