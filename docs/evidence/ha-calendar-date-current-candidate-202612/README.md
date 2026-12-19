# Calendar Start date picker: current Core against Home Assistant

This is the [issue #227](https://github.com/vypdev/ha-ui/issues/227) comparison.
The reference is the official Home Assistant OS 18.4/Core 2026.12.2/frontend
20261125.5 Calendar **Add event** editor, with an unsaved Start date of
2026-12-19. Its [date picker](https://github.com/home-assistant/frontend/blob/20261125.5/src/components/date-picker/ha-dialog-date-picker.ts)
uses an [adaptive dialog](https://github.com/home-assistant/frontend/blob/20261125.5/src/components/ha-adaptive-dialog.ts).
The baseline Core `0.1.0` archive is SHA-256 `8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268`;
the corrected archive captured in Chrome is `795e25ca0060ae87697e65e8438025ce1fb58144a115610a6bb2698bf91beeee`.
After regenerating the required component cohort, the final local archive is
`57e566a8ec1d9e731d58934c59699f7b3ce1824c56fdd8f3f0b4f975ea201143`.
Rebuilding the captured archive reproduced its SHA-256 exactly. An extracted
file comparison found that the final archive differs only in `src/cohort.ts`
and `dist/cohort.{js,js.map,d.ts}`; all other packaged files, including
`dist/components/date-field.js`, are byte-identical. The final archive was
reopened in Chrome at all four viewports and its picker boxes were remeasured.
The retained [fixture](fixture/client.ts) imports each installed archive from
`node_modules/@vypdev/ha-ui`, and its package module URL and archive marker
were verified in Chrome. Both archives used the same fixture and palette.

Fresh tabs set each viewport **before** opening the editor and picker. A
preliminary resize of an already-open desktop dialog produced a misleading
fullscreen mobile result because HA fixes the adaptive mode at mount; it is
excluded. Installed Google Chrome 159, DPR 1, Spanish LTR, dark theme,
19 December 2026, the same Roboto font and pointer-away captures were used.
The fixture's `--secondary-text-color` was set to the observed native `#9b9b9b`
on both sides; the catalog's `#ccc` would have added a host-token difference
to the header year. The full screenshots were captured as lossless PNG through
Chrome CDP. Only complete picker panels were retained, so no personal calendar
items are in these artifacts. Pixel comparisons use every RGBA pixel in each
unmasked panel crop, with no resampling or relaxed threshold.

| Viewport | Panel geometry, native and packed | Before: changed / above 6 | After: changed / above 6 |
| --- | --- | ---: | ---: |
| 390×723 | 390×525 at y=198 | 2,048 / 966 | 972 / 2 |
| 412×828 | 412×525 at y=303 | 2,049 / 966 | 973 / 2 |
| 412×514 | 412×462.59 at y=51.41 | 3,993 / 1,174 | 2,790 / 204 |
| 1280×840 | 320×525 centered | 5,677 / 4,427 | 5,351 / 4,153 |

The correction is scoped to `HaDateField`: Cally's selected and ordinary day
digits use tabular numerals, weekday headers use `line-height: normal`, and
footer actions retain the official transparent 1 px border without a forced
52 px minimum. The native computed styles and panel boxes were measured in
Chrome before the change. On the two taller mobile sheets, the remaining two
pixels above six channel levels sit in the footer. The 412×514 crop includes
the sheet's rounded top corners over **different host content**; 202 of its
204 above-six pixels occur in the top 20 rows. A secondary diagnostic that
excludes the outer 20 px on all sides leaves just **2 above-six pixels at each
mobile size**. The primary unmasked counts above remain the release-facing
observation.

The [390×723](native-390x723.png) / [baseline](matched-390x723.png) /
[corrected](candidate-390x723.png),
[412×828](native-412x828.png) / [baseline](matched-412x828.png) /
[corrected](candidate-412x828.png), and
[412×514](native-412x514.png) / [baseline](matched-412x514.png) /
[corrected](candidate-412x514.png) pairs are retained. The
[selected-day native](native-selected-390x723.png) /
[corrected](candidate-selected-390x723.png) panel at 390×723 has 985 changed
pixels and two above six, with matching selected day and heading. Cancel
retained 2026-12-19 on both sides; confirming 20 December updated the
unsaved native editor and the controlled field, and returned focus to Start
date. No event was saved.

The [desktop native](native-1280x840-panel.png) /
[baseline](matched-1280x840-panel.png) /
[corrected](candidate-1280x840-panel.png) crops are retained as a **visual
reference**, not an accepted same-context raster: the official picker sits
over its nested Calendar editor and scrim, while the packed fixture has a
minimal parent dialog. The component geometry matches but desktop glyph
compositing remains host-dependent in this capture. The current native editor
does not expose bounded or invalid days in this unsaved draft, so those states
remain covered by contract/browser tests rather than a paired live raster.

The [receipt](receipt.json) binds all cropped PNGs, the corrected source file
and the captured and final package hashes. Run `node
docs/evidence/ha-calendar-date-current-candidate-202612/replay.mjs` after
`pnpm install` to recalculate every pixel score. The source DateField browser
and contract suites pass 62/62 in bundled Chromium, and the independent sheet
draft/veto/cancel/clear journey passes in bundled WebKit. A local Firefox
browser process failed to open its temporary profile before any tests ran;
the full WebKit test file has three failing focus/geometry assertions in this
local run and is not reported as a green cross-engine matrix. Physical mobile,
Companion and VoiceOver are outside this result.
