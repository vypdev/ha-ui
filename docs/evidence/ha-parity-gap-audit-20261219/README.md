# HA UI parity: remaining work on 2026-12-19

## Basis and interpretation

The working source is `develop@3d1c30a79b6dd2b1c32422871363b6b67bbe30d9`.
Its last code changes precede the documentation merges; the exact locally packed
Core `0.1.0` candidate used by the current page and Ingress checks has SHA-256
`8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268`.
Those checks use official Home Assistant Core 2026.12.2 and frontend 20261125.5.
The separately prepared production candidate on `master@f1b2b9c` has a
*different* Core archive; its evidence cannot be assigned to this develop
archive. Component crops, whole pages, and protected Ingress journeys measure
different claims, so the counts below are not interchangeable.

## Priority by demonstrated gap

| Priority | Surface | Current evidence | Work that changes acceptance |
| --- | --- | --- | --- |
| P1 | History date range | The older [matched-input comparison](../ha-history-tabular-numerals-202612.json) retained nonexact panels in all 96 profiles. The [current exact-archive Chrome comparison](../ha-history-current-candidate-202612/README.md) now pairs the official panel at 390×723, 412×828 and 412×514: 1,638/186/1,403 changed pixels in the complete visible sheets, of which 116/22/96 exceed six channel levels. Calendar interior differences are at most one channel level. | The current archive remains nonexact at sheet boundaries; a stable component-local CSS correction is not established. Expand same-origin desktop, themes and bundled-engine paint checks before calling History universally exact. |
| P1 | Date field in the Calendar editor | The [current packed Calendar comparison](../ha-calendar-date-current-candidate-202612/README.md) pairs complete unmasked Start date picker panels in installed Chrome. At 390×723 and 412×828, the scoped correction reduces above-six-channel pixels from 966 to 2 each. At 412×514, 204 remain, mostly at corners over different host content. Desktop geometry matches, but the nested host context differs. | Match the desktop host context and short-sheet background for a defensible desktop/412×514 raster acceptance, then extend theme, direction and engine coverage. Bounded and invalid days remain contract-only states. |
| P2 | Sections tile editor | [One pinned Spanish/dark 390×844 state](../section-card-editor-193/comparison.json) differs in 948 of 329,160 exact RGBA pixels (0.288%). A [current installed-Chrome geometry comparison](../ha-sections-editor-current-202612/README.md) pairs all three editor tabs at 390×723, 412×828, 412×514 and 1280×840; the corrected packed editor matches native panel coordinates within 0.5 CSS px. Its brightness feature form remains 178.99 px shorter and uses different controls. | Build the HA-style Add feature and illustrated position controls, then compare matched feature states and unmasked paint across themes and directions. |
| P2 | Registry reference pages in normal Chrome | The [current packed Core](../develop-registry-lab-202612/receipt.json) passes 180/180 unmasked whole-page pairs in bundled Chromium, Firefox and WebKit; 48 are exact. Installed Chrome with GPU accepts 15/18 mobile page pairs in the recorded run and 2/6 in a 390×723 repeat. With software rasterization, 18/18 pass. | Characterize native/native and packed/packed logo raster stability before touching production CSS. The failure is localized to Demo artwork, while page geometry and editor focus match. Preserve the normal-GPU result as nonacceptance until a stable correction or a justified renderer-specific limit exists. |
| P2 | Protected Ingress across engines | The [current develop Core](../ha-ingress-develop-core-202612/README.md) passes protected Supervisor Ingress at the three Chrome mobile viewports and 1280×840: 8/8 assets by SHA-256 per profile, anonymous 401, picker selections, live appearance update, zero overflow/errors. There is no paired native whole-frame Ingress raster result for this archive; Firefox/WebKit authenticated journeys are not in this current-archive receipt. | Add current-archive Firefox and WebKit protected journeys, then compare the Ingress frame only with a matched native reference and shared host conditions. |
| P3 | Pickers, Chip and Badge | [Area/Entity/Icon first-result geometry](../ha-picker-final-candidate-202612.json) passes the matched matrix; all 36 installed-Chrome mobile first-result crops and [745 aligned MDI list crops](../ha-picker-full-mdi-exhaustive-202612.json) are exact. Historical Chip/Badge component frames and all four adapter journeys pass apart from the first-Tab Chromium/Linux Chip paint in [#87](https://github.com/vypdev/ha-ui/issues/87). | Keep whole-frame picker residuals visible. Leave #87's one-pixel focus issue deferred as requested; do not broaden that issue into an unrelated parity gate. |

In the older packed History comparison, the 24 installed-Chrome mobile
whole-panel pairs contain 15,362 changed pixels in aggregate: 6,890 at
390×723, 2,036 at 412×828 and 6,436 at 412×514. The named table crops account
for 6,170 changed pixels across those profiles; the rest include other named
crops and panel regions outside them. This narrows the next investigation but
does not identify a single CSS property or establish the current archive's
pixel result.

## The nine requested control families

| Family | What is proven | Next qualification gap |
| --- | --- | --- |
| Number | An older installed archive matched 264 isolated original HA frames in Chromium, Firefox and WebKit, including signed-decimal behavior. | Repeat original paint checks on the current Core and frontend; Chrome mobile virtual keyboard remains unobserved. |
| Slider | An older installed cohort recorded 54 exact original frames. | Refresh the original comparison for the current archive, including tile-feature usage. |
| Date | The [current installed-Chrome Calendar comparison](../ha-calendar-date-current-candidate-202612/README.md) retains complete mobile panel rasters, selected-day and cancel/confirm journeys. The two taller mobile sheets have two pixels above six channel levels each after correction. | Match the desktop parent dialog and short-sheet host background; extend themes, direction, engines, bounded and invalid states. |
| Time | The production candidate matched 864 isolated form geometries; three of six Chrome mobile form crops were exact, with the other three differing by two pixels. | Current-archive and whole-page paint, plus virtual keyboard behavior. |
| Date range | All 96 matched-input panels had matching root geometry and content; every whole-panel raster remained nonexact. | Stable current-archive component-local pixel difference and its correction. |
| Toast | An older cohort recorded 30 exact original frames and dismissal/recovery journeys. | Refresh the current-archive original paint and host-context coverage. |
| Progress | The production candidate matched 1,408 pinned original fixture frames exactly across four engines; RTL containment intentionally avoids native scroll overflow in a separate edge case. | Refresh against newer HA and the current develop archive where the native layout is available. |
| Data table | The current develop registry list passed 60/60 whole-page bundled-browser comparisons; eight were exact. Sorting, grouping and selection have separate behavior checks. | Normal-GPU Chrome whole-page acceptance and additional real table states. |
| Search, filters and actions | The same 60/60 list pages cover their composed presentation and bounds. | Normal-GPU Chrome whole-page acceptance and complete variant states. |

The [qualification snapshot](../../qualification-0.1.0.md) links the
versioned contracts and receipts for these rows. Missing current-archive
raster evidence is not a measured visual failure.

## Composition, HA presentation and application context

| Scope | Implementation and current check | Remaining limit |
| --- | --- | --- |
| Shell, header, toolbar, sidebar/drawer and settings sections | Shipped styling/components compose the reference list, device detail and editor. The current Core passes 180/180 standalone full-page bundled-browser pairs across three pages; 48 are pixel exact. | Normal-GPU Chrome accepts 15/18 mobile page pairs in the recorded run; other application content and themes still require their own qualification. |
| Sections and 12-column masonry | Placement, cards, feature controls and tile-editor composition are shipped. The [current editor receipt](../ha-sections-editor-current-202612/README.md) covers twelve paired panel geometries and exposes the brightness feature editor gap. One older matched tile-editor state has a 0.288% exact pixel difference. | Implement the missing native feature composition and broaden original-state paint coverage before claiming universal dashboard parity. |
| Entity, Area and Icon; tiles, headings, states and units | Inert-data pickers and dashboard presentation are implemented. The picker first-result and full-MDI sweeps have strong exact component evidence; the packed Ingress picker journeys work. | Whole-frame picker and tile variants, domain-specific states and current-archive original paint remain narrower than functional coverage. |
| Same document, standalone and separately served iframe | The [current packed four-browser receipt](../develop-packed-reference-pages-browser-matrix-202612.json) passed 36/36 viewport/context journeys, each visiting all three pages and updating light/en/LTR to dark/es/RTL while preserving draft and focus. | Those journeys establish behavior and layout, not identical whole-page pixels in every host. |
| Authenticated Supervisor Ingress | The [current develop receipt](../ha-ingress-develop-core-202612/README.md) passed four installed-Chrome viewports, protected assets and live host appearance propagation. | Current-archive Firefox/WebKit protected journeys and paired native Ingress raster remain unmeasured. |

All four framework adapters use the shared Core renderer. Their installed
contract and reference-page journeys pass, while application acceptance and
publication remain separate. The library intentionally receives inert data
and intents; authentication, persistence and HA operations belong to the
integrating application.

## Chrome artwork diagnostic

The retained 390×723 Spanish dark detail PNG pair has 784 changed pixels in
the complete 390×723 frame. Exactly 311 pixels have a channel delta above 6;
**all 311 lie within x=345–372, y=66–91**, the 30×30 Demo artwork at the top
right. The light pair has zero pixels above 6. The dark `--disable-gpu`
control has zero changed pixels in the wider x=335–379, y=55–104 artwork
region and zero pixels above 6 anywhere. The original and installed pages
decode the same 256×256 PNG and place its image box at matching bounds.
These observations support a GPU resampling or compositing hypothesis; they
do not establish a deterministic CSS fix. Earlier object-fit, flex and layer
trials did not yield one.

The calculation decodes the retained unmodified PNG pairs as 8-bit RGBA with
ImageMagick and compares channels at each coordinate. It can be repeated with
the short read-only script beside this audit. The original samples and full
per-profile receipt are in the [current registry lab](../develop-registry-lab-202612/README.md).

## Release boundary

As observed on 2026-12-19, all five npm packages have `next: 0.1.0-next.7`
but `latest: 0.1.0-next.1`; direct `npm view` checks return no published
`0.1.0` for any of the five. The
`v0.1.0` Git tag still points to `2b19a0a` and the GitHub Release is a draft.
The project [qualification gate](../../qualification-0.1.0.md#remaining-gates)
requires independent Gateway and Domus acceptance for the production candidate
before stable publication; the owner is handling those separately. Physical
mobile and Companion checks are deferred in favor of the agreed Chrome
viewports. VoiceOver is excluded by the owner. None of these omissions should
be reported as a passing device or application acceptance.

The next code increment should target a reproducible current-archive component
paint difference, such as a matched Calendar editor dialog state. The next release operation must
bind the five packages, tag, public release and Storybook deployment to a
single accepted production revision; a green PR CI alone does not publish it.
