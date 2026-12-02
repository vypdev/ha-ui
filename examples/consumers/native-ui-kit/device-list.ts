import {dataTableState, type DataTableCell, type DataTableSort} from '@vypdev/ha-ui/data-table-contracts';
import {formatStateDisplay, stateDisplayState} from '@vypdev/ha-ui/dashboard-contracts';
import {searchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';
import {areaName, areas, temperaturePath, type Copy, type Device, type Route} from './model.js';

export function createDeviceList(document: Document, navigate: (route: Route) => void) {
  const element = document.createElement('vyp-ha-search-filters');
  const table = document.createElement('vyp-ha-data-table');
  element.append(table);

  let query = '';
  let panelOpen = false;
  let selectedAreas: readonly string[] = [];
  let sort: DataTableSort | null = null;
  let groupBy: string | null = null;
  let collapsed: readonly DataTableCell[] = [];
  let page = 0;
  let current: {devices: readonly Device[]; copy: Copy; locale: string};

  function refresh(devices: readonly Device[], copy: Copy, locale: string) {
    if (current && current.locale !== locale) collapsed = [];
    current = {devices, copy, locale};
    const needle = query.trim().toLocaleLowerCase(locale);
    const filtered = devices.filter(device =>
      (selectedAreas.length === 0 || selectedAreas.includes(device.area ?? 'unassigned'))
      && [device.name, device.entityId, areaName(copy, device.area)].some(value => value.toLocaleLowerCase(locale).includes(needle)),
    );
    element.state = searchFiltersState({
      label: copy.devices, searchLabel: copy.search, locale, query, filtersOpen: panelOpen,
      groups: [{id: 'area', label: copy.area, mode: 'multiple', selected: selectedAreas,
        options: [...areas, 'unassigned'].map(id => ({id, label: areaName(copy, id === 'unassigned' ? null : id)}))}],
      actions: [{id: 'reset', label: copy.reset}],
      results: filtered.length ? {phase: 'ready', count: filtered.length} : {phase: 'empty', message: copy.noResults},
    });
    table.state = dataTableState({
      label: copy.devices, locale, primary: 'name', sort, groupBy, collapsed, page,
      columns: [{id: 'name', label: copy.name, sortable: true},
        {id: 'area', label: copy.area, sortable: true, groupable: true},
        {id: 'temperature', label: copy.temperature, showNarrow: true}],
      rows: filtered.map(device => ({
        id: device.id, iconPath: temperaturePath, openable: true, actions: [{id: 'edit', label: copy.edit}],
        cells: {name: device.name, area: areaName(copy, device.area), temperature: formatStateDisplay(stateDisplayState({
          locale, state: device.temperature === null ? {kind: 'unavailable'} : {kind: 'number', value: device.temperature, unit: '°C'},
        }))},
      })),
    });
  }

  element.addEventListener('ha-search-filters-request', event => {
    if (event.defaultPrevented) return;
    const intent = event.detail;
    switch (intent.kind) {
      case 'query': query = intent.value; page = 0; break;
      case 'filter-pane': panelOpen = intent.open; break;
      case 'filter': selectedAreas = intent.selected; page = 0; break;
      case 'clear-filters': selectedAreas = []; page = 0; break;
      case 'action':
        if (intent.actionId !== 'reset') return;
        query = ''; selectedAreas = []; sort = null; groupBy = null; collapsed = []; page = 0; break;
      case 'retry': return;
    }
    refresh(current.devices, current.copy, current.locale);
  });

  table.addEventListener('ha-data-table-request', event => {
    if (event.defaultPrevented) return;
    const intent = event.detail;
    switch (intent.kind) {
      case 'open-row': navigate({kind: 'detail', id: intent.rowId}); return;
      case 'row-action':
        if (intent.actionId === 'edit') navigate({kind: 'edit', id: intent.rowId});
        return;
      case 'sort': sort = {column: intent.column, direction: intent.direction}; page = 0; break;
      case 'group': groupBy = intent.column; collapsed = []; page = 0; break;
      case 'group-toggle':
        collapsed = intent.expanded ? collapsed.filter(group => group !== intent.group) : [...collapsed, intent.group];
        page = 0;
        break;
      case 'page': page = intent.page; break;
      case 'selection':
      case 'selection-mode': return;
    }
    refresh(current.devices, current.copy, current.locale);
  });

  return {element, refresh};
}
