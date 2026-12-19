# Current packed Core against the official History range panel

This receipt qualifies [issue #225](https://github.com/vypdev/ha-ui/issues/225).
The tested Core `0.1.0` archive has SHA-256
`8de2bf44090d741e54a1145ea7917d83b8c88a911260f1543c65b2dd9b03e268`.
It was extracted from the current `develop` package archive and imported by the
retained [Vite fixture](fixture/client.ts) from `node_modules/@vypdev/ha-ui`;
the archive hash was checked before extraction, and the fixture's package
module URL and archive marker were checked in Chrome. To reproduce the packed
side, extract that exact tarball into `fixture/node_modules/@vypdev/ha-ui`,
verify its SHA-256 first, then serve `fixture` with Vite. The reference was the live official
Home Assistant OS 18.4/Core 2026.12.2/frontend 20261125.5 History page.

Both sides used installed Google Chrome 159, DPR 1, dark theme, Spanish LTR,
19 December 2026, 06:00–09:00, ten named presets and the same Roboto font.
Each mobile size used a new tab, a pointer moved away from the panel, and a
lossless Chrome `Page.captureScreenshot` PNG. The paired files are **complete,
unmasked visible sheets from their top edge to the viewport bottom**; the
native page header and the fixture's host toolbar are cropped away. No pixel
was altered, blurred, ignored or resampled inside those sheets. The
[receipt](receipt.json) binds each PNG by SHA-256; `node
docs/evidence/ha-history-current-candidate-202612/replay.mjs` recalculates
the counts after `pnpm install`.

| Chrome viewport | Complete sheet pixels | Changed RGBA pixels | Pixels with any channel delta > 6 | Peak delta |
| --- | ---: | ---: | ---: | ---: |
| 390×723 | 253,500 | 1,638 | 116 | 23 |
| 412×828 | 279,336 | 186 | 22 | 24 |
| 412×514 | 190,344 | 1,403 | 96 | 17 |

The calendar and preset geometry, visible content, selected day, time fields,
footer and sheet edges match by inspection at all three widths. The paired
upper panel interior (the full width less 20 px on each side, y 12–400 after
the sheet begins) has 1,018/15/1,018 changed pixels respectively, **all at
one channel level or less**. The wider interior diagnostic in the receipt
leaves only 4/8/0 pixels above six levels, largely at time glyphs and the
footer. The remaining large deltas in the unmasked primary count are at the
sheet's boundary, especially the clipped top or bottom. This remains a
**nonexact panel raster**; it is not a universal pixel-parity claim.

The [desktop native crop](native-1280x840-panel.png) and
[packed crop](packed-1280x840-panel.png) are visual references at 1280×840.
The native inner `date-range-picker` rect was
`[646, 100.5, 473.484375, 601.796875]` CSS pixels; the packed outer surface
was `[209, 49, 475.484375, 603.796875]`. The extra two pixels reflect the
outer border, and the separate host page anchors the overlay half a CSS pixel
apart. A direct desktop crop subtraction would therefore measure host
anchoring and subpixel text raster as well as the component. It is not treated
as a same-origin pixel verdict. The crops show no stable component-local
geometry error that justifies changing production CSS.

The [390×723](native-390x723.png) / [packed](packed-390x723.png),
[412×828](native-412x828.png) / [packed](packed-412x828.png), and
[412×514](native-412x514.png) / [packed](packed-412x514.png) pairs are retained
for review. Earlier 96-profile figures in
[the tabular-numeral correction](../ha-history-tabular-numerals-202612.json)
used an older archive, additional languages and themes, and different times.
They cannot be subtracted from these three current-archive frames. No
component change was made from transient one-pixel alignment trials.
