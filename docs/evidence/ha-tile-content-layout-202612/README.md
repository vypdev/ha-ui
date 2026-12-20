# Tile content layout selector against Home Assistant

This incremental check for [#229](https://github.com/vypdev/ha-ui/issues/229)
pairs the authenticated Home Assistant Tile editor with the editable Sections
example in installed Google Chrome, Spanish/dark/LTR, DPR 1. The native Tile
was an active light and the kit example used an active synthetic light. Both
configuration drafts were canceled and no Home Assistant dashboard change was
saved. The instance version was not independently rechecked in this session;
no private URL, entity identifier, or native screenshot is retained.

Home Assistant presents **Diseño del contenido** as two illustrated radio
options, Horizontal and Vertical. The kit previously used a **Mostrar
verticalmente** switch. The example now composes the existing reusable
illustrated radio group with the four original light/dark SVGs. The SVGs are
unmodified copies of Home Assistant's public `/static/images/form/` assets;
their attribution and Apache-2.0 license are in
[`stories/assets/NOTICE.md`](../../../stories/assets/NOTICE.md).

The [paired geometry](geometry.json) records the first option and its image at
390×723, 412×828, 412×514 and 1280×840. Native and kit cards match in x,
width and height: 162×126, 173×126, 173×126 and 226×126 CSS px. The 94×40
illustrations share the exact x coordinate at every viewport. Selecting
Vertical in both editors checks that option, enables Save, and reports the
same recommended **6 columnas × 2 filas**. The kit preserves its existing
`vertical` configuration and bottom feature position behavior.

The card's absolute y differs because other content above this selector
differs between the live Tile and synthetic example. This result proves the
selector's geometry and behavior in these states, not full form or whole-frame
paint parity. The current packed archive matrix, light/RTL native pairs,
additional Tile value states and focus/draft confirmation journeys remain
open in #229. The separate Chip focus pixel [#87](https://github.com/vypdev/ha-ui/issues/87)
stays deferred.
