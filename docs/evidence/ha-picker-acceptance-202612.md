# Picker component acceptance, December 2026

Issue [#95](https://github.com/vypdev/ha-ui/issues/95) began with displaced Arabic RTL fields, different closed-field paint, mismatched search and first-row raster, and incomplete icon catalog behavior. The [packed-candidate comparison](ha-picker-final-candidate-202612.json) now uses Home Assistant Core 2026.12.2/frontend 20261125.5 and the same synthetic Entity, Area and full Icon inputs on both sides.

| Check | Result |
| --- | --- |
| Browser, locale, theme and size matrix | 180 bundled Chromium, Firefox and WebKit profiles plus 60 installed Google Chrome profiles; Spanish LTR and Arabic RTL, light and dark, 1280 × 840, 871 × 840, 390 × 723, 412 × 828 and 412 × 514. |
| Closed field, search and first result | Bounds match in all 240 profiles. Selected IDs, active state and focus return match in their respective journeys. |
| Installed Chrome mobile first result | All 36 Entity, Area and Icon crops are pixel exact. |
| Complete unfiltered Icon catalog | The [exhaustive sweep](ha-picker-full-mdi-exhaustive-202612.json) covers all 7,447 ordered MDI IDs in 745 aligned list PNG pairs; every pair is pixel exact after supplying HA's branded path for `mdi:home-assistant`. |
| Authenticated Supervisor Ingress | The [exact-archive replay](ha-picker-ingress-final-core-202612.json) passes Entity, Area and Icon journeys, four Chrome viewports, theme/locale/direction changes, selection and asset-integrity checks. |

The component comparison meets the functional, geometry and visible-row acceptance for #95. Unmasked **whole frames are still not pixel exact in installed Chrome**. The largest Entity/Area frame has 326 changed pixels, including 256 one-level host-header pixels outside the picker. The largest Icon frame has 524 changed pixels: 394 one-level lower-fade pixels, 123 one-level active-row text pixels, four one-level field-border pixels and one search-corner pixel with a 12-level channel delta. Repeated native desktop Chrome captures themselves change by two or three pixels. The [full matrix](ha-picker-final-candidate-202612.json), [complete-MDI raster comparison](ha-picker-full-mdi-raster-202612.json) and [scroll comparison](ha-picker-full-mdi-scroll-202612.json) retain these differences without masking or changing inputs.

This acceptance covers picker components and their recorded integrations. It does not claim whole-page pixel identity, equal numerical `scrollTop` behavior inside different virtualizers, or native whole-frame raster identity inside Ingress. Physical devices and VoiceOver are deferred by the owner; the separate Assist Chip focus pixel remains open in #87.
