# Dashboard Sections

Use `registerSections()` from `@vypdev/ha-ui/sections` at the browser entry point.
The `sectionsState` factory is available from the package root or from
`@vypdev/ha-ui/sections-contracts` during server rendering. React, Vue, Angular,
and Svelte export `Sections` around the same custom element.

```ts
const dashboard = sectionsState({
  label: 'Dashboard',
  items: [
    {id: 'climate', columns: 6, compactColumns: 12, rows: 2},
    {id: 'lights', columns: 6, compactColumns: 12},
  ],
});
```

Project the climate card with `slot="climate"` and the lights card with
`slot="lights"`. Item IDs accept ASCII letters, numbers, underscores, and hyphens.
Each ID names a slot and must be unique within the layout. In Svelte, pass named snippets as the `cards` prop keyed by item ID. The item list controls
visual order, keyboard navigation, and screen reader order.

The section defaults to 12 tracks. Set `columns` to a multiple of 12 for a
wider section. Each card can span from one track to the full configured width,
which is also its default span. `compactColumns` inherits the card span up to
a maximum of 12. A section at 430 px or narrower uses 12 tracks and its compact
spans. A positive row span reserves that many grid rows and sets a
minimum height in 56 px units with the intervening gaps. With a span of zero,
the card occupies one grid row sized by its content. The component uses Home Assistant's
`--ha-section-grid-column-gap`, `--ha-section-grid-row-gap` and
`--ha-section-grid-row-height` tokens.

A Tile in a fixed grid row keeps the same vertical information spacing when
it is projected directly or through a wrapper, including a Svelte card snippet.

The default mode fits cards into rows. Set `layout: 'masonry'` to pack around
shorter cards. Placement follows the reading direction and starts subsequent
cards at the same or a later reading position. The layout recalculates when
its width or its content size changes. Projected controls keep their identity
and focus when the layout changes. Remove an item from the state to remove
its reserved space.

Set `hidden: true` on a card item when its visibility depends on application
state. The card gives up its space in either layout and leaves keyboard
navigation while hidden. The same slot and card stay mounted, so making the
card visible again restores its existing content state.

Home Assistant's [Sections grid](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/sections/hui-grid-section.ts) supplies the base metrics.
The ordered masonry mode uses the row span for the card's minimum height, then
places cards by their measured heights and preserves reading
order. It can leave gaps where a denser placement would move later content
ahead of earlier cards.

## Compose a dashboard

Use `registerSectionsView()` from `@vypdev/ha-ui/sections` and `sectionsViewState`
from the package root or `@vypdev/ha-ui/sections-contracts`. Use `SectionsView`
from the corresponding adapter in React, Vue, Angular or Svelte.

```ts
view.state = sectionsViewState({
  label: 'Home overview',
  maxColumns: 4,
  items: [
    {id: 'climate', rows: 2},
    {id: 'lighting', columns: 2},
    {id: 'garden'},
  ],
});
```

Project each `Sections` into the slot named by its item ID. Set the inner
`columns` to 12 times the requested view span. A section spanning four view
columns uses 48 tracks and drops to 36, 24 or 12 as the view fits fewer columns.
The view keeps a lower track count explicitly configured on a section. The
contract supports up to 128 view columns and 1536 inner tracks. Optional `header`
and `footer` slots span the view. In Svelte, pass section snippets keyed by item
ID in the `sections` prop and pass `header` and `footer` as snippets.

The view fits up to four section columns by default and centers them. Each
column is normally 320–500 px wide. A narrow container uses a single column
and reduces its side inset. Column count, row and column spans, and the set of
rendered sections are app-owned. Omit an item to remove its section from view.
Use `hidden: true` to keep a section mounted while excluding it from the grid
and from the responsive column count.

The default placement follows the item order. Set `layout: 'dense'` to let
later sections fill earlier visual gaps, as in Home Assistant. The item order
still defines keyboard navigation and assistive reading. Inner `Sections`
can use either card placement mode in both view layouts.

The layout uses `--ha-view-sections-column-min-width`,
`--ha-view-sections-column-max-width`, `--ha-view-sections-column-gap`,
`--ha-view-sections-narrow-column-gap` and `--ha-view-sections-row-gap`. The
default side insets and column gaps are 32 px above 600 px of available width
and 8 px at 600 px or less. The row gap and inset are 24 px.
[Home Assistant Sections view](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/views/hui-sections-view.ts)
