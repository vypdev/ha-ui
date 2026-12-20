# Exploratory Tile editor RTL geometry

This continues [#229](https://github.com/vypdev/ha-ui/issues/229). Installed Google Chrome **159.0.8154.108** measured a disposable synthetic Home Assistant Core **2026.12.2** installation with frontend **20261125.5**, using its Arabic RTL UI, against the Tile example rendered with `rtl:true`. The exact Core archive and pinned HA image are recorded in the [preceding Brightness comparison](../ha-tile-brightness-chrome-20261220/README.md). The example still has **Spanish** copy because its Tile editor translations currently cover English and Spanish only. These are geometry diagnostics, not language matched paint comparisons.

The [eight records](geometry.ndjson) cover light/dark at 390×723, 412×828, 412×514 and 1280×840 CSS pixels (DPR 1). Both dialogs compute to `direction:rtl`. Their bounds match exactly at the three mobile viewports. On desktop they match X, Y and width, while the example is **8 px shorter**. The example's editor region is 8 px shorter at every size and its preview starts 8 px earlier on mobile. Horizontal placement mirrors correctly: at 1280×840, both editors start at X=506 relative to the dialog and both previews at X=8.

The persistent 8 px vertical gap needs a comparison with **Arabic Tile editor labels on both sides** before assigning it to component styling. The current example cannot produce that paired state. In a separate [Spanish diagnostic](spanish-diagnostic.ndjson), both editors have equal vertical dimensions, though HA remains LTR and the example is RTL; this supports a language or font contribution but does not establish an RTL paint match. This is an open localization and acceptance gap in #229, rather than a verified component paint defect. No full pixel comparison is claimed. Physical mobile and Companion were not tested.

To reproduce, use the [synthetic HA replay setup](../ha-sections-packed-chrome-20261220/README.md#replay). Install the [packed Core candidate](../ha-tile-brightness-chrome-20261220/packages/candidate-vypdev-ha-ui-0.1.0.tgz), copy this PR's `stories/` into `replay/app/stories/`, overlay [package-page.ts](replay/package-page.ts), and copy [rtl-probe.mjs](replay/rtl-probe.mjs) beside `lab.mjs`. For each size and theme run, for example:

```sh
RTL_SIZE=390x723 RTL_THEME=light node replay/rtl-probe.mjs
```

The script restores the synthetic dashboard at exit and saves no draft. Run `node docs/evidence/ha-tile-rtl-geometry-20261220/verify.mjs` to check the retained records.

For the Spanish diagnostic only, set `RTL_DIAGNOSTIC_SPANISH=1`. This forces the native document direction after loading, but HA's dialog remains LTR because it follows its Spanish language setting; use the result only to isolate vertical typography.
