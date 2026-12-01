# Data table

The data table displays application-supplied rows. The wide layout shows sortable column headers. At a container width of 600 px or less, secondary values move below the primary value, while columns with `showNarrow: true` keep their own cells. The toolbar remains available for sorting and grouping in either layout. One native checkbox per selectable row and a mixed-state page checkbox appear in selection mode.

Import the pure contract from `@vypdev/ha-ui/data-table-contracts`. Call `registerDataTable()` from `@vypdev/ha-ui/data-table` at the browser entry point. React, Vue, Angular and Svelte expose `DataTable` over the same renderer.

```ts
const table = document.querySelector('vyp-ha-data-table')!;
table.state = dataTableState({
  label: 'Integration devices', locale: 'en-GB', primary: 'name', selectable: true,
  columns: [{id: 'name', label: 'Entity', sortable: true}, {id: 'area', label: 'Area', groupable: true}],
  rows: [{id: 'lamp', cells: {name: 'Lamp', area: 'Kitchen'}, openable: true,
    actions: [{id: 'edit', label: 'Edit'}]}],
});
table.addEventListener('ha-data-table-request', event => {
  if (!event.defaultPrevented && event.detail.kind === 'sort') {
    const {column, direction} = event.detail;
    table.state = {...table.state!, sort: {column, direction}, page: 0};
  }
});
```

Columns and row IDs are stable and unique. Cell values are literal text, finite numbers, booleans or null. Row and action icons are validated SVG paths. Rows and action labels can contain literal text such as markup. The renderer displays it as text. Sorting is stable, uses the supplied locale, and keeps missing values at the end. Groups are ordered by their values, with the current direction when sorted by the grouping column. A collapsed group keeps its header visible. Page numbers are zero-based in the model and one-based in the UI.

The `ha-data-table-request` event is cancelable. It carries a sort or group choice, a group expansion change, a page, a selection-mode change, a selection change, or a row command. A selection request carries the affected IDs, the requested checked state and its scope. Selecting a page affects visible, selectable rows on that page. The consuming application owns the accepted selection, the data and any domain operation. It updates `state` to accept a request. The table keeps keyboard focus on the same control when possible and returns focus to the table when that control is removed.
