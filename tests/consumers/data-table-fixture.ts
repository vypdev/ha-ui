import {dataTableState, type DataTableIntent, type DataTableState} from '@vypdev/ha-ui/data-table-contracts';

export const installedTableIcon = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const installedTable = dataTableState({label: 'Installed entities', selectable: true, pageSize: 2, columnLayout: {},
  columns: [{id: 'entity', label: 'Entity', sortable: true}, {id: 'area', label: 'Area', groupable: true},
    {id: 'power', label: 'Power', numeric: true, showNarrow: true, projected: true}],
  rows: [
    {id: 'light-10', cells: {entity: 'Lamp 10', area: 'Hall', power: 12.5}, iconPath: 'M3 3L20 12 3 21Z', openable: true,
      actions: [{id: 'edit', label: 'Edit row'}, {id: 'details', label: 'Show details'}]},
    {id: 'light-2', cells: {entity: 'Lamp 2', area: 'Kitchen'}, openable: true},
    {id: 'door', cells: {entity: 'Door sensor', area: 'Hall'}, openable: true},
  ],
});

export function applyInstalledTable(state: DataTableState, detail: DataTableIntent): DataTableState {
  switch (detail.kind) {
    case 'sort': return {...state, sort: {column: detail.column, direction: detail.direction}};
    case 'group': return {...state, groupBy: detail.column};
    case 'groups-toggle': return {...state, collapsed: detail.expanded ? [] : detail.groups, page: 0};
    case 'column-layout': return {...state, columnLayout: detail.layout};
    case 'selection-mode': return {...state, selectionMode: detail.enabled};
    case 'selection': return {...state, selected: detail.checked ? [...new Set([...state.selected, ...detail.rows])] : state.selected.filter(id => !detail.rows.includes(id))};
    case 'page': return {...state, page: detail.page};
    default: return state;
  }
}
