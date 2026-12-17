# Native UI kit: 0.1.0 qualification snapshot

This snapshot records what has been built and checked for the five-package `0.1.0` candidate. It is not a declaration that the entire [native UI kit contract](../specs/native-ui-kit.md) has passed. The [61-case evidence record](evidence/native-ui-kit.json) contains historical revisions as well as current observations; its original `0.1.0-next.5` source identity must not be read as the identity of the later candidate.

## Available surfaces

| Surface | Shipped implementation | Evidence and limit |
| --- | --- | --- |
| Shared primitives | Chip, Badge, selection groups, number, slider, date, time, date range, toast, progress, data table, and search/filter/actions | [Component contracts](component-library.md) and [native-kit evidence](evidence/native-ui-kit.json). The first-Tab Assist Chip paint remains open in [#87](https://github.com/vypdev/ha-ui/issues/87). |
| Page composition | Shell, header, toolbar, sidebar/drawer, settings sections and form rows, and 12-column dashboard Sections | [Reference application](../examples/consumers/native-ui-kit), [Sections contract](sections-contract.md), and [shell contract](shell-contract.md). The reference pages are list, device detail and editor. |
| HA presentation | Entity, area and icon pickers; tiles, headings, states and units | [Picker contract](picker-contract.md), [dashboard contract](dashboard-contract.md), and [#95](https://github.com/vypdev/ha-ui/issues/95). Picker field and RTL glyph raster acceptance is incomplete. |
| Frameworks | One Core renderer with React, Vue, Angular and Svelte bindings | [Framework guide](framework-adapters.md). All five `0.1.0-next.7` packages are published on npm; Core and each adapter have an unpublished `0.1.0` candidate. |
| Contexts | Standalone, same document and separately served iframe; authenticated Supervisor Ingress has separate observations | [Appearance contract](appearance-contract.md) and [context evidence](evidence/native-ui-kit.json). The host supplies appearance, locale and direction snapshots; the library does not own HA authentication or application operations. |

## Nine-control inventory

All nine families are implemented in Core and mapped by the four framework adapters. Their contracts and the [versioned evidence record](evidence/native-ui-kit.json) describe controlled values, forms and installed journeys. Independent pixel acceptance for the final candidate is narrower than functional coverage.

| Control | Contract | Recorded comparison or remaining work |
| --- | --- | --- |
| Number | [Number field](number-field-contract.md) | Bounds, decimal steps and native forms are covered; final-candidate original raster remains part of the wider qualification gate. |
| Slider | [Slider](slider-contract.md) | The installed cohort recorded 54 exact original frames in three engines; current HA and physical touch remain separate gates. |
| Date | [Date field](date-field-contract.md) | Calendar selection, drafts and forms are checked; the live nested-dialog geometry is recorded, with full-frame equivalence still open. |
| Time | [Time field](time-field-contract.md) | Segmented editing, precision and forms are checked; the live desktop reference records geometry rather than whole-frame pixels. |
| Date range | [Date range field](date-range-field-contract.md) | The newer History panel has 96 matched-geometry profiles; calendar raster remains nonexact. |
| Toast | [Toast](toast-contract.md) | The installed cohort recorded 30 exact original frames and recovery/dismissal journeys; final-candidate whole-page acceptance is separate. |
| Progress | [Progress](progress-contract.md) | Known/unknown values and reduced motion are implemented; independent final-candidate visual acceptance remains open. |
| Data table | [Data table](data-table-contract.md) | Sorting, grouping and selection are implemented; the registry list participates in the 180-pair page comparison. |
| Search, filters and actions | [Search/filter/actions](search-filters-contract.md) | Adaptive controls are implemented and the registry list participates in the page comparison; picker-specific raster differences remain in #95. |

## Visual and interaction checks

- The [whole-page registry comparison](evidence/ha-registry-whole-page-202612.json) used the installed `0.1.0-next.7` Core package against Home Assistant Core 2026.12.0/frontend 20261125.4. It accepted 180 list/detail/editor viewport pairs across Chromium, Firefox and WebKit, five widths, two themes and Spanish LTR/Arabic RTL. Fifty-two pairs were exact. The largest changed-pixel count was 1,951 of 731,640 pixels in a Chromium list frame (about 0.27%). This run covered the standalone fixture; it did not cover live appearance changes, embedding, Ingress, mobile touch or Companion.
- The [History date-range comparison](evidence/native-ui-kit.json) used Home Assistant Core 2026.12.2/frontend 20261125.5. The corrected sheet matched root geometry and labels in 72 desktop profiles across three engines and 24 Google Chrome profiles at 390 × 723, 412 × 828 and 412 × 514. Changed pixels fell from 92,636 to 69,148 across desktop captures and from 90,692 to 69,849 across Chrome mobile captures. Calendar antialiasing remains visible; one dark Hebrew mobile profile increased its raw changed-pixel count while reducing large differences.
- The [subsequent packed History sheet comparison](evidence/ha-history-sheet-fade-202612.json) used the same isolated HA release and a packed fade candidate with matched synthetic inputs. Reproducing HA's overflow fade reduced changed pixels from 63,379 to 18,714 across 24 Google Chrome mobile profiles: 16 improved, eight unchanged, none regressed. All 72 desktop profiles retained matching root geometry and semantic labels; their aggregate changed pixels were 51,319 before and 51,277 after. A later coverage-only guard simplification was not part of that full raster run and is identified by its archive hash in the receipt. Every unmasked panel still has raster differences, and authenticated Supervisor Ingress acceptance remains open in [#120](https://github.com/vypdev/ha-ui/issues/120).
- The [reference-page zoom matrix](evidence/native-ui-kit.json) exercised list, detail and editor in the three contexts with theme, locale and direction transitions at real 200% page zoom. It recorded 288 journeys across Chromium, Firefox and WebKit, with no horizontal overflow or application errors. This is interaction evidence, not exact whole-page raster acceptance for every context.
- The packed reference-page consumer checks list, detail and editor at 390 × 723, 412 × 828 and 412 × 514 in standalone, same-document and separately served iframe contexts. Each journey changes light/en/LTR to dark/es/RTL while preserving an editor draft and keyboard focus, checks return navigation, and rejects horizontal overflow. `test-results/packed-reference-pages.json` records the source revision, Core archive SHA-256, browser channel and nine cases. Set `HA_UI_BROWSER_CHANNEL=chrome` to run this consumer with installed Google Chrome; CI uses bundled Chromium. These journeys check behavior and layout, not exact raster parity.
- [Chip/Badge installed evidence](evidence/native-ui-kit.json) records 156 exact Chip frames, 60 exact Badge frames and compiled journeys for all four adapters on Linux ARM64. Eight default Chromium first-Tab frames retained a one- or two-pixel difference. The user has deferred that pixel; [#87](https://github.com/vypdev/ha-ui/issues/87) remains open.

## Accepted candidate context evidence

The final-candidate packed consumer passed all nine context and mobile-viewport journeys in bundled Chromium and installed Google Chrome on 2026-12-14:

| Browser | Source revision | Receipt |
| --- | --- | --- |
| [Bundled Chromium CI](https://github.com/vypdev/ha-ui/actions/runs/49333772150) | `02e89e6cdaed48db94d42ba34e941c3495f7f5f8` | [Archived receipt](evidence/reference-page-candidate-ci-202612.json), also in the `shared-ui-validation-02e89e6cdaed48db94d42ba34e941c3495f7f5f8` artifact; SHA-256 `a61af12f3c9cf6842e8c009afb7449b9d265a9230df450ec0c61d3ff6922789a` |
| Installed Google Chrome | `bb9f4689f3f8df9d164ef05f3e0617398e0cc726` | [Archived receipt](evidence/reference-page-candidate-chrome-202612.json); SHA-256 `b0a203aa86e6eefb62a41079a2e0851f293c6225b32cefe706f17f567533fd2d` |

The two source revisions have the same Git tree `d560170d7f1aa7b901f01f6b9787fc06f328ff45` and installed Core archive SHA-256 `e9d77c4690b2b0c938bfbbb33bfa93fc45ff2f5c68bee9a47efa1334669b61c1`. The receipts agree after normalizing only the source revision and browser channel.

The nine cases cover three pages in three contexts at each viewport, the light/en/LTR to dark/es/RTL change, retained editor draft and focus, return navigation, and no horizontal overflow. The separately served iframe exercises an Ingress-style host; it is not an authenticated Supervisor Ingress acceptance on a live Home Assistant installation. This result also does not establish exact whole-page raster parity.

## Remaining gates

1. Finish [#95](https://github.com/vypdev/ha-ui/issues/95) for Icon, the remaining Chrome border raster and authenticated Ingress. The [current Entity and Area correction](evidence/ha-picker-entity-area-current-202612.json) matches geometry and active state in 120 synthetic browser profiles. The [matched-catalog full-frame comparison](evidence/ha-picker-full-catalog-202612.json) shows that the previous large desktop Entity popup gap came from giving the candidate only one of HA's 13 catalog items: with equal inputs and the same packed archive, 72 of 72 bundled mobile frames and 96 of 120 bundled frames are exact. Installed Google Chrome retains small variable raster differences. The [compact icon-sheet correction](evidence/ha-picker-icon-fade-202612.json) removes most mobile whole-frame differences in a synthetic custom-ID journey. The [desktop icon correction](evidence/ha-picker-desktop-icon-fade-202612.json) retains the lower fade after filtering and records how the optional bundled Noto face changes the Arabic placeholder; the platform fallback from `fonts-roboto.css` matches native HA in the tested environment. Current focused borders vary between repeated native Chrome captures; the RTL magnifier has an intermittent Chromium/Linux difference. Do not equate matching geometry with exact raster acceptance.
2. Retain the [#87](https://github.com/vypdev/ha-ui/issues/87) Assist Chip pixel as deferred. Keep the date-range calendar antialiasing and any other nonexact whole-page comparisons visible in the evidence instead of reporting universal pixel parity.
3. Check authenticated Supervisor Ingress against the final candidate. The matching-candidate packed-consumer context journeys are accepted above. Physical mobile devices and VoiceOver are deferred by the user; Chrome's 390 × 723, 412 × 828 and 412 × 514 viewports are the current mobile check.
4. Publish stable npm only after the external Gateway and Domus acceptance records independently match the production candidate ID. Those app acceptances are handled separately. Then verify all five npm `latest` tags, make the GitHub Release visible, and deploy the public Storybook from the accepted revision. A successful CI run alone does not publish the package.

## Release identity

The `v0.1.0` tag points to `master` commit `2b19a0a2e2d7c11019f9454dd834e66eca7788c4`; the GitHub Release is a draft. The successful [production CI run](https://github.com/vypdev/ha-ui/actions/runs/49177312629) retained the five candidate archives. Their verified candidate ID is `84494020cf79826de3a80052291bf8675c9129aa578a259f899b78e43a276ec5`. The protected npm environment has no Gateway or Domus acceptance variables as of 2026-12-14, and `@vypdev/ha-ui@0.1.0` is absent from npm. The [release safety gate](https://github.com/vypdev/ha-ui/pull/130) is merged into `develop` for future release promotions; it does not retroactively alter this draft.
