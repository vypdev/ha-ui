# Search, filters and actions

Register `registerSearchFilters()` from `@vypdev/ha-ui/search-filters` in the
browser. The package root and `@vypdev/ha-ui/search-filters-contracts` expose
the DOM-free factories. React, Vue, Angular and Svelte expose `SearchFilters`
around the same element.

```ts
const state = searchFiltersState({
  label: 'Integration devices',
  searchLabel: 'Search devices',
  placeholder: 'Search 12 devices',
  groups: [{
    id: 'area',
    label: 'Area',
    mode: 'multiple',
    options: [{id: 'hall', label: 'Hall'}],
    selected: [],
  }],
  actions: [{id: 'add', label: 'Add device'}],
  results: {phase: 'ready', count: 12},
});
```

Set `state` on `<vyp-ha-search-filters>` or pass it to the framework binding.
`searchLabel` gives the field its accessible name and supplies the default
placeholder. Use `placeholder` for visible guidance such as the number of
devices in a filtered collection. An empty string hides the guidance.
Call `focus()` on the element after rendering to focus the query input. The
`query`, `clear-query` and `result-status` parts let a dialog style the search
controls and keep result announcements available to assistive technology.
For a combined table toolbar, pass the same state through `DataTableState.search`. The table takes care of control order and exposes the same search request from its host. [Data table contract](data-table-contract.md)
The compact toolbar gives the query and its clear button separate touch targets.
Activating Clear sends a `query` request with reason `clear` and returns focus to the query field.
Project the results through the default slot. Use the `actions` slot for
additional app-rendered controls. React takes an `actions` node, Vue uses
the named slot, Angular uses a projected element with `slot="actions"`,
and Svelte takes an `actions` snippet.

The cancelable, bubbling, composed `ha-search-filters-request` event carries
a frozen `SearchFilterIntent`. React and Svelte call `onRequest` and then
`onIntent` if the request was accepted. Vue and Angular expose `request` and
`intent` with the same ordering. Cancel the event to veto it. Update the
accepted state to reflect the query, panel or selected options. Actions
and retry request an application operation. A `clear-filters` request lets
the application decide which criteria it can remove. The application owns
search and sort rules, results, loading, routing and transport.

Single-choice groups use native radios. Multiple-choice groups use
checkboxes. Supply unique IDs and one or zero selected IDs for single-choice
groups. A disabled selected option remains visible and contributes to the
active filter count. Queries preserve spaces and Unicode and are bounded
to 256 characters. An IME composition submits one query at commit. A
rejected edit leaves the accepted query and selections in place.

Use the `ready` phase to show projected results with an optional count.
`loading`, `empty` and `error` present a message and hide results without
removing projected nodes. Loading sets the results region as busy. An
`error` may include a retry label. Supply search, group and result text in
the application language. The control localizes its stock labels in
English and Spanish and accepts explicit `labels` overrides. It inherits
text direction from the surrounding document.

Above 600 CSS px of available width, the filter panel sits beside results.
At 600 px and below, it opens as a native modal bottom sheet. Dismissal
requests a state update and restores focus. Accepting a new result count
updates the live announcement and, when open, the sheet's results button.
Provide `labels.showResults` with a `{count}` placeholder to place the
localized count in the button text. Supply `filterResultCount` when the
button should show the number of records after structured filters are applied.
The `results` count still describes the displayed results after text search.

A group accepts up to 256 options. Give an option an optional validated
`iconPath` and give a child option the `parentId` of the preceding root
option in that group. Keep siblings together after their parent. The parent
and its children remain independent choices with stable IDs. An application
can interpret a parent choice as a location including all of its children.

The data table uses an adaptive pane at its own 750 px breakpoint and
exposes filters as expandable groups. Set `labels.close` to a localized
name such as “Close filters” for the circular close button. The expanded group uses the available
space and scrolls its options within the pane. Clearing one group requests
a `filter` intent with an empty selection for that group.
See the [data table contract](data-table-contract.md#search-and-filters-in-the-table-toolbar).
The [Home Assistant table shell](https://github.com/home-assistant/frontend/blob/20261028.8/src/layouts/hass-tabs-subpage-data-table.ts)
and [filter pane](https://github.com/home-assistant/frontend/blob/20261028.8/src/components/ha-filter-pane.ts)
provide the interaction references.
