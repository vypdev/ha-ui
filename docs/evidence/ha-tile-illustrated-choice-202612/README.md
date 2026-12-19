# Tile illustrated choices, December 2026

This compares the authenticated Home Assistant Tile brightness editor with the
generated Storybook `composition-sections--card-editor` example in installed
Google Chrome. The original dashboard draft was canceled. No entity names,
identifiers, remote URL or full original screenshot are retained. Earlier
Sections evidence identifies the native geometry and the 0.1.0 package
baseline: [Sections editor comparison](../ha-sections-editor-current-202612/README.md).

The reference source is Home Assistant frontend `20261125.5`: `ha-select-box`,
`hui-tile-card-editor`, and the four Tile position SVGs under
`public/static/images/form`. The SVGs are included in the catalog under
Apache 2.0 with attribution in `packages/core/NOTICE`. The kit example supplies
the light or dark appearance explicitly and owns the draft. It adds brightness
through a menu, renders a removable row and uses the reusable RadioGroup's
exclusive illustrated Bottom/Inline choices. The four framework adapters share
the same public state contract.

The [geometry record](geometry.json) retains CSS pixel measurements at
390×723, 412×828 and 412×514. At 412×828, the native editor measured
683.49 px high and the candidate 686.49 px; the previous switch and combo
example measured 504.5 px. The native feature row is 358×60 and the candidate
is also 358×60. The two native cards are 173×145.99 and the candidate cards
are 173×145.59. At 390×723, native and candidate cards are 162 px wide;
their heights are 154.79 and 154.59 px. The narrow viewport difference follows
the native text wrap and is represented by a compact card spacing rule.

The 412×514 comparison uses the same content width as 412×828. Its absolute
vertical origin depends on scroll position, so only sizes and relative spacing
are compared. This record qualifies the illustrated control and the Tile
feature form. It does not assert pixel equality for the full page or close
the broader Tile parity work in [#229](https://github.com/vypdev/ha-ui/issues/229).
The physical mobile and Companion checks remain unavailable, VoiceOver is
deferred by request, and the separate Chip focus pixel [#87](https://github.com/vypdev/ha-ui/issues/87)
remains deferred.
