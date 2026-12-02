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

Spans range from 1 to 12 and default to 12. Set `columns: 24` on the section
to allow spans of up to 24 and make unspecified desktop spans full-width.
`compactColumns` inherits the item span up to a maximum of 12. At container
widths of 430 px or less, either kind of section has 12 tracks and uses its
compact spans. A positive row span reserves that many grid rows and sets a
minimum height in 56 px units with the intervening gaps. With a span of zero,
the card occupies one grid row sized by its content. The component uses Home Assistant's
`--ha-section-grid-column-gap`, `--ha-section-grid-row-gap` and
`--ha-section-grid-row-height` tokens.

The default mode fits cards into rows. Set `layout: 'masonry'` to pack around
shorter cards. Placement follows the reading direction and starts subsequent
cards at the same or a later reading position. The layout recalculates when
its width or its content size changes. Projected controls keep their identity
and focus when the layout changes. Remove an item from the state to remove
its reserved space.

Home Assistant's [Sections grid](https://github.com/home-assistant/frontend/blob/20261028.8/src/panels/lovelace/sections/hui-grid-section.ts) supplies the base metrics.
The ordered masonry mode uses the row span for the card's minimum height, then
places cards by their measured heights and preserves reading
order. It can leave gaps where a denser placement would move later content
ahead of earlier cards.

The live Home Assistant dashboard uses 24 tracks in a double-width section,
with the same 8 px gaps and 56 px row unit. Compose multiple sections in the
surrounding application layout.
