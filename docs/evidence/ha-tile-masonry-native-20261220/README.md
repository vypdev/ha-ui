# Native Masonry view reference

This continues [#229](https://github.com/vypdev/ha-ui/issues/229). Home Assistant's [Masonry view](https://www.home-assistant.io/dashboards/masonry/) is a separate view type from the [12-column Sections grid](https://www.home-assistant.io/dashboards/sections/). The existing paired synthetic fixture uses a Sections view and therefore does not qualify Masonry.

The [replay script](replay/masonry-native.mjs) temporarily replaces the disposable dashboard with a Masonry view containing five synthetic Tile cards, including one Brightness feature. It measures each native Tile at **390×723, 412×828, 412×514 and 1280×840** CSS pixels in installed Chrome **159.0.8154.108**, then restores the original Sections dashboard in `finally`. The pinned HA image is the Core **2026.12.2/frontend 20261125.5** image recorded in the [Sections evidence](../ha-sections-packed-chrome-20261220/receipt.json). No private dashboard or account data is retained.

The [native geometry](native-geometry.ndjson) shows one column of five tiles at each mobile viewport; the 1280×840 viewport spans two columns. This is a **native reference only**. A corresponding packaged Masonry view fixture, paired paint comparison and behavior trace remain open in #229. The library's `vyp-ha-sections` masonry mode should not be claimed equivalent to this view from the current Sections-only fixture.

To reproduce, use the [synthetic HA replay setup](../ha-sections-packed-chrome-20261220/README.md#replay) and copy `replay/masonry-native.mjs` beside `lab.mjs`. Run `node replay/masonry-native.mjs`. Run `node docs/evidence/ha-tile-masonry-native-20261220/verify.mjs` to check the retained record. Physical mobile and Companion were not tested.
