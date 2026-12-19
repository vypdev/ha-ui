# Tile favorite colors: width-dependent visible count

This incremental [#229](https://github.com/vypdev/ha-ui/issues/229)
comparison uses the live, authenticated Home Assistant Sections Tile editor
in installed Chrome, Spanish/dark/LTR, DPR 1 and a 390×723 viewport. The
native light had eight configured favorites. Its unsaved editor draft was
canceled and dashboard edit mode exited without saving. Entity identifiers,
private URLs and screenshots of the owner's dashboard are excluded.

| Native Tile preview width | Favorite feature width | Visible buttons | Button width | Height and gap |
| --- | ---: | ---: | ---: | ---: |
| 12 columns | 334 px | 8 | 34.75 px | 42 px / 8 px |
| Recommended 6 columns | 151 px | 3 | 45 px | 42 px / 8 px |

At 412×828, the [earlier paired measurement](../ha-tile-preview-controls-202612/README.md)
found four visible buttons in a 162 px, 6-column favorite feature, each
34.5×42 px. The current static Storybook build was then checked in installed
Chrome at 390×723, 412×828 and 412×514. Its 6-column preview measured
151 px / three 45×42 px buttons at 390×723 and 162 px / four 34.5×42 px
buttons at both 412 px widths. At 390×723 and 12 columns, it measured
334 px / eight 34.75×42 px buttons. None of the three viewports had horizontal
document overflow. The editor drafts were canceled. These figures agree with the official
[frontend 20261125.5 source](https://github.com/home-assistant/frontend/blob/20261125.5/src/panels/lovelace/card-features/hui-light-color-favorites-card-feature.ts):
`floor((width + 8) / (32 + 8))` favorites are rendered in order. The native
feature uses a single flex row; it does not wrap to a second row. Its color
button source uses 42 px height from the parent feature, a 1 px border for
very light colors and a 12 px feature radius.

Before this change the example preview always rendered all favorites and used
at most four grid columns. With eight input colors, that creates two rows
where HA renders one row of eight at 334 px or only the first three at 151 px.
The new public `vyp-ha-favorite-colors` component measures its own width,
renders only the leading colors that fit, exposes the same inert data and
cancelable intent through all four framework bindings, and uses the observed
flex/button geometry. Its sample preview contains eight safe colors so the
responsive cap is visible in the editor. The Core browser test measures the
151, 162 and 334 px cases, activation, disabled behavior and resize; the
Sections browser test exercises the three agreed mobile viewports. The adapter
tests exercise request, cancellation, update and teardown.

This receipt establishes the width rule and browser geometry. The sample
colors and entity readings differ from the live light, and no whole-frame
native/kit pixel equivalence is claimed. Complete Tile editor, masonry,
theme/direction and authenticated-context qualification remains open in #229.
The separate Chip focus pixel [#87](https://github.com/vypdev/ha-ui/issues/87)
remains deferred.
