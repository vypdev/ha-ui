# Data table

The data table displays application-supplied rows. The wide layout shows sortable column headers. At a container width of 600 px or less, secondary values move below the primary value, while columns with `showNarrow: true` keep their own cells. With integrated search, this presentation starts at 870 px of available width. The compact table retains semantic column headers and provides visible sorting and grouping in the toolbar. One native checkbox per selectable row and a mixed-state page checkbox appear in selection mode.

In compact tables with integrated search, numeric readings stay on one line and show an ellipsis when the column cannot fit the full value. The accessible cell retains the complete text.

With integrated search, a pointer can activate an actionable row from its secondary cells. The row name is the keyboard command and receives focus before a background click sends its request. Checkboxes, projected controls, and row actions keep their own activation. Hover and accepted selection use the corresponding translucent Home Assistant surface colors.

Import the pure contract from `@vypdev/ha-ui/data-table-contracts`. Call `registerDataTable()` from `@vypdev/ha-ui/data-table` at the browser entry point. React, Vue, Angular and Svelte expose `DataTable` over the same renderer.

```ts
import {dataTableState} from '@vypdev/ha-ui/data-table-contracts';
import {searchFiltersState} from '@vypdev/ha-ui/search-filters-contracts';

const table = document.querySelector('vyp-ha-data-table')!;
table.state = dataTableState({
  label: 'Integration devices', locale: 'en-GB', primary: 'name', selectable: true,
  search: searchFiltersState({label: 'Devices', searchLabel: 'Search devices'}),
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

Supply a row's optional `groupKeys` for groupable columns whose displayed cells can change with the locale. For example, `cells.area` can change from `Hall` to `Entrada` while `groupKeys.area` stays `hall`. The cell supplies the group heading and sort order. The key stays stable in `collapsed` and in the `group-toggle` and `groups-toggle` requests. Use the same key and heading for rows in the same group. Columns without an explicit key continue to group by their cell value.

In the integrated search toolbar, **Sort by** stays open when a column is chosen.
Choosing it again switches direction. The selected column exposes its direction
as an accessible description. Rows and the selected option follow the accepted
`sort` state, including when a request is vetoed or accepted asynchronously.

With an active grouping column, the Group by menu offers **Collapse all groups** and
**Expand all groups**. Both send a cancelable `groups-toggle` request with `expanded`
and the unique group keys from the supplied rows before pagination. A missing group
value is represented by `null`. The example accepts collapse by assigning those
keys to `collapsed` and accepts expand by clearing `collapsed`. An application can
keep other keys it owns when its supplied rows represent a filter or a server page.
Override `labels.collapseAllGroups` and `labels.expandAllGroups` to customize the text.

Set `iconColumn: true` to reserve the decorative icon column when rows can
have no icon. Project an application-owned `<img alt="">` with
`slot="icon-ROW_ID"` to show a 24 × 24 px integration mark. A row can supply
`iconPath` as its fallback. In the flexible column layout the fallback occupies
the same 24 × 24 px box as the image, so removing an unavailable image keeps
the icon aligned in either direction. An empty slot without a fallback leaves the cell
blank. The slot is decorative and excluded from
keyboard navigation. It follows the row ID through sorting, grouping and
pagination. React, Vue, Angular and Svelte forward the slotted image as a
child of `DataTable`. The app supplies and loads the image source.

In Svelte, pass `slot` through a spread on the image to forward it as a native
attribute, for example `<img {...{slot: 'icon-lamp'}} alt="" src={source} />`.

The device registry reference uses the primary integration's same-origin light
and dark artwork. It retries the light asset when the dark asset fails and
displays the supplied primary glyph or an empty cell when neither image loads.
Apps that supply integration IDs can provide their display labels and fallback
glyphs in the registry catalog.

Set `projected: true` on a secondary column to render application-owned passive
content inside the cell. Give a direct table child the slot name
`cell-COLUMN_ID:ROW_ID`. Sorting and grouping use the original cell value.
The renderer displays that value when the slot is empty and uses it in folded
summaries. The device registry uses this pattern for localized battery
percentages, charging and binary low-battery indicators. The reference app
accepts a percentage from 0 to 100 or a boolean low-battery reading. It uses
`batteryCharging` with a percentage and shows a dash for a missing reading.

Project extra information for a device in a direct table child with
`slot="row-extra-ROW_ID"`. It follows that row through sorting, grouping and
pagination. It appears after the row name and the compact summary, outside
the row command. The device registry uses this slot for dense status Chips
and a keyboard-accessible disclosure for labels that exceed the available
width. The label catalog, assignment and ordering belong to the application.

Set `pagination: 'auto'` to show the pager only when the current results span
more than one page. Leave it unset to show the pager whenever results exist.
Set `--ha-data-table-frame-max-height` to fit the table body and pager inside a
bounded region. The body scrolls within that region and the pager stays visible.
Set `--ha-data-table-frame-height` when the table should fill a panel even with
few rows. The body uses the available space and can scroll horizontally below
the last result.
The body still honors `--ha-data-table-max-height`. Set it to `none` when the
frame sets the only height limit.
Use `--ha-data-table-frame-backdrop` to set the surface behind the frame of an
integrated table. It defaults to transparent and is visible at clipped corners.
Set `--ha-compact-table-toolbar-radius` to round the leading block edge of the
compact commands surface when the filters are not docked. The search row and
the divider retain their full width.
The desktop registry example uses the standalone or Ingress viewport to set
the table height below its toolbars. Ingress measures the frame's own
viewport. A registry mounted in the same document can grow in document flow.

Read `table.scrollPosition` before leaving a route and assign the saved
`{top, left}` after the table is connected and `updateComplete` resolves.
The positions address the table body in CSS pixels. The browser clamps the
assignment to the displayed rows and columns. Call `table.focus({preventScroll: true})`
to return keyboard focus to the restored table region. The device registry
keeps this position and the accepted search and filters while opening a
device detail or editor.

Set a column's optional `width` to an integer from 48 to 640 CSS pixels to reserve a fixed track in the wide layout. The other columns share the remaining space. At narrow widths, the table sizes visible columns using its compact layout and folds secondary values as usual.

Use `minWidth` from 48 to 640 CSS pixels and `grow` from 1 to 8 to set the
minimum and share of the available wide-table space. Choose a fixed `width`
or a proportional size for each wide column. Fixed columns occupy their
tracks before the flexible columns share the remainder. Proportional sizing
uses the native registry typography and sort indicators for the headers.
Secondary cells with plain text show an ellipsis when the content exceeds the
track width. Right-to-left tables use the native Home Assistant clipping
behavior for the ellipsis. The table's scroll region handles horizontal
scrolling.
Use `narrowWidth` from 48 to 320 CSS pixels to retain a fixed compact track
for a visible column. Set `empty: 'blank'` on a secondary column to leave
missing values blank. These settings follow the column when it is hidden,
shown, or reordered. The reference app shows the device registry composition
when opened with `?list=registry`.

The `ha-data-table-request` event is cancelable. It carries a sort or group choice, a group expansion change, a page, a selection-mode change, a selection change, or a row command. A selection request carries the affected IDs, the requested checked state and its scope. Selecting a page affects visible, selectable rows on that page. Shift-click a row checkbox after an accepted row selection to add a range of visible selectable rows. The `range` request carries the newly selected IDs in display order. A page selection or change to the displayed selection scope clears the range anchor.

The consuming application owns the accepted selection, the data and any domain operation. It updates `state` to accept a request. The table drops IDs of rows supplied with `selectable: false` when it normalizes state. IDs outside the supplied data remain available for server-paged or externally filtered views. Normalization of state emits no selection request. Checkbox names use the primary text or the localized `labels.selectRowGeneric` fallback when no textual name is available. The table keeps keyboard focus on the same control when possible and returns focus to the table when that control is removed.

Set `--data-table-row-border-width` on the table or its theme provider to change the divider between data rows. The default is `1px`. Use `0px` to hide these dividers. Header and group separators retain their own styling.

## Search and filters in the table toolbar

Supply the optional `search` state using `searchFiltersState()` from `@vypdev/ha-ui/search-filters-contracts` to combine filters, selection, search, grouping, sorting and application actions. At 870 px or less, the search field occupies the first row and the commands share a horizontally scrollable second row. Moving keyboard focus reveals the focused command, including controls projected from a nested shadow root. The filter badge counts groups with an active selection.

The integrated toolbar uses the 10 px Assist Chip radius and a separately
painted outline for Filters, selection mode, Group by, Sort by and Customize.
The 32 px visible commands retain at least 44 px of vertical hit area for touch.
Set `--ha-assist-chip-container-shape` on the table to match a host theme override.

The integrated filter pane uses a modal up to 750 CSS px of available width. It opens as a bottom sheet in viewports up to 870 px wide or 500 px high. A narrower table inside a wider viewport opens a centered dialog. Above 750 px of available width, the pane docks in a 250 px leading column by default and the table adapts to the remaining width. Use the Filters button or Escape to close the docked pane. Expand a group to reach its options. When the pane changes presentation, it keeps the expanded group, accepted selections and the focused option when it is still available. The ready count is announced through the status region. Loading, empty and error messages remain visible.

An `empty` search result keeps the table and its responsive header in place.
The table puts the supplied message in a centered row and announces it through
the search status region. Previously supplied data stays in application state.
Typing a query with matches restores the rows without moving focus from search.

The search field stays 40 px high in compact layouts and 32 px high in wide
layouts while typing and clearing. The wide Clear search button retains a
44 px vertical hit area for touch. A 6 px gap separates its touch target from
the text field and keeps the icon in its native position. When the table starts
an application shell page, enable `compactToolbar` to use the same search field
in the compact page header. The input, its selection and focus persist while
the container changes width. On touch devices running iOS WebKit, focusing the
search keeps the default text size, touch area, and page scale. The host controls
its own viewport and zoom settings.
[Application shell contract](shell-contract.md)

Project one default-size IconButton or Menu into `search-action` to add a command beside the compact search field. The command comes after the search input and its clear button in keyboard order, before the table filters. Inside an application shell with `compactToolbar` enabled, the shell's breakpoint controls the table presentation. The wide layout puts page actions in the header and keeps the table controls on one horizontally scrollable row. React accepts a `searchAction` prop, Vue a `searchAction` slot, Svelte a `searchAction` snippet, and Angular the native `slot="search-action"` attribute.

The table sends the cancelable `ha-search-filters-request` event from its host. React and Svelte expose `onSearchRequest` and `onSearchIntent` callbacks. Vue and Angular expose `searchRequest` and `searchIntent` events. Call `preventDefault()` in the request handler to veto a request before the intent callback runs. Update the search state and the rows together when accepting a query or filter change. [Search and filters contract](search-filters-contract.md)

The device registry reference combines Areas, Integrations, Status and
Labels. `mountConfiguration` accepts a `registryCatalog` with floors, areas
and integrations plus a `registryLabels` catalog. The app supplies device
integrations and areas as IDs and can include `relatedAreas` when a device
belongs to an area through an associated entity. Selecting a floor includes
devices from its areas. Choices within a group are alternatives, and active
groups are applied together. The Disabled option includes disabled devices
alongside enabled devices. The app updates the search hint and pane count
from the structured filters and applies the text query to those results.

## Column customization

Pass `columnLayout: {}` to enable the Customize table action with the declared column order and default visibility. The dialog keeps the primary column visible at the start, supports the row icon column, and lets users hide, show or reorder secondary columns. Drag a visible column by its handle with a mouse or a finger, or focus the handle and use Arrow Up and Arrow Down. Touching the area near the top or bottom while dragging scrolls the list of columns. A column with `defaultHidden: true` starts hidden. Restore defaults requests the declared initial layout and closes the dialog when the request is accepted.

The dialog previews the proposed order during a touch drag. Releasing the handle submits the request. Canceling the gesture restores the starting positions.

The cancelable `column-layout` intent carries `layout.order`, `layout.hidden` and `layout.showIcons`. Apply the layout to `state` to accept the change. The application owns storage. When a saved layout is passed back to `dataTableState()`, removed columns are discarded and new columns use their declared default visibility. Sorting and grouping can still refer to hidden columns. The toolbar and column order apply in the wide and compact views.

```ts
table.addEventListener('ha-data-table-request', event => {
  if (!event.defaultPrevented && event.detail.kind === 'column-layout') {
    table.state = {...table.state!, columnLayout: event.detail.layout};
  }
});
```
